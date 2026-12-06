import type {
  CreateRoomResponse,
  JoinRoomResponse,
  MatchOverviewResponse,
  MatchSummary,
  PlayerPublic,
  PredictionPublic,
  RoomStatePublic,
  SubmitPredictionInput,
} from '@guess-it/shared';

const API_BASE = import.meta.env.VITE_API_URL ?? '/api';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
  });

  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  listMatches(): Promise<{ matches: MatchSummary[] }> {
    return request('/matches');
  },

  getMatchOverview(matchId: string): Promise<MatchOverviewResponse> {
    return request(`/matches/${encodeURIComponent(matchId)}/overview`);
  },

  createRoom(matchId: string, hostName: string, milestone: string): Promise<CreateRoomResponse> {
    return request('/rooms', {
      method: 'POST',
      body: JSON.stringify({ matchId, hostName, milestone }),
    });
  },

  joinRoom(code: string, displayName: string): Promise<JoinRoomResponse> {
    return request(`/rooms/${encodeURIComponent(code)}/join`, {
      method: 'POST',
      body: JSON.stringify({ displayName }),
    });
  },

  getRoomState(code: string, token?: string | null): Promise<{ room: RoomStatePublic }> {
    return request(`/rooms/${encodeURIComponent(code)}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  },

  startRoom(code: string, token: string): Promise<{ room: RoomStatePublic }> {
    return request(`/rooms/${encodeURIComponent(code)}/start`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  submitPrediction(
    code: string,
    token: string,
    payload: SubmitPredictionInput
  ): Promise<{
    prediction: PredictionPublic;
    player: PlayerPublic;
    leaderboard: PlayerPublic[];
  }> {
    return request(`/rooms/${encodeURIComponent(code)}/predictions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  },

  leaveRoom(
    code: string,
    token: string
  ): Promise<{ left: boolean; roomClosed: boolean }> {
    return request(`/rooms/${encodeURIComponent(code)}/leave`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  askUmpi(
    message: string,
    history?: Array<{ role: 'user' | 'assistant'; text: string }>
  ): Promise<{ reply: string; source: 'llm' | 'fallback' }> {
    return request('/chat/umpi', {
      method: 'POST',
      body: JSON.stringify({ message, history }),
    });
  },
};
