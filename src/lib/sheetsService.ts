import { Match } from '../types';

const SHEET_TITLE = '테니스 경기 기록 및 PMI 저널 (Tennis Log)';

export interface SheetInfo {
  id: string;
  url: string;
}

export function extractSpreadsheetId(urlOrId: string): string {
  if (!urlOrId) return '';
  const match = urlOrId.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match) return match[1];
  return urlOrId.trim();
}

/**
 * Ensures the spreadsheet has required sheet tabs ('경기 기록' and 'PMI 복기 저널')
 */
export async function ensureSheetTabsExist(accessToken: string, spreadsheetId: string): Promise<void> {
  const getRes = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!getRes.ok) {
    const errData = await getRes.json().catch(() => ({}));
    if (getRes.status === 404) {
      throw new Error(`지정한 Google 시트를 찾을 수 없습니다 (${spreadsheetId}). 시트 ID나 URL을 확인해주세요.`);
    }
    if (getRes.status === 403) {
      throw new Error(`Google 시트에 접근 권한이 없거나 Google Sheets API가 꺼져있습니다. 해당 계정에 시트 편집 권한이 있는지 확인해주세요.`);
    }
    throw new Error(`구글 시트를 읽을 수 없습니다 (${getRes.status}): ${errData.error?.message || ''}`);
  }

  const data = await getRes.json();
  const existingTitles: string[] = (data.sheets || []).map((s: any) => s.properties?.title || '');

  const requests: any[] = [];

  if (!existingTitles.includes('경기 기록')) {
    requests.push({
      addSheet: {
        properties: {
          title: '경기 기록',
          gridProperties: { frozenRowCount: 1 },
        },
      },
    });
  }

  if (!existingTitles.includes('PMI 복기 저널')) {
    requests.push({
      addSheet: {
        properties: {
          title: 'PMI 복기 저널',
          gridProperties: { frozenRowCount: 1 },
        },
      },
    });
  }

  if (requests.length > 0) {
    const batchRes = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ requests }),
    });

    if (!batchRes.ok) {
      const batchErr = await batchRes.json().catch(() => ({}));
      console.warn('Sheet tabs creation failed:', batchErr);
    }
  }
}

/**
 * Connect to a specific custom spreadsheet ID or URL
 */
