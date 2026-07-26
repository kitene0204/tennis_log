import React, { useState, useEffect } from 'react';
import { ActiveView, Match } from '../types';
import { GoogleSheetsSyncCard } from './GoogleSheetsSyncCard';

interface SidebarProps {
  activeView: ActiveView;
  onNavigate: (view: ActiveView) => void;
  onStartNewMatch: () => void;
  matches: Match[];
  onMatchesLoaded?: (loadedMatches: Match[]) => void;
  isOpenMobile?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onNavigate,
  onStartNewMatch,
  matches,
  onMatchesLoaded,
  isOpenMobile = false,
  onCloseMobile
}) => {
  const [userName, setUserName] = useState(() => {
    return localStorage.getItem('courtlog_user_name') || '김테니스';
  });
  const [isEditingName, setIsEditingName] = useState(false);
  const [tempName, setTempName] = useState(userName);

  useEffect(() => {
    const handleStorage = () => {
      const stored = localStorage.getItem('courtlog_user_name');
      if (stored) {
        setUserName(stored);
        setTempName(stored);
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const handleSaveName = () => {
    if (tempName.trim()) {
      localStorage.setItem('courtlog_user_name', tempName.trim());
      setUserName(tempName.trim());
    }
    setIsEditingName(false);
  };

  const handleNavClick = (view: ActiveView) => {
    onNavigate(view);
    if (onCloseMobile) onCloseMobile();
  };

  const handleStartMatchClick = () => {
    onStartNewMatch();
    if (onCloseMobile) onCloseMobile();
  };

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isOpenMobile && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 bg-[#000000]/60 z-40 md:hidden backdrop-blur-xs transition-opacity"
        />
      )}

      <aside
        className={`w-[260px] md:w-[240px] bg-[#142E20] text-[#FFFFFF] flex flex-col flex-shrink-0 h-full min-h-screen z-50 md:z-30 fixed left-0 top-0 border-r border-[#234934] transition-transform duration-300 ease-in-out ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        {/* Brand Header & Mobile Close */}
        <div className="p-5 flex flex-col">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-full bg-[#FFDE00] shadow-[0_0_8px_rgba(255,222,0,0.6)] shrink-0" />
              <h1 className="text-2xl font-bold font-heading tracking-[2px] text-[#2EA065]">테니스로그</h1>
            </div>
            <button
              onClick={onCloseMobile}
              className="md:hidden text-[#A2BDB0] hover:text-[#FFFFFF] p-1.5 rounded-lg hover:bg-[#1C3B29] cursor-pointer"
              title="메뉴 닫기"
            >
              <span className="material-symbols-outlined text-xl">close</span>
            </button>
          </div>
          <p className="text-[11px] text-[#A2BDB0] font-semibold tracking-widest uppercase mt-1">테니스 경기 일지 & 분석</p>
          
          {/* Player Profile Box with editable default name */}
          <div className="mt-4 p-2.5 bg-[#0E2117] border border-[#234934] rounded-lg relative">
            {isEditingName ? (
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={tempName}
                  onChange={(e) => setTempName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSaveName()}
                  placeholder="내 이름 입력"
                  autoFocus
                  className="w-full bg-[#142E20] border border-[#2EA065] rounded px-2 py-1 text-xs text-[#FFFFFF] focus:outline-none"
                />
                <button
                  onClick={handleSaveName}
                  className="bg-[#2EA065] text-[#FFFFFF] text-[10px] font-bold px-2 py-1 rounded hover:bg-[#258754] shrink-0 cursor-pointer"
                >
                  저장
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5 overflow-hidden">
                  <div className="w-7 h-7 rounded-full bg-[#2EA065]/20 border border-[#2EA065]/50 flex items-center justify-center shrink-0 text-[#2EA065]">
                    <span className="material-symbols-outlined text-base">sports_tennis</span>
                  </div>
                  <div className="overflow-hidden">
                    <p className="text-xs font-bold text-[#FFFFFF] truncate flex items-center gap-1">
                      {userName}
                      <span className="text-[10px] text-[#2EA065] font-normal">(기본)</span>
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setTempName(userName);
                    setIsEditingName(true);
                  }}
                  className="text-[#A2BDB0] hover:text-[#2EA065] p-1 rounded transition-colors shrink-0 cursor-pointer"
                  title="기본 이름 변경하기"
                >
                  <span className="material-symbols-outlined text-sm">edit</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 flex flex-col gap-1 mt-1 overflow-y-auto">
          <button
            onClick={() => handleNavClick('dashboard')}
            className={`flex items-center gap-3 px-3.5 py-3 md:py-2.5 rounded-lg transition-all font-bold text-xs tracking-wider cursor-pointer ${
              activeView === 'dashboard'
                ? 'bg-[#1C3B29] text-[#FFFFFF] border-l-4 border-[#2EA065] shadow-sm'
                : 'text-[#A2BDB0] hover:text-[#FFFFFF] hover:bg-[#1C3B29]/60'
            }`}
          >
            <span className={`material-symbols-outlined text-lg ${activeView === 'dashboard' ? 'fill-icon text-[#2EA065]' : ''}`}>
              dashboard
            </span>
            <span>대시보드</span>
          </button>

          <button
            onClick={() => handleNavClick('matches')}
            className={`flex items-center gap-3 px-3.5 py-3 md:py-2.5 rounded-lg transition-all font-bold text-xs tracking-wider cursor-pointer ${
              activeView === 'matches'
                ? 'bg-[#1C3B29] text-[#FFFFFF] border-l-4 border-[#2EA065] shadow-sm'
                : 'text-[#A2BDB0] hover:text-[#FFFFFF] hover:bg-[#1C3B29]/60'
            }`}
          >
            <span className={`material-symbols-outlined text-lg ${activeView === 'matches' ? 'fill-icon text-[#2EA065]' : ''}`}>
              sports_tennis
            </span>
            <span>경기 기록</span>
          </button>

          <button
            onClick={() => handleNavClick('pmi-archive')}
            className={`flex items-center gap-3 px-3.5 py-3 md:py-2.5 rounded-lg transition-all font-bold text-xs tracking-wider cursor-pointer ${
              activeView === 'pmi-archive'
                ? 'bg-[#1C3B29] text-[#FFFFFF] border-l-4 border-[#2EA065] shadow-sm'
                : 'text-[#A2BDB0] hover:text-[#FFFFFF] hover:bg-[#1C3B29]/60'
            }`}
          >
            <span className={`material-symbols-outlined text-lg ${activeView === 'pmi-archive' ? 'fill-icon text-[#2EA065]' : ''}`}>
              history_edu
            </span>
            <span>PMI 아카이브</span>
          </button>

          <div className="pt-3 mt-1 border-t border-[#234934]">
            <button
              onClick={handleStartMatchClick}
              className="w-full bg-[#2EA065] text-[#FFFFFF] py-3 md:py-2.5 px-3 rounded-lg font-bold text-xs flex items-center justify-center gap-2 hover:bg-[#258754] transition-all tracking-wider uppercase shadow-md active:scale-[0.98] cursor-pointer"
            >
              <span className="material-symbols-outlined text-base font-bold">add</span>
              새 경기 등록
            </button>
          </div>
        </nav>

        {/* Google Sheets Sync Card in Sidebar */}
        <div className="px-3 py-2">
          <GoogleSheetsSyncCard
            matches={matches}
            onMatchesLoaded={onMatchesLoaded}
            compact={true}
          />
        </div>

        {/* Bottom Footer Actions */}
        <div className="p-3 border-t border-[#234934] space-y-2">
          <div className="p-2 bg-[#0E2117] border border-[#234934] rounded-lg text-[10px] text-[#A2BDB0]">
            <span className="text-[#FFDE00] font-bold block mb-0.5">구글 시트 연동 활성화</span>
            <span>스프레드시트 실시간 백업</span>
          </div>
        </div>
      </aside>
    </>
  );
};




