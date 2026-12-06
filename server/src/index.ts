import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import { Server } from 'socket.io';
import { config } from './config.js';
import { RecordedFeed } from './feeds/recordedFeed.js';
import { RoomService } from './services/roomService.js';
import { attachGameEngine } from './services/gameEngine.js';
import { createApiRouter } from './routes/api.js';
import { registerSocketHandlers } from './socket/handlers.js';
import { prisma } from './db.js';

export function createAppServer(options?: {
  ballIntervalMs?: number;
  overBreakMs?: number;
  autoStartFeed?: boolean;
}) {
  const app = express();
  const httpServer = http.createServer(app);

  const io = new Server(httpServer, {
    cors: {
      origin: config.clientOrigin,
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  app.use(
    cors({
      origin: config.clientOrigin,
      credentials: true,
    })
  );
  app.use(express.json());

  const feed = new RecordedFeed({
    dataDir: config.matchesDataDir,
    ballIntervalMs: options?.ballIntervalMs ?? config.ballIntervalMs,
    overBreakMs: options?.overBreakMs ?? config.overBreakMs,
    autoStart: options?.autoStartFeed ?? true,
  });

  const roomService = new RoomService(feed);
  const detachEngine = attachGameEngine(io, feed, roomService);
  registerSocketHandlers(io, roomService);

  app.use('/api', createApiRouter({ feed, roomService, io }));

  return {
    app,
    httpServer,
    io,
    feed,
    roomService,
    async close() {
      detachEngine();
      feed.stopClock();
      await new Promise<void>((resolve) => io.close(() => resolve()));
      await prisma.$disconnect();
    },
  };
}

const isMain =
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isMain) {
  const server = createAppServer();
  server.httpServer.listen(config.port, () => {
    console.log(
      `[Guess_It] Server listening on http://localhost:${config.port} (ballInterval=${config.ballIntervalMs}ms, overBreak=${config.overBreakMs}ms)`
    );
  });

  const shutdown = async () => {
    await server.close();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
