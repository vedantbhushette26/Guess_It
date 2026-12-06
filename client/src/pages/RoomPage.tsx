import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { MIN_PLAYERS, ROOM_POOL_POINTS } from '@guess-it/shared';
import confetti from 'canvas-confetti';
import { motion } from 'framer-motion';
import { Check, Copy, LogOut, Play, Share2, Trophy, Users } from 'lucide-react';
import { api } from '../lib/api';
import { disconnectSocket, getSocket } from '../lib/socket';
import {
  clearSessionFromStorage,
  loadSessionFromStorage,
  useGameStore,
} from '../store/useGameStore';
import { Layout } from '../components/Layout';
import { ScoreStrip } from '../components/ScoreStrip';
import { AnimatedPoints } from '../components/AnimatedPoints';
import { QuestionCard } from '../components/QuestionCard';
import { LeaderboardPanel } from '../components/LeaderboardPanel';
import { SettlementBanner } from '../components/SettlementBanner';
import { YourUmpiChat } from '../components/YourUmpiChat';
import { RetroButton } from '../components/retro/RetroButton';
import { RetroRibbon } from '../components/retro/RetroRibbon';

function computeSplitPreview(playerCount: number): string {
  const safeCount = Math.max(1, playerCount);
  const each = Math.floor(ROOM_POOL_POINTS / safeCount);
  const rem = ROOM_POOL_POINTS % safeCount;
  if (rem === 0) {
    return `${ROOM_POOL_POINTS.toLocaleString('en-US')} ÷ ${safeCount} = ${each} each`;
  }
  return `${ROOM_POOL_POINTS.toLocaleString('en-US')} ÷ ${safeCount} = ${each} each, host gets ${
    each + rem
  }`;
}

