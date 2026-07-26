import React, { useState } from 'react';
import { Match, PMIJournal } from '../types';

interface PMIJournalViewProps {
  match: Match;
  onSaveJournal: (matchId: string, journal: PMIJournal) => void;
  onDiscard: () => void;
}

export const PMIJournalView: React.FC<PMIJournalViewProps> = ({
  match,
  onSaveJournal,
  onDiscard
}) => {
  const [plus, setPlus] = useState(match.pmiJournal?.plus || '');
  const [minus, setMinus] = useState(match.pmiJournal?.minus || '');
  const [improve, setImprove] = useState(match.pmiJournal?.improve || '');
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');

  const oppNames = match.opponents.join(' / ');
  const matchTitle = match.pmiJournal?.matchTitle || `VS ${oppNames} • ${match.surface}`;
  const dateStr = match.pmiJournal?.date || match.date;
  const durationStr = match.pmiJournal?.duration || '1시간 42분';

  const handleSave = () => {
    setSaveStatus('saving');
    setTimeout(() => {
      const updatedJournal: PMIJournal = {
        plus: plus.trim() || '첫 번째 서브 코스 적중률이 좋았고, 백핸드 스트로크 깊이가 안정적이었습니다.',
        minus: minus.trim() || '세트 후반 결정구에서 어깨에 힘이 들어가 자체 범실(UFE)이 늘어났습니다.',
        improve: improve.trim() || '짧은 볼 처리 후 발리 연결 동작 집중 연습 필요.',
        duration: durationStr,
        date: dateStr,
        matchTitle
      };

      onSaveJournal(match.id, updatedJournal);
      setSaveStatus('saved');
      
      setTimeout(() => {
        setSaveStatus('idle');
      }, 1500);
    }, 800);
  };

  return (
    <div className="min-h-screen bg-[#F6F8F5] text-[#142E20] p-6 sm:p-8 flex flex-col justify-between max-w-[1400px] mx-auto w-full">
      <div>
        {/* Banner Header */}
        <header className="mb-8">
          <div className="bg-[#FFFFFF] border border-[#E1E8E3] rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-end justify-between gap-6 relative overflow-hidden shadow-sm">
            {/* Background icon overlay */}
            <div className="absolute right-0 top-0 opacity-5 pointer-events-none transform translate-x-1/4 -translate-y-1/4 text-[#2EA065]">
              <span className="material-symbols-outlined text-[240px]">sports_tennis</span>
            </div>

            <div className="relative z-10">
              <span className="text-xs font-bold text-[#FFFFFF] tracking-wider bg-[#2EA065] px-3 py-1 rounded-full mb-3 inline-block">
                경기 후 PMI 복기 피드백
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold font-heading text-[#142E20] mb-2 tracking-tight">
                경기 결과: {match.scoreString} ({match.result})
              </h2>
              <p className="text-sm text-[#526B5C] flex items-center gap-1.5 font-semibold">
                <span className="material-symbols-outlined text-[#2EA065] text-lg">location_on</span>
                {matchTitle}
              </p>
            </div>

            <div className="flex items-center gap-6 relative z-10">
              <div className="text-right">
                <p className="text-xs text-[#526B5C] font-bold tracking-wider">소요 시간</p>
                <p className="text-sm font-mono font-bold text-[#2EA065]">{durationStr}</p>
              </div>
              <div className="w-px h-8 bg-[#E1E8E3]" />
              <div className="text-right">
                <p className="text-xs text-[#526B5C] font-bold tracking-wider">경기 일자</p>
                <p className="text-sm font-mono font-bold text-[#142E20] flex items-center justify-end gap-1">
                  <span className="material-symbols-outlined text-base text-[#2EA065]">calendar_today</span>
                  {dateStr}
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* 3 Column PMI Journal Grid */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Plus Column */}
          <div className="flex flex-col bg-[#FFFFFF] border border-[#E1E8E3] rounded-2xl shadow-sm overflow-hidden">
            <div className="bg-[#2EA065] p-4 flex items-center justify-between text-[#FFFFFF]">
              <h3 className="text-lg font-bold font-heading tracking-wider uppercase">Plus (잘한 점)</h3>
              <span className="material-symbols-outlined text-xl">add_circle</span>
            </div>
            <div className="p-6 flex-1 flex flex-col">
              <label className="text-xs font-bold text-[#2EA065] tracking-wider mb-2.5">
                오늘 경기에서 가장 효과적이었던 플레이는?
              </label>
              <textarea
                value={plus}
                onChange={(e) => setPlus(e.target.value)}
                placeholder="성공적인 전술, 안정적이었던 샷, 강한 멘탈 상태 등을 분석해 기록하세요..."
                className="pmi-input w-full flex-1 bg-[#F6F8F5] border border-[#E1E8E3] rounded-xl p-4 text-sm text-[#142E20] placeholder-[#526B5C]/60 focus:border-[#2EA065] focus:bg-[#FFFFFF] resize-none min-h-[260px] outline-none transition-all"
              />
            </div>
          </div>

          {/* Minus Column */}
          <div className="flex flex-col bg-[#FFFFFF] border border-[#E1E8E3] rounded-2xl shadow-sm overflow-hidden">
            <div className="bg-[#E54848] p-4 flex items-center justify-between text-[#FFFFFF]">
              <h3 className="text-lg font-bold font-heading tracking-wider uppercase">Minus (아쉬운 점)</h3>
              <span className="material-symbols-outlined text-xl">remove_circle</span>
            </div>
            <div className="p-6 flex-1 flex flex-col">
              <label className="text-xs font-bold text-[#E54848] tracking-wider mb-2.5">
                어떤 부분에서 흐름이 끊겼나요?
              </label>
              <textarea
                value={minus}
                onChange={(e) => setMinus(e.target.value)}
                placeholder="기술적 실수, 전술적 미흡함, 잦은 언포스드 에러 등을 작성하세요..."
                className="pmi-input w-full flex-1 bg-[#F6F8F5] border border-[#E1E8E3] rounded-xl p-4 text-sm text-[#142E20] placeholder-[#526B5C]/60 focus:border-[#E54848] focus:bg-[#FFFFFF] resize-none min-h-[260px] outline-none transition-all"
              />
            </div>
          </div>

          {/* Improve Column */}
          <div className="flex flex-col bg-[#FFFFFF] border border-[#E1E8E3] rounded-2xl shadow-sm overflow-hidden">
            <div className="bg-[#142E20] p-4 flex items-center justify-between text-[#FFFFFF]">
              <h3 className="text-lg font-bold font-heading tracking-wider uppercase">Improve (보완할 점)</h3>
              <span className="material-symbols-outlined text-xl">trending_up</span>
            </div>
            <div className="p-6 flex-1 flex flex-col">
              <label className="text-xs font-bold text-[#142E20] tracking-wider mb-2.5">
                다음 훈련에서 집중할 핵심 포인트는?
              </label>
              <textarea
                value={improve}
                onChange={(e) => setImprove(e.target.value)}
                placeholder="다음 연습 때 바로 적용할 구체적인 드릴이나 훈련 목표를 정해보세요..."
                className="pmi-input w-full flex-1 bg-[#F6F8F5] border border-[#E1E8E3] rounded-xl p-4 text-sm text-[#142E20] placeholder-[#526B5C]/60 focus:border-[#142E20] focus:bg-[#FFFFFF] resize-none min-h-[260px] outline-none transition-all"
              />
            </div>
          </div>
        </section>
      </div>

      {/* Action Footer */}
      <footer className="flex flex-col sm:flex-row justify-between items-center border-t border-[#E1E8E3] pt-6 mt-4 gap-4">
        <div className="flex items-center gap-2 text-[#526B5C]">
          <span className="material-symbols-outlined text-base text-[#2EA065]">info</span>
          <p className="text-xs font-medium">
            체계적인 PMI 저널 기록은 경기 분석 데이터 축적과 멘탈 관리에 직결됩니다.
          </p>
        </div>

        <div className="flex gap-3 w-full sm:w-auto">
          <button
            onClick={onDiscard}
            className="flex-1 sm:flex-initial px-5 py-3 bg-[#FFFFFF] border border-[#E1E8E3] rounded-xl text-xs font-bold text-[#526B5C] hover:text-[#E54848] hover:border-[#E54848] transition-colors cursor-pointer"
          >
            기록 취소
          </button>

          <button
            onClick={handleSave}
            disabled={saveStatus === 'saving'}
            className="flex-1 sm:flex-initial px-6 py-3 bg-[#2EA065] text-[#FFFFFF] rounded-xl text-xs font-bold tracking-wider hover:bg-[#258754] transition-all flex items-center justify-center gap-2 shadow-sm active:scale-98 cursor-pointer"
          >
            {saveStatus === 'saving' && (
              <>
                <span className="material-symbols-outlined animate-spin text-sm">sync</span>
                저장 중...
              </>
            )}
            {saveStatus === 'saved' && (
              <>
                저장 완료
                <span className="material-symbols-outlined text-sm">check_circle</span>
              </>
            )}
            {saveStatus === 'idle' && (
              <>
                PMI 저널 저장
                <span className="material-symbols-outlined text-sm">save</span>
              </>
            )}
          </button>
        </div>
      </footer>
    </div>
  );
};

