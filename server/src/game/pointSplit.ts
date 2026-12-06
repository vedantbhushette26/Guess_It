import { ROOM_POOL_POINTS } from '@guess-it/shared';

export interface PointSplitResult {
  totalPool: number;
  playerCount: number;
  perPlayer: number;
  remainder: number;
  hostPoints: number;
}

/**
 * Splits a room's point pool equally using integer math.
 * Any remainder goes to the host.
 */
export function splitRoomPoints(
  playerCount: number,
  totalPool: number = ROOM_POOL_POINTS
): PointSplitResult {
  if (!Number.isInteger(playerCount) || playerCount < 1) {
    throw new Error('Player count must be a positive integer');
  }
  if (!Number.isInteger(totalPool) || totalPool < 0) {
    throw new Error('Total pool must be a non-negative integer');
  }

  const perPlayer = Math.floor(totalPool / playerCount);
  const remainder = totalPool % playerCount;
  const hostPoints = perPlayer + remainder;

  return {
    totalPool,
    playerCount,
    perPlayer,
    remainder,
    hostPoints,
  };
}

export function formatSplitPreview(
  playerCount: number,
  totalPool: number = ROOM_POOL_POINTS
): string {
  const { perPlayer, hostPoints, remainder } = splitRoomPoints(playerCount, totalPool);
  const formattedPool = totalPool.toLocaleString('en-US');
  if (remainder === 0) {
    return `${formattedPool} ÷ ${playerCount} = ${perPlayer} each`;
  }
  return `${formattedPool} ÷ ${playerCount} = ${perPlayer} each, host gets ${hostPoints}`;
}
