import { Match } from '../types';

const SHEET_TITLE = '테니스 경기 기록 및 PMI 저널 (Tennis Log)';

export interface SheetInfo {
  id: string;
  url: string;
}

/**
 * Find existing spreadsheet or create a new one in Google Drive
 */
export async function getOrCreateSpreadsheet(accessToken: string): Promise<SheetInfo> {
  const LOCAL_STORAGE_KEY = 'tennis_log_spreadsheet_id';

  // 0. Check cached Spreadsheet ID in localStorage
  const cachedId = localStorage.getItem(LOCAL_STORAGE_KEY);
  if (cachedId) {
    try {
      const checkRes = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${cachedId}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (checkRes.ok) {
        const data = await checkRes.json();
        return {
          id: cachedId,
          url: data.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${cachedId}/edit`,
        };
      }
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

  return matchData.values.map((row: string[]) => {
    const id = row[0] || `match-${Date.now()}`;
    return {
      id,
      date: row[1] || '',
      time: row[2] || '',
      format: row[3] === '복식' ? 'doubles' : 'singles',
      myTeam: row[4] ? row[4].split(' & ') : [],
      opponents: row[5] ? row[5].split(' & ') : [],
      surface: (row[6] as any) || '하드 코트',
      result: (row[7] as any) || '승리',
      scoreString: row[8] || '',
      stats: {
        aces: parseInt(row[9] || '0', 10),
        winners: parseInt(row[10] || '0', 10),
        unforcedErrors: parseInt(row[11] || '0', 10),
        forcedErrors: parseInt(row[12] || '0', 10),
      },
      sets: [],
      loggedBy: 'Google 시트',
      pmiJournal: pmiMap.get(id),
    };
  });
}
