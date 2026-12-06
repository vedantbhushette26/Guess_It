import fs from 'fs';
import path from 'path';
import type {
  BallEvent,
  InningsState,
  MatchDetail,
  MatchFeedState,
  MatchSummary,
} from '@guess-it/shared';
import type { MatchFeed } from './types.js';

export interface ReplayClockState {
  matchId: string;
  /** Index of the last ball delivered (-1 means match replay is before ball 0) */
  cursor: number;
  /** Whether the match is currently in the pre-over prediction window */
  inOverBreak: boolean;
  /** Timestamp when the current over break ends and the next ball delivers */
  nextBallAtMs: number;
  /** Current over index awaiting or in progress */
  activeOverIndex: number;
  isComplete: boolean;
  startedAtMs: number;
}

export interface RecordedFeedOptions {
  dataDir: string;
  ballIntervalMs?: number;
  overBreakMs?: number;
  autoStart?: boolean;
}

export type FeedTickListener = (event: {
  matchId: string;
  kind: 'over_break_started' | 'ball_delivered' | 'over_completed' | 'match_completed';
  overIndex: number;
  ball?: BallEvent;
  overBalls?: BallEvent[];
  inningsState: InningsState;
  nextBallAtMs: number;
}) => void;

export function computeInningsState(
  match: MatchDetail,
  deliveredBalls: BallEvent[],
  upcomingOverIndex?: number
): InningsState {
  const battingSide = match.teams[0];
  const bowlingSide = match.teams[1];

  if (deliveredBalls.length === 0) {
    return {
      battingSide,
      bowlingSide,
      innings: 1,
      score: 0,
      wickets: 0,
      overs: '0.0',
      completedOvers: 0,
      ballsInCurrentOver: 0,
      currentBatter: match.openingBatters[0],
      currentBowler: match.openingBowler,
      nextOverIndex: 0,
      isMatchComplete: match.status === 'completed' || match.balls.length === 0,
      lastBall: null,
      runRate: '0.00',
    };
  }

  let score = 0;
  let wickets = 0;
  for (const b of deliveredBalls) {
    score += b.runs + b.extras;
    if (b.wicket) wickets += 1;
  }

  const lastBall = deliveredBalls[deliveredBalls.length - 1];
  const legalBallsCount = deliveredBalls.length;
  const completedOvers = Math.floor(legalBallsCount / 6);
  const ballsInCurrentOver = legalBallsCount % 6;
  const overs = `${completedOvers}.${ballsInCurrentOver}`;
  const oversDecimal = completedOvers + ballsInCurrentOver / 6;
  const runRate = oversDecimal > 0 ? (score / oversDecimal).toFixed(2) : '0.00';

  const isMatchComplete = deliveredBalls.length >= match.balls.length;
  const nextOverIndex =
    upcomingOverIndex !== undefined
      ? upcomingOverIndex
      : ballsInCurrentOver === 0
      ? completedOvers
      : completedOvers + 1;

  // Determine current batter & bowler for live display and upcoming over questions
  // Note: At the start of an over break (ballsInCurrentOver === 0), we reveal only the
  // incoming bowler & facing batter names (standard pre-over announcement), never ball outcomes.
  let currentBatter = lastBall.batter;
  let currentBowler = lastBall.bowler;

  if (!isMatchComplete && ballsInCurrentOver === 0) {
    const nextBall = match.balls[deliveredBalls.length];
    if (nextBall) {
      currentBatter = nextBall.batter;
      currentBowler = nextBall.bowler;
    }
  }

  return {
    battingSide,
    bowlingSide,
    innings: lastBall.innings,
    score,
    wickets,
    overs,
    completedOvers,
    ballsInCurrentOver,
    currentBatter,
    currentBowler,
    nextOverIndex,
    isMatchComplete,
    lastBall,
    runRate,
  };
}

export class RecordedFeed implements MatchFeed {
  private readonly matches = new Map<string, MatchDetail>();
  private readonly clocks = new Map<string, ReplayClockState>();
  private readonly listeners = new Set<FeedTickListener>();
  private readonly ballIntervalMs: number;
  private readonly overBreakMs: number;
  private timer: NodeJS.Timeout | null = null;

  constructor(options: RecordedFeedOptions) {
    this.ballIntervalMs = options.ballIntervalMs ?? 3000;
    this.overBreakMs = options.overBreakMs ?? 20000;
    this.loadMatches(options.dataDir);
    if (options.autoStart !== false) {
      this.startClock();
    }
  }

  private loadMatches(dataDir: string): void {
    if (!fs.existsSync(dataDir)) {
      return;
    }
    const files = fs.readdirSync(dataDir).filter((f) => f.endsWith('.json'));
    for (const file of files) {
      const raw = fs.readFileSync(path.join(dataDir, file), 'utf-8');
      const parsed = JSON.parse(raw) as MatchDetail;
      this.matches.set(parsed.id, parsed);

      if (parsed.status === 'live' && parsed.balls.length > 0) {
        const now = Date.now();
        this.clocks.set(parsed.id, {
          matchId: parsed.id,
          cursor: -1,
          inOverBreak: true,
          nextBallAtMs: now + this.overBreakMs,
          activeOverIndex: 0,
          isComplete: false,
          startedAtMs: now,
        });
      }
    }
  }

