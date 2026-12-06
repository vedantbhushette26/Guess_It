import { useEffect, useMemo, useState } from 'react';
import { MAX_STAKE, MIN_STAKE, type QuestionPublic } from '@guess-it/shared';
import { motion } from 'framer-motion';
import { CheckCircle2, Clock, Lock } from 'lucide-react';
import { RetroButton } from './retro/RetroButton';

const PRESET_AMOUNTS = [10, 25, 50, 100];

interface QuestionCardProps {
  question: QuestionPublic;
  balance: number;
  onPredict: (choice: string, stake: number) => Promise<void>;
  onPass: () => Promise<void>;
}

export function QuestionCard({ question, balance, onPredict, onPass }: QuestionCardProps) {
  const maxAllowed = Math.min(MAX_STAKE, balance);
  const canAfford = balance >= MIN_STAKE;

  const [selectedChoice, setSelectedChoice] = useState<string>(question.options[0] ?? '');
  const [stake, setStake] = useState<number>(() =>
    canAfford ? Math.min(25, maxAllowed) : MIN_STAKE
  );
  const [secondsLeft, setSecondsLeft] = useState<number>(() =>
    Math.max(0, Math.ceil((new Date(question.locksAt).getTime() - Date.now()) / 1000))
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setStake((prev) => {
      if (!canAfford) return MIN_STAKE;
      return Math.max(MIN_STAKE, Math.min(prev, maxAllowed));
    });
  }, [canAfford, maxAllowed]);

  useEffect(() => {
    const updateTimer = () => {
      const remaining = Math.max(
        0,
        Math.ceil((new Date(question.locksAt).getTime() - Date.now()) / 1000)
      );
      setSecondsLeft(remaining);
    };
    updateTimer();
    const id = setInterval(updateTimer, 250);
    return () => clearInterval(id);
  }, [question.locksAt]);

  const isLocked = question.status !== 'open' || secondsLeft <= 0;
  const myPred = question.myPrediction;

  const potentialReturn = useMemo(
    () => Math.round(stake * question.multiplier),
    [stake, question.multiplier]
  );

  async function handlePredict() {
    if (!selectedChoice || !canAfford || isLocked || submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      await onPredict(selectedChoice, stake);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit prediction');
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePass() {
    if (isLocked || submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      await onPass();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to pass');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="retro-kraft-panel rounded-sm border border-[#B6A58F] p-4 sm:p-5"
    >
      <div className="rounded-xs border border-dotted border-[#403631]/40 bg-[#F5F0E8]/75 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span className="rounded-xs bg-[#403631] px-2.5 py-1 font-heading text-[11px] font-extrabold uppercase tracking-wider text-[#F8F3EA]">
              Over {question.overIndex + 1}
            </span>
            <span className="rounded-xs border border-[#6B5B50] bg-[#E7DDCE] px-2 py-0.5 font-mono-num text-xs font-bold text-[#403631]">
              {question.multiplier.toFixed(1)}x return
            </span>
          </div>

          {question.status === 'open' && secondsLeft > 0 ? (
            <span
              className={`inline-flex items-center gap-1.5 rounded-xs border px-2.5 py-1 font-mono-num text-xs font-bold ${
                secondsLeft <= 3
                  ? 'border-[#7A231B] bg-[#9E3328] text-[#F8F3EA]'
                  : 'border-[#6B5B50] bg-[#403631] text-[#F8F3EA]'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              Locks in {secondsLeft}s
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-xs border border-[#B6A58F] bg-[#E7DDCE] px-2.5 py-1 font-heading text-[11px] font-bold uppercase text-[#403631]">
              <Lock className="h-3.5 w-3.5" />
              {question.status === 'settled' ? 'Settled' : 'Locked'}
            </span>
          )}
        </div>

        <h3 className="font-heading text-base sm:text-lg font-extrabold text-[#403631] leading-snug">
          {question.prompt}
        </h3>

        {myPred ? (
          question.status === 'settled' && question.correctOption ? (
            <div
              className={`mt-4 rounded-xs border-2 p-3.5 flex flex-wrap items-center justify-between gap-3 ${
                myPred.passed
                  ? 'border-[#B6A58F] bg-[#EFE7DA]'
                  : myPred.isCorrect
                  ? 'border-[#3D6B4F] bg-[#E8EFE9]'
                  : 'border-[#9E3328] bg-[#F4E6E4]'
              }`}
            >
              <div className="space-y-0.5 text-sm text-[#403A36]">
                {myPred.passed ? (
                  <p className="font-bold text-[#6B5B50]">
                    You passed • Outcome: {question.correctOption}
                  </p>
                ) : myPred.isCorrect ? (
                  <>
                    <p className="font-heading text-xs font-extrabold uppercase tracking-wider text-[#3D6B4F]">
                      ✓ Right Prediction! Outcome: {question.correctOption}
                    </p>
                    <p className="font-mono-num text-xs font-bold text-[#3D6B4F]">
                      Your call: {myPred.choice} ({myPred.stake} pts) → +{myPred.payout ?? 0} pts
                      awarded
                    </p>
                  </>
                ) : (
                  <>
                    <p className="font-heading text-xs font-extrabold uppercase tracking-wider text-[#9E3328]">
                      ✕ Wrong Prediction • Outcome: {question.correctOption}
                    </p>
                    <p className="font-mono-num text-xs font-bold text-[#9E3328]">
                      Your call: {myPred.choice} • -{myPred.stake} pts
                    </p>
                  </>
                )}
              </div>
              <span className="rounded-xs bg-[#403631] px-2.5 py-1 font-heading text-xs font-bold text-[#F8F3EA]">
                Result: {question.correctOption}
              </span>
            </div>
          ) : (
            <div className="mt-4 rounded-xs border-2 border-dotted border-[#3D6B4F] bg-[#E7DDCE] p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="h-5 w-5 text-[#3D6B4F] shrink-0" />
                <div className="text-sm text-[#403A36]">
                  {myPred.passed ? (
                    <span className="font-semibold">You passed on this question.</span>
                  ) : (
                    <>
                      <span>Your call: </span>
                      <span className="font-bold text-[#403631]">{myPred.choice}</span>
                      <span className="mx-1.5 text-[#6B5B50]">•</span>
                      <span className="font-mono-num font-bold text-[#403631]">
                        {myPred.stake} pts
                      </span>
                    </>
                  )}
                </div>
              </div>
              {question.correctOption && (
                <span className="rounded-xs bg-[#403631] px-2.5 py-1 font-heading text-xs font-bold text-[#F8F3EA]">
                  Result: {question.correctOption}
                </span>
              )}
            </div>
          )
        ) : isLocked ? (
          <div className="mt-4 rounded-xs border border-[#B6A58F] bg-[#EFE7DA] p-3.5 text-sm text-[#6B5B50]">
            Predictions are locked for this over. Watching the balls play out!
          </div>
        ) : (
          <>
            <div
              className={`mt-4 grid gap-2.5 ${
                question.options.length === 3 ? 'grid-cols-3' : 'grid-cols-2'
              }`}
            >
              {question.options.map((option) => {
                const active = selectedChoice === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setSelectedChoice(option)}
                    className={`min-h-[46px] rounded-xs border px-3 py-2.5 font-heading text-sm font-extrabold uppercase tracking-wider transition cursor-pointer ${
                      active
                        ? 'border-2 border-dotted border-[#F8F3EA] bg-[#403631] text-[#F8F3EA] shadow-sm'
                        : 'border-[#B6A58F] bg-[#FBF8F3] text-[#403631] hover:bg-[#E7DDCE]'
                    }`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>

            {!canAfford ? (
              <div className="mt-4 rounded-xs border border-[#9E3328]/40 bg-[#EFE7DA] p-3 text-xs sm:text-sm font-medium text-[#7A231B]">
                {balance === 0
                  ? 'You have 0 points and cannot predict right now. You can still pass and watch!'
                  : `You have ${balance} points (minimum ${MIN_STAKE} required to predict). You can pass and watch!`}
              </div>
            ) : (
              <div className="mt-4 space-y-3 rounded-xs border border-[#B6A58F] bg-[#EFE7DA] p-3.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-heading font-bold uppercase text-[#6B5B50]">
                    Points for this call
                  </span>
                  <span className="font-mono-num font-bold text-[#403631]">
                    {stake} pts{' '}
                    <span className="text-[#3D6B4F]">→ {potentialReturn} pts if right</span>
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {PRESET_AMOUNTS.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      disabled={amt > maxAllowed}
                      onClick={() => setStake(amt)}
                      className={`rounded-xs border px-2.5 py-1.5 font-mono-num text-xs font-bold transition cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                        stake === amt
                          ? 'border-[#403631] bg-[#403631] text-[#F8F3EA]'
                          : 'border-[#B6A58F] bg-[#FBF8F3] text-[#403631] hover:bg-[#E7DDCE]'
                      }`}
                    >
                      {amt}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setStake(maxAllowed)}
                    className={`rounded-xs border px-2.5 py-1.5 font-mono-num text-xs font-bold transition cursor-pointer ${
                      stake === maxAllowed
                        ? 'border-[#403631] bg-[#403631] text-[#F8F3EA]'
                        : 'border-[#B6A58F] bg-[#FBF8F3] text-[#403631] hover:bg-[#E7DDCE]'
                    }`}
                  >
                    Max ({maxAllowed})
                  </button>
                </div>

                <input
                  type="range"
                  aria-label="Points amount"
                  min={MIN_STAKE}
                  max={Math.max(MIN_STAKE, maxAllowed)}
                  step={1}
                  value={stake}
                  onChange={(e) => setStake(Number(e.target.value))}
                  className="w-full accent-[#403631] cursor-pointer"
                />
              </div>
            )}

            {error && (
              <p role="alert" className="mt-3 text-xs font-semibold text-[#9E3328]">
                {error}
              </p>
            )}

            <div className="mt-4 flex flex-wrap gap-2.5">
              <RetroButton
                type="button"
                variant="primary"
                shape="rect"
                disabled={!canAfford || submitting}
                onClick={handlePredict}
                className="flex-1"
              >
                {submitting ? 'Submitting...' : `Predict (${stake} pts)`}
              </RetroButton>
              <RetroButton
                type="button"
                variant="secondary"
                shape="rect"
                disabled={submitting}
                onClick={handlePass}
              >
                Pass
              </RetroButton>
            </div>
          </>
        )}
      </div>
    </motion.div>
  );
}
