import React, { useState, useEffect } from 'react';
import { MatchSetupData, SetScore, PointType, PointHistoryItem, Match } from '../types';

interface LiveLoggerViewProps {
  setupData: MatchSetupData;
  onAbortMatch: () => void;
  onFinishMatch: (completedMatch: Match) => void;
  onGoToManualSetScore: () => void;
}

type EntryMode = 'post_match' | 'live';
type ScorePoint = '0' | '15' | '30' | '40' | 'AD';

export const LiveLoggerView: React.FC<LiveLoggerViewProps> = ({
  setupData,
  onAbortMatch,
  onFinishMatch,
  onGoToManualSetScore
}) => {
  // Mode selection: default to post_match (운동 후 최종 결과 입력)
  const [mode, setMode] = useState<EntryMode>('post_match');

  // --- Post Match State ---
  // Sets: Set 1 (default 6-4, 1-set match as standard for club players)
  const [set1, setSet1] = useState<SetScore>({ me: 6, opp: 4 });
  const [hasSet2, setHasSet2] = useState<boolean>(false);
  const [set2, setSet2] = useState<SetScore>({ me: 6, opp: 3 });
  const [hasSet3, setHasSet3] = useState<boolean>(false);
  const [set3, setSet3] = useState<SetScore>({ me: 6, opp: 2 });
  const [matchDuration, setMatchDuration] = useState<string>('45분');

  // Match stats (위너, 에이스, 에러)
  const [stats, setStats] = useState({
    aces: 2,
    winners: 5,
    unforcedErrors: 3,
    forcedErrors: 2
  });

  // --- Live Logger State ---
  const [secondsElapsed, setSecondsElapsed] = useState(840);
  const [completedSets, setCompletedSets] = useState<SetScore[]>([]);
  const [currentSetGames, setCurrentSetGames] = useState<SetScore>({ me: 0, opp: 0 });
  const [meGameScore, setMeGameScore] = useState<ScorePoint>('15');
  const [oppGameScore, setOppGameScore] = useState<ScorePoint>('30');
  const [server, setServer] = useState<'me' | 'opp'>('me');
  const [pointHistory, setPointHistory] = useState<PointHistoryItem[]>([]);
  const [flashAnimation, setFlashAnimation] = useState<'winner' | 'error' | null>(null);

  // Timer interval for live mode
  useEffect(() => {
    let timer: any;
    if (mode === 'live') {
      timer = setInterval(() => {
        setSecondsElapsed((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [mode]);

  const formatTimer = (totalSeconds: number) => {
    const hours = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    return hours > 0 ? `${hours}시간 ${mins.toString().padStart(2, '0')}분` : `${mins}분`;
  };

  const myDisplayName = setupData.format === 'doubles' && setupData.partnerName
    ? `${setupData.myName} & ${setupData.partnerName}`
    : setupData.myName;

  const oppDisplayName = setupData.format === 'doubles' && setupData.opp2Name
    ? `${setupData.opp1Name} & ${setupData.opp2Name}`
    : setupData.opp1Name;

  // Finalize Match from Post-Match Result Entry
  const handleSavePostMatch = () => {
    const activeSets: SetScore[] = [set1];
    if (hasSet2) activeSets.push(set2);
    if (hasSet2 && hasSet3) activeSets.push(set3);

    const meSetsWon = activeSets.filter((s) => s.me > s.opp).length;
    const oppSetsWon = activeSets.filter((s) => s.opp > s.me).length;
    const result = meSetsWon >= oppSetsWon ? '승리' : '패배';

    const scoreString = activeSets.map((s) => `${s.me}-${s.opp}`).join(', ');

    const formattedMatchDate = setupData.matchDate
      ? new Date(setupData.matchDate + 'T00:00:00').toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' })
      : new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' });

    const newMatch: Match = {
      id: `match-${Date.now()}`,
      date: formattedMatchDate,
      time: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }),
      format: setupData.format,
      myTeam: [setupData.myName, setupData.partnerName].filter(Boolean),
      opponents: [setupData.opp1Name, setupData.opp2Name].filter(Boolean),
      surface: setupData.surface,
      result,
      scoreString: scoreString || '6-4',
      sets: activeSets,
      stats,
      loggedBy: setupData.myName,
      pmiJournal: {
        plus: '',
        minus: '',
        improve: '',
        duration: matchDuration,
        date: formattedMatchDate,
        matchTitle: `VS ${oppDisplayName} • ${setupData.surface}`
      }
    };

    onFinishMatch(newMatch);
  };

  // Trigger flash effect for live mode
  const triggerFlash = (type: 'winner' | 'error') => {
    setFlashAnimation(type);
    setTimeout(() => setFlashAnimation(null), 500);
  };

  // Tennis Scoring Engine for Live Mode
  const awardPoint = (pointWinner: 'me' | 'opp', pointType: PointType) => {
    const historyItem: PointHistoryItem = {
      id: Date.now().toString(),
      type: pointType,
      scoredBy: pointWinner,
      mePointsBefore: meGameScore,
      oppPointsBefore: oppGameScore,
      setIndex: completedSets.length,
      meGamesBefore: currentSetGames.me,
      oppGamesBefore: currentSetGames.opp
    };
    setPointHistory((prev) => [...prev, historyItem]);

    if (pointType === 'ace') setStats((s) => ({ ...s, aces: s.aces + 1 }));
    if (pointType === 'winner') setStats((s) => ({ ...s, winners: s.winners + 1 }));
    if (pointType === 'ufe') setStats((s) => ({ ...s, unforcedErrors: s.unforcedErrors + 1 }));
    if (pointType === 'forcedError') setStats((s) => ({ ...s, forcedErrors: s.forcedErrors + 1 }));

    if (pointWinner === 'me') triggerFlash('winner');
    else triggerFlash('error');

    let newMeScore = meGameScore;
    let newOppScore = oppGameScore;

    if (pointWinner === 'me') {
      if (meGameScore === '0') newMeScore = '15';
      else if (meGameScore === '15') newMeScore = '30';
      else if (meGameScore === '30') newMeScore = '40';
      else if (meGameScore === '40') {
        if (oppGameScore === '40') newMeScore = 'AD';
        else if (oppGameScore === 'AD') newOppScore = '40';
        else winGame('me');
      } else if (meGameScore === 'AD') {
        winGame('me');
      }
    } else {
      if (oppGameScore === '0') newOppScore = '15';
      else if (oppGameScore === '15') newOppScore = '30';
      else if (oppGameScore === '30') newOppScore = '40';
      else if (oppGameScore === '40') {
        if (meGameScore === '40') newOppScore = 'AD';
        else if (meGameScore === 'AD') newMeScore = '40';
        else winGame('opp');
      } else if (oppGameScore === 'AD') {
        winGame('opp');
      }
    }

    if (newMeScore !== meGameScore) setMeGameScore(newMeScore);
    if (newOppScore !== oppGameScore) setOppGameScore(newOppScore);
  };

  const winGame = (winner: 'me' | 'opp') => {
    setMeGameScore('0');
    setOppGameScore('0');
    setServer((prev) => (prev === 'me' ? 'opp' : 'me'));

    const newMeGames = winner === 'me' ? currentSetGames.me + 1 : currentSetGames.me;
    const newOppGames = winner === 'opp' ? currentSetGames.opp + 1 : currentSetGames.opp;

    if (
      (newMeGames >= 6 && newMeGames - newOppGames >= 2) ||
      newMeGames === 7
    ) {
      winSet({ me: newMeGames, opp: newOppGames }, 'me');
    } else if (
      (newOppGames >= 6 && newOppGames - newMeGames >= 2) ||
      newOppGames === 7
    ) {
      winSet({ me: newMeGames, opp: newOppGames }, 'opp');
    } else {
      setCurrentSetGames({ me: newMeGames, opp: newOppGames });
    }
  };

  const winSet = (setScore: SetScore, setWinner: 'me' | 'opp') => {
    const updatedSets = [...completedSets, setScore];
    setCompletedSets(updatedSets);
    setCurrentSetGames({ me: 0, opp: 0 });

    const meSetsWon = updatedSets.filter((s) => s.me > s.opp).length;
    const oppSetsWon = updatedSets.filter((s) => s.opp > s.me).length;

    if (meSetsWon === 2 || oppSetsWon === 2) {
      completeAndReflectLive(updatedSets);
    }
  };

  const handleUndo = () => {
    if (pointHistory.length === 0) return;
    const last = pointHistory[pointHistory.length - 1];
    setPointHistory((prev) => prev.slice(0, -1));

    setMeGameScore(last.mePointsBefore as ScorePoint);
    setOppGameScore(last.oppPointsBefore as ScorePoint);
    setCurrentSetGames({ me: last.meGamesBefore, opp: last.oppGamesBefore });
  };

  const completeAndReflectLive = (setsToUse = completedSets) => {
    let finalSets = [...setsToUse];
    if (currentSetGames.me > 0 || currentSetGames.opp > 0 || finalSets.length === 0) {
      finalSets.push(currentSetGames);
    }

    const meSetsWon = finalSets.filter((s) => s.me > s.opp).length;
    const oppSetsWon = finalSets.filter((s) => s.opp > s.me).length;
    const result = meSetsWon >= oppSetsWon ? '승리' : '패배';

    const scoreString = finalSets.map((s) => `${s.me}-${s.opp}`).join(', ');

    const formattedMatchDate = setupData.matchDate
      ? new Date(setupData.matchDate + 'T00:00:00').toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' })
      : new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' });

    const newMatch: Match = {
      id: `match-${Date.now()}`,
      date: formattedMatchDate,
      time: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }),
      format: setupData.format,
      myTeam: [setupData.myName, setupData.partnerName].filter(Boolean),
      opponents: [setupData.opp1Name, setupData.opp2Name].filter(Boolean),
      surface: setupData.surface,
      result,
      scoreString: scoreString || '6-4, 7-5',
      sets: finalSets,
      stats,
      loggedBy: setupData.myName,
      pmiJournal: {
        plus: '',
        minus: '',
        improve: '',
        duration: formatTimer(secondsElapsed),
        date: formattedMatchDate,
        matchTitle: `VS ${oppDisplayName} • ${setupData.surface}`
      }
    };

    onFinishMatch(newMatch);
  };

  // Helper renderer for game scores 0~6 (+7) selection grid
  const renderGameSelector = (
    label: string,
    currentGames: number,
    onSelectGames: (g: number) => void
  ) => {
    return (
      <div className="space-y-2">
        <div className="flex justify-between items-center text-xs font-bold text-[#526B5C]">
          <span>{label}</span>
          <span className="text-[#2EA065] font-mono text-sm">{currentGames} 게임</span>
        </div>
        <div className="grid grid-cols-8 gap-1.5 sm:gap-2">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((num) => (
            <button
              key={`${label}-${num}`}
              type="button"
              onClick={() => onSelectGames(num)}
              className={`py-2 sm:py-2.5 rounded-lg font-mono font-bold text-xs sm:text-sm transition-all border cursor-pointer ${
                currentGames === num
                  ? 'bg-[#2EA065] text-[#FFFFFF] border-[#2EA065] shadow-sm scale-105'
                  : 'bg-[#FFFFFF] text-[#142E20] border-[#E1E8E3] hover:border-[#2EA065] hover:bg-[#F6F8F5]'
              }`}
            >
              {num}
            </button>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen w-full flex flex-col bg-[#F6F8F5] text-[#142E20] overflow-y-auto">
      {/* Header */}
      <header className="flex items-center justify-between px-6 sm:px-8 py-4 border-b border-[#E1E8E3] bg-[#FFFFFF] shrink-0 sticky top-0 z-20 shadow-sm">
        <button
          onClick={onAbortMatch}
          className="flex items-center gap-2 text-[#526B5C] hover:text-[#E54848] transition-colors text-xs font-bold tracking-wider cursor-pointer"
        >
          <span className="material-symbols-outlined text-[18px]">arrow_back</span>
          경기 취소
        </button>

        {/* Mode Switch Tabs */}
        <div className="flex p-1 bg-[#F6F8F5] border border-[#E1E8E3] rounded-lg">
          <button
            onClick={() => setMode('post_match')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              mode === 'post_match'
                ? 'bg-[#2EA065] text-[#FFFFFF] shadow-sm'
                : 'text-[#526B5C] hover:text-[#142E20]'
            }`}
          >
            <span className="material-symbols-outlined text-sm">assignment_turned_in</span>
            운동 후 결과 입력
          </button>
          <button
            onClick={() => setMode('live')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              mode === 'live'
                ? 'bg-[#2EA065] text-[#FFFFFF] shadow-sm'
                : 'text-[#526B5C] hover:text-[#142E20]'
            }`}
          >
            <span className="material-symbols-outlined text-sm">timer</span>
            실시간 포인트 기록
          </button>
        </div>

        {mode === 'post_match' ? (
          <button
            onClick={handleSavePostMatch}
            className="h-10 px-5 bg-[#2EA065] text-[#FFFFFF] rounded-lg text-xs font-bold tracking-wider transition-all hover:bg-[#258754] flex items-center justify-center gap-1.5 shadow-sm active:scale-95 cursor-pointer"
          >
            경기 저장 및 PMI 작성
            <span className="material-symbols-outlined text-sm">arrow_forward</span>
          </button>
        ) : (
          <button
            onClick={() => completeAndReflectLive()}
            className="h-10 px-5 bg-[#2EA065] text-[#FFFFFF] rounded-lg text-xs font-bold tracking-wider transition-all hover:bg-[#258754] flex items-center justify-center gap-1.5 shadow-sm active:scale-95 cursor-pointer"
          >
            경기 종료 및 PMI 작성
            <span className="material-symbols-outlined text-sm">arrow_forward</span>
          </button>
        )}
      </header>

      {/* Mode 1: Post-Match Result Entry (운동 후 최종 결과 입력 - Default) */}
      {mode === 'post_match' && (
        <main className="flex-1 max-w-4xl w-full mx-auto p-6 sm:p-8 space-y-8 my-4">
          {/* Top Info Banner */}
          <div className="bg-[#FFFFFF] border border-[#E1E8E3] rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <span className="px-2.5 py-1 rounded-md bg-[#2EA065]/10 text-[#2EA065] text-xs font-bold border border-[#2EA065]/30 inline-block mb-2">
                사후 경기 결과 기록
              </span>
              <h2 className="font-heading font-bold text-2xl text-[#142E20]">
                {myDisplayName} <span className="text-[#2EA065] font-normal text-lg">VS</span> {oppDisplayName}
              </h2>
              <p className="text-xs text-[#526B5C] mt-1">
                {setupData.format === 'doubles' ? '복식 경기' : '단식 경기'} • {setupData.surface}
              </p>
            </div>

            {/* Total Winner Badge */}
            <div className="bg-[#F6F8F5] p-4 rounded-xl border border-[#E1E8E3] text-right min-w-[160px]">
              <p className="text-[11px] font-bold text-[#526B5C] uppercase tracking-wider mb-0.5">경기 최종 스코어</p>
              <p className="font-heading font-bold text-2xl text-[#2EA065]">
                {set1.me > set1.opp ? 1 : 0}
                {hasSet2 ? ` + ${set2.me > set2.opp ? 1 : 0}` : ''}
                {hasSet2 && hasSet3 ? ` + ${set3.me > set3.opp ? 1 : 0}` : ''} :{' '}
                {set1.opp > set1.me ? 1 : 0}
                {hasSet2 ? ` + ${set2.opp > set2.me ? 1 : 0}` : ''}
                {hasSet2 && hasSet3 ? ` + ${set3.opp > set3.me ? 1 : 0}` : ''}
              </p>
              <p className="text-xs font-bold text-[#142E20] mt-1">
                {set1.me}-{set1.opp}
                {hasSet2 ? `, ${set2.me}-${set2.opp}` : ''}
                {hasSet2 && hasSet3 ? `, ${set3.me}-${set3.opp}` : ''}
              </p>
            </div>
          </div>

          {/* Section 1: 게임 득실 (0~6 게임) 선택 */}
          <div className="bg-[#FFFFFF] border border-[#E1E8E3] rounded-2xl p-6 sm:p-8 shadow-sm space-y-8">
            <div className="border-b border-[#E1E8E3] pb-4 flex flex-col sm:flex-row justify-between sm:items-center gap-2">
              <div>
                <h3 className="font-heading font-bold text-xl text-[#142E20] flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-[#2EA065]"></span>
                  게임 득실 선택 (0 ~ 6 게임)
                </h3>
                <p className="text-xs text-[#526B5C] mt-1">
                  동호인 기본 1세트 매치가 적용되어 있습니다. 본인 팀과 상대 팀이 획득한 게임 수(0~6)를 눌러 선택하세요.
                </p>
              </div>
              <span className="px-3 py-1 bg-[#2EA065]/10 border border-[#2EA065]/30 text-[#2EA065] text-xs font-bold rounded-lg shrink-0 w-fit">
                동호인 기본: 1세트 매치
              </span>
            </div>

            {/* Set 1 */}
            <div className="p-5 bg-[#F6F8F5] border border-[#E1E8E3] rounded-xl space-y-5">
              <div className="flex justify-between items-center font-bold text-sm text-[#142E20]">
                <div className="flex items-center gap-2">
                  <span>제 1 세트</span>
                  <span className="text-[11px] font-normal text-[#526B5C] bg-[#FFFFFF] px-2 py-0.5 rounded border border-[#E1E8E3]">동호인 기본 매치</span>
                </div>
                <span className="px-3 py-1 bg-[#FFFFFF] border border-[#E1E8E3] rounded-lg text-xs font-mono text-[#2EA065]">
                  {set1.me} : {set1.opp} ({set1.me > set1.opp ? '1세트 승' : set1.me < set1.opp ? '1세트 패' : '동점'})
                </span>
              </div>
              {renderGameSelector(`나의 팀 (${setupData.myName}) 획득 게임`, set1.me, (g) =>
                setSet1((prev) => ({ ...prev, me: g }))
              )}
              {renderGameSelector(`상대 팀 (${setupData.opp1Name}) 획득 게임`, set1.opp, (g) =>
                setSet1((prev) => ({ ...prev, opp: g }))
              )}
            </div>

            {/* Set 2 Toggle Button */}
            {!hasSet2 && (
              <div>
                <button
                  type="button"
                  onClick={() => setHasSet2(true)}
                  className="py-2.5 px-4 bg-[#F6F8F5] border border-[#E1E8E3] hover:border-[#2EA065] text-[#142E20] rounded-xl font-bold text-xs flex items-center gap-2 transition-all cursor-pointer"
                >
                  <span className="material-symbols-outlined text-lg text-[#2EA065]">add_circle</span>
                  제 2 세트 경기 결과 추가하기
                </button>
              </div>
            )}

            {/* Set 2 (Conditional) */}
            {hasSet2 && (
              <div className="p-5 bg-[#F6F8F5] border border-[#E1E8E3] rounded-xl space-y-5 animate-fadeIn relative">
                <div className="flex justify-between items-center font-bold text-sm text-[#142E20]">
                  <span>제 2 세트</span>
                  <div className="flex items-center gap-3">
                    <span className="px-3 py-1 bg-[#FFFFFF] border border-[#E1E8E3] rounded-lg text-xs font-mono text-[#2EA065]">
                      {set2.me} : {set2.opp} ({set2.me > set2.opp ? '2세트 승' : set2.me < set2.opp ? '2세트 패' : '동점'})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setHasSet2(false);
                        setHasSet3(false);
                      }}
                      className="text-xs text-[#E54848] hover:underline font-normal cursor-pointer"
                    >
                      2세트 삭제
                    </button>
                  </div>
                </div>
                {renderGameSelector(`나의 팀 (${setupData.myName}) 획득 게임`, set2.me, (g) =>
                  setSet2((prev) => ({ ...prev, me: g }))
                )}
                {renderGameSelector(`상대 팀 (${setupData.opp1Name}) 획득 게임`, set2.opp, (g) =>
                  setSet2((prev) => ({ ...prev, opp: g }))
                )}
              </div>
            )}

            {/* Set 3 Toggle Button (Only if Set 2 is enabled) */}
            {hasSet2 && (
              <div>
                <button
                  type="button"
                  onClick={() => setHasSet3(!hasSet3)}
                  className="py-2.5 px-4 bg-[#F6F8F5] border border-[#E1E8E3] hover:border-[#2EA065] text-[#142E20] rounded-xl font-bold text-xs flex items-center gap-2 transition-all cursor-pointer"
                >
                  <span className="material-symbols-outlined text-lg text-[#2EA065]">
                    {hasSet3 ? 'check_box' : 'check_box_outline_blank'}
                  </span>
                  제 3 세트 (파이널) 경기 결과 추가하기
                </button>
              </div>
            )}

            {/* Set 3 (Conditional) */}
            {hasSet2 && hasSet3 && (
              <div className="p-5 bg-[#F6F8F5] border border-[#E1E8E3] rounded-xl space-y-5 animate-fadeIn">
                <div className="flex justify-between items-center font-bold text-sm text-[#142E20]">
                  <span>제 3 세트</span>
                  <span className="px-3 py-1 bg-[#FFFFFF] border border-[#E1E8E3] rounded-lg text-xs font-mono text-[#2EA065]">
                    {set3.me} : {set3.opp} ({set3.me > set3.opp ? '3세트 승' : set3.me < set3.opp ? '3세트 패' : '동점'})
                  </span>
                </div>
                {renderGameSelector(`나의 팀 (${setupData.myName}) 획득 게임`, set3.me, (g) =>
                  setSet3((prev) => ({ ...prev, me: g }))
                )}
                {renderGameSelector(`상대 팀 (${setupData.opp1Name}) 획득 게임`, set3.opp, (g) =>
                  setSet3((prev) => ({ ...prev, opp: g }))
                )}
              </div>
            )}
          </div>

          {/* Section 2: 경기 통계 및 운동 시간 (선택 사항) */}
          <div className="bg-[#FFFFFF] border border-[#E1E8E3] rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
            <div className="border-b border-[#E1E8E3] pb-4">
              <h3 className="font-heading font-bold text-xl text-[#142E20] flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[#FFDE00]"></span>
                경기 스탯 및 소요 시간 기록 (선택)
              </h3>
              <p className="text-xs text-[#526B5C] mt-1">
                운동 후 기억나는 위너, 에이스, 에러 수치를 입력하면 분석 통계에 반영됩니다.
              </p>
            </div>

            {/* 4 Stats Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {/* Winners */}
              <div className="p-4 bg-[#F6F8F5] border border-[#E1E8E3] rounded-xl text-center space-y-2">
                <span className="text-xs font-bold text-[#2EA065] block">🏆 위너 (Winner)</span>
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setStats((s) => ({ ...s, winners: Math.max(0, s.winners - 1) }))}
                    className="w-8 h-8 rounded-lg bg-[#FFFFFF] border border-[#E1E8E3] font-bold text-sm hover:bg-[#E1E8E3] transition-all cursor-pointer"
                  >
                    -
                  </button>
                  <span className="font-mono font-bold text-xl text-[#142E20]">{stats.winners}</span>
                  <button
                    type="button"
                    onClick={() => setStats((s) => ({ ...s, winners: s.winners + 1 }))}
                    className="w-8 h-8 rounded-lg bg-[#FFFFFF] border border-[#E1E8E3] font-bold text-sm hover:bg-[#E1E8E3] transition-all cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Aces */}
              <div className="p-4 bg-[#F6F8F5] border border-[#E1E8E3] rounded-xl text-center space-y-2">
                <span className="text-xs font-bold text-[#2EA065] block">⚡ 에이스 (Ace)</span>
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setStats((s) => ({ ...s, aces: Math.max(0, s.aces - 1) }))}
                    className="w-8 h-8 rounded-lg bg-[#FFFFFF] border border-[#E1E8E3] font-bold text-sm hover:bg-[#E1E8E3] transition-all cursor-pointer"
                  >
                    -
                  </button>
                  <span className="font-mono font-bold text-xl text-[#142E20]">{stats.aces}</span>
                  <button
                    type="button"
                    onClick={() => setStats((s) => ({ ...s, aces: s.aces + 1 }))}
                    className="w-8 h-8 rounded-lg bg-[#FFFFFF] border border-[#E1E8E3] font-bold text-sm hover:bg-[#E1E8E3] transition-all cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Unforced Errors */}
              <div className="p-4 bg-[#F6F8F5] border border-[#E1E8E3] rounded-xl text-center space-y-2">
                <span className="text-xs font-bold text-[#E54848] block">❌ 언포스드 에러</span>
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setStats((s) => ({ ...s, unforcedErrors: Math.max(0, s.unforcedErrors - 1) }))}
                    className="w-8 h-8 rounded-lg bg-[#FFFFFF] border border-[#E1E8E3] font-bold text-sm hover:bg-[#E1E8E3] transition-all cursor-pointer"
                  >
                    -
                  </button>
                  <span className="font-mono font-bold text-xl text-[#142E20]">{stats.unforcedErrors}</span>
                  <button
                    type="button"
                    onClick={() => setStats((s) => ({ ...s, unforcedErrors: s.unforcedErrors + 1 }))}
                    className="w-8 h-8 rounded-lg bg-[#FFFFFF] border border-[#E1E8E3] font-bold text-sm hover:bg-[#E1E8E3] transition-all cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Forced Errors */}
              <div className="p-4 bg-[#F6F8F5] border border-[#E1E8E3] rounded-xl text-center space-y-2">
                <span className="text-xs font-bold text-[#E54848] block">⚠️ 포스드 에러</span>
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setStats((s) => ({ ...s, forcedErrors: Math.max(0, s.forcedErrors - 1) }))}
                    className="w-8 h-8 rounded-lg bg-[#FFFFFF] border border-[#E1E8E3] font-bold text-sm hover:bg-[#E1E8E3] transition-all cursor-pointer"
                  >
                    -
                  </button>
                  <span className="font-mono font-bold text-xl text-[#142E20]">{stats.forcedErrors}</span>
                  <button
                    type="button"
                    onClick={() => setStats((s) => ({ ...s, forcedErrors: s.forcedErrors + 1 }))}
                    className="w-8 h-8 rounded-lg bg-[#FFFFFF] border border-[#E1E8E3] font-bold text-sm hover:bg-[#E1E8E3] transition-all cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            {/* Duration Presets */}
            <div className="pt-2">
              <label className="block text-xs font-bold text-[#526B5C] mb-2">총 운동 (경기) 소요 시간</label>
              <div className="flex flex-wrap gap-2">
                {['30분', '45분', '1시간', '1시간 15분', '1시간 30분', '2시간'].map((dur) => (
                  <button
                    key={dur}
                    type="button"
                    onClick={() => setMatchDuration(dur)}
                    className={`py-2 px-3 rounded-lg text-xs font-bold border cursor-pointer transition-all ${
                      matchDuration === dur
                        ? 'bg-[#142E20] text-[#FFFFFF] border-[#142E20]'
                        : 'bg-[#FFFFFF] text-[#526B5C] border-[#E1E8E3] hover:border-[#142E20]'
                    }`}
                  >
                    {dur}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Big Action Submit Button */}
          <div className="pt-4">
            <button
              onClick={handleSavePostMatch}
              className="w-full h-16 bg-[#2EA065] text-[#FFFFFF] rounded-2xl font-heading font-bold text-lg tracking-wider hover:bg-[#258754] transition-all flex items-center justify-center gap-2 shadow-lg active:scale-98 cursor-pointer"
            >
              경기 결과 저장 및 PMI 일지 작성하기
              <span className="material-symbols-outlined text-2xl">arrow_forward</span>
            </button>
          </div>
        </main>
      )}

      {/* Mode 2: Live Point Logger (실시간 포인트 기록 - Secondary Mode) */}
      {mode === 'live' && (
        <main className="flex-1 flex flex-col md:flex-row w-full h-full overflow-hidden">
          {/* Left 40%: Scoreboard */}
          <section className="w-full md:w-[40%] bg-[#FFFFFF] border-r border-[#E1E8E3] flex flex-col relative h-full shrink-0">
            <div className="px-6 sm:px-8 py-3.5 border-b border-[#E1E8E3] bg-[#F6F8F5] flex justify-between items-center text-xs font-bold text-[#526B5C] tracking-wider">
              <span>제 {completedSets.length + 1} 세트 진행 중</span>
              <span className="text-[#2EA065]">1세트 매치 (동호인 기본) • {setupData.surface}</span>
            </div>

            <div className="flex-1 flex flex-col justify-center px-6 sm:px-12 xl:px-16 gap-8 relative overflow-y-auto py-6">
              <div className="flex items-center justify-between">
                <div className="flex flex-col gap-1 w-1/2">
                  <div className="flex items-center gap-2">
                    <h2 className="font-heading font-bold text-2xl sm:text-3xl lg:text-4xl text-[#142E20] truncate">
                      {setupData.myName}
                    </h2>
                    {server === 'me' && (
                      <div
                        className="w-3.5 h-3.5 rounded-full bg-[#FFDE00] shrink-0 border border-[#2EA065] shadow-[0_0_8px_rgba(255,222,0,0.8)]"
                        title="서브권"
                      />
                    )}
                  </div>
                  {setupData.partnerName && (
                    <p className="text-xs text-[#526B5C] font-semibold truncate">& {setupData.partnerName}</p>
                  )}
                  <p className="text-[11px] font-mono text-[#526B5C] tracking-wider mt-1 font-semibold">
                    세트: {completedSets.filter((s) => s.me > s.opp).length} | 게임: {currentSetGames.me}
                  </p>
                </div>

                <div className="font-heading font-bold text-[#2EA065] score-text tabular-nums text-right w-1/2">
                  {meGameScore}
                </div>
              </div>

              <div className="w-full h-px bg-[#E1E8E3]" />

              <div className="flex items-center justify-between">
                <div className="flex flex-col gap-1 w-1/2">
                  <div className="flex items-center gap-2">
                    <h2 className="font-heading font-bold text-2xl sm:text-3xl lg:text-4xl text-[#526B5C] truncate">
                      {setupData.opp1Name}
                    </h2>
                    {server === 'opp' && (
                      <div
                        className="w-3.5 h-3.5 rounded-full bg-[#FFDE00] shrink-0 border border-[#2EA065] shadow-[0_0_8px_rgba(255,222,0,0.8)]"
                        title="서브권"
                      />
                    )}
                  </div>
                  {setupData.opp2Name && (
                    <p className="text-xs text-[#526B5C] font-semibold truncate">& {setupData.opp2Name}</p>
                  )}
                  <p className="text-[11px] font-mono text-[#526B5C] tracking-wider mt-1 font-semibold">
                    세트: {completedSets.filter((s) => s.opp > s.me).length} | 게임: {currentSetGames.opp}
                  </p>
                </div>

                <div className="font-heading font-bold text-[#8EA397] score-text tabular-nums text-right w-1/2">
                  {oppGameScore}
                </div>
              </div>

              {completedSets.length > 0 && (
                <div className="pt-2 border-t border-[#E1E8E3] text-xs text-[#526B5C] flex gap-4 font-mono">
                  <span className="font-bold text-[#2EA065]">완료된 세트:</span>
                  <span>
                    {completedSets.map((s) => `${s.me}-${s.opp}`).join(', ')}
                  </span>
                </div>
              )}
            </div>

            <div className="px-6 sm:px-8 py-4 border-t border-[#E1E8E3] bg-[#F6F8F5] flex justify-between items-center">
              <button
                onClick={handleUndo}
                disabled={pointHistory.length === 0}
                className={`flex items-center gap-1.5 text-xs font-bold tracking-wider transition-colors cursor-pointer ${
                  pointHistory.length > 0 ? 'text-[#2EA065] hover:text-[#258754]' : 'text-[#526B5C]/40 cursor-not-allowed'
                }`}
              >
                <span className="material-symbols-outlined text-[18px]">undo</span>
                직전 실수 취소 (Undo)
              </button>

              <button
                onClick={onGoToManualSetScore}
                className="text-xs font-bold text-[#2EA065] tracking-wider hover:underline cursor-pointer"
              >
                세트 점수 직접 입력 →
              </button>
            </div>
          </section>

          {/* Right 60%: Action Grid */}
          <section
            className={`w-full md:w-[60%] bg-[#F6F8F5] p-6 sm:p-10 lg:p-12 flex flex-col justify-center h-full overflow-y-auto ${
              flashAnimation === 'winner' ? 'animate-flash-winner' : ''
            } ${flashAnimation === 'error' ? 'animate-flash-error' : ''}`}
          >
            <div className="mb-6 flex justify-between items-end max-w-4xl mx-auto w-full">
              <div>
                <p className="text-[#2EA065] text-xs font-bold uppercase tracking-widest mb-0.5">실시간 이벤트 등록</p>
                <h3 className="font-heading font-bold text-2xl text-[#142E20]">포인트 이벤트 기록</h3>
              </div>
              <div className="text-xs font-mono font-bold text-[#142E20] bg-[#FFFFFF] px-3.5 py-1.5 border border-[#E1E8E3] rounded-lg shadow-sm">
                경기 시간: {formatTimer(secondsElapsed)}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 w-full max-w-4xl mx-auto flex-1 max-h-[500px]">
              <button
                onClick={() => awardPoint('me', 'winner')}
                className="action-btn bg-[#FFFFFF] rounded-xl flex flex-col items-center justify-center p-6 gap-3 h-full min-h-[140px] w-full cursor-pointer border border-[#E1E8E3] hover:border-[#2EA065] hover:bg-[#2EA065] hover:text-[#FFFFFF] group transition-all shadow-sm active:scale-98"
              >
                <div className="text-[#2EA065] group-hover:text-[#FFFFFF] transition-colors">
                  <span className="material-symbols-outlined text-[48px]">emoji_events</span>
                </div>
                <span className="font-heading font-bold text-xl tracking-wide">위너 (Winner)</span>
                <span className="text-[11px] text-[#526B5C] group-hover:text-[#FFFFFF]/90 font-semibold">나의 팀 득점 (+위너)</span>
              </button>

              <button
                onClick={() => awardPoint('me', 'ace')}
                className="action-btn bg-[#FFFFFF] rounded-xl flex flex-col items-center justify-center p-6 gap-3 h-full min-h-[140px] w-full cursor-pointer border border-[#E1E8E3] hover:border-[#2EA065] hover:bg-[#2EA065] hover:text-[#FFFFFF] group transition-all shadow-sm active:scale-98"
              >
                <div className="text-[#2EA065] group-hover:text-[#FFFFFF] transition-colors">
                  <span className="material-symbols-outlined text-[48px]">bolt</span>
                </div>
                <span className="font-heading font-bold text-xl tracking-wide">에이스 (Ace)</span>
                <span className="text-[11px] text-[#526B5C] group-hover:text-[#FFFFFF]/90 font-semibold">나의 팀 득점 (+서브 에이스)</span>
              </button>

              <button
                onClick={() => awardPoint('opp', 'ufe')}
                className="action-btn bg-[#FFFFFF] rounded-xl flex flex-col items-center justify-center p-6 gap-3 h-full min-h-[140px] w-full cursor-pointer border border-[#E1E8E3] hover:border-[#E54848] hover:bg-[#E54848] hover:text-[#FFFFFF] group transition-all shadow-sm active:scale-98"
              >
                <div className="text-[#E54848] group-hover:text-[#FFFFFF] transition-colors">
                  <span className="material-symbols-outlined text-[48px]">cancel</span>
                </div>
                <span className="font-heading font-bold text-xl tracking-wide">언포스드 에러 (UFE)</span>
                <span className="text-[11px] text-[#526B5C] group-hover:text-[#FFFFFF]/90 font-semibold">상대 득점 (+자체 범실)</span>
              </button>

              <button
                onClick={() => awardPoint('opp', 'forcedError')}
                className="action-btn bg-[#FFFFFF] rounded-xl flex flex-col items-center justify-center p-6 gap-3 h-full min-h-[140px] w-full cursor-pointer border border-[#E1E8E3] hover:border-[#E54848] hover:bg-[#E54848] hover:text-[#FFFFFF] group transition-all shadow-sm active:scale-98"
              >
                <div className="text-[#E54848] group-hover:text-[#FFFFFF] transition-colors">
                  <span className="material-symbols-outlined text-[48px]">error</span>
                </div>
                <span className="font-heading font-bold text-xl tracking-wide">포스드 에러 (FE)</span>
                <span className="text-[11px] text-[#526B5C] group-hover:text-[#FFFFFF]/90 font-semibold">상대 득점 (+강제 실수)</span>
              </button>
            </div>

            <div className="mt-6 flex justify-between items-center max-w-4xl mx-auto w-full text-xs text-[#526B5C] border-t border-[#E1E8E3] pt-4 font-mono">
              <button
                onClick={() => setServer((prev) => (prev === 'me' ? 'opp' : 'me'))}
                className="flex items-center gap-1.5 hover:text-[#2EA065] font-bold tracking-wider cursor-pointer"
              >
                <span className="material-symbols-outlined text-base">swap_calls</span>
                서브권 전환 ({server === 'me' ? setupData.myName : setupData.opp1Name})
              </button>

              <button
                onClick={() => awardPoint('opp', 'winner')}
                className="hover:text-[#E54848] font-bold tracking-wider cursor-pointer"
              >
                상대 위너 포인트 직접 추가 →
              </button>
            </div>
          </section>
        </main>
      )}
    </div>
  );
};
