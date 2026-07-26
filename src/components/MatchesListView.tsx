import React, { useState } from 'react';
import { Match, ActiveView } from '../types';

interface MatchesListViewProps {
  matches: Match[];
  onStartNewMatch: () => void;
  onSelectMatch: (match: Match) => void;
  onDeleteMatch?: (matchId: string) => void;
  onNavigate: (view: ActiveView) => void;
}

export const MatchesListView: React.FC<MatchesListViewProps> = ({
  matches,
  onStartNewMatch,
  onSelectMatch,
  onDeleteMatch
}) => {
  const [search, setSearch] = useState('');
  const [selectedFormat, setSelectedFormat] = useState<'All' | 'singles' | 'doubles'>('All');

  const filtered = matches.filter((m) => {
    const query = search.toLowerCase();
    const opp = m.opponents.join(' ').toLowerCase();
    const myTeamStr = m.myTeam.join(' ').toLowerCase();
    const matchesSearch =
      opp.includes(query) ||
      myTeamStr.includes(query) ||
      m.surface.toLowerCase().includes(query);
    const matchesFormat = selectedFormat === 'All' || m.format === selectedFormat;
    return matchesSearch && matchesFormat;
  });

  return (
    <div className="flex-1 min-h-screen p-6 sm:p-8 max-w-[1400px] mx-auto w-full bg-[#F6F8F5] text-[#142E20]">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 border-b border-[#E1E8E3] pb-6 gap-4">
        <div>
          <div className="text-[#2EA065] text-xs font-bold tracking-widest uppercase mb-1 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#FFDE00]"></span>
            <span>아카이브 / 경기 기록 대장</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold font-heading text-[#142E20] tracking-tight">전체 경기 기록</h2>
          <p className="text-xs text-[#526B5C] mt-1 font-medium">지금까지 기록된 모든 테니스 경기 로그 및 세부 스코어</p>
        </div>

        <button
          onClick={onStartNewMatch}
          className="bg-[#2EA065] text-[#FFFFFF] px-6 py-3 rounded-lg font-bold text-xs uppercase tracking-wider flex items-center gap-2 hover:bg-[#258754] transition-all shadow-md shrink-0"
        >
          <span className="material-symbols-outlined text-lg">add</span>
          새 경기 등록
        </button>
      </header>

      {/* Filter Row */}
      <div className="flex flex-wrap items-center gap-4 mb-8">
        <div className="relative flex-1 max-w-md">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#526B5C]">search</span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="선수 이름 (우리편/상대) 또는 코트 종류 검색..."
            className="w-full pl-10 pr-4 py-2.5 bg-[#FFFFFF] border border-[#E1E8E3] rounded-lg text-sm text-[#142E20] placeholder-[#526B5C] focus:border-[#2EA065] outline-none shadow-sm"
          />
        </div>

        <div className="flex items-center gap-2 bg-[#FFFFFF] border border-[#E1E8E3] rounded-lg px-3 py-2 text-xs font-bold text-[#142E20] shadow-sm">
          <span className="text-[#526B5C] uppercase tracking-wider">경기 방식:</span>
          <select
            value={selectedFormat}
            onChange={(e) => setSelectedFormat(e.target.value as any)}
            className="bg-[#FFFFFF] text-[#2EA065] border-none py-1 text-xs font-bold focus:ring-0 outline-none cursor-pointer"
          >
            <option value="All">전체 방식</option>
            <option value="singles">단식 (Singles)</option>
            <option value="doubles">복식 (Doubles)</option>
          </select>
        </div>
      </div>

      {/* Matches Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((match) => {
          const isWin = match.result === 'Win' || match.result === '승리';
          const oppName = match.opponents.join(' / ');
          const formatKorean = match.format === 'singles' ? '단식' : '복식';
          const resultKorean = isWin ? '승리' : '패배';

          return (
            <div
              key={match.id}
              onClick={() => onSelectMatch(match)}
              className="bg-[#FFFFFF] p-6 rounded-lg border border-[#E1E8E3] shadow-sm flex flex-col justify-between gap-5 transition-all hover:border-[#2EA065] cursor-pointer group hover:-translate-y-1"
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
                <span className="font-semibold text-[#142E20]">{match.surface}</span>
                <span className="font-bold text-[#2EA065] flex items-center gap-1 group-hover:underline text-[11px] uppercase tracking-wider">
                  PMI 저널 보기
                  <span className="material-symbols-outlined text-sm">arrow_forward</span>
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};


