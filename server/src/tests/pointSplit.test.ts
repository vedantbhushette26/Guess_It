import { describe, expect, it } from 'vitest';
import { formatSplitPreview, splitRoomPoints } from '../game/pointSplit.js';

describe('splitRoomPoints', () => {
  it('splits 2000 points equally among 2 players', () => {
    const res = splitRoomPoints(2, 2000);
    expect(res).toEqual({
      totalPool: 2000,
      playerCount: 2,
      perPlayer: 1000,
      remainder: 0,
      hostPoints: 1000,
    });
  });

  it('gives integer remainder to host when 3 players join (666 each, host gets 668)', () => {
    const res = splitRoomPoints(3, 2000);
    expect(res).toEqual({
      totalPool: 2000,
      playerCount: 3,
      perPlayer: 666,
      remainder: 2,
      hostPoints: 668,
    });
    expect(res.hostPoints + res.perPlayer * 2).toBe(2000);
    expect(formatSplitPreview(3, 2000)).toBe('2,000 ÷ 3 = 666 each, host gets 668');
  });

  it('preserves exact sum of 2000 across 1..10 players', () => {
    for (let count = 1; count <= 10; count++) {
      const res = splitRoomPoints(count, 2000);
      const totalDistributed = res.hostPoints + res.perPlayer * (count - 1);
      expect(totalDistributed).toBe(2000);
      expect(res.hostPoints).toBeGreaterThanOrEqual(res.perPlayer);
    }
  });

  it('throws on invalid player count', () => {
    expect(() => splitRoomPoints(0)).toThrow();
    expect(() => splitRoomPoints(-2)).toThrow();
  });
});
