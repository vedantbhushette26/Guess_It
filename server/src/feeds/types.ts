import type { BallEvent, InningsState, MatchDetail, MatchFeedState, MatchSummary } from '@guess-it/shared';

export interface MatchFeed {
  listMatches(): MatchSummary[];
  getMatch(id: string): MatchDetail | null;
  getLatestState(id: string, cursor: number): MatchFeedState | null;
}

export interface LiveFeedConfig {
  apiKey?: string;
  endpointUrl?: string;
  pollIntervalMs?: number;
}

/**
 * Interface for future real-time cricket data API integration (not implemented in v1).
 */
export interface LiveFeedAdapter extends MatchFeed {
  readonly kind: 'live';
  connect(matchId: string): Promise<void>;
  disconnect(matchId: string): Promise<void>;
}
