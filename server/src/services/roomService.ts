import {
  MAX_PLAYERS,
  MIN_PLAYERS,
  MIN_STAKE,
  ROOM_POOL_POINTS,
  type BallEvent,
  type InningsState,
  type PlayerPublic,
  type PlayerSettlementOutcome,
  type PredictionPublic,
  type QuestionPublic,
  type QuestionSettlementEvent,
  type QuestionStatus,
  type QuestionType,
  type RoomStatePublic,
  type RoomStatus,
  type SubmitPredictionInput,
} from '@guess-it/shared';
import { prisma } from '../db.js';
import { signPlayerToken } from '../auth/tokens.js';
import {
  generateQuestionsForOver,
  generateRoomCode,
  settleQuestionPure,
  sortLeaderboard,
  splitRoomPoints,
} from '../game/index.js';
import type { RecordedFeed } from '../feeds/recordedFeed.js';

export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string
  ) {
    super(message);
    this.name = 'AppError';
  }
}

function toPlayerPublic(p: {
  id: string;
  displayName: string;
  isHost: boolean;
  balance: number;
  startingBalance: number;
  correctPredictions: number;
  totalPredictions: number;
  joinOrder: number;
}): PlayerPublic {
  return {
    id: p.id,
    displayName: p.displayName,
    isHost: p.isHost,
    balance: p.balance,
    startingBalance: p.startingBalance,
    correctPredictions: p.correctPredictions,
    totalPredictions: p.totalPredictions,
    joinOrder: p.joinOrder,
  };
}

function toPredictionPublic(p: {
  id: string;
  questionId: string;
  playerId: string;
  choice: string | null;
  stake: number;
  passed: boolean;
  payout: number | null;
  isCorrect: boolean | null;
}): PredictionPublic {
  return {
    id: p.id,
    questionId: p.questionId,
    playerId: p.playerId,
    choice: p.choice,
    stake: p.stake,
    passed: p.passed,
    payout: p.payout,
    isCorrect: p.isCorrect,
  };
}

export function toQuestionPublic(
  q: {
    id: string;
    roomId: string;
    overIndex: number;
    type: string;
    prompt: string;
    optionsJson: string;
    multiplier: number;
    targetBatter: string | null;
    targetBowler: string | null;
    status: string;
    opensAt: Date;
    locksAt: Date;
    triggerBallIndex: number;
    correctOption: string | null;
  },
  myPrediction?: PredictionPublic | null
): QuestionPublic {
  return {
    id: q.id,
    roomId: q.roomId,
    overIndex: q.overIndex,
    type: q.type as QuestionType,
    prompt: q.prompt,
    options: JSON.parse(q.optionsJson) as string[],
    multiplier: q.multiplier,
    targetBatter: q.targetBatter,
    targetBowler: q.targetBowler,
    status: q.status as QuestionStatus,
    opensAt: q.opensAt.toISOString(),
    locksAt: q.locksAt.toISOString(),
    triggerBallIndex: q.triggerBallIndex,
    correctOption: q.correctOption,
    myPrediction: myPrediction ?? null,
  };
}

export class RoomService {
  constructor(private readonly feed: RecordedFeed) {}

  async createRoom(matchId: string, hostName: string, milestone = 'FULL_MATCH_RUN') {
    const match = this.feed.getMatch(matchId);
    if (!match) {
      throw new AppError(404, 'Match not found');
    }
    if (match.status === 'upcoming') {
      throw new AppError(400, 'This match has not started yet. Pick a live match to create a room.');
    }
    if (match.status === 'completed') {
      throw new AppError(400, 'This match has already completed. Pick a live match to play.');
    }

    const result = await prisma.$transaction(async (tx) => {
      const activeRooms = await tx.room.findMany({
        where: { status: { in: ['waiting', 'active'] } },
        select: { code: true },
      });
      const activeCodes = new Set(activeRooms.map((r) => r.code));

      let code: string;
      try {
        code = generateRoomCode(activeCodes);
      } catch (err) {
        throw new AppError(
          503,
          err instanceof Error ? err.message : 'All 4-digit room codes are currently in use'
        );
      }

      const room = await tx.room.create({
        data: {
          code,
          matchId: match.id,
          matchTitle: match.title,
          milestone,
          status: 'waiting',
          poolPoints: ROOM_POOL_POINTS,
        },
      });

      const host = await tx.player.create({
        data: {
          roomId: room.id,
          displayName: hostName.trim(),
          isHost: true,
          balance: 0,
          startingBalance: 0,
          joinOrder: 1,
        },
      });

      await tx.room.update({
        where: { id: room.id },
        data: { hostId: host.id },
      });

      return { room: { ...room, hostId: host.id }, host };
    });

    const token = signPlayerToken({
      playerId: result.host.id,
      roomCode: result.room.code,
      isHost: true,
      displayName: result.host.displayName,
    });

    const roomState = await this.getRoomState(result.room.code, result.host.id);
    return {
      code: result.room.code,
      token,
      player: toPlayerPublic(result.host),
      room: roomState,
    };
  }

