export type MatchFormat = 'singles' | 'doubles';
export type CourtSurface = 'Grass Court' | 'Clay Court' | 'Hard Court' | 'Carpet' | '잔디 코트' | '클레이 코트' | '하드 코트' | '카펫 코트';

export interface MatchStats {
  aces: number;
  winners: number;
  unforcedErrors: number;
  forcedErrors: number;
}

export interface PMIJournal {
  plus: string;
  minus: string;
  improve: string;
  duration?: string;
  date?: string;
  matchTitle?: string;
}

export interface SetScore {
  me: number;
  opp: number;
}

export interface Match {
  id: string;
  date: string;
  time: string;
  format: MatchFormat;
  myTeam: string[];
  opponents: string[];
  surface: CourtSurface;
  result: 'Win' | 'Loss' | '승리' | '패배';
  scoreString: string;
  sets: SetScore[];
  stats: MatchStats;
  pmiJournal?: PMIJournal;
  loggedBy: string;
  venue?: string;
}

export interface MatchSetupData {
  format: MatchFormat;
  myName: string;
  partnerName: string;
  opp1Name: string;
  opp2Name: string;
  surface: CourtSurface;
  matchDate?: string;
}

export type PointType = 'winner' | 'ace' | 'ufe' | 'forcedError' | 'fault';

export interface PointHistoryItem {
  id: string;
  type: PointType;
  scoredBy: 'me' | 'opp';
  mePointsBefore: string;
  oppPointsBefore: string;
  setIndex: number;
  meGamesBefore: number;
  oppGamesBefore: number;
}

export type ActiveView = 
  | 'dashboard'
  | 'matches'
  | 'match-setup'
  | 'live-logger'
  | 'set-result'
  | 'pmi-journal'
  | 'pmi-archive';

