import { Router, type Request, type Response, type NextFunction } from 'express';
import rateLimit from 'express-rate-limit';
import type { Server } from 'socket.io';
import {
  createRoomSchema,
  joinRoomSchema,
  roomCodeSchema,
  submitPredictionSchema,
  umpiChatSchema,
} from '@guess-it/shared';
import type { RecordedFeed } from '../feeds/recordedFeed.js';
import { getMatchOverview } from '../ai/overviewAdapter.js';
import { askYourUmpi } from '../ai/umpiAdapter.js';
import { extractBearerToken, verifyPlayerToken } from '../auth/tokens.js';
import { AppError, type RoomService } from '../services/roomService.js';

export function createApiRouter(params: {
  feed: RecordedFeed;
  roomService: RoomService;
  io: Server;
}): Router {
  const { feed, roomService, io } = params;
  const router = Router();

  const joinLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many join attempts. Please wait a moment and try again.' },
  });

  const predictionLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many prediction requests. Slow down slightly.' },
  });

  router.get('/health', (_req, res) => {
    res.json({ ok: true, service: 'guess-it-server', timestamp: new Date().toISOString() });
  });

  router.get('/matches', (_req, res) => {
    res.json({ matches: feed.listMatches() });
  });

  router.get('/matches/:id/overview', async (req, res, next) => {
    try {
      const match = feed.getMatch(req.params.id);
      if (!match) {
        throw new AppError(404, 'Match not found');
      }
      const state = feed.getLatestState(match.id, -1);
      const overview = await getMatchOverview(match, state?.inningsState ?? null);
      res.json(overview);
    } catch (err) {
      next(err);
    }
  });

  router.post('/rooms', async (req, res, next) => {
    try {
      const parsed = createRoomSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new AppError(400, parsed.error.issues[0]?.message ?? 'Invalid room request');
      }
      const result = await roomService.createRoom(
        parsed.data.matchId,
        parsed.data.hostName,
        parsed.data.milestone
      );
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post('/rooms/:code/join', joinLimiter, async (req, res, next) => {
    try {
      const codeParsed = roomCodeSchema.safeParse(req.params.code);
      if (!codeParsed.success) {
        throw new AppError(400, codeParsed.error.issues[0]?.message ?? 'Invalid room code');
      }

      const bodyParsed = joinRoomSchema.safeParse(req.body);
      if (!bodyParsed.success) {
        throw new AppError(400, bodyParsed.error.issues[0]?.message ?? 'Invalid display name');
      }

      const result = await roomService.joinRoom(codeParsed.data, bodyParsed.data.displayName);

      io.to(`room:${result.code}`).emit('player_joined', {
        player: result.player,
        players: result.room.players,
      });
      io.to(`room:${result.code}`).emit('leaderboard_updated', {
        leaderboard: result.room.leaderboard,
      });

      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.get('/rooms/:code', async (req, res, next) => {
    try {
      const codeParsed = roomCodeSchema.safeParse(req.params.code);
      if (!codeParsed.success) {
        throw new AppError(400, codeParsed.error.issues[0]?.message ?? 'Invalid room code');
      }

      const token = extractBearerToken(req.headers.authorization);
      const payload = token ? verifyPlayerToken(token) : null;
      const playerId = payload && payload.roomCode === codeParsed.data ? payload.playerId : undefined;

      const roomState = await roomService.getRoomState(codeParsed.data, playerId);
      res.json({ room: roomState });
    } catch (err) {
      next(err);
    }
  });

  router.post('/rooms/:code/start', async (req, res, next) => {
    try {
      const codeParsed = roomCodeSchema.safeParse(req.params.code);
      if (!codeParsed.success) {
        throw new AppError(400, codeParsed.error.issues[0]?.message ?? 'Invalid room code');
      }

      const token = extractBearerToken(req.headers.authorization);
      const payload = token ? verifyPlayerToken(token) : null;
      if (!payload || payload.roomCode !== codeParsed.data) {
        throw new AppError(401, 'Valid room session token is required');
      }
      if (!payload.isHost) {
        throw new AppError(403, 'Only the host can start the game');
      }

      const { roomState, openedQuestions } = await roomService.startRoom(
        codeParsed.data,
        payload.playerId
      );

      io.to(`room:${roomState.code}`).emit('room_started', {
        room: roomState,
      });
      io.to(`room:${roomState.code}`).emit('leaderboard_updated', {
        leaderboard: roomState.leaderboard,
      });
      for (const q of openedQuestions) {
        io.to(`room:${roomState.code}`).emit('question_opened', q);
      }

      res.json({ room: roomState });
    } catch (err) {
      next(err);
    }
  });

  router.post('/rooms/:code/predictions', predictionLimiter, async (req, res, next) => {
    try {
      const codeParsed = roomCodeSchema.safeParse(req.params.code);
      if (!codeParsed.success) {
        throw new AppError(400, codeParsed.error.issues[0]?.message ?? 'Invalid room code');
      }

      const token = extractBearerToken(req.headers.authorization);
      const payload = token ? verifyPlayerToken(token) : null;
      if (!payload || payload.roomCode !== codeParsed.data) {
        throw new AppError(401, 'Valid room session token for this room is required');
      }

      const bodyParsed = submitPredictionSchema.safeParse(req.body);
      if (!bodyParsed.success) {
        throw new AppError(
          400,
          bodyParsed.error.issues[0]?.message ?? 'Invalid prediction payload'
        );
      }

      const result = await roomService.submitPrediction(
        codeParsed.data,
        payload.playerId,
        bodyParsed.data
      );

      io.to(`room:${codeParsed.data}`).emit('leaderboard_updated', {
        leaderboard: result.leaderboard,
      });

      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post('/rooms/:code/leave', async (req, res, next) => {
    try {
      const codeParsed = roomCodeSchema.safeParse(req.params.code);
      if (!codeParsed.success) {
        throw new AppError(400, codeParsed.error.issues[0]?.message ?? 'Invalid room code');
      }

      const token = extractBearerToken(req.headers.authorization);
      const payload = token ? verifyPlayerToken(token) : null;
      if (!payload || payload.roomCode !== codeParsed.data) {
        throw new AppError(401, 'Valid room session token is required');
      }

      const result = await roomService.leaveRoom(codeParsed.data, payload.playerId);

      if (result.room) {
        io.to(`room:${codeParsed.data}`).emit('player_joined', {
          players: result.room.players,
        });
        io.to(`room:${codeParsed.data}`).emit('leaderboard_updated', {
          leaderboard: result.room.leaderboard,
        });
      }

      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  const umpiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many questions to Your Umpi. Please wait a moment.' },
  });

  router.post('/chat/umpi', umpiLimiter, async (req, res, next) => {
    try {
      const parsed = umpiChatSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new AppError(400, parsed.error.issues[0]?.message ?? 'Invalid question');
      }
      const reply = await askYourUmpi(parsed.data);
      res.json(reply);
    } catch (err) {
      next(err);
    }
  });

  router.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({ error: err.message });
      return;
    }
    console.error('[API Error]', err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return router;
}
