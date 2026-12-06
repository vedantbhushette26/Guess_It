import type { Server, Socket } from 'socket.io';
import { heartbeatSchema, joinRoomChannelSchema } from '@guess-it/shared';
import { verifyPlayerToken } from '../auth/tokens.js';
import type { RoomService } from '../services/roomService.js';

export function registerSocketHandlers(io: Server, roomService: RoomService): void {
  io.on('connection', (socket: Socket) => {
    socket.on('join_room_channel', async (payload: unknown, ack?: (res: unknown) => void) => {
      const parsed = joinRoomChannelSchema.safeParse(payload);
      if (!parsed.success) {
        const errorMsg = parsed.error.issues[0]?.message ?? 'Invalid join_room_channel payload';
        ack?.({ ok: false, error: errorMsg });
        return;
      }

      const tokenData = verifyPlayerToken(parsed.data.token);
      if (!tokenData || tokenData.roomCode !== parsed.data.code) {
        ack?.({ ok: false, error: 'Unauthorized room session token' });
        return;
      }

      try {
        const roomState = await roomService.getRoomState(parsed.data.code, tokenData.playerId);
        await socket.join(`room:${parsed.data.code}`);
        ack?.({ ok: true, room: roomState });
      } catch (err) {
        ack?.({
          ok: false,
          error: err instanceof Error ? err.message : 'Unable to join room channel',
        });
      }
    });

    socket.on('heartbeat', (payload: unknown, ack?: (res: unknown) => void) => {
      const parsed = heartbeatSchema.safeParse(payload ?? {});
      if (!parsed.success) {
        ack?.({ ok: false, error: 'Invalid heartbeat payload' });
        return;
      }
      ack?.({ ok: true, serverTime: Date.now() });
    });
  });
}