  async joinRoom(code: string, displayName: string) {
    const trimmedName = displayName.trim();

    const result = await prisma.$transaction(async (tx) => {
      const room = await tx.room.findFirst({
        where: { code, status: { in: ['waiting', 'active', 'completed'] } },
        orderBy: { createdAt: 'desc' },
        include: { players: { orderBy: { joinOrder: 'asc' } } },
      });

      if (!room) {
        throw new AppError(404, `Room ${code} was not found`);
      }
      if (room.status !== 'waiting') {
        throw new AppError(409, 'This room has already started or ended. Joining is closed.');
      }
      if (room.players.length >= MAX_PLAYERS) {
        throw new AppError(409, `Room ${code} is full (maximum ${MAX_PLAYERS} players).`);
      }

      const nameTaken = room.players.some(
        (p) => p.displayName.toLowerCase() === trimmedName.toLowerCase()
      );
      if (nameTaken) {
        throw new AppError(409, `Display name "${trimmedName}" is already taken in this room.`);
      }

      const maxOrder = room.players.reduce((max, p) => Math.max(max, p.joinOrder), 0);
      const player = await tx.player.create({
        data: {
          roomId: room.id,
          displayName: trimmedName,
          isHost: false,
          balance: 0,
          startingBalance: 0,
          joinOrder: maxOrder + 1,
        },
      });

      return { room, player };
    });

    const token = signPlayerToken({
      playerId: result.player.id,
      roomCode: result.room.code,
      isHost: false,
      displayName: result.player.displayName,
    });

    const roomState = await this.getRoomState(result.room.code, result.player.id);
    return {
      code: result.room.code,
      token,
      player: toPlayerPublic(result.player),
      room: roomState,
    };
  }

  async leaveRoom(code: string, playerId: string) {
    const outcome = await prisma.$transaction(async (tx) => {
      const room = await tx.room.findFirst({
        where: { code },
        orderBy: { createdAt: 'desc' },
        include: { players: { orderBy: { joinOrder: 'asc' } } },
      });

      if (!room) {
        throw new AppError(404, `Room ${code} was not found`);
      }

      const leaving = room.players.find((p) => p.id === playerId);
      if (!leaving) {
        throw new AppError(403, 'You are not a member of this room');
      }

      if (room.status !== 'waiting') {
        return { roomClosed: false, waitingUpdated: false };
      }

      await tx.player.delete({ where: { id: leaving.id } });
      const remaining = room.players.filter((p) => p.id !== leaving.id);

      if (remaining.length === 0) {
        await tx.room.update({
          where: { id: room.id },
          data: { status: 'completed', completedAt: new Date() },
        });
        return { roomClosed: true, waitingUpdated: false };
      }

      if (leaving.isHost) {
        const nextHost = remaining[0];
        await tx.player.update({
          where: { id: nextHost.id },
          data: { isHost: true },
        });
        await tx.room.update({
          where: { id: room.id },
          data: { hostId: nextHost.id },
        });
      }

      return { roomClosed: false, waitingUpdated: true };
    });

    const roomState = outcome.waitingUpdated ? await this.getRoomState(code) : null;
    return {
      left: true,
      roomClosed: outcome.roomClosed,
      room: roomState,
    };
  }