export function RoomPage() {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();

  const {
    session,
    room,
    latestSettlement,
    setSession,
    setRoom,
    setConnected,
    clearSettlement,
    applyPlayerJoined,
    applyRoomStarted,
    applyQuestionOpened,
    applyQuestionLocked,
    applyQuestionSettled,
    applyLeaderboardUpdated,
    applyMatchState,
    applyMyPrediction,
  } = useGameStore();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [mobileTab, setMobileTab] = useState<'arena' | 'leaderboard' | 'umpi'>('arena');
  const resetStore = useGameStore((s) => s.reset);

  useEffect(() => {
    if (!code) return;
    if (!session || session.code !== code) {
      const stored = loadSessionFromStorage(code);
      if (stored) {
        setSession(stored);
      }
    }
  }, [code, session, setSession]);

  const activeSession = session && session.code === code ? session : null;

  useEffect(() => {
    if (!code) return;
    let mounted = true;
    setLoading(true);

    api
      .getRoomState(code, activeSession?.token)
      .then((res) => {
        if (mounted) {
          setRoom(res.room);
          setError(null);
        }
      })
      .catch((err) => {
        if (mounted) setError(err instanceof Error ? err.message : 'Room not found');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    if (!activeSession?.token)
      return () => {
        mounted = false;
      };

    const socket = getSocket();

    const joinChannel = () => {
      setConnected(true);
      socket.emit(
        'join_room_channel',
        { code, token: activeSession.token },
        (ack: { ok?: boolean; room?: typeof room }) => {
          if (ack?.ok && ack.room && mounted) {
            setRoom(ack.room);
          }
        }
      );
    };

    if (socket.connected) {
      joinChannel();
    }

    socket.on('connect', joinChannel);
    socket.on('disconnect', () => setConnected(false));
    socket.on('player_joined', (payload: { players: NonNullable<typeof room>['players'] }) => {
      applyPlayerJoined(payload.players);
    });
    socket.on('room_started', (payload: { room: NonNullable<typeof room> }) => {
      applyRoomStarted(payload.room);
    });
    socket.on('question_opened', (q) => {
      applyQuestionOpened(q);
    });
    socket.on('question_locked', (payload: { questionId: string }) => {
      applyQuestionLocked(payload.questionId);
    });
    socket.on('question_settled', (settlement) => {
      applyQuestionSettled(settlement);
    });
    socket.on(
      'leaderboard_updated',
      (payload: { leaderboard: NonNullable<typeof room>['leaderboard'] }) => {
        applyLeaderboardUpdated(payload.leaderboard);
      }
    );
    socket.on('match_state', (payload) => {
      applyMatchState(payload);
    });

    const hb = setInterval(() => {
      socket.emit('heartbeat', { code, timestamp: Date.now() });
    }, 15000);

    // Safety sync every 5s so balances, leaderboard, and settled results stay in sync
    // even if a WebSocket frame is delayed or reconnecting.
    const syncTimer = setInterval(() => {
      api
        .getRoomState(code, activeSession.token)
        .then((res) => {
          if (mounted) setRoom(res.room);
        })
        .catch(() => {
          // Ignore transient polling errors
        });
    }, 5000);

    return () => {
      mounted = false;
      clearInterval(hb);
      clearInterval(syncTimer);
      socket.off('connect', joinChannel);
      socket.off('disconnect');
      socket.off('player_joined');
      socket.off('room_started');
      socket.off('question_opened');
      socket.off('question_locked');
      socket.off('question_settled');
      socket.off('leaderboard_updated');
      socket.off('match_state');
    };
  }, [
    code,
    activeSession?.token,
    setRoom,
    setConnected,
    applyPlayerJoined,
    applyRoomStarted,
    applyQuestionOpened,
    applyQuestionLocked,
    applyQuestionSettled,
    applyLeaderboardUpdated,
    applyMatchState,
  ]);

  useEffect(() => {
    if (room?.status !== 'completed') return;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!reduced) {
      confetti({ particleCount: 90, spread: 80, origin: { y: 0.6 } });
    }
  }, [room?.status]);

  const currentPlayer = useMemo(
    () => room?.players.find((p) => p.id === activeSession?.playerId) ?? null,
    [room?.players, activeSession?.playerId]
  );

  const activeQuestions = useMemo(() => {
    if (!room) return [];
    const openOrLocked = room.questions.filter((q) => q.status !== 'settled');
    if (openOrLocked.length > 0) return openOrLocked;
    return room.questions.slice(-1);
  }, [room]);

  const settledQuestions = useMemo(() => {
    if (!room) return [];
    return room.questions.filter((q) => q.status === 'settled').slice().reverse();
  }, [room]);

  async function handleCopyCode() {
    if (!room) return;
    await navigator.clipboard?.writeText(room.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  async function handleShareRoom() {
    if (!room) return;
    const shareUrl = `${window.location.origin}/join?code=${room.code}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Join my Guess_It room (${room.code})`,
          text: `Predict ${room.matchTitle} with me! Room code: ${room.code}`,
          url: shareUrl,
        });
        return;
      } catch {
        // Ignore cancel
      }
    }
    await navigator.clipboard?.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  async function handleStartGame() {
    if (!room || !activeSession) return;
    setStarting(true);
    setError(null);
    try {
      const res = await api.startRoom(room.code, activeSession.token);
      applyRoomStarted(res.room);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to start game';
      if (msg.toLowerCase().includes('already started')) {
        const latest = await api.getRoomState(room.code, activeSession.token).catch(() => null);
        if (latest) {
          applyRoomStarted(latest.room);
          return;
        }
      }
      setError(msg);
    } finally {
      setStarting(false);
    }
  }

  async function handleLeaveRoom() {
    if (!room || !activeSession || leaving) return;
    setLeaving(true);
    try {
      await api.leaveRoom(room.code, activeSession.token);
    } catch {
      // Even if network fails, allow local exit
    } finally {
      clearSessionFromStorage(room.code);
      disconnectSocket();
      resetStore();
      setLeaving(false);
      navigate('/matches');
    }
  }

  if (loading) {
    return (
      <Layout>
        <div className="h-60 animate-pulse rounded-sm border border-[#B6A58F] bg-[#C8B79E]/45" />
      </Layout>
    );
  }

  if (error && !room) {
    return (
      <Layout>
        <div className="mx-auto max-w-md rounded-sm border-2 border-[#9E3328] bg-[#F4E6E4] p-6 text-center space-y-4">
          <p className="text-sm font-semibold text-[#7A231B]">{error}</p>
          <Link to="/matches">
            <RetroButton type="button" variant="primary" shape="rect">
              Back to matches
            </RetroButton>
          </Link>
        </div>
      </Layout>
    );
  }

  if (!room) return null;

  if (!activeSession) {
    return (
      <Layout>
        <div className="mx-auto max-w-md retro-kraft-panel rounded-sm border border-[#B6A58F] p-6 text-center space-y-4">
          <h1 className="font-heading text-2xl font-extrabold uppercase text-[#403631]">
            Room {room.code}
          </h1>
          <p className="text-sm text-[#403A36]">
            Join this room with a display name to predict alongside your friends.
          </p>
          <Link to={`/join?code=${room.code}`} className="inline-block w-full">
            <RetroButton type="button" variant="primary" shape="rect" className="w-full">
              Join Room {room.code}
            </RetroButton>
          </Link>
        </div>
      </Layout>
    );
  }

  const headerRight = (
    <div className="flex flex-wrap items-center gap-2.5">
      <span className="rounded-xs border border-[#B6A58F] bg-[#E7DDCE] px-2.5 py-1 font-mono-num text-xs font-bold text-[#403631]">
        Room {room.code}
      </span>
      {room.status !== 'waiting' && currentPlayer && (
        <div className="rounded-xs border border-[#6B5B50] bg-[#403631] px-3 py-1">
          <AnimatedPoints balance={currentPlayer.balance} />
        </div>
      )}
      <button
        type="button"
        disabled={leaving}
        onClick={handleLeaveRoom}
        className="inline-flex items-center gap-1.5 rounded-xs border border-[#9E3328] bg-[#F4E6E4] px-2.5 py-1 font-heading text-[11px] font-extrabold uppercase tracking-wider text-[#7A231B] transition hover:bg-[#EAD1CE] disabled:opacity-50 cursor-pointer"
      >
        <LogOut className="h-3.5 w-3.5" />
        {leaving ? 'Leaving...' : 'Leave Room'}
      </button>
    </div>
  );

  // WAITING LOBBY
  if (room.status === 'waiting') {
    const canStart = currentPlayer?.isHost && room.players.length >= MIN_PLAYERS;

    return (
      <Layout rightSlot={headerRight}>
        <div className="grid gap-5 lg:grid-cols-12 items-start">
          <div className="lg:col-span-7 space-y-5">
            <div className="retro-kraft-panel rounded-sm border border-[#B6A58F] p-3 text-center">
              <div className="rounded-xs border-2 border-dotted border-[#403631]/45 bg-[#F5F0E8]/90 p-6">
                <span className="font-heading text-xs font-extrabold uppercase tracking-widest text-[#6B5B50]">
                  {room.matchTitle}
                </span>
                <p className="mt-3 font-heading text-xs font-bold uppercase tracking-wider text-[#6B5B50]">
                  Share this 4-digit room code
                </p>
                <div className="mt-2 inline-block rounded-xs border-2 border-dotted border-[#403631] bg-[#403631] px-6 py-3 font-mono-num text-5xl sm:text-6xl font-bold tracking-[0.2em] text-[#F8F3EA] shadow-inner">
                  {room.code}
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                  <RetroButton type="button" variant="secondary" shape="rect" onClick={handleCopyCode}>
                    {copied ? <Check className="h-4 w-4 text-[#3D6B4F]" /> : <Copy className="h-4 w-4" />}
                    {copied ? 'Copied!' : 'Copy code'}
                  </RetroButton>
                  <RetroButton type="button" variant="primary" shape="rect" onClick={handleShareRoom}>
                    <Share2 className="h-4 w-4" />
                    Share invite link
                  </RetroButton>
                </div>
              </div>
            </div>

            <div className="retro-kraft-panel rounded-sm border border-[#B6A58F] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-2 border-b border-dotted border-[#403631]/30">
                <h2 className="font-heading text-base font-extrabold uppercase text-[#403631] flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Waiting for friends ({room.players.length}/10)
                </h2>
                <span className="rounded-xs border border-[#6B5B50] bg-[#403631] px-3 py-1 font-mono-num text-xs font-bold text-[#F8F3EA]">
                  {computeSplitPreview(room.players.length)}
                </span>
              </div>

              <ul className="grid gap-2.5 sm:grid-cols-2">
                {room.players.map((p) => (
                  <li
                    key={p.id}
                    className={`flex items-center justify-between rounded-xs border px-3.5 py-2.5 ${
                      p.id === activeSession.playerId
                        ? 'border-2 border-dotted border-[#403631] bg-[#F5F0E8]'
                        : 'border-[#B6A58F] bg-[#EFE7DA]'
                    }`}
                  >
                    <span className="font-bold text-sm text-[#403A36] truncate">
                      {p.displayName}
                      {p.id === activeSession.playerId && (
                        <span className="ml-1.5 text-xs text-[#6B5B50]">(You)</span>
                      )}
                    </span>
                    {p.isHost && (
                      <span className="rounded-xs bg-[#403631] px-2 py-0.5 font-heading text-[10px] font-bold uppercase text-[#F8F3EA]">
                        Host
                      </span>
                    )}
                  </li>
                ))}
              </ul>

              {error && (
                <p role="alert" className="mt-4 text-xs font-semibold text-[#9E3328]">
                  {error}
                </p>
              )}

              <div className="mt-6">
                {currentPlayer?.isHost ? (
                  <RetroButton
                    type="button"
                    variant="primary"
                    shape="hex"
                    stars
                    disabled={!canStart || starting}
                    onClick={handleStartGame}
                    className="w-full"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    {starting
                      ? 'Starting game...'
                      : room.players.length < MIN_PLAYERS
                      ? `Waiting for ${MIN_PLAYERS - room.players.length} more friend to start`
                      : 'Start game'}
                  </RetroButton>
                ) : (
                  <div className="rounded-xs border border-dotted border-[#403631]/45 bg-[#F5F0E8] p-3.5 text-center text-sm font-semibold text-[#6B5B50]">
                    Waiting for the host to start the game...
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <YourUmpiChat />
          </div>
        </div>
      </Layout>
    );
  }

  // MATCH END
  if (room.status === 'completed') {
    const winner = room.leaderboard[0];
    return (
      <Layout rightSlot={headerRight}>
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mx-auto max-w-2xl space-y-6"
        >
          <div className="retro-kraft-panel rounded-sm border border-[#B6A58F] p-3 text-center">
            <div className="rounded-xs border-2 border-dotted border-[#403631]/45 bg-[#F5F0E8]/90 p-6">
              <div className="mx-auto mb-3 retro-scallop flex h-14 w-14 items-center justify-center bg-[#403631] text-[#F8F3EA]">
                <Trophy className="h-7 w-7" />
              </div>
              <RetroRibbon variant="dark" size="sm">
                Match Complete
              </RetroRibbon>
              <h1 className="mt-3 font-heading text-2xl sm:text-3xl font-extrabold uppercase text-[#403631]">
                {winner ? `${winner.displayName} takes the crown!` : 'Final Standings'}
              </h1>
              {winner && (
                <p className="mt-1 font-mono-num text-base font-bold text-[#3D6B4F]">
                  {winner.balance.toLocaleString()} pts • {winner.correctPredictions} correct calls
                </p>
              )}
            </div>
          </div>

          <LeaderboardPanel
            leaderboard={room.leaderboard}
            currentPlayerId={activeSession.playerId}
            title="Final Leaderboard"
          />

          <div className="flex justify-center">
            <RetroButton
              type="button"
              variant="primary"
              shape="hex"
              stars
              onClick={() => navigate('/matches')}
            >
              Play again
            </RetroButton>
          </div>
        </motion.div>
      </Layout>
    );
  }

  // LIVE ARENA
  return (
    <Layout rightSlot={headerRight}>
      <div className="space-y-4">
        {room.matchState && (
          <ScoreStrip matchState={room.matchState} recentBalls={room.recentBalls} />
        )}

        {/* Mobile Balance + Tab Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 lg:hidden">
          {currentPlayer && (
            <div className="rounded-xs border border-[#6B5B50] bg-[#403631] px-3 py-1.5">
              <span className="font-heading text-[10px] font-bold uppercase text-[#C8B79E] mr-1.5">
                Balance:
              </span>
              <AnimatedPoints balance={currentPlayer.balance} />
            </div>
          )}
          <div className="inline-flex rounded-xs border border-[#B6A58F] bg-[#C8B79E] p-1">
            <button
              type="button"
              onClick={() => setMobileTab('arena')}
              className={`rounded-xs px-2.5 py-1.5 font-heading text-xs font-extrabold uppercase transition cursor-pointer ${
                mobileTab === 'arena'
                  ? 'bg-[#403631] text-[#F8F3EA]'
                  : 'text-[#403631]'
              }`}
            >
              Calls
            </button>
            <button
              type="button"
              onClick={() => setMobileTab('leaderboard')}
              className={`rounded-xs px-2.5 py-1.5 font-heading text-xs font-extrabold uppercase transition cursor-pointer ${
                mobileTab === 'leaderboard'
                  ? 'bg-[#403631] text-[#F8F3EA]'
                  : 'text-[#403631]'
              }`}
            >
              Standings
            </button>
            <button
              type="button"
              onClick={() => setMobileTab('umpi')}
              className={`rounded-xs px-2.5 py-1.5 font-heading text-xs font-extrabold uppercase transition cursor-pointer ${
                mobileTab === 'umpi'
                  ? 'bg-[#403631] text-[#F8F3EA]'
                  : 'text-[#403631]'
              }`}
            >
              Your Umpi
            </button>
          </div>
        </div>

        <SettlementBanner
          settlement={latestSettlement}
          currentPlayerId={activeSession.playerId}
          onDismiss={clearSettlement}
        />

        <div className="grid gap-5 lg:grid-cols-12 items-start">
          <div
            className={`lg:col-span-7 space-y-4 ${
              mobileTab === 'arena' ? 'block' : 'hidden lg:block'
            }`}
          >
            {activeQuestions.length === 0 ? (
              <div className="retro-kraft-panel rounded-sm border border-[#B6A58F] p-6 text-center text-sm font-semibold text-[#403631]">
                Next over’s prediction questions are coming right up...
              </div>
            ) : (
              activeQuestions.map((question) => (
                <QuestionCard
                  key={question.id}
                  question={question}
                  balance={currentPlayer?.balance ?? 0}
                  onPredict={async (choice, stake) => {
                    const res = await api.submitPrediction(room.code, activeSession.token, {
                      questionId: question.id,
                      choice,
                      stake,
                    });
                    applyMyPrediction(res.prediction, res.player);
                  }}
                  onPass={async () => {
                    const res = await api.submitPrediction(room.code, activeSession.token, {
                      questionId: question.id,
                      pass: true,
                    });
                    applyMyPrediction(res.prediction, res.player);
                  }}
                />
              ))
            )}

            {settledQuestions.length > 0 && (
              <section
                aria-label="Settled predictions"
                className="retro-kraft-panel rounded-sm border border-[#B6A58F] p-4"
              >
                <h2 className="font-heading text-xs font-extrabold uppercase tracking-[0.08em] text-[#403631] pb-2 mb-3 border-b border-dotted border-[#403631]/30">
                  Recent Over Results
                </h2>
                <ul className="space-y-2.5">
                  {settledQuestions.map((q) => {
                    const pred = q.myPrediction;
                    return (
                      <li
                        key={q.id}
                        className="rounded-xs border border-[#B6A58F] bg-[#F5F0E8] p-3 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-heading font-extrabold uppercase text-[#403631]">
                            Over {q.overIndex + 1} • Outcome: {q.correctOption}
                          </span>
                          {pred ? (
                            pred.passed ? (
                              <span className="rounded-xs bg-[#E7DDCE] px-2 py-0.5 font-heading text-[10px] font-bold uppercase text-[#6B5B50]">
                                Passed
                              </span>
                            ) : pred.isCorrect ? (
                              <span className="rounded-xs bg-[#3D6B4F] px-2 py-0.5 font-mono-num text-[11px] font-bold text-[#F8F3EA]">
                                ✓ Right (+{pred.payout ?? 0} pts)
                              </span>
                            ) : (
                              <span className="rounded-xs bg-[#9E3328] px-2 py-0.5 font-mono-num text-[11px] font-bold text-[#F8F3EA]">
                                ✕ Wrong (-{pred.stake} pts)
                              </span>
                            )
                          ) : (
                            <span className="text-[#6B5B50]">No call made</span>
                          )}
                        </div>
                        <p className="mt-1 font-semibold text-[#403A36]">{q.prompt}</p>
                        {pred && !pred.passed && (
                          <p className="mt-0.5 text-[11px] text-[#6B5B50]">
                            Your call: <strong className="text-[#403631]">{pred.choice}</strong> ({pred.stake} pts)
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}
          </div>

          <div className="lg:col-span-5 space-y-5">
            <div className={mobileTab === 'leaderboard' ? 'block' : 'hidden lg:block'}>
              <LeaderboardPanel
                leaderboard={room.leaderboard}
                currentPlayerId={activeSession.playerId}
              />
            </div>
            <div className={mobileTab === 'umpi' ? 'block' : 'hidden lg:block'}>
              <YourUmpiChat />
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
