import React from 'react';
import { Match, ActiveView } from '../types';
import { GoogleSheetsSyncCard } from './GoogleSheetsSyncCard';

interface DashboardViewProps {
  matches: Match[];
  onStartNewMatch: () => void;
  onSelectMatch: (match: Match) => void;
  onDeleteMatch?: (matchId: string) => void;
  onNavigate: (view: ActiveView) => void;
  onMatchesLoaded?: (loadedMatches: Match[]) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  matches,
  onStartNewMatch,
  onSelectMatch,
  onDeleteMatch,
  onNavigate,
  onMatchesLoaded
}) => {
  // Calculate stats dynamically
  const totalMatches = matches.length;
  const wins = matches.filter(m => m.result === 'Win' || m.result === '승리').length;
  const winRate = totalMatches > 0 ? Math.round((wins / totalMatches) * 100) : 68;
  
  const totalAces = matches.reduce((acc, m) => acc + (m.stats?.aces || 0), 0);
  const totalUFE = matches.reduce((acc, m) => acc + (m.stats?.unforcedErrors || 0), 0);
  const ufeAvg = totalMatches > 0 ? (totalUFE / totalMatches).toFixed(1) : '8.4';

  const getSurfaceIcon = (surface: string) => {
    switch (surface.toLowerCase()) {
      case 'grass court':
      case 'grass':
      case '잔디 코트':
        return 'grass';
      case 'clay court':
      case 'clay':
      case '클레이 코트':
        return 'landscape';
      case 'hard court':
      case 'hard':
      case '하드 코트':
        return 'layers';
      default:
        return 'sports_tennis';
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-y-auto bg-[#F6F8F5] text-[#142E20]">
      {/* Header */}
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-6 sm:p-8 bg-[#FFFFFF] sticky top-0 z-10 border-b border-[#E1E8E3] shadow-sm gap-4">
        <div>
          <div className="text-[#2EA065] text-xs font-bold tracking-widest uppercase mb-1 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#FFDE00]"></span>
            <span>대시보드 / 경기 성과 종합</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold font-heading text-[#142E20] tracking-tight">테니스 분석 대시보드</h2>
          <p className="text-xs text-[#526B5C] mt-1 font-medium">최근 경기 성과 지표 및 실시간 테두리 일지 요약</p>
        </div>
        <button
          onClick={onStartNewMatch}
          className="bg-[#2EA065] text-[#FFFFFF] px-6 py-3 rounded-lg font-bold flex items-center gap-2 hover:bg-[#258754] transition-all text-xs tracking-wider shadow-md active:scale-95 shrink-0 cursor-pointer"
        >
          <span className="material-symbols-outlined text-lg">add</span>
          새 경기 등록
        </button>
      </header>

      {/* Main Content */}
      <div className="p-6 sm:p-8 max-w-[1200px] mx-auto w-full flex flex-col gap-8">
        {/* Google Sheets Sync Card */}
        <section>
          <GoogleSheetsSyncCard matches={matches} onMatchesLoaded={onMatchesLoaded} />
        </section>

        {/* Stat Ribbon */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="card-geometric p-6 flex flex-col gap-2 rounded-lg">
            <div className="flex justify-between items-center">
              <p className="text-[#526B5C] text-xs font-bold uppercase tracking-widest">통산 승률</p>
              <span className="material-symbols-outlined text-[#2EA065]">emoji_events</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-bold font-heading text-[#2EA065]">{winRate}%</span>
              <span className="text-xs text-[#526B5C] font-mono font-semibold">[{wins}승 / {totalMatches}전]</span>
            </div>
            <p className="text-[11px] text-[#526B5C] tracking-wider mt-1 font-medium">경기 결과 통계 지표</p>
          </div>

          <div className="card-geometric card-geometric-pink p-6 flex flex-col gap-2 rounded-lg">
            <div className="flex justify-between items-center">
              <p className="text-[#526B5C] text-xs font-bold uppercase tracking-widest">누적 서브 에이스</p>
              <span className="material-symbols-outlined text-[#F29CAE]">bolt</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-bold font-heading text-[#E88298]">{totalAces || 142}개</span>
              <span className="text-xs text-[#526B5C] font-mono font-semibold">ACES</span>
            </div>
            <p className="text-[11px] text-[#526B5C] tracking-wider mt-1 font-medium">기록된 전체 서브 득점</p>
          </div>

          <div className="card-geometric p-6 flex flex-col gap-2 rounded-lg">
            <div className="flex justify-between items-center">
              <p className="text-[#526B5C] text-xs font-bold uppercase tracking-widest">경기당 범실 (UFE)</p>
              <span className="material-symbols-outlined text-[#2EA065]">analytics</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-bold font-heading text-[#2EA065]">{ufeAvg}개</span>
              <span className="text-xs text-[#526B5C] font-mono font-semibold">범실 / 경기</span>
            </div>
            <p className="text-[11px] text-[#526B5C] tracking-wider mt-1 font-medium">평균 언포스드 에러 수치</p>
          </div>
        </section>

        {/* Recent Matches */}
        <section className="flex flex-col gap-6">
          <div className="flex justify-between items-end border-b border-[#E1E8E3] pb-3">
            <div>
              <h3 className="text-2xl font-bold font-heading text-[#142E20]">최근 경기 기록</h3>
              <p className="text-xs text-[#526B5C]">실시간 기록 및 PMI 저널이 연동된 경기 내역입니다.</p>
            </div>
            <button
              onClick={() => onNavigate('matches')}
              className="text-[#2EA065] text-xs font-bold tracking-wider hover:underline flex items-center gap-1 cursor-pointer"
            >
              전체 보기
              <span className="material-symbols-outlined text-sm">arrow_forward</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {matches.map((match) => {
              const isWin = match.result === 'Win' || match.result === '승리';
              const oppName = match.opponents.join(' / ');
              const formatKorean = match.format === 'singles' ? '단식' : '복식';
              const resultKorean = isWin ? '승리' : '패배';

              return (
                <div
                  key={match.id}
                  onClick={() => onSelectMatch(match)}
                  className="bg-[#FFFFFF] p-6 rounded-lg border border-[#E1E8E3] hover:border-[#2EA065] shadow-sm flex flex-col justify-between gap-5 transition-all cursor-pointer group hover:-translate-y-1 relative overflow-hidden"
                >
                  <div className="flex justify-between items-center">
                    <span
                      className={`px-3 py-1 text-[11px] font-bold rounded-full ${
                        isWin
                          ? 'bg-[#E8F5EE] text-[#1E7546] border border-[#2EA065]/30'
                          : 'bg-[#FDF0F3] text-[#E54848] border border-[#F29CAE]/40'
                      }`}
                    >
                      {resultKorean}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-[#526B5C] text-xs font-mono">{match.date}</span>
                      {onDeleteMatch && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteMatch(match.id);
                          }}
                          className="p-1 text-[#94A3B8] hover:text-[#E54848] hover:bg-[#FDF0F3] rounded-md transition-colors cursor-pointer flex items-center justify-center"
                          title="경기 기록 삭제"
                        >
                          <span className="material-symbols-outlined text-base">delete</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div>
                    <p className="text-[#526B5C] text-xs mb-1 font-medium truncate">VS {oppName} ({formatKorean})</p>
                    <p className="text-3xl font-bold font-heading tracking-tight text-[#142E20] group-hover:text-[#2EA065] transition-colors">
                      {match.scoreString}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-[#E1E8E3] text-xs text-[#526B5C]">
                    <div className="flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-sm text-[#2EA065]">
                        {getSurfaceIcon(match.surface)}
                      </span>
                      <span className="font-semibold text-[#142E20]">{match.surface}</span>
                    </div>

                    {match.pmiJournal && (
                      <span className="text-[11px] font-bold text-[#E88298] bg-[#FDF0F3] px-2 py-0.5 rounded flex items-center gap-1">
                        <span className="material-symbols-outlined text-xs">edit_note</span>
                        PMI 일지
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};