export async function setCustomSpreadsheet(accessToken: string, urlOrId: string): Promise<SheetInfo> {
  const spreadsheetId = extractSpreadsheetId(urlOrId);
  if (!spreadsheetId) {
    throw new Error('올바른 Google 시트 URL 또는 ID를 입력해 주세요.');
  }

  await ensureSheetTabsExist(accessToken, spreadsheetId);

  const LOCAL_STORAGE_KEY = 'tennis_log_spreadsheet_id';
  localStorage.setItem(LOCAL_STORAGE_KEY, spreadsheetId);

  return {
    id: spreadsheetId,
    url: `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
  };
}

/**
 * Find existing spreadsheet or create a new one in Google Drive
 */
export async function getOrCreateSpreadsheet(accessToken: string, targetSpreadsheetId?: string): Promise<SheetInfo> {
  const LOCAL_STORAGE_KEY = 'tennis_log_spreadsheet_id';

  // If a specific target ID is passed, try that first
  if (targetSpreadsheetId) {
    const id = extractSpreadsheetId(targetSpreadsheetId);
    try {
      await ensureSheetTabsExist(accessToken, id);
      localStorage.setItem(LOCAL_STORAGE_KEY, id);
      return {
        id,
        url: `https://docs.google.com/spreadsheets/d/${id}/edit`,
      };
    } catch (e) {
      console.warn('Target spreadsheet connection failed:', e);
    }
  }

  // 0. Check cached Spreadsheet ID in localStorage
  const cachedId = localStorage.getItem(LOCAL_STORAGE_KEY) || '1P_ZpNdoonI-usOP8U8iLZcqQEFiuE8k43GL98X-Ydq0';
  if (cachedId) {
    try {
      await ensureSheetTabsExist(accessToken, cachedId);
      localStorage.setItem(LOCAL_STORAGE_KEY, cachedId);
      return {
        id: cachedId,
        url: `https://docs.google.com/spreadsheets/d/${cachedId}/edit`,
      };
    } catch {
      // Ignore cache check error and proceed to search/create
    }
  }

  // 1. Search in Drive for spreadsheet
  let driveSearchFailed = false;
  try {
    const query = encodeURIComponent(`name = '${SHEET_TITLE}' and mimeType = 'application/vnd.google-apps.spreadsheet' and trashed = false`);
    const searchUrl = `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name,webViewLink)`;
    
    const searchRes = await fetch(searchUrl, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (searchRes.ok) {
      const searchData = await searchRes.json();
      if (searchData.files && searchData.files.length > 0) {
        const file = searchData.files[0];
        const info = {
          id: file.id,
          url: file.webViewLink || `https://docs.google.com/spreadsheets/d/${file.id}/edit`,
        };
        localStorage.setItem(LOCAL_STORAGE_KEY, file.id);
        return info;
      }
    } else {
      driveSearchFailed = true;
      const errJson = await searchRes.json().catch(() => ({}));
      console.warn('Drive API search failed:', searchRes.status, errJson);
    }
  } catch (e) {
    driveSearchFailed = true;
    console.warn('Drive API search exception:', e);
  }

  // 2. Create new Spreadsheet if not found or Drive search failed
  const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      properties: {
        title: SHEET_TITLE,
      },
      sheets: [
        {
          properties: {
            title: '경기 기록',
            gridProperties: { frozenRowCount: 1 },
          },
        },
        {
          properties: {
            title: 'PMI 복기 저널',
            gridProperties: { frozenRowCount: 1 },
          },
        },
      ],
    }),
  });

  if (!createRes.ok) {
    const errData = await createRes.json().catch(() => ({}));
    console.error('Sheets creation failed:', createRes.status, errData);
    if (createRes.status === 403 || driveSearchFailed) {
      throw new Error(
        'Google Sheets API 또는 Drive API가 Google Cloud Console에서 활성화되지 않았습니다. GCP 콘솔(console.cloud.google.com) > API 및 서비스 > 라이브러리에서 "Google Sheets API" 및 "Google Drive API"를 [사용 설정]해 주세요.'
      );
    }
    throw new Error(`Google 시트 생성 실패: ${errData.error?.message || createRes.statusText}`);
  }

  const sheetData = await createRes.json();
  const spreadsheetId = sheetData.spreadsheetId;
  const spreadsheetUrl = sheetData.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`;

  localStorage.setItem(LOCAL_STORAGE_KEY, spreadsheetId);

  // Insert headers
  const matchesHeaders = [
    ['경기 ID', '경기 일자', '시간', '경기 형식', '나의 팀', '상대 팀', '코트 표면', '경기 결과', '세트 스코어', '서브 에이스', '위너', '언포스드 에러', '포스드 에러']
  ];
  const pmiHeaders = [
    ['경기 ID', '경기 타이틀', '경기 일자', '소요 시간', 'Plus (잘한 점)', 'Minus (아쉬운 점)', 'Improve (개선할 점)']
  ];

  await appendRows(accessToken, spreadsheetId, '경기 기록!A1', matchesHeaders);
  await appendRows(accessToken, spreadsheetId, 'PMI 복기 저널!A1', pmiHeaders);

  return {
    id: spreadsheetId,
    url: spreadsheetUrl,
  };
}

/**
 * Append row data to specific sheet range
 */
export async function appendRows(
  accessToken: string,
  spreadsheetId: string,
  range: string,
  values: (string | number)[][]
) {
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}:append?valueInputOption=USER_ENTERED`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      range,
      majorDimension: 'ROWS',
      values,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error?.message || 'Google Sheets 데이터 저장에 실패했습니다.');
  }
}

/**
 * Sync entire match list to Google Sheet (overwrites or updates)
 */
export async function syncAllMatchesToSheet(
  accessToken: string,
  spreadsheetId: string,
  matches: Match[]
) {
  const matchesHeaders = [
    ['경기 ID', '경기 일자', '시간', '경기 형식', '나의 팀', '상대 팀', '코트 표면', '경기 결과', '세트 스코어', '서브 에이스', '위너', '언포스드 에러', '포스드 에러']
  ];
  const pmiHeaders = [
    ['경기 ID', '경기 타이틀', '경기 일자', '소요 시간', 'Plus (잘한 점)', 'Minus (아쉬운 점)', 'Improve (개선할 점)']
  ];

  const matchRows = matches.map((m) => [
    m.id,
    m.date,
    m.time,
    m.format === 'doubles' ? '복식' : '단식',
    m.myTeam.join(' & '),
    m.opponents.join(' & '),
    m.surface,
    m.result,
    m.scoreString,
    m.stats.aces,
    m.stats.winners,
    m.stats.unforcedErrors,
    m.stats.forcedErrors,
  ]);

  const pmiRows = matches
    .filter((m) => m.pmiJournal)
    .map((m) => [
      m.id,
      m.pmiJournal?.matchTitle || `VS ${m.opponents.join(' & ')}`,
      m.pmiJournal?.date || m.date,
      m.pmiJournal?.duration || '-',
      m.pmiJournal?.plus || '',
      m.pmiJournal?.minus || '',
      m.pmiJournal?.improve || '',
    ]);

  // Ensure sheet tabs exist before sync
  await ensureSheetTabsExist(accessToken, spreadsheetId);

  // Clear existing values first
  await clearSheetValues(accessToken, spreadsheetId, '경기 기록!A:M');
  await clearSheetValues(accessToken, spreadsheetId, 'PMI 복기 저널!A:G');

  // Update with new data
  await updateSheetValues(accessToken, spreadsheetId, '경기 기록!A1', [...matchesHeaders, ...matchRows]);
  await updateSheetValues(accessToken, spreadsheetId, 'PMI 복기 저널!A1', [...pmiHeaders, ...pmiRows]);
}

