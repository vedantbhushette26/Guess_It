export interface LeaderboardSortable {
  balance: number;
  correctPredictions: number;
  joinOrder: number;
}

/**
 * Sorts players by:
 * 1. Points (balance) descending
 * 2. Correct predictions descending
 * 3. Join order ascending
 */
export function sortLeaderboard<T extends LeaderboardSortable>(players: readonly T[]): T[] {
  return [...players].sort((a, b) => {
    if (b.balance !== a.balance) {
      return b.balance - a.balance;
    }
    if (b.correctPredictions !== a.correctPredictions) {
      return b.correctPredictions - a.correctPredictions;
    }
    return a.joinOrder - b.joinOrder;
  });
}