  async getRoomState(code: string, currentPlayerId?: string): Promise<RoomStatePublic> {
    const room = await prisma.room.findFirst({
      where: { code },
      orderBy: { createdAt: 'desc' },
      include: {
        players: { orderBy: { joinOrder: 'asc' } },
        questions: {
          orderBy: [{ overIndex: 'asc' }, { opensAt: 'asc' }],
          include: currentPlayerId
            ? {
                predictions: {
                  where: { playerId: currentPlayerId },
                },
              }
            : undefined,
        },
      },
    });

    if (!room) {
      throw new AppError(404, `Room ${code} was not found`);
    }

    const playersPublic = room.players.map(toPlayerPublic);
    const leaderboard = sortLeaderboard(playersPublic);

    const feedState = this.feed.getLatestState(room.matchId, -1);
    const recentBalls = feedState ? feedState.events.slice(-12) : [];

    const questionsPublic = room.questions.map((q) => {
      const preds = (q as { predictions?: Array<Parameters<typeof toPredictionPublic>[0]> }).predictions;
      const myPred = preds && preds[0] ? toPredictionPublic(preds[0]) : null;
      return toQuestionPublic(q, myPred);
    });

    return {
      code: room.code,
      matchId: room.matchId,
      matchTitle: room.matchTitle,
      milestone: room.milestone,
      status: room.status as RoomStatus,
      hostId: room.hostId ?? room.players.find((p) => p.isHost)?.id ?? '',
      poolPoints: room.poolPoints,
      players: playersPublic,
      leaderboard,
      questions: questionsPublic,
      matchState: feedState?.inningsState ?? null,
      recentBalls,
      createdAt: room.createdAt.toISOString(),
      startedAt: room.startedAt ? room.startedAt.toISOString() : null,
      completedAt: room.completedAt ? room.completedAt.toISOString() : null,
    };
  }

  async startRoom(code: string, requesterPlayerId: string) {
    const started = await prisma.$transaction(async (tx) => {
      const room = await tx.room.findFirst({
        where: { code, status: 'waiting' },
        orderBy: { createdAt: 'desc' },
        include: { players: { orderBy: { joinOrder: 'asc' } } },
      });

      if (!room) {
        const existing = await tx.room.findFirst({ where: { code }, orderBy: { createdAt: 'desc' } });
        if (!existing) throw new AppError(404, `Room ${code} was not found`);
        throw new AppError(409, 'Room has already started or completed');
      }

      const requester = room.players.find((p) => p.id === requesterPlayerId);
      if (!requester || !requester.isHost) {
        throw new AppError(403, 'Only the room host can start the game');
      }

      if (room.players.length < MIN_PLAYERS) {
        throw new AppError(400, `At least ${MIN_PLAYERS} players must join before starting`);
      }

      const split = splitRoomPoints(room.players.length, room.poolPoints);

      for (const player of room.players) {
        const amount = player.isHost ? split.hostPoints : split.perPlayer;
        await tx.player.update({
          where: { id: player.id },
          data: {
            balance: amount,
            startingBalance: amount,
          },
        });
      }

      const updatedRoom = await tx.room.update({
        where: { id: room.id },
        data: {
          status: 'active',
          startedAt: new Date(),
        },
      });

      const otherActiveCount = await tx.room.count({
        where: {
          matchId: room.matchId,
          status: 'active',
          id: { not: room.id },
        },
      });

      return { room: updatedRoom, otherActiveCount };
    });

    // If no other active rooms are watching this match (or replay already finished),
    // start a fresh server-clock replay from Over 0 without emitting a competing
    // over_break_started event (startRoom opens Over 0 questions directly below).
    const currentClock = this.feed.getClockState(started.room.matchId);
    const didReset =
      started.otherActiveCount === 0 || !currentClock || currentClock.isComplete;
    if (didReset) {
      this.feed.resetReplay(started.room.matchId, Date.now(), false);
    }

    // Open questions for the current over if we didn't just reset (resetReplay emits
    // over_break_started which opens them via GameEngine) or if none exist yet.
    const clock = this.feed.getClockState(started.room.matchId);
    const feedState = this.feed.getLatestState(started.room.matchId, -1);
    let openedQuestions: QuestionPublic[] = [];

    if (clock && feedState && clock.inOverBreak && !feedState.inningsState.isMatchComplete) {
      openedQuestions = await this.openQuestionsForRoomOver(
        started.room.id,
        clock.activeOverIndex,
        feedState.inningsState,
        new Date(),
        new Date(clock.nextBallAtMs)
      );
    }

    const roomState = await this.getRoomState(started.room.code, requesterPlayerId);
    return { roomState, openedQuestions };
  }

