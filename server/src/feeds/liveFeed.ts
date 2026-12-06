import type { MatchDetail, MatchFeedState, MatchSummary } from '@guess-it/shared';
import type { LiveFeedAdapter, LiveFeedConfig } from './types.js';

/**
 * Placeholder LiveFeed adapter defining the contract for future real-time cricket APIs.
 * Intentionally unimplemented in v1; use RecordedFeed for the demonstration.
 */
export class LiveFeed implements LiveFeedAdapter {
  readonly kind = 'live' as const;

  constructor(private readonly config: LiveFeedConfig = {}) {}

  listMatches(): MatchSummary[] {
    throw new Error('LiveFeed is not implemented in v1. Use RecordedFeed.');
  }

  getMatch(_id: string): MatchDetail | null {
    throw new Error('LiveFeed is not implemented in v1. Use RecordedFeed.');
  }

  getLatestState(_id: string, _cursor: number): MatchFeedState | null {
    throw new Error('LiveFeed is not implemented in v1. Use RecordedFeed.');
  }

  async connect(_matchId: string): Promise<void> {
    void this.config;
    throw new Error('LiveFeed is not implemented in v1. Use RecordedFeed.');
  }

  async disconnect(_matchId: string): Promise<void> {
    throw new Error('LiveFeed is not implemented in v1. Use RecordedFeed.');
  }
}