  onTick(listener: FeedTickListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(event: Parameters<FeedTickListener>[0]): void {
    for (const listener of this.listeners) {
      listener(event);
    }
  }

  startClock(): void {
    if (this.timer) return;
    this.timer = setInterval(() => {
      this.tick(Date.now());
    }, 250);
  }

  stopClock(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  /**
   * Resets a live match replay clock to the start of over 0 (for demo convenience when
   * a new room starts on a finished replay or wants a fresh start).
   */
  resetReplay(
    matchId: string,
    now = Date.now(),
    emitBreakEvent = true
  ): ReplayClockState | null {
    const match = this.matches.get(matchId);
    if (!match || match.balls.length === 0) return null;

    const clock: ReplayClockState = {
      matchId,
      cursor: -1,
      inOverBreak: true,
      nextBallAtMs: now + this.overBreakMs,
      activeOverIndex: 0,
      isComplete: false,
      startedAtMs: now,
    };
    this.clocks.set(matchId, clock);
    if (emitBreakEvent) {
      const inningsState = computeInningsState(match, [], 0);
      this.emit({
        matchId,
        kind: 'over_break_started',
        overIndex: 0,
        inningsState,
        nextBallAtMs: clock.nextBallAtMs,
      });
    }
    return clock;
  }

  getClockState(matchId: string): ReplayClockState | null {
    return this.clocks.get(matchId) ?? null;
  }

  tick(now = Date.now()): void {
    for (const [matchId, clock] of this.clocks.entries()) {
      const match = this.matches.get(matchId);
      if (!match || clock.isComplete) continue;

      if (now < clock.nextBallAtMs) continue;

      const nextIndex = clock.cursor + 1;
      if (nextIndex >= match.balls.length) {
        clock.isComplete = true;
        const inningsState = computeInningsState(match, match.balls);
        this.emit({
          matchId,
          kind: 'match_completed',
          overIndex: clock.activeOverIndex,
          inningsState,
          nextBallAtMs: now,
        });
        continue;
      }

      const ball = match.balls[nextIndex];
      clock.cursor = nextIndex;
      clock.inOverBreak = false;
      clock.activeOverIndex = ball.over;

      const deliveredBalls = match.balls.slice(0, nextIndex + 1);
      const isOverComplete = (nextIndex + 1) % 6 === 0;
      const isMatchComplete = nextIndex + 1 >= match.balls.length;

      const inningsState = computeInningsState(match, deliveredBalls);

      this.emit({
        matchId,
        kind: 'ball_delivered',
        overIndex: ball.over,
        ball,
        inningsState,
        nextBallAtMs: isMatchComplete
          ? now
          : isOverComplete
          ? now + this.overBreakMs
          : now + this.ballIntervalMs,
      });

      if (isOverComplete) {
        const overBalls = match.balls.slice(nextIndex - 5, nextIndex + 1);
        this.emit({
          matchId,
          kind: 'over_completed',
          overIndex: ball.over,
          overBalls,
          inningsState,
          nextBallAtMs: now + this.overBreakMs,
        });

        if (isMatchComplete) {
          clock.isComplete = true;
          this.emit({
            matchId,
            kind: 'match_completed',
            overIndex: ball.over,
            inningsState,
            nextBallAtMs: now,
          });
        } else {
          const nextOver = ball.over + 1;
          clock.inOverBreak = true;
          clock.activeOverIndex = nextOver;
          clock.nextBallAtMs = now + this.overBreakMs;
          const nextOverState = computeInningsState(match, deliveredBalls, nextOver);
          this.emit({
            matchId,
            kind: 'over_break_started',
            overIndex: nextOver,
            inningsState: nextOverState,
            nextBallAtMs: clock.nextBallAtMs,
          });
        }
      } else {
        clock.nextBallAtMs = now + this.ballIntervalMs;
      }
    }
  }

  listMatches(): MatchSummary[] {
    return Array.from(this.matches.values()).map((m) => ({
      id: m.id,
      title: m.title,
      teams: m.teams,
      teamCodes: m.teamCodes,
      venue: m.venue,
      format: m.format,
      tournament: m.tournament,
      status: m.status,
      startTime: m.startTime,
      isDemo: m.isDemo,
      demoLabel: m.demoLabel,
    }));
  }

  getMatch(id: string): MatchDetail | null {
    return this.matches.get(id) ?? null;
  }

  /**
   * Returns only delivered ball events up to the current server clock cursor.
   * Future balls are never exposed.
   */
  getLatestState(id: string, afterCursor = -1): MatchFeedState | null {
    const match = this.matches.get(id);
    if (!match) return null;

    const clock = this.clocks.get(id);
    const currentCursor =
      match.status === 'completed'
        ? match.balls.length - 1
        : clock
        ? clock.cursor
        : -1;

    const deliveredBalls =
      currentCursor >= 0 ? match.balls.slice(0, currentCursor + 1) : [];
    const events = deliveredBalls.filter((b) => b.index > afterCursor);
    const inningsState = computeInningsState(
      match,
      deliveredBalls,
      clock?.activeOverIndex
    );

    return {
      matchId: id,
      cursor: currentCursor,
      events,
      inningsState,
    };
  }

  getOverBalls(id: string, overIndex: number): BallEvent[] {
    const match = this.matches.get(id);
    if (!match) return [];
    const clock = this.clocks.get(id);
    const currentCursor = clock ? clock.cursor : match.balls.length - 1;
    const delivered = currentCursor >= 0 ? match.balls.slice(0, currentCursor + 1) : [];
    return delivered.filter((b) => b.over === overIndex);
  }
}
