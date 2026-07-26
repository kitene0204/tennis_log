import React, { useState, useRef, useEffect } from 'react';
import { MatchFormat, CourtSurface, MatchSetupData } from '../types';

interface MatchSetupViewProps {
  onStartMatch: (data: MatchSetupData) => void;
  onBack: () => void;
}

export const MatchSetupView: React.FC<MatchSetupViewProps> = ({ onStartMatch, onBack }) => {
  const [format, setFormat] = useState<MatchFormat>('doubles');
  
  // Default My Name from localStorage or '김테니스'
  const [myName, setMyName] = useState(() => {
    return localStorage.getItem('courtlog_user_name') || '김테니스';
  });

  const [partnerName, setPartnerName] = useState('머레이');
  const [opp1Name, setOpp1Name] = useState('스미스');
  const [opp2Name, setOpp2Name] = useState('존슨');
  const [surface, setSurface] = useState<CourtSurface>('잔디 코트');

  // Match Date picker state (defaults to today YYYY-MM-DD local time)
  const [matchDate, setMatchDate] = useState(() => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  });
  const datePickerRef = useRef<HTMLInputElement>(null);

  // Update localStorage when myName changes
  const handleMyNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setMyName(val);
    if (val.trim()) {
      localStorage.setItem('courtlog_user_name', val.trim());
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!myName.trim() || !opp1Name.trim()) {
      alert('본인 이름과 상대 선수 이름을 입력해 주세요.');
      return;
    }
    if (format === 'doubles' && (!partnerName.trim() || !opp2Name.trim())) {
      alert('복식 경기를 위해 파트너와 상대 2의 이름을 모두 입력해 주세요.');
      return;
    }

    // Persist My Name
    localStorage.setItem('courtlog_user_name', myName.trim());

    onStartMatch({
      format,
      myName: myName.trim(),
      partnerName: format === 'doubles' ? partnerName.trim() : '',
      opp1Name: opp1Name.trim(),
      opp2Name: format === 'doubles' ? opp2Name.trim() : '',
      surface,
      matchDate
    });
  };

  return (
    <div className="min-h-screen bg-[#F6F8F5] text-[#142E20] flex flex-col items-center justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-y-auto w-full">
      {/* Back Header */}
      <div className="absolute top-0 left-0 w-full p-6 flex justify-between items-center bg-transparent z-10">
        <button
          onClick={onBack}
          className="flex items-center text-[#526B5C] hover:text-[#2EA065] transition-colors group font-bold text-xs tracking-wider uppercase cursor-pointer"
        >
          <span className="material-symbols-outlined mr-2 group-hover:-translate-x-1 transition-transform text-lg text-[#2EA065]">
            arrow_back
          </span>
          대시보드로 돌아가기
        </button>
      </div>

      {/* Main Form Card */}
      <div className="w-full max-w-[600px] bg-[#FFFFFF] border border-[#E1E8E3] rounded-xl shadow-lg p-8 sm:p-12 relative z-10 my-8">
        <div className="text-center mb-10">
          <p className="text-[#2EA065] text-xs font-bold uppercase tracking-widest mb-1 flex items-center justify-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#FFDE00]"></span>
            경기 초기 설정
          </p>
          <h1 className="font-heading text-3xl sm:text-4xl font-bold text-[#142E20] mb-3 tracking-tight">
            새 경기 등록
          </h1>
          <p className="text-[#526B5C] text-xs">
            경기 종료 후 최종 스코어(0~6 게임 득실) 및 PMI 일지 작성을 위한 대진 정보를 설정합니다.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Format Toggle */}
          <div className="flex justify-center mb-8">
            <div className="flex p-1 bg-[#F6F8F5] border border-[#E1E8E3] rounded-lg w-full max-w-xs relative">
              <button
                type="button"
                onClick={() => setFormat('singles')}
                className={`flex-1 py-2.5 px-4 rounded-md text-xs font-bold tracking-wider transition-all z-10 cursor-pointer ${
                  format === 'singles'
                    ? 'bg-[#2EA065] text-[#FFFFFF] shadow-sm'
                    : 'text-[#526B5C] hover:text-[#142E20]'
                }`}
              >
                단식 (Singles)
              </button>
              <button
                type="button"
                onClick={() => setFormat('doubles')}
                className={`flex-1 py-2.5 px-4 rounded-md text-xs font-bold tracking-wider transition-all z-10 cursor-pointer ${
                  format === 'doubles'
                    ? 'bg-[#2EA065] text-[#FFFFFF] shadow-sm'
                    : 'text-[#526B5C] hover:text-[#142E20]'
                }`}
              >
                복식 (Doubles)
              </button>
            </div>
          </div>

          {/* Match Date Field with Calendar Icon Button */}
          <div className="space-y-2 pb-2 border-b border-[#E1E8E3]">
            <label htmlFor="match-date" className="block text-xs font-bold tracking-wider text-[#526B5C] flex items-center justify-between">
              <span>경기 날짜</span>
              <span className="text-[11px] font-normal text-[#2EA065] font-mono">{matchDate}</span>
            </label>
            <div className="relative flex items-center">
              <input
                ref={datePickerRef}
                id="match-date"
                type="date"
                value={matchDate}
                onChange={(e) => setMatchDate(e.target.value)}
                className="pmi-input block w-full border border-[#E1E8E3] rounded-lg bg-[#FFFFFF] text-[#142E20] h-12 pl-4 pr-12 transition-all duration-200 text-sm focus:border-[#2EA065] font-mono cursor-pointer"
              />
              <button
                type="button"
                onClick={() => {
                  if (datePickerRef.current?.showPicker) {
                    datePickerRef.current.showPicker();
                  } else {
                    datePickerRef.current?.focus();
                  }
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center text-[#2EA065] hover:text-[#258754] hover:bg-[#F6F8F5] rounded-md transition-all cursor-pointer"
                title="달력에서 날짜 선택하기"
              >
                <span className="material-symbols-outlined text-xl">calendar_today</span>
              </button>
            </div>
          </div>

          {/* My Team */}
          <div className="space-y-6">
            <h2 className="font-heading text-lg font-bold border-b border-[#E1E8E3] pb-2 text-[#142E20] uppercase tracking-wider flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#2EA065]"></span>
              나의 팀
            </h2>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label htmlFor="my-name" className="block text-xs font-bold tracking-wider text-[#526B5C]">
                    나의 이름
                  </label>
                  <span className="text-[10px] font-semibold text-[#2EA065] bg-[#2EA065]/10 px-2 py-0.5 rounded border border-[#2EA065]/20 flex items-center gap-1">
                    <span className="material-symbols-outlined text-[12px]">save</span>
                    기본 이름으로 자동 저장됨
                  </span>
                </div>
                <input
                  id="my-name"
                  type="text"
                  value={myName}
                  onChange={handleMyNameChange}
                  placeholder="이름을 입력하세요 (자동 저장)"
                  required
                  className="pmi-input block w-full border border-[#E1E8E3] rounded-lg bg-[#FFFFFF] text-[#142E20] h-12 px-4 transition-all duration-200 placeholder-[#526B5C] text-sm focus:border-[#2EA065]"
                />
              </div>

              {format === 'doubles' && (
                <div className="animate-fadeIn">
                  <label htmlFor="partner-name" className="block text-xs font-bold tracking-wider text-[#526B5C] mb-1">
                    파트너 이름
                  </label>
                  <input
                    id="partner-name"
                    type="text"
                    value={partnerName}
                    onChange={(e) => setPartnerName(e.target.value)}
                    placeholder="복식 파트너 이름 입력"
                    required={format === 'doubles'}
                    className="pmi-input block w-full border border-[#E1E8E3] rounded-lg bg-[#FFFFFF] text-[#142E20] h-12 px-4 transition-all duration-200 placeholder-[#526B5C] text-sm focus:border-[#2EA065]"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Opponents */}
          <div className="space-y-6 mt-8">
            <h2 className="font-heading text-lg font-bold border-b border-[#E1E8E3] pb-2 text-[#142E20] uppercase tracking-wider flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#F29CAE]"></span>
              상대 팀
            </h2>
            <div className="space-y-4">
              <div>
                <label htmlFor="opp1-name" className="block text-xs font-bold tracking-wider text-[#526B5C] mb-1">
                  상대 선수 1
                </label>
                <input
                  id="opp1-name"
                  type="text"
                  value={opp1Name}
                  onChange={(e) => setOpp1Name(e.target.value)}
                  placeholder="상대 선수 이름 입력"
                  required
                  className="pmi-input block w-full border border-[#E1E8E3] rounded-lg bg-[#FFFFFF] text-[#142E20] h-12 px-4 transition-all duration-200 placeholder-[#526B5C] text-sm focus:border-[#2EA065]"
                />
              </div>

              {format === 'doubles' && (
                <div className="animate-fadeIn">
                  <label htmlFor="opp2-name" className="block text-xs font-bold tracking-wider text-[#526B5C] mb-1">
                    상대 파트너 (선수 2)
                  </label>
                  <input
                    id="opp2-name"
                    type="text"
                    value={opp2Name}
                    onChange={(e) => setOpp2Name(e.target.value)}
                    placeholder="상대 파트너 이름 입력"
                    required={format === 'doubles'}
                    className="pmi-input block w-full border border-[#E1E8E3] rounded-lg bg-[#FFFFFF] text-[#142E20] h-12 px-4 transition-all duration-200 placeholder-[#526B5C] text-sm focus:border-[#2EA065]"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Court Surface */}
          <div className="space-y-4 mt-8 pt-4 border-t border-[#E1E8E3]">
            <div>
              <label htmlFor="surface" className="block text-xs font-bold tracking-wider text-[#526B5C] mb-1">
                코트 표면 (Surface)
              </label>
              <div className="relative">
                <select
                  id="surface"
                  value={surface}
                  onChange={(e) => setSurface(e.target.value as CourtSurface)}
                  className="pmi-input block w-full border border-[#E1E8E3] rounded-lg bg-[#FFFFFF] text-[#142E20] h-12 px-4 appearance-none cursor-pointer pr-10 text-sm focus:border-[#2EA065]"
                >
                  <option value="잔디 코트">잔디 코트 (Grass Court)</option>
                  <option value="클레이 코트">클레이 코트 (Clay Court)</option>
                  <option value="하드 코트">하드 코트 (Hard Court)</option>
                  <option value="카펫 코트">카펫 코트 (Carpet)</option>
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-[#526B5C]">
                  <span className="material-symbols-outlined">expand_more</span>
                </div>
              </div>
            </div>
          </div>

          {/* Submit */}
          <div className="pt-6">
            <button
              type="submit"
              className="w-full flex justify-center py-4 px-4 text-sm font-bold tracking-wider rounded-lg text-[#FFFFFF] bg-[#2EA065] hover:bg-[#258754] transition-all shadow-md active:scale-[0.98] cursor-pointer"
            >
              최종 스코어 및 결과 입력하기
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};


