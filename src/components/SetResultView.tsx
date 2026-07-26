import React, { useState } from 'react';
import { SetScore } from '../types';

interface SetResultViewProps {
  currentSetIndex: number;
  onConfirmSetScore: (score: SetScore) => void;
  onBackToLiveLogger: () => void;
}

export const SetResultView: React.FC<SetResultViewProps> = ({
  currentSetIndex,
  onConfirmSetScore,
  onBackToLiveLogger
}) => {
  const [meGames, setMeGames] = useState<number>(6);
  const [oppGames, setOppGames] = useState<number>(4);

  const handleConfirm = () => {
    onConfirmSetScore({ me: meGames, opp: oppGames });
  };

  return (
    <div className="h-screen w-full flex flex-col overflow-hidden bg-[#F6F8F5] text-[#142E20]">
      {/* Header */}
      <header className="flex items-center justify-between px-6 sm:px-8 py-4 border-b border-[#E1E8E3] bg-[#FFFFFF] shrink-0 shadow-sm">
        <button
          onClick={onBackToLiveLogger}
          className="flex items-center gap-2 text-[#526B5C] hover:text-[#2EA065] transition-colors text-xs font-bold tracking-wider"
        >
          <span className="material-symbols-outlined text-[18px]">arrow_back</span>
          실시간 경기 기록으로 돌아가기
        </button>
        <div className="font-heading font-bold text-lg sm:text-xl text-[#142E20] tracking-wider">세트 점수 입력</div>
        <button
          onClick={handleConfirm}
          className="h-10 px-5 bg-[#2EA065] text-[#FFFFFF] rounded-lg text-xs font-bold tracking-wider transition-all hover:bg-[#258754] flex items-center justify-center shadow-sm active:scale-95"
        >
          확인 및 저장
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col md:flex-row w-full h-full overflow-hidden">
        {/* Left 40%: Score Summary */}
        <section className="w-full md:w-[40%] bg-[#FFFFFF] border-r border-[#E1E8E3] flex flex-col relative h-full shrink-0">
          <div className="px-6 sm:px-8 py-3.5 border-b border-[#E1E8E3] bg-[#F6F8F5] flex justify-between items-center text-xs font-bold text-[#526B5C] tracking-wider">
            <span>현재 세트 점수 요약</span>
            <span className="text-[#2EA065]">1세트 매치 (동호인 기본)</span>
          </div>

          <div className="flex-1 flex flex-col justify-center px-6 sm:px-12 xl:px-16 gap-10 relative overflow-y-auto py-8">
            {/* Me */}
            <div className="flex items-center justify-between">
              <div className="flex flex-col gap-1.5 w-1/2">
                <h2 className="font-heading font-bold text-3xl sm:text-4xl text-[#142E20]">나의 팀</h2>
                <p className="text-xs font-mono text-[#526B5C] font-semibold">제 {currentSetIndex + 1} 세트</p>
              </div>
              <div className="font-heading font-bold text-[#2EA065] score-text tabular-nums text-right w-1/2">
                {meGames}
              </div>
            </div>

            <div className="w-full h-px bg-[#E1E8E3]" />

            {/* Opponent */}
            <div className="flex items-center justify-between">
              <div className="flex flex-col gap-1.5 w-1/2">
                <h2 className="font-heading font-bold text-3xl sm:text-4xl text-[#526B5C]">상대 팀</h2>
                <p className="text-xs font-mono text-[#526B5C] font-semibold">제 {currentSetIndex + 1} 세트</p>
              </div>
              <div className="font-heading font-bold text-[#8EA397] score-text tabular-nums text-right w-1/2">
                {oppGames}
              </div>
            </div>
          </div>
        </section>

        {/* Right 60%: Selector Grid */}
        <section className="w-full md:w-[60%] bg-[#F6F8F5] p-6 sm:p-12 lg:p-16 flex flex-col justify-center h-full overflow-y-auto">
          <div className="mb-10 flex justify-between items-end max-w-2xl">
            <div>
              <p className="text-[#2EA065] text-xs font-bold tracking-widest uppercase mb-1">게임 득실 선택 (0~6)</p>
              <h3 className="font-heading font-bold text-2xl text-[#142E20]">획득한 게임 수 선택</h3>
            </div>
            <span className="text-xs font-mono font-bold text-[#142E20] bg-[#FFFFFF] px-3 py-1.5 border border-[#E1E8E3] rounded-md shadow-sm">
              제 {currentSetIndex + 1} 세트
            </span>
          </div>

          <div className="space-y-10 max-w-2xl">
            {/* Me Games Selection */}
            <div className="space-y-3">
              <div className="flex justify-between items-center text-xs font-bold text-[#526B5C]">
                <span>나의 팀 게임 수</span>
                <span className="text-[#2EA065] font-mono text-sm">{meGames} 게임</span>
              </div>
              <div className="grid grid-cols-8 gap-2 sm:gap-3">
                {[0, 1, 2, 3, 4, 5, 6, 7].map((num) => (
                  <button
                    key={`me-${num}`}
                    type="button"
                    onClick={() => setMeGames(num)}
                    className={`score-selector-btn cursor-pointer ${meGames === num ? 'active' : ''}`}
                  >
                    {num}
                  </button>
                ))}
              </div>
            </div>

            {/* Opponent Games Selection */}
            <div className="space-y-3">
              <div className="flex justify-between items-center text-xs font-bold text-[#526B5C]">
                <span>상대 팀 게임 수</span>
                <span className="text-[#526B5C] font-mono text-sm">{oppGames} 게임</span>
              </div>
              <div className="grid grid-cols-8 gap-2 sm:gap-3">
                {[0, 1, 2, 3, 4, 5, 6, 7].map((num) => (
                  <button
                    key={`opp-${num}`}
                    type="button"
                    onClick={() => setOppGames(num)}
                    className={`score-selector-btn cursor-pointer ${oppGames === num ? 'active' : ''}`}
                  >
                    {num}
                  </button>
                ))}
              </div>
            </div>

            {/* Confirmation Action */}
            <div className="pt-6">
              <button
                onClick={handleConfirm}
                className="w-full h-14 bg-[#2EA065] text-[#FFFFFF] rounded-xl font-heading font-bold text-base tracking-wider hover:bg-[#258754] transition-all flex items-center justify-center gap-2 shadow-sm active:scale-98 cursor-pointer"
              >
                세트 점수 확정
                <span className="material-symbols-outlined">check_circle</span>
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

