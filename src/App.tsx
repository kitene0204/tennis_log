import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { DashboardView } from './components/DashboardView';
import { MatchesListView } from './components/MatchesListView';
import { MatchSetupView } from './components/MatchSetupView';
import { LiveLoggerView } from './components/LiveLoggerView';
import { SetResultView } from './components/SetResultView';
import { PMIJournalView } from './components/PMIJournalView';
import { PMIArchiveView } from './components/PMIArchiveView';
import { Match, MatchSetupData, ActiveView, PMIJournal, SetScore } from './types';
import { INITIAL_MATCHES } from './data/initialMatches';

export default function App() {
  const [matches, setMatches] = useState<Match[]>(() => {
    const saved = localStorage.getItem('courtlog_matches');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse saved matches', e);
      }
    }
    return INITIAL_MATCHES;
  });

  const [activeView, setActiveView] = useState<ActiveView>('dashboard');
  const [setupData, setSetupData] = useState<MatchSetupData | null>(null);
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);

  // Sync matches to localStorage
  useEffect(() => {
    localStorage.setItem('courtlog_matches', JSON.stringify(matches));
  }, [matches]);

  const handleStartNewMatchSetup = () => {
    setActiveView('match-setup');
  };

  const handleStartMatch = (data: MatchSetupData) => {
    setSetupData(data);
    setActiveView('live-logger');
  };

  const handleFinishMatch = (completedMatch: Match) => {
    // Add new match to list
    setMatches((prev) => [completedMatch, ...prev]);
    setSelectedMatch(completedMatch);
    setActiveView('pmi-journal');
  };

  const handleSaveJournal = (matchId: string, journal: PMIJournal) => {
    setMatches((prev) =>
      prev.map((m) => {
        if (m.id === matchId) {
          return { ...m, pmiJournal: journal };
        }
        return m;
      })
    );
    setActiveView('pmi-archive');
  };

  const handleSelectMatchCard = (match: Match) => {
    setSelectedMatch(match);
    setActiveView('pmi-journal');
  };

  const handleConfirmManualSetScore = (setScore: SetScore) => {
    if (!setupData) return;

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
      result: setScore.me > setScore.opp ? '승리' : '패배',
      scoreString: `${setScore.me}-${setScore.opp}`,
      sets: [setScore],
      stats: { aces: 6, winners: 14, unforcedErrors: 5, forcedErrors: 6 },
      loggedBy: setupData.myName,
      pmiJournal: {
        plus: '',
        minus: '',
        improve: '',
        duration: '1시간 10분',
        date: formattedMatchDate,
        matchTitle: `VS ${setupData.opp1Name} • ${setupData.surface}`
      }
    };

    handleFinishMatch(newMatch);
  };

  const handleMatchesLoaded = (loadedMatches: Match[]) => {
    setMatches(loadedMatches);
  };

  const handleDeleteMatch = (matchId: string) => {
    if (window.confirm('이 경기 기록을 삭제하시겠습니까?\nGoogle 시트에도 실시간으로 반영됩니다.')) {
      setMatches((prev) => prev.filter((m) => m.id !== matchId));
    }
  };

  // Full-screen focused views without sidebar:
  if (activeView === 'match-setup') {
    return (
      <MatchSetupView
        onStartMatch={handleStartMatch}
        onBack={() => setActiveView('dashboard')}
      />
    );
  }

  if (activeView === 'live-logger' && setupData) {
    return (
      <LiveLoggerView
        setupData={setupData}
        onAbortMatch={() => setActiveView('dashboard')}
        onFinishMatch={handleFinishMatch}
        onGoToManualSetScore={() => setActiveView('set-result')}
      />
    );
  }

  if (activeView === 'set-result') {
    return (
      <SetResultView
        currentSetIndex={0}
        onConfirmSetScore={handleConfirmManualSetScore}
        onBackToLiveLogger={() => setActiveView('live-logger')}
      />
    );
  }

  if (activeView === 'pmi-journal' && selectedMatch) {
    return (
      <div className="min-h-screen bg-[#f9faf6] flex flex-col md:flex-row">
        {/* Mobile Header */}
        <header className="md:hidden fixed top-0 left-0 right-0 h-14 bg-[#142E20] border-b border-[#234934] z-30 px-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-3.5 h-3.5 rounded-full bg-[#FFDE00]" />
            <span className="text-lg font-bold font-heading text-[#2EA065]">테니스로그</span>
          </div>
          <button
            onClick={() => setIsMobileMenuOpen(true)}
            className="text-[#FFFFFF] p-2 hover:bg-[#1C3B29] rounded-lg cursor-pointer flex items-center"
            title="메뉴 열기"
          >
            <span className="material-symbols-outlined text-2xl">menu</span>
          </button>
        </header>

        <Sidebar
          activeView={activeView}
          onNavigate={(view) => setActiveView(view)}
          onStartNewMatch={handleStartNewMatchSetup}
          matches={matches}
          onMatchesLoaded={handleMatchesLoaded}
          isOpenMobile={isMobileMenuOpen}
          onCloseMobile={() => setIsMobileMenuOpen(false)}
        />
        <main className="ml-0 md:ml-[240px] pt-14 md:pt-0 flex-1">
          <PMIJournalView
            match={selectedMatch}
            onSaveJournal={handleSaveJournal}
            onDiscard={() => setActiveView('pmi-archive')}
          />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f6f8f7] flex flex-col md:flex-row">
      {/* Mobile Top Header */}
      <header className="md:hidden fixed top-0 left-0 right-0 h-14 bg-[#142E20] border-b border-[#234934] z-30 px-4 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-2">
          <div className="w-3.5 h-3.5 rounded-full bg-[#FFDE00]" />
          <span className="text-lg font-bold font-heading text-[#2EA065]">테니스로그</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleStartNewMatchSetup}
            className="bg-[#2EA065] text-[#FFFFFF] text-xs font-bold px-2.5 py-1.5 rounded-lg flex items-center gap-1 shadow-xs cursor-pointer"
          >
            <span className="material-symbols-outlined text-sm">add</span>
            새 경기
          </button>
          <button
            onClick={() => setIsMobileMenuOpen(true)}
            className="text-[#FFFFFF] p-1.5 hover:bg-[#1C3B29] rounded-lg cursor-pointer flex items-center"
            title="메뉴 열기"
          >
            <span className="material-symbols-outlined text-2xl">menu</span>
          </button>
        </div>
      </header>

      {/* Sidebar */}
      <Sidebar
        activeView={activeView}
        onNavigate={(view) => setActiveView(view)}
        onStartNewMatch={handleStartNewMatchSetup}
        matches={matches}
        onMatchesLoaded={handleMatchesLoaded}
        isOpenMobile={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
      />

      {/* Main Content Area */}
      <main className="ml-0 md:ml-[240px] pt-14 md:pt-0 flex-1 min-h-screen flex flex-col overflow-x-hidden">
        {activeView === 'dashboard' && (
          <DashboardView
            matches={matches}
            onStartNewMatch={handleStartNewMatchSetup}
            onSelectMatch={handleSelectMatchCard}
            onDeleteMatch={handleDeleteMatch}
            onNavigate={(view) => setActiveView(view)}
            onMatchesLoaded={handleMatchesLoaded}
          />
        )}

        {activeView === 'matches' && (
          <MatchesListView
            matches={matches}
            onStartNewMatch={handleStartNewMatchSetup}
            onSelectMatch={handleSelectMatchCard}
            onDeleteMatch={handleDeleteMatch}
            onNavigate={(view) => setActiveView(view)}
          />
        )}

        {activeView === 'pmi-archive' && (
          <PMIArchiveView
            matches={matches}
            onStartNewMatch={handleStartNewMatchSetup}
            onSelectMatch={handleSelectMatchCard}
            onNavigate={(view) => setActiveView(view)}
          />
        )}
      </main>
    </div>
  );
}
