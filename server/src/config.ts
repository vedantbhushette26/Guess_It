import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

export const config = {
  port: Number(process.env.PORT ?? 4000),
  clientOrigin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173',
  jwtSecret: process.env.JWT_SECRET ?? 'guess-it-dev-secret-change-in-production',
  ballIntervalMs: Number(process.env.BALL_INTERVAL_MS ?? 3000),
  overBreakMs: Number(process.env.OVER_BREAK_MS ?? 20000),
  matchesDataDir: path.resolve(__dirname, '../data/matches'),
  llm: {
    provider: (process.env.LLM_PROVIDER ?? '').trim().toLowerCase(),
    apiKey: (process.env.LLM_API_KEY ?? '').trim(),
    model: (process.env.LLM_MODEL ?? '').trim(),
    baseUrl: (process.env.LLM_BASE_URL ?? '').trim(),
  },
};