async function clearSheetValues(accessToken: string, spreadsheetId: string, range: string) {
  await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}:clear`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
  });
}

async function updateSheetValues(accessToken: string, spreadsheetId: string, range: string, values: (string | number)[][]) {
  await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}?valueInputOption=USER_ENTERED`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      range,
      majorDimension: 'ROWS',
      values,
    }),
  });
}

/**
 * Load matches from Google Sheet if any
 */
export async function loadMatchesFromSheet(accessToken: string, spreadsheetId: string): Promise<Match[]> {
  const matchRes = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent('경기 기록!A2:M')}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const pmiRes = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent('PMI 복기 저널!A2:G')}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!matchRes.ok) return [];

  const matchData = await matchRes.json();
  const pmiData = pmiRes.ok ? await pmiRes.json() : { values: [] };

  const pmiMap = new Map<string, any>();
  if (pmiData.values) {
    pmiData.values.forEach((row: string[]) => {
      if (row[0]) {
        pmiMap.set(row[0], {
          matchTitle: row[1] || '',
          date: row[2] || '',
          duration: row[3] || '',
          plus: row[4] || '',
          minus: row[5] || '',
          improve: row[6] || '',
        });
      }
    });
  }

  if (!matchData.values || matchData.values.length === 0) return [];

  // Filter out completely empty rows
  const validRows = matchData.values.filter((row: string[]) => row && row.some((cell) => cell && cell.toString().trim() !== ''));

  return validRows.map((row: string[], idx: number) => {
    const rawId = row[0] ? row[0].toString().trim() : '';
    const id = rawId || `sheet-match-${idx}-${Date.now()}`;
    const dateStr = row[1] ? row[1].toString().trim() : new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' });
    const timeStr = row[2] ? row[2].toString().trim() : '12:00';
    const formatStr = row[3] && row[3].toString().includes('복') ? 'doubles' : 'singles';
    const myTeamStr = row[4] ? row[4].toString() : '나';
    const oppStr = row[5] ? row[5].toString() : '상대팀';
    const surfaceStr = row[6] ? row[6].toString().trim() : '하드 코트';
    const resultStr = row[7] ? row[7].toString().trim() : '승리';
    const scoreStr = row[8] ? row[8].toString().trim() : '6-0';

    const myTeam = myTeamStr.split(/&|,/).map((s) => s.trim()).filter(Boolean);
    const opponents = oppStr.split(/&|,/).map((s) => s.trim()).filter(Boolean);

    const existingPmi = pmiMap.get(id) || pmiMap.get(rawId);

    return {
      id,
      date: dateStr,
      time: timeStr,
      format: formatStr as 'doubles' | 'singles',
      myTeam: myTeam.length > 0 ? myTeam : ['나'],
      opponents: opponents.length > 0 ? opponents : ['상대팀'],
      surface: (surfaceStr as any) || '하드 코트',
      result: (resultStr as any) || '승리',
      scoreString: scoreStr,
      stats: {
        aces: parseInt(row[9] || '0', 10) || 0,
        winners: parseInt(row[10] || '0', 10) || 0,
        unforcedErrors: parseInt(row[11] || '0', 10) || 0,
        forcedErrors: parseInt(row[12] || '0', 10) || 0,
      },
      sets: [],
      loggedBy: 'Google 시트',
      pmiJournal: existingPmi || {
        plus: '',
        minus: '',
        improve: '',
        duration: '1시간',
        date: dateStr,
        matchTitle: `VS ${opponents.join(' & ')} • ${surfaceStr}`
      },
    };
  });
}
