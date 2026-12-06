import { useEffect } from 'react';
import type { QuestionSettlementEvent } from '@guess-it/shared';
import { AnimatePresence, motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Sparkles, X } from 'lucide-react';

export function SettlementBanner({
  settlement,
  currentPlayerId,
  onDismiss,
}: {
  settlement: QuestionSettlementEvent | null;
  currentPlayerId?: string | null;
  onDismiss: () => void;
}) {
  const myResult = settlement?.playerResults.find((r) => r.playerId === currentPlayerId);

  useEffect(() => {
    if (!settlement || !myResult?.isCorrect) return;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!reduced) {
      confetti({
        particleCount: 45,
        spread: 60,
        origin: { y: 0.7 },
      });
    }
  }, [settlement, myResult?.isCorrect]);

  return (
    <AnimatePresence>
      {settlement && (
        <motion.div
          key={settlement.questionId}
          initial={{ opacity: 0, y: -12, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.97 }}
          className={`rounded-sm border-2 p-4 shadow-md ${
            myResult?.isCorrect
              ? 'border-[#3D6B4F] bg-[#E8EFE9]'
              : myResult && !myResult.passed
              ? 'border-[#9E3328] bg-[#F4E6E4]'
              : 'border-[#6B5B50] bg-[#EFE7DA]'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 font-heading text-xs font-extrabold uppercase tracking-wider text-[#403631]">
                <Sparkles className="h-3.5 w-3.5 text-[#6B5B50]" />
                Over {settlement.overIndex + 1} Settled • Outcome: {settlement.correctOption}
              </div>
              <p className="text-sm font-bold text-[#403A36]">{settlement.prompt}</p>
              {myResult ? (
                myResult.passed ? (
                  <p className="text-xs text-[#6B5B50]">You passed on this question.</p>
                ) : myResult.isCorrect ? (
                  <p className="font-mono-num text-sm font-bold text-[#3D6B4F]">
                    Spot on! +{myResult.payout} pts returned (+{myResult.net} net) • Balance:{' '}
                    {myResult.newBalance} pts
                  </p>
                ) : (
                  <p className="font-mono-num text-sm font-bold text-[#9E3328]">
                    Missed ({myResult.choice}) • -{myResult.stake} pts • Balance:{' '}
                    {myResult.newBalance} pts
                  </p>
                )
              ) : (
                <p className="text-xs text-[#6B5B50]">Question settled for the room.</p>
              )}
            </div>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss result"
              className="rounded-xs p-1 text-[#6B5B50] hover:bg-[#403631]/10 hover:text-[#403631] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