  async openQuestionsForRoomOver(
    roomId: string,
    overIndex: number,
    inningsState: InningsState,
    opensAt: Date,
    locksAt: Date
  ): Promise<QuestionPublic[]> {
    const triggerBallIndex = overIndex * 6;

    return prisma.$transaction(async (tx) => {
      const existing = await tx.question.findMany({
        where: { roomId, overIndex },
        select: { type: true },
      });
      const existingTypes = new Set(existing.map((e) => e.type as QuestionType));

      const specs = generateQuestionsForOver({
        overIndex,
        inningsState,
        existingTypesForOver: existingTypes,
        triggerBallIndex,
        opensAt,
        locksAt,
      });

      const created: QuestionPublic[] = [];
      for (const spec of specs) {
        try {
          const q = await tx.question.create({
            data: {
              roomId,
              overIndex: spec.overIndex,
              type: spec.type,
              prompt: spec.prompt,
              optionsJson: JSON.stringify(spec.options),
              multiplier: spec.multiplier,
              targetBatter: spec.targetBatter,
              targetBowler: spec.targetBowler,
              status: 'open',
              triggerBallIndex: spec.triggerBallIndex,
              opensAt: spec.opensAt,
              locksAt: spec.locksAt,
            },
          });
          created.push(toQuestionPublic(q));
        } catch (err: unknown) {
          // Ignore concurrent duplicate question creation for the same (roomId, overIndex, type)
          const code = (err as { code?: string })?.code;
          if (code !== 'P2002') throw err;
        }
      }
      return created;
    });
  }

  async submitPrediction(code: string, playerId: string, input: SubmitPredictionInput) {
    const result = await prisma.$transaction(async (tx) => {
      const room = await tx.room.findFirst({
        where: { code, status: 'active' },
        orderBy: { createdAt: 'desc' },
      });
      if (!room) {
        throw new AppError(404, 'Active room not found');
      }

      const player = await tx.player.findFirst({
        where: { id: playerId, roomId: room.id },
      });
      if (!player) {
        throw new AppError(403, 'You are not a member of this room');
      }

      const question = await tx.question.findFirst({
        where: { id: input.questionId, roomId: room.id },
      });
      if (!question) {
        throw new AppError(404, 'Question not found in this room');
      }

      if (question.status !== 'open' || Date.now() >= question.locksAt.getTime()) {
        if (question.status === 'open') {
          await tx.question.updateMany({
            where: { id: question.id, status: 'open' },
            data: { status: 'locked' },
          });
        }
        throw new AppError(409, 'This question is already locked');
      }

      const existingPred = await tx.prediction.findUnique({
        where: {
          questionId_playerId: {
            questionId: question.id,
            playerId: player.id,
          },
        },
      });
      if (existingPred) {
        throw new AppError(409, 'You have already answered this question');
      }

      if (input.pass === true) {
        const prediction = await tx.prediction.create({
          data: {
            questionId: question.id,
            playerId: player.id,
            choice: null,
            stake: 0,
            passed: true,
          },
        });
        return { room, player, prediction };
      }

      const options = JSON.parse(question.optionsJson) as string[];
      if (!options.includes(input.choice)) {
        throw new AppError(400, `Invalid choice "${input.choice}" for this question`);
      }

      if (player.balance === 0) {
        throw new AppError(
          400,
          'You have 0 points and cannot predict. You can pass and watch.'
        );
      }

      if (player.balance < MIN_STAKE) {
        throw new AppError(
          400,
          `You need at least ${MIN_STAKE} points to predict. You can pass and watch.`
        );
      }

      if (input.stake > player.balance) {
        throw new AppError(
          400,
          `Insufficient points: your balance is ${player.balance} points`
        );
      }

      const updatedPlayer = await tx.player.update({
        where: { id: player.id },
        data: {
          balance: { decrement: input.stake },
          totalPredictions: { increment: 1 },
        },
      });

      const prediction = await tx.prediction.create({
        data: {
          questionId: question.id,
          playerId: player.id,
          choice: input.choice,
          stake: input.stake,
          passed: false,
        },
      });

      return { room, player: updatedPlayer, prediction };
    });

    const roomState = await this.getRoomState(code, playerId);
    return {
      prediction: toPredictionPublic(result.prediction),
      player: toPlayerPublic(result.player),
      leaderboard: roomState.leaderboard,
    };
  }

  async lockQuestionsForOver(matchId: string, overIndex: number): Promise<
    Array<{ code: string; questionIds: string[] }>
  > {
    return prisma.$transaction(async (tx) => {
      const rooms = await tx.room.findMany({
        where: { matchId, status: 'active' },
        select: { id: true, code: true },
      });

      const lockedByRoom: Array<{ code: string; questionIds: string[] }> = [];
      for (const room of rooms) {
        const openQuestions = await tx.question.findMany({
          where: { roomId: room.id, overIndex, status: 'open' },
          select: { id: true },
        });
        if (openQuestions.length === 0) continue;

        const ids = openQuestions.map((q) => q.id);
        await tx.question.updateMany({
          where: { id: { in: ids }, status: 'open' },
          data: { status: 'locked' },
        });
        lockedByRoom.push({ code: room.code, questionIds: ids });
      }
      return lockedByRoom;
    });
  }

