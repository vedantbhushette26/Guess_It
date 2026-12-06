import { create } from 'zustand';
import type {
  BallEvent,
  InningsState,
  PlayerPublic,
  PredictionPublic,
  QuestionPublic,
  QuestionSettlementEvent,
  RoomStatePublic,
} from '@guess-it/shared';

export interface SessionInfo {
  code: string;
  token: string;
  playerId: string;
  displayName: string;
  isHost: boolean;
}

const SESSION_KEY_PREFIX = 'guess_it_session_';
const LAST_CODE_KEY = 'guess_it_last_room';

export function saveSessionToStorage(session: SessionInfo): void {
  try {
    sessionStorage.setItem(`${SESSION_KEY_PREFIX}${session.code}`, JSON.stringify(session));
    sessionStorage.setItem(LAST_CODE_KEY, session.code);
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

export function loadSessionFromStorage(code: string): SessionInfo | null {
  try {
    const raw = sessionStorage.getItem(`${SESSION_KEY_PREFIX}${code}`);
    if (!raw) return null;
    return JSON.parse(raw) as SessionInfo;
  } catch {
    return null;
  }
}

export function clearSessionFromStorage(code: string): void {
  try {
    sessionStorage.removeItem(`${SESSION_KEY_PREFIX}${code}`);
  } catch {
    // Ignore storage errors
  }
}

interface GameStoreState {
  session: SessionInfo | null;
  room: RoomStatePublic | null;
  latestSettlement: QuestionSettlementEvent | null;
  isConnected: boolean;

  setSession: (session: SessionInfo | null) => void;
  setRoom: (room: RoomStatePublic | null) => void;
  setConnected: (connected: boolean) => void;
  clearSettlement: () => void;

  applyPlayerJoined: (players: PlayerPublic[]) => void;
  applyRoomStarted: (room: RoomStatePublic) => void;
  applyQuestionOpened: (question: QuestionPublic) => void;
  applyQuestionLocked: (questionId: string) => void;
  applyQuestionSettled: (settlement: QuestionSettlementEvent) => void;
  applyLeaderboardUpdated: (leaderboard: PlayerPublic[]) => void;
  applyMatchState: (payload: {
    inningsState: InningsState;
    lastBall: BallEvent | null;
    roomStatus?: 'waiting' | 'active' | 'completed';
  }) => void;
  applyMyPrediction: (prediction: PredictionPublic, updatedPlayer: PlayerPublic) => void;
  reset: () => void;
}

export const useGameStore = create<GameStoreState>((set) => ({
  session: null,
  room: null,
  latestSettlement: null,
  isConnected: false,

  setSession: (session) => {
    if (session) saveSessionToStorage(session);
    set({ session });
  },

  setRoom: (room) => set({ room }),
  setConnected: (isConnected) => set({ isConnected }),
  clearSettlement: () => set({ latestSettlement: null }),

  applyPlayerJoined: (players) =>
    set((state) => {
      if (!state.room) return state;
      return {
        room: {
          ...state.room,
          players,
        },
      };
    }),

  applyRoomStarted: (room) => set({ room }),

  applyQuestionOpened: (question) =>
    set((state) => {
      if (!state.room) return state;
      const exists = state.room.questions.some((q) => q.id === question.id);
      const questions = exists
        ? state.room.questions.map((q) => (q.id === question.id ? { ...q, ...question } : q))
        : [...state.room.questions, question];
      return {
        room: {
          ...state.room,
          questions,
        },
      };
    }),

  applyQuestionLocked: (questionId) =>
    set((state) => {
      if (!state.room) return state;
      return {
        room: {
          ...state.room,
          questions: state.room.questions.map((q) =>
            q.id === questionId && q.status === 'open' ? { ...q, status: 'locked' } : q
          ),
        },
      };
    }),

  applyQuestionSettled: (settlement) =>
    set((state) => {
      if (!state.room) return { latestSettlement: settlement };
      const myId = state.session?.playerId;
      const myRes = myId ? settlement.playerResults.find((r) => r.playerId === myId) : undefined;

      return {
        latestSettlement: settlement,
        room: {
          ...state.room,
          questions: state.room.questions.map((q) =>
            q.id === settlement.questionId
              ? {
                  ...q,
                  status: 'settled',
                  correctOption: settlement.correctOption,
                  myPrediction:
                    q.myPrediction && myRes
                      ? {
                          ...q.myPrediction,
                          payout: myRes.payout,
                          isCorrect: myRes.isCorrect,
                        }
                      : q.myPrediction,
                }
              : q
          ),
        },
      };
    }),

  applyLeaderboardUpdated: (leaderboard) =>
    set((state) => {
      if (!state.room) return state;
      const byId = new Map(leaderboard.map((p) => [p.id, p]));
      return {
        room: {
          ...state.room,
          leaderboard,
          players: state.room.players.map((p) => byId.get(p.id) ?? p),
        },
      };
    }),

  applyMatchState: ({ inningsState, lastBall, roomStatus }) =>
    set((state) => {
      if (!state.room) return state;
      const existingBalls = state.room.recentBalls;
      const shouldAppend =
        lastBall && !existingBalls.some((b) => b.index === lastBall.index);
      const recentBalls = shouldAppend
        ? [...existingBalls, lastBall].slice(-12)
        : existingBalls;

      return {
        room: {
          ...state.room,
          matchState: inningsState,
          recentBalls,
          status: roomStatus ?? state.room.status,
        },
      };
    }),

  applyMyPrediction: (prediction, updatedPlayer) =>
    set((state) => {
      if (!state.room) return state;
      return {
        room: {
          ...state.room,
          players: state.room.players.map((p) =>
            p.id === updatedPlayer.id ? updatedPlayer : p
          ),
          leaderboard: state.room.leaderboard.map((p) =>
            p.id === updatedPlayer.id ? updatedPlayer : p
          ),
          questions: state.room.questions.map((q) =>
            q.id === prediction.questionId ? { ...q, myPrediction: prediction } : q
          ),
        },
      };
    }),

  reset: () => set({ session: null, room: null, latestSettlement: null }),
}));
