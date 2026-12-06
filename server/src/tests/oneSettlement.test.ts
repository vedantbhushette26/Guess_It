import path from 'path';
import { fileURLToPath } from 'url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { prisma } from '../db.js';
import { RecordedFeed } from '../feeds/recordedFeed.js';
import { RoomService } from '../services/roomService.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const matchesDir = path.resolve(__dirname, '../../data/matches');

describe('RoomService one-settlement-per-question guarantee', () => {
  let feed: RecordedFeed;
  let roomService: RoomService;
  let createdRoomCode: string;

  beforeAll(() => {
    feed = new RecordedFeed({
      dataDir: matchesDir,
      ballIntervalMs: 3000,
      overBreakMs: 10000,
      autoStart: false,
    });
    roomService = new RoomService(feed);
  });

  afterAll(async () => {
    if (createdRoomCode) {
      await prisma.room.deleteMany({ where: { code: createdRoomCode } });
    }
    await prisma.$disconnect();
  });

  it('never settles a question or credits a player balance more than once', async () => {
    const created = await roomService.createRoom(
      'ind-pak-t20wc-2027',
      'HostPlayer',
      'FULL_MATCH_RUN'
    );
    createdRoomCode = created.code;

    const joined = await roomService.joinRoom(created.code, 'FriendOne');
    const started = await roomService.startRoom(created.code, created.player.id);

    expect(started.roomState.players.find((p) => p.id === created.player.id)?.balance).toBe(1000);
    expect(started.roomState.players.find((p) => p.id === joined.player.id)?.balance).toBe(1000);

    const overZeroQuestions = started.openedQuestions;
    expect(overZeroQuestions.length).toBeGreaterThan(0);

    const nextOverRunsQ = overZeroQuestions.find((q) => q.type === 'NEXT_OVER_RUNS');
    expect(nextOverRunsQ).toBeDefined();

    // Over 0 in ind-pak-t20wc-2027 totals 8 runs -> '5-9' at 3.0x
    await roomService.submitPrediction(created.code, created.player.id, {
      questionId: nextOverRunsQ!.id,
      choice: '5-9',
      stake: 100,
    });

    const match = feed.getMatch('ind-pak-t20wc-2027')!;
    const over0Balls = match.balls.slice(0, 6);

    // Attempt concurrent settlement twice
    const [firstRun, secondRun] = await Promise.all([
      roomService.settleQuestionsForOver('ind-pak-t20wc-2027', 0, over0Balls),
      roomService.settleQuestionsForOver('ind-pak-t20wc-2027', 0, over0Balls),
    ]);

    // Sequential third attempt
    const thirdRun = await roomService.settleQuestionsForOver('ind-pak-t20wc-2027', 0, over0Balls);

    const settledEvents = [...firstRun, ...secondRun, ...thirdRun].filter(
      (e) => e.code === created.code && e.settlement.questionId === nextOverRunsQ!.id
    );
    expect(settledEvents).toHaveLength(1);

    const finalState = await roomService.getRoomState(created.code, created.player.id);
    const hostAfter = finalState.players.find((p) => p.id === created.player.id)!;
    // Started with 1000, staked 100 -> 900, won 3.0x (300) -> 1200 exactly once
    expect(hostAfter.balance).toBe(1200);
    expect(hostAfter.correctPredictions).toBe(1);

    const logsCount = await prisma.settlementLog.count({
      where: { questionId: nextOverRunsQ!.id },
    });
    expect(logsCount).toBe(1);
  });
});