  async settleQuestionsForOver(
    matchId: string,
    overIndex: number,
    overBalls: readonly BallEvent[]
  ): Promise<
    Array<{
      code: string;
      settlement: QuestionSettlementEvent;
      leaderboard: PlayerPublic[];
    }>
  > {
    const activeRooms = await prisma.room.findMany({
      where: { matchId, status: 'active' },
      select: { id: true, code: true },
    });

    const events: Array<{
      code: string;
      settlement: QuestionSettlementEvent;
      leaderboard: PlayerPublic[];
    }> = [];

    for (const room of activeRooms) {
      const questions = await prisma.question.findMany({
        where: { roomId: room.id, overIndex, status: { not: 'settled' } },
        orderBy: { opensAt: 'asc' },
      });

      for (const question of questions) {
        const settled = await prisma.$transaction(async (tx) => {
          // Atomic status guard prevents double settlement
          const guard = await tx.question.updateMany({
            where: { id: question.id, status: { not: 'settled' } },
            data: { status: 'settled', settledAt: new Date() },
          });
          if (guard.count === 0) {
            return null;
          }

          const predictions = await tx.prediction.findMany({
            where: { questionId: question.id },
            include: { player: true },
          });

          const { correctOption, outcomes } = settleQuestionPure(
            {
              type: question.type as QuestionType,
              targetBatter: question.targetBatter,
              multiplier: question.multiplier,
            },
            overBalls,
            predictions.map((p) => ({
              id: p.id,
              playerId: p.playerId,
              choice: p.choice,
              stake: p.stake,
              passed: p.passed,
            }))
          );

          await tx.question.update({
            where: { id: question.id },
            data: { correctOption },
          });

          const playerResults: PlayerSettlementOutcome[] = [];
          const playerNameMap = new Map(predictions.map((p) => [p.playerId, p.player.displayName]));

          for (const outcome of outcomes) {
            await tx.prediction.update({
              where: { id: outcome.predictionId },
              data: {
                payout: outcome.payout,
                isCorrect: outcome.isCorrect,
              },
            });

            let newBalance: number;
            if (outcome.isCorrect && outcome.payout > 0) {
              const updatedPlayer = await tx.player.update({
                where: { id: outcome.playerId },
                data: {
                  balance: { increment: outcome.payout },
                  correctPredictions: { increment: 1 },
                },
              });
              newBalance = updatedPlayer.balance;
            } else {
              const current = await tx.player.findUnique({
                where: { id: outcome.playerId },
                select: { balance: true },
              });
              newBalance = current?.balance ?? 0;
            }

            playerResults.push({
              playerId: outcome.playerId,
              displayName: playerNameMap.get(outcome.playerId) ?? 'Player',
              choice: outcome.choice,
              passed: outcome.passed,
              stake: outcome.stake,
              payout: outcome.payout,
              net: outcome.net,
              isCorrect: outcome.isCorrect,
              newBalance,
            });
          }

          // Unique questionId constraint in SettlementLog enforces one settlement per question
          await tx.settlementLog.create({
            data: {
              roomId: room.id,
              questionId: question.id,
              overIndex,
              correctOption,
              summaryJson: JSON.stringify(playerResults),
            },
          });

          const allPlayers = await tx.player.findMany({
            where: { roomId: room.id },
            orderBy: { joinOrder: 'asc' },
          });

          const leaderboard = sortLeaderboard(allPlayers.map(toPlayerPublic));

          return {
            settlement: {
              questionId: question.id,
              overIndex,
              type: question.type as QuestionType,
              prompt: question.prompt,
              correctOption,
              multiplier: question.multiplier,
              playerResults,
            },
            leaderboard,
          };
        });

        if (settled) {
          events.push({
            code: room.code,
            settlement: settled.settlement,
            leaderboard: settled.leaderboard,
          });
        }
      }
    }

    return events;
  }

  async completeRoomsForMatch(matchId: string): Promise<string[]> {
    return prisma.$transaction(async (tx) => {
      const rooms = await tx.room.findMany({
        where: { matchId, status: 'active' },
        select: { id: true, code: true },
      });
      if (rooms.length === 0) return [];

      await tx.room.updateMany({
        where: { id: { in: rooms.map((r) => r.id) }, status: 'active' },
        data: { status: 'completed', completedAt: new Date() },
      });
      return rooms.map((r) => r.code);
    });
  }
}
