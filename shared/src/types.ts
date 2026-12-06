export const ROOM_POOL_POINTS = 2000;
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 10;
export const MIN_STAKE = 10;
export const MAX_STAKE = 200;
export const POINTS_DISCLAIMER = 'Points are for fun only and have no cash value.';

export const QUESTION_MULTIPLIERS = {
  NEXT_OVER_RUNS: 3.0,
  BOUNDARY: 2.0,
  WICKET: 2.0,
  BATTER_RUNS: 2.0,
} as const;

export const ROOM_MILESTONES = [
  {
    id: 'POWERPLAY_SURGE',
    label: 'Powerplay Surge (Overs 1–3)',
    description: 'Focus on early-over runs, crisp boundaries, and opening spells.',
  },
  {
    id: 'BOUNDARY_BLITZ',
    label: 'Boundary Blitz (4s & 6s)',
    description: 'Call big hits and high-scoring overs with your friends.',
  },
  {
    id: 'WICKET_WATCH',
    label: 'Wicket Watch (Breakthroughs)',
    description: 'Predict bowling pressure, wickets, and tight overs.',
  },
  {
    id: 'FULL_MATCH_RUN',
    label: 'Full Match Marathon',
    description: 'Play every single over from the first ball to the finish.',
  },
] as const;

export type RoomMilestoneId = (typeof ROOM_MILESTONES)[number]['id'];

export type MatchStatus = 'upcoming' | 'live' | 'completed';
export type RoomStatus = 'waiting' | 'active' | 'completed';
export type QuestionType = 'NEXT_OVER_RUNS' | 'BOUNDARY' | 'WICKET' | 'BATTER_RUNS';
export type QuestionStatus = 'open' | 'locked' | 'settled';

export interface MatchSummary {
  id: string;
  title: string;
  teams: [string, string];
  teamCodes: [string, string];
  venue: string;
  format: string;
  tournament: string;
  status: MatchStatus;
  startTime: string;
  isDemo: boolean;
  demoLabel?: string;
}

export interface BallEvent {
  index: number;
  innings: number;
  over: number;
  ball: number;
  batter: string;
  bowler: string;
  runs: number;
  extras: number;
  boundary: 4 | 6 | null;
  wicket: boolean;
  timestamp: string;
}

export interface InningsState {
  battingSide: string;
  bowlingSide: string;
  innings: number;
  score: number;
  wickets: number;
  overs: string;
  completedOvers: number;
  ballsInCurrentOver: number;
  currentBatter: string;
  currentBowler: string;
  nextOverIndex: number;
  isMatchComplete: boolean;
  lastBall: BallEvent | null;
  runRate: string;
}

export interface MatchDetail extends MatchSummary {
  totalOvers: number;
  openingBatters: [string, string];
  openingBowler: string;
  balls: BallEvent[];
}

export interface MatchFeedState {
  matchId: string;
  cursor: number;
  events: BallEvent[];
  inningsState: InningsState;
}

export interface MatchOverviewResponse {
  matchId: string;
  overview: string;
  source: 'llm' | 'template';
  generatedAt: string;
  scoreStrip: InningsState | null;
}

export interface PlayerPublic {
  id: string;
  displayName: string;
  isHost: boolean;
  balance: number;
  startingBalance: number;
  correctPredictions: number;
  totalPredictions: number;
  joinOrder: number;
}

export interface PredictionPublic {
  id: string;
  questionId: string;
  playerId: string;
  choice: string | null;
  stake: number;
  passed: boolean;
  payout: number | null;
  isCorrect: boolean | null;
}

export interface QuestionPublic {
  id: string;
  roomId: string;
  overIndex: number;
  type: QuestionType;
  prompt: string;
  options: string[];
  multiplier: number;
  targetBatter: string | null;
  targetBowler: string | null;
  status: QuestionStatus;
  opensAt: string;
  locksAt: string;
  triggerBallIndex: number;
  correctOption: string | null;
  myPrediction?: PredictionPublic | null;
}

export interface PlayerSettlementOutcome {
  playerId: string;
  displayName: string;
  choice: string | null;
  passed: boolean;
  stake: number;
  payout: number;
  net: number;
  isCorrect: boolean;
  newBalance: number;
}

export interface QuestionSettlementEvent {
  questionId: string;
  overIndex: number;
  type: QuestionType;
  prompt: string;
  correctOption: string;
  multiplier: number;
  playerResults: PlayerSettlementOutcome[];
}

export interface RoomStatePublic {
  code: string;
  matchId: string;
  matchTitle: string;
  milestone: string;
  status: RoomStatus;
  hostId: string;
  poolPoints: number;
  players: PlayerPublic[];
  leaderboard: PlayerPublic[];
  questions: QuestionPublic[];
  matchState: InningsState | null;
  recentBalls: BallEvent[];
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
}

export interface CreateRoomResponse {
  code: string;
  token: string;
  player: PlayerPublic;
  room: RoomStatePublic;
}

export interface JoinRoomResponse {
  code: string;
  token: string;
  player: PlayerPublic;
  room: RoomStatePublic;
}
