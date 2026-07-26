import React, { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { initAuth, googleSignIn, logout } from '../lib/googleAuth';
import { getOrCreateSpreadsheet, syncAllMatchesToSheet, loadMatchesFromSheet, setCustomSpreadsheet, SheetInfo } from '../lib/sheetsService';
import { Match } from '../types';

interface GoogleSheetsSyncCardProps {
  matches: Match[];
  onMatchesLoaded?: (loadedMatches: Match[]) => void;
  compact?: boolean;
}

export const GoogleSheetsSyncCard: React.FC<GoogleSheetsSyncCardProps> = ({
  matches,
  onMatchesLoaded,
  compact = false
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isLoadingFromSheet, setIsLoadingFromSheet] = useState(false);
  const [sheetInfo, setSheetInfo] = useState<SheetInfo | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [isEditingUrl, setIsEditingUrl] = useState(false);
  const [customUrlInput, setCustomUrlInput] = useState('');
  const [isSavingCustomUrl, setIsSavingCustomUrl] = useState(false);

  const lastLocalMutationRef = React.useRef<number>(Date.now());
  const isInternalOperationRef = React.useRef<boolean>(false);
  const isPendingSyncRef = React.useRef<boolean>(false);

  useEffect(() => {
    const unsubscribe = initAuth(
      (currentUser, token) => {
        setUser(currentUser);
        setAccessToken(token);
        // Auto fetch sheet info if token is ready
        fetchSheetInfo(token);
      },
      () => {
        setUser(null);
        setAccessToken(null);
        setSheetInfo(null);
      }
    );
    return () => unsubscribe();
  }, []);

  // Track local modifications to prevent race conditions during pull
  useEffect(() => {
    if (isInternalOperationRef.current) {
      isInternalOperationRef.current = false;
      return;
    }
    lastLocalMutationRef.current = Date.now();
    isPendingSyncRef.current = true;
  }, [matches]);

  // 1. Real-time automatic background push whenever matches or connected sheet changes
  useEffect(() => {
    if (!accessToken || !sheetInfo) return;

    let isCancelled = false;
    const performAutoSync = async () => {
      setIsSyncing(true);
      try {
        await syncAllMatchesToSheet(accessToken, sheetInfo.id, matches);
        if (!isCancelled) {
          setStatusMessage(`실시간 자동 저장됨: 총 ${matches.length}건의 경기 데이터가 Google 시트에 반영되었습니다.`);
          setErrorMessage(null);
        }
      } catch (err: any) {
        if (!isCancelled) {
          console.warn('Auto sync error:', err);
          const msg = err?.message || '';
          if (msg.includes('401') || msg.includes('UNAUTHENTICATED') || msg.includes('invalid') || msg.includes('token')) {
            setErrorMessage('Google 로그인 인증이 만료되었습니다. 구글 로그인 버튼을 눌러 다시 연결해 주세요.');
          }
        }
      } finally {
        if (!isCancelled) {
          setIsSyncing(false);
          isPendingSyncRef.current = false;
          lastLocalMutationRef.current = Date.now();
        }
      }
    };

    const timer = setTimeout(() => {
      performAutoSync();
    }, 200);

    return () => {
      isCancelled = true;
      clearTimeout(timer);
    };
  }, [matches, accessToken, sheetInfo?.id]);

  // 2. Real-time automatic background pull to sync Google Sheets changes (additions/deletions/edits) back to Dashboard
  useEffect(() => {
    if (!accessToken || !sheetInfo || !onMatchesLoaded) return;

    let isCancelled = false;

    const checkAndPullFromSheet = async () => {
      // Skip pull if local mutation is pending sync or was performed recently (within 8.5s) or currently syncing
      if (isPendingSyncRef.current || isSyncing || isLoadingFromSheet || Date.now() - lastLocalMutationRef.current < 8500) {
        return;
      }

      try {
        const loadedMatches = await loadMatchesFromSheet(accessToken, sheetInfo.id);
        if (isCancelled) return;

        // Compare stringified versions of matches to detect any addition/deletion/update in Sheet
        const sheetSimple = loadedMatches.map((m) => ({
          id: m.id,
          date: m.date,
          result: m.result,
          score: m.scoreString,
          opponents: m.opponents.join(','),
        }));
        const localSimple = matches.map((m) => ({
          id: m.id,
          date: m.date,
          result: m.result,
          score: m.scoreString,
          opponents: m.opponents.join(','),
        }));

        if (JSON.stringify(sheetSimple) !== JSON.stringify(localSimple)) {
          isInternalOperationRef.current = true;
          onMatchesLoaded(loadedMatches);
          setStatusMessage(`구글 시트 변경사항 실시간 반영됨 (총 ${loadedMatches.length}건)`);
          setErrorMessage(null);
        }
      } catch (err) {
        // Silently ignore background pull errors
        console.debug('Background pull check error:', err);
      }
    };

    // Poll every 8 seconds
    const interval = setInterval(() => {
      checkAndPullFromSheet();
    }, 8000);

    // Also check on window focus
    const handleWindowFocus = () => {
      checkAndPullFromSheet();
    };
    window.addEventListener('focus', handleWindowFocus);

    return () => {
      isCancelled = true;
      clearInterval(interval);
      window.removeEventListener('focus', handleWindowFocus);
    };
  }, [accessToken, sheetInfo?.id, matches, onMatchesLoaded, isSyncing, isLoadingFromSheet]);

  const fetchSheetInfo = async (token: string) => {
    try {
      const info = await getOrCreateSpreadsheet(token);
      setSheetInfo(info);
      setErrorMessage(null);
    } catch (err: any) {
      console.error('Sheet info fetch error:', err);
      setErrorMessage(err.message || 'Google Drive / Sheets API 연결 실패');
    }
  };

  const handleConnectCustomUrl = async () => {
    if (!customUrlInput.trim()) return;
    let token = accessToken;
    if (!token) {
      try {
        const res = await googleSignIn();
        if (res) {
          setUser(res.user);
          setAccessToken(res.accessToken);
          token = res.accessToken;
        } else return;
      } catch (e: any) {
        setErrorMessage(e.message || 'Google 로그인에 실패했습니다.');
        return;
      }
    }

    setIsSavingCustomUrl(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const info = await setCustomSpreadsheet(token, customUrlInput.trim());
      setSheetInfo(info);
      setIsEditingUrl(false);
      setCustomUrlInput('');
      setStatusMessage('지정한 Google 스프레드시트에 성공적으로 연결되었습니다!');
    } catch (err: any) {
      setErrorMessage(err.message || '지정한 시트 연결에 실패했습니다.');
    } finally {
      setIsSavingCustomUrl(false);
    }
  };

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await googleSignIn();
      if (res) {
        setUser(res.user);
        setAccessToken(res.accessToken);
        setStatusMessage('Google 계정이 연결되었습니다.');
        const info = await getOrCreateSpreadsheet(res.accessToken);
        setSheetInfo(info);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Google 로그인에 실패했습니다.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setUser(null);
    setAccessToken(null);
    setSheetInfo(null);
    setStatusMessage('로그아웃 되었습니다.');
  };

  const handleSyncToSheet = async () => {
    let token = accessToken;
    if (!token) {
      try {
        const res = await googleSignIn();
        if (res) {
          setUser(res.user);
          setAccessToken(res.accessToken);
          token = res.accessToken;
        } else {
          return;
        }
      } catch (err: any) {
        setErrorMessage(err.message || 'Google 로그인에 실패했습니다.');
        return;
      }
    }

    setIsSyncing(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      let currentInfo = sheetInfo;
      if (!currentInfo) {
        currentInfo = await getOrCreateSpreadsheet(token);
        setSheetInfo(currentInfo);
      }

      await syncAllMatchesToSheet(token, currentInfo.id, matches);
      setStatusMessage(`${matches.length}건의 경기 데이터가 Google 시트에 성공적으로 저장되었습니다!`);
    } catch (err: any) {
      console.error('Sheets sync error:', err);
      const msg = err?.message || '';
      if (msg.includes('401') || msg.includes('UNAUTHENTICATED') || msg.includes('invalid') || msg.includes('token')) {
        setErrorMessage('Google 로그인 인증이 만료되었습니다. 아래 구글 로그인 버튼을 눌러 다시 연결해 주세요.');
      } else {
        setErrorMessage(msg || 'Google 시트 동기화 중 오류가 발생했습니다.');
      }
    } finally {
      setIsSyncing(false);
    }
  };

  const handleLoadFromSheet = async () => {
    let token = accessToken;
    if (!token) {
      try {
        const res = await googleSignIn();
        if (res) {
          setUser(res.user);
          setAccessToken(res.accessToken);
          token = res.accessToken;
        } else {
          return;
        }
      } catch (err: any) {
        setErrorMessage(err.message || 'Google 로그인에 실패했습니다.');
        return;
      }
    }

    setIsLoadingFromSheet(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      let currentInfo = sheetInfo;
      if (!currentInfo) {
        currentInfo = await getOrCreateSpreadsheet(token);
        setSheetInfo(currentInfo);
      }

      const loaded = await loadMatchesFromSheet(token, currentInfo.id);
      if (loaded.length === 0) {
        setStatusMessage('Google 시트에 저장된 경기 기록이 없습니다.');
      } else {
        if (onMatchesLoaded) {
          onMatchesLoaded(loaded);
        }
        setStatusMessage(`Google 시트에서 ${loaded.length}건의 경기 기록을 불러왔습니다.`);
      }
    } catch (err: any) {
      console.error('Sheets load error:', err);
      const msg = err?.message || '';
      if (msg.includes('401') || msg.includes('UNAUTHENTICATED') || msg.includes('invalid') || msg.includes('token')) {
        setErrorMessage('Google 로그인 인증이 만료되었습니다. 다시 로그인해 주세요.');
      } else {
        setErrorMessage(msg || 'Google 시트에서 데이터 로드 실패');
      }
    } finally {
      setIsLoadingFromSheet(false);
    }
  };

  if (compact) {
    return (
      <div className="p-3 bg-[#0E2117] border border-[#234934] rounded-xl space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#2EA065]">
            <span className="material-symbols-outlined text-base">table_chart</span>
            <span>Google 시트 DB</span>
          </div>
          {user && (
            <span className="w-2 h-2 rounded-full bg-[#FFDE00] animate-pulse" title="연결됨" />
          )}
        </div>

        {!user ? (
          <div className="space-y-1.5">
            <button
              onClick={handleLogin}
              disabled={isLoggingIn}
              className="w-full py-2 px-3 bg-[#FFFFFF] text-[#142E20] rounded-lg font-bold text-xs flex items-center justify-center gap-2 hover:bg-[#F6F8F5] transition-all cursor-pointer shadow-sm active:scale-95"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
              </svg>
              {isLoggingIn ? '연결 중...' : 'Google 계정 로그인'}
            </button>

            {statusMessage && (
              <p className="text-[10px] text-[#2EA065] font-semibold">{statusMessage}</p>
            )}
            {errorMessage && (
              <p className="text-[10px] text-[#E54848] font-semibold break-words bg-[#E54848]/10 p-1.5 rounded border border-[#E54848]/20">{errorMessage}</p>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            <div className="text-[11px] text-[#A2BDB0] truncate">
              {user.email}
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={handleSyncToSheet}
                disabled={isSyncing}
                className="py-1.5 px-2 bg-[#2EA065] text-[#FFFFFF] rounded text-[11px] font-bold hover:bg-[#258754] transition-all flex items-center justify-center gap-1 cursor-pointer"
              >
                <span className="material-symbols-outlined text-xs">sync</span>
                {isSyncing ? '저장중...' : '시트 저장'}
              </button>

              {sheetInfo ? (
                <a
                  href={sheetInfo.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-1.5 px-2 bg-[#1C3B29] text-[#A2BDB0] hover:text-[#FFFFFF] border border-[#234934] rounded text-[11px] font-bold transition-all flex items-center justify-center gap-1 text-center"
                >
                  <span className="material-symbols-outlined text-xs">open_in_new</span>
                  시트 열기
                </a>
              ) : (
                <button
                  onClick={handleLogout}
                  className="py-1.5 px-2 bg-[#1C3B29] text-[#A2BDB0] rounded text-[11px] font-bold hover:text-[#E54848] transition-all"
                >
                  로그아웃
                </button>
              )}
            </div>

            {statusMessage && (
              <p className="text-[10px] text-[#2EA065] font-semibold truncate">{statusMessage}</p>
            )}
            {errorMessage && (
              <p className="text-[10px] text-[#E54848] font-semibold truncate">{errorMessage}</p>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="bg-[#FFFFFF] border border-[#E1E8E3] rounded-2xl p-6 shadow-sm">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-[#E1E8E3] pb-4 mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#2EA065]/10 border border-[#2EA065]/30 flex items-center justify-center text-[#2EA065]">
            <span className="material-symbols-outlined text-2xl">table_chart</span>
          </div>
          <div>
            <h3 className="font-bold text-lg text-[#142E20] flex items-center gap-2">
              Google 시트 연동 데이터베이스
              {user && (
                <span className="px-2 py-0.5 rounded-full bg-[#2EA065]/10 text-[#2EA065] text-xs font-semibold border border-[#2EA065]/30">
                  연결됨
                </span>
              )}
            </h3>
            <p className="text-xs text-[#526B5C]">
              경기 스코어 및 PMI 저널을 나의 구글 스프레드시트에 실시간 연동/보관합니다.
            </p>
          </div>
        </div>

        {!user ? (
          <button
            onClick={handleLogin}
            disabled={isLoggingIn}
            className="px-5 py-2.5 bg-[#FFFFFF] border border-[#E1E8E3] hover:border-[#2EA065] text-[#142E20] font-bold text-xs rounded-xl flex items-center gap-2.5 shadow-sm transition-all cursor-pointer active:scale-95"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
            </svg>
            {isLoggingIn ? 'Google 계정 연결 중...' : 'Google로 로그인하여 시트 연동'}
          </button>
        ) : (
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-xs font-bold text-[#142E20]">{user.displayName || user.email}</p>
              <p className="text-[11px] text-[#526B5C] font-mono">{user.email}</p>
            </div>
            <button
              onClick={handleLogout}
              className="p-2 text-[#526B5C] hover:text-[#E54848] rounded-lg transition-colors cursor-pointer"
              title="로그아웃"
            >
              <span className="material-symbols-outlined text-xl">logout</span>
            </button>
          </div>
        )}
      </div>

      {user && (
        <div className="space-y-4">
          <div className="p-3.5 bg-[#F6F8F5] border border-[#E1E8E3] rounded-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 text-xs">
            <div className="flex flex-col gap-1 text-[#142E20]">
              <div className="flex items-center gap-2 font-bold">
                <span className="material-symbols-outlined text-[#2EA065]">task_alt</span>
                <span>연결된 시트 ID: <span className="font-mono text-[#2EA065]">{sheetInfo?.id || '불러오는 중...'}</span></span>
              </div>
              {sheetInfo && (
                <a
                  href={sheetInfo.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[#2EA065] hover:underline text-[11px] font-semibold"
                >
                  {sheetInfo.url}
                  <span className="material-symbols-outlined text-xs">open_in_new</span>
                </a>
              )}
            </div>

            <button
              onClick={() => {
                setIsEditingUrl(!isEditingUrl);
                if (sheetInfo?.url) setCustomUrlInput(sheetInfo.url);
              }}
              className="px-3 py-1.5 bg-[#FFFFFF] border border-[#E1E8E3] hover:border-[#2EA065] text-[#142E20] font-bold text-[11px] rounded-lg transition-all shrink-0 cursor-pointer"
            >
              {isEditingUrl ? '닫기' : '다른 시트 URL 연결'}
            </button>
          </div>

          {isEditingUrl && (
            <div className="p-3.5 bg-[#FFFFFF] border border-[#2EA065]/40 rounded-xl space-y-2.5 text-xs shadow-xs">
              <label className="block font-bold text-[#142E20]">
                연결할 Google 시트 URL 또는 ID 입력:
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customUrlInput}
                  onChange={(e) => setCustomUrlInput(e.target.value)}
                  placeholder="https://docs.google.com/spreadsheets/d/시트ID/edit"
                  className="flex-1 px-3 py-2 bg-[#F6F8F5] border border-[#E1E8E3] rounded-lg text-xs focus:outline-none focus:border-[#2EA065] text-[#142E20]"
                />
                <button
                  onClick={handleConnectCustomUrl}
                  disabled={isSavingCustomUrl || !customUrlInput.trim()}
                  className="px-4 py-2 bg-[#2EA065] text-white font-bold rounded-lg hover:bg-[#258754] disabled:opacity-50 transition-all cursor-pointer shrink-0"
                >
                  {isSavingCustomUrl ? '연결 중...' : '시트 연결'}
                </button>
              </div>
              <p className="text-[11px] text-[#526B5C]">
                * 연결할 시트에 '경기 기록' 및 'PMI 복기 저널' 탭이 없으면 자동으로 생성됩니다.
              </p>
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              onClick={handleSyncToSheet}
              disabled={isSyncing}
              className="px-5 py-2.5 bg-[#2EA065] text-[#FFFFFF] font-bold text-xs rounded-xl hover:bg-[#258754] transition-all flex items-center gap-2 shadow-sm cursor-pointer active:scale-95"
            >
              <span className="material-symbols-outlined text-base">sync</span>
              {isSyncing ? 'Google 시트에 동기화 중...' : '현재 기록 Google 시트에 동기화'}
            </button>

            <button
              onClick={handleLoadFromSheet}
              disabled={isLoadingFromSheet}
              className="px-5 py-2.5 bg-[#FFFFFF] border border-[#E1E8E3] hover:border-[#2EA065] text-[#142E20] font-bold text-xs rounded-xl transition-all flex items-center gap-2 shadow-sm cursor-pointer active:scale-95"
            >
              <span className="material-symbols-outlined text-base">download</span>
              {isLoadingFromSheet ? '시트에서 불러오는 중...' : 'Google 시트에서 경기 기록 가져오기'}
            </button>
          </div>
        </div>
      )}

      {statusMessage && (
        <div className="mt-3 p-3 bg-[#2EA065]/10 border border-[#2EA065]/30 text-[#2EA065] rounded-xl text-xs font-bold flex items-center gap-2">
          <span className="material-symbols-outlined text-base">check_circle</span>
          {statusMessage}
        </div>
      )}

      {errorMessage && (
        <div className="mt-3 p-3 bg-[#E54848]/10 border border-[#E54848]/30 text-[#E54848] rounded-xl text-xs font-bold flex items-center gap-2">
          <span className="material-symbols-outlined text-base">error</span>
          {errorMessage}
        </div>
      )}
    </div>
  );
};
