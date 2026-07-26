import React, { useState } from 'react';
import { Match, ActiveView } from '../types';

interface PMIArchiveViewProps {
  matches: Match[];
  onStartNewMatch: () => void;
  onSelectMatch: (match: Match) => void;
  onNavigate: (view: ActiveView) => void;
}

export const PMIArchiveView: React.FC<PMIArchiveViewProps> = ({
  matches,
  onStartNewMatch,
  onSelectMatch
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterSurface, setFilterSurface] = useState<string>('전체');

  // Filter matches
  const filteredMatches = matches.filter((m) => {
    const query = searchQuery.toLowerCase();
    const oppStr = m.opponents.join(' ').toLowerCase();
    const myTeamStr = m.myTeam.join(' ').toLowerCase();
    const journalText = `${m.pmiJournal?.plus || ''} ${m.pmiJournal?.minus || ''} ${m.pmiJournal?.improve || ''}`.toLowerCase();
    const matchesSearch =
      oppStr.includes(query) ||
      myTeamStr.includes(query) ||
      journalText.includes(query) ||
      m.surface.toLowerCase().includes(query);

    const matchesSurface =
      filterSurface === '전체' || filterSurface === 'All' || m.surface.includes(filterSurface);

    return matchesSearch && matchesSurface;
  });

  return (
    <div className="flex-1 min-h-screen p-6 sm:p-8 max-w-[1400px] mx-auto w-full text-[#142E20]">
      {/* Header */}
      <header className="flex flex-col gap-6 mb-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
          <div>
            <p className="text-[#2EA065] text-xs font-bold uppercase tracking-widest mb-1">복기 아카이브 데이터</p>
            <h2 className="text-3xl font-bold font-heading text-[#142E20] tracking-tight">PMI 피드백 아카이브</h2>
            <p className="text-sm text-[#526B5C] mt-1 font-medium">
              과거 경기 기록, 피드백 저널 및 훈련 보완 과제를 통합 검토합니다.
            </p>
          </div>
          <button
            onClick={onStartNewMatch}
            className="bg-[#2EA065] text-[#FFFFFF] px-5 py-3 rounded-xl font-heading font-bold text-xs tracking-wider hover:bg-[#258754] transition-all flex items-center gap-2 shadow-sm cursor-pointer active:scale-95"
          >
            <span className="material-symbols-outlined text-lg">add</span>
            새 경기 기록 시작
          </button>
        </div>

        {/* Filters & Search Bar */}
        <div className="flex flex-wrap items-center gap-4 pt-6 border-t border-[#E1E8E3]">
          <div className="flex-grow max-w-md relative">
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[#526B5C]">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="선수 이름 (우리편/상대), 구장 또는 복기 메모 검색..."
              className="pmi-input w-full pl-10 pr-4 py-2.5 bg-[#FFFFFF] border border-[#E1E8E3] rounded-xl text-sm text-[#142E20] placeholder-[#526B5C]/60 outline-none shadow-sm focus:border-[#2EA065]"
            />
          </div>

          <div className="flex items-center gap-2 bg-[#FFFFFF] border border-[#E1E8E3] rounded-xl px-4 py-2.5 text-xs font-bold text-[#142E20] shadow-sm">
            <span className="material-symbols-outlined text-[#2EA065] text-lg">calendar_today</span>
            <span>최근 90일</span>
          </div>

          <div className="flex items-center gap-2 bg-[#FFFFFF] border border-[#E1E8E3] rounded-xl px-3 py-1.5 text-xs font-bold text-[#142E20] shadow-sm">
            <span className="material-symbols-outlined text-[#2EA065] text-lg ml-1">filter_list</span>
            <select
              value={filterSurface}
              onChange={(e) => setFilterSurface(e.target.value)}
              className="bg-transparent border-none py-1 pr-6 text-xs font-bold cursor-pointer focus:ring-0 outline-none text-[#142E20]"
            >
              <option value="전체" className="bg-[#FFFFFF] text-[#142E20]">전체 코트</option>
              <option value="인조잔디" className="bg-[#FFFFFF] text-[#142E20]">인조잔디 코트</option>
              <option value="클레이" className="bg-[#FFFFFF] text-[#142E20]">클레이 코트</option>
              <option value="하드" className="bg-[#FFFFFF] text-[#142E20]">하드 코트</option>
              <option value="실내" className="bg-[#FFFFFF] text-[#142E20]">실내 코트</option>
            </select>
          </div>
        </div>
      </header>

      {/* Archive Timeline */}
      <section className="space-y-6">
        <div className="relative">
          <h3 className="text-xs font-bold text-[#526B5C] uppercase tracking-wider border-b border-[#E1E8E3] pb-2 mb-4">
            최근 경기 저널 목록 ({filteredMatches.length}건)
          </h3>

          <div className="grid grid-cols-1 gap-4">
            {filteredMatches.map((match) => {
              const isWin = match.result === 'Win' || match.result === '승리';
              const opps = match.opponents.join(' & ');
              const myTeam = match.myTeam.join(' & ');

              return (
                <div
                  key={match.id}
                  onClick={() => onSelectMatch(match)}
                  className="bg-[#FFFFFF] border border-[#E1E8E3] rounded-2xl hover:border-[#2EA065] hover:shadow-md transition-all duration-200 group flex cursor-pointer shadow-sm overflow-hidden"
                >
                  <div className="p-6 flex flex-col md:flex-row w-full gap-6">
                    {/* Left: Score & Result */}
                    <div className="md:w-1/4">
                      <p className="text-xs font-mono text-[#526B5C] font-semibold">
                        {match.date} • {match.time}
                      </p>
                      <h4 className="text-xl font-bold font-heading mt-1 text-[#142E20] group-hover:text-[#2EA065] transition-colors">
                        {match.scoreString} ({isWin ? '승리' : '패배'})
                      </h4>
                      <div
                        className={`mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-bold tracking-wider ${
                          isWin
                            ? 'bg-[#2EA065] text-[#FFFFFF]'
                            : 'bg-[#E1E8E3] text-[#526B5C]'
                        }`}
                      >
                        <span className="material-symbols-outlined text-sm">
                          {isWin ? 'stars' : 'emoji_events'}
                        </span>
                        {isWin ? '승리 (WIN)' : '패배 (LOSS)'}
                      </div>
                    </div>

                    {/* Middle: Participants */}
                    <div className="md:w-1/4 md:border-l border-[#E1E8E3] md:pl-6">
                      <p className="text-xs font-bold text-[#526B5C] mb-2 uppercase tracking-wider">
                        대진 팀 정보
                      </p>
                      <div className="space-y-1">
                        <div className="text-sm font-bold text-[#142E20]">{myTeam}</div>
                        <div className="text-xs text-[#526B5C] font-semibold">vs</div>
                        <div className="text-sm text-[#526B5C]">{opps}</div>
                      </div>
                      <p className="text-xs text-[#526B5C] mt-3 font-mono">기록자: {match.loggedBy}</p>
                    </div>

                    {/* Right: PMI Preview */}
                    <div className="md:w-2/4 md:border-l border-[#E1E8E3] md:pl-6">
                      <p className="text-xs font-bold text-[#526B5C] mb-2 uppercase tracking-wider">
                        Plus / Minus / Improve 요약
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="space-y-1 bg-[#F6F8F5] p-3 rounded-xl border border-[#E1E8E3]">
                          <div className="flex items-center gap-1 text-[#2EA065] font-bold text-xs tracking-wider">
                            <span className="material-symbols-outlined text-sm">add_circle</span>
                            <span>Plus (잘한점)</span>
                          </div>
                          <p className="text-xs text-[#526B5C] line-clamp-3 font-medium">
                            {match.pmiJournal?.plus || '안정적인 서브 성공률 및 샷 깊이 유지.'}
                          </p>
                        </div>

                        <div className="space-y-1 bg-[#F6F8F5] p-3 rounded-xl border border-[#E1E8E3]">
                          <div className="flex items-center gap-1 text-[#E54848] font-bold text-xs tracking-wider">
                            <span className="material-symbols-outlined text-sm">remove_circle</span>
                            <span>Minus (아쉬운점)</span>
                          </div>
                          <p className="text-xs text-[#526B5C] line-clamp-3 font-medium">
                            {match.pmiJournal?.minus || '경기 중반 집중력 난조로 인한 실수.'}
                          </p>
                        </div>

                        <div className="space-y-1 bg-[#F6F8F5] p-3 rounded-xl border border-[#E1E8E3]">
                          <div className="flex items-center gap-1 text-[#142E20] font-bold text-xs tracking-wider">
                            <span className="material-symbols-outlined text-sm">trending_up</span>
                            <span>Improve (개선점)</span>
                          </div>
                          <p className="text-xs text-[#526B5C] line-clamp-3 font-medium">
                            {match.pmiJournal?.improve || '풋워크 가속 유지 및 코트 커버리지 보완.'}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};

