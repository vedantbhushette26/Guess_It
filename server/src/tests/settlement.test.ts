import { describe, expect, it } from 'vitest';
import type { BallEvent, InningsState } from '@guess-it/shared';
import {
  evaluateQuestionOutcome,
  generateQuestionsForOver,
  settleQuestionPure,
  sortLeaderboard,
} from '../game/index.js';

const sampleOverBalls: BallEvent[] = [
  { index: 0, innings: 1, over: 0, ball: 1, batter: 'Rohit Sharma', bowler: 'Shaheen Afridi', runs: 0, extras: 0, boundary: null, wicket: false, timestamp: '2027-02-14T13:30:03.000Z' },
  { index: 1, innings: 1, over: 0, ball: 2, batter: 'Rohit Sharma', bowler: 'Shaheen Afridi', runs: 4, extras: 0, boundary: 4, wicket: false, timestamp: '2027-02-14T13:30:06.000Z' },
  { index: 2, innings: 1, over: 0, ball: 3, batter: 'Rohit Sharma', bowler: 'Shaheen Afridi', runs: 6, extras: 0, boundary: 6, wicket: false, timestamp: '2027-02-14T13:30:09.000Z' },
  { index: 3, innings: 1, over: 0, ball: 4, batter: 'Rohit Sharma', bowler: 'Shaheen Afridi', runs: 1, extras: 0, boundary: null, wicket: false, timestamp: '2027-02-14T13:30:12.000Z' },
  { index: 4, innings: 1, over: 0, ball: 5, batter: 'Yashasvi Jaiswal', bowler: 'Shaheen Afridi', runs: 0, extras: 0, boundary: null, wicket: true, timestamp: '2027-02-14T13:30:15.000Z' },
  { index: 5, innings: 1, over: 0, ball: 6, batter: 'Virat Kohli', bowler: 'Shaheen Afridi', runs: 1, extras: 0, boundary: null, wicket: false, timestamp: '2027-02-14T13:30:18.000Z' },
];

describe('evaluateQuestionOutcome & settleQuestionPure', () => {
  it('settles NEXT_OVER_RUNS at 3.0x multiplier', () => {
    // 4 + 6 + 1 + 1 = 12 -> 10+
    const outcome = evaluateQuestionOutcome({ type: 'NEXT_OVER_RUNS' }, sampleOverBalls);
    expect(outcome).toBe('10+');

    const { correctOption, outcomes } = settleQuestionPure(
      { type: 'NEXT_OVER_RUNS', multiplier: 3.0 },
      sampleOverBalls,
      [
        { id: 'p1', playerId: 'u1', choice: '10+', stake: 50, passed: false },
        { id: 'p2', playerId: 'u2', choice: '5-9', stake: 50, passed: false },
        { id: 'p3', playerId: 'u3', choice: null, stake: 0, passed: true },
      ]
    );

    expect(correctOption).toBe('10+');
    expect(outcomes[0]).toMatchObject({ isCorrect: true, payout: 150, net: 100 });
    expect(outcomes[1]).toMatchObject({ isCorrect: false, payout: 0, net: -50 });
    expect(outcomes[2]).toMatchObject({ isCorrect: false, payout: 0, net: 0, passed: true });
  });

  it('evaluates BOUNDARY, WICKET, and BATTER_RUNS accurately at 2.0x', () => {
    expect(
      evaluateQuestionOutcome({ type: 'BOUNDARY', targetBatter: 'Rohit Sharma' }, sampleOverBalls)
    ).toBe('Yes');
    expect(
      evaluateQuestionOutcome({ type: 'BOUNDARY', targetBatter: 'Virat Kohli' }, sampleOverBalls)
    ).toBe('No');
    expect(evaluateQuestionOutcome({ type: 'WICKET' }, sampleOverBalls)).toBe('Yes');
    expect(
      evaluateQuestionOutcome({ type: 'BATTER_RUNS', targetBatter: 'Rohit Sharma' }, sampleOverBalls)
    ).toBe('Yes'); // 11 runs
    expect(
      evaluateQuestionOutcome({ type: 'BATTER_RUNS', targetBatter: 'Virat Kohli' }, sampleOverBalls)
    ).toBe('No'); // 1 run
  });
});

describe('generateQuestionsForOver', () => {
  it('generates at most 2 questions per over and prevents duplicates', () => {
    const state: InningsState = {
      battingSide: 'India',
      bowlingSide: 'Pakistan',
      innings: 1,
      score: 0,
      wickets: 0,
      overs: '0.0',
      completedOvers: 0,
      ballsInCurrentOver: 0,
      currentBatter: 'Rohit Sharma',
      currentBowler: 'Shaheen Afridi',
      nextOverIndex: 0,
      isMatchComplete: false,
      lastBall: null,
      runRate: '0.00',
    };

    const qs = generateQuestionsForOver({
      overIndex: 0,
      inningsState: state,
      triggerBallIndex: 0,
      opensAt: new Date(),
      locksAt: new Date(Date.now() + 10000),
    });
    expect(qs).toHaveLength(2);
    expect(new Set(qs.map((q) => q.type)).size).toBe(2);

    // Calling again with existing types produces 0 questions
    const dupes = generateQuestionsForOver({
      overIndex: 0,
      inningsState: state,
      existingTypesForOver: new Set(qs.map((q) => q.type)),
      triggerBallIndex: 0,
      opensAt: new Date(),
      locksAt: new Date(Date.now() + 10000),
    });
    expect(dupes).toHaveLength(0);
  });
});

describe('sortLeaderboard', () => {
  it('sorts by balance DESC, correctPredictions DESC, joinOrder ASC', () => {
    const sorted = sortLeaderboard([
      { id: 'c', balance: 500, correctPredictions: 1, joinOrder: 3 },
      { id: 'b', balance: 500, correctPredictions: 2, joinOrder: 2 },
      { id: 'a', balance: 500, correctPredictions: 2, joinOrder: 1 },
      { id: 'top', balance: 800, correctPredictions: 1, joinOrder: 4 },
    ]);
    expect(sorted.map((p) => p.id)).toEqual(['top', 'a', 'b', 'c']);
  });
});
