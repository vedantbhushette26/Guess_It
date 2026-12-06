import type { Server } from 'socket.io';
import { prisma } from '../db.js';
import type { RecordedFeed } from '../feeds/recordedFeed.js';
import type { RoomService } from './roomService.js';

export function attachGameEngine(
  io: Server,
  feed: RecordedFeed,
  roomService: RoomService
): () => void {
  // Strict sequential queue ensures over_completed (settlement + leaderboard update)
  // always finishes completely before over_break_started opens the next over's question,
  // preventing SQLite concurrent write conflicts.
  let queue: Promise<void> = Promise.resolve();

  const handleEvent = async (
    event: Parameters<Parameters<RecordedFeed['onTick']>[0]>[0]
  ) => {
    try {
      if (event.kind === 'over_break_started') {
        const activeRooms = await prisma.room.findMany({
          where: { matchId: event.matchId, status: 'active' },
          select: { id: true, code: true },
        });

        for (const room of activeRooms) {
          const opened = await roomService.openQuestionsForRoomOver(
            room.id,
            event.overIndex,
            event.inningsState,
            new Date(),
            new Date(event.nextBallAtMs)
          );
          for (const q of opened) {
            io.to(`room:${room.code}`).emit('question_opened', q);
          }
          io.to(`room:${room.code}`).emit('match_state', {
            inningsState: event.inningsState,
            lastBall: null,
          });
        }
        return;
      }

      if (event.kind === 'ball_delivered') {
        if (event.ball && event.ball.ball === 1) {
          const lockedRooms = await roomService.lockQuestionsForOver(
            event.matchId,
            event.overIndex
          );
          for (const item of lockedRooms) {
            for (const questionId of item.questionIds) {
              io.to(`room:${item.code}`).emit('question_locked', {
                questionId,
                overIndex: event.overIndex,
              });
            }
          }
        }

        const activeRooms = await prisma.room.findMany({
          where: { matchId: event.matchId, status: 'active' },
          select: { code: true },
        });
        for (const room of activeRooms) {
          io.to(`room:${room.code}`).emit('match_state', {
            inningsState: event.inningsState,
            lastBall: event.ball ?? null,
          });
        }
        return;
      }

      if (event.kind === 'over_completed' && event.overBalls) {
        const settlements = await roomService.settleQuestionsForOver(
          event.matchId,
          event.overIndex,
          event.overBalls
        );
        for (const item of settlements) {
          io.to(`room:${item.code}`).emit('question_settled', item.settlement);
          io.to(`room:${item.code}`).emit('leaderboard_updated', {
            leaderboard: item.leaderboard,
          });
        }
        return;
      }

      if (event.kind === 'match_completed') {
        const completedCodes = await roomService.completeRoomsForMatch(event.matchId);
        for (const code of completedCodes) {
          const state = await roomService.getRoomState(code);
          io.to(`room:${code}`).emit('match_state', {
            inningsState: event.inningsState,
            lastBall: event.inningsState.lastBall,
            roomStatus: 'completed',
          });
          io.to(`room:${code}`).emit('leaderboard_updated', {
            leaderboard: state.leaderboard,
          });
        }
      }
    } catch (err) {
      console.error('[GameEngine] Error handling feed event:', err);
    }
  };

  return feed.onTick((event) => {
    queue = queue.then(() => handleEvent(event));
  });
}
