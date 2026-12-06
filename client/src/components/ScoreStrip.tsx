import type { BallEvent, InningsState } from '@guess-it/shared';
import { motion } from 'framer-motion';

function ballBadge(b: BallEvent) {
  if (b.wicket) {
    return { label: 'W', cls: 'bg-[#9E3328] border-[#7A231B] text-[#F8F3EA]' };
  }
  if (b.boundary === 6) {
    return { label: '6', cls: 'bg-[#3D6B4F] border-[#2C523B] text-[#F8F3EA]' };
  }
  if (b.boundary === 4) {
    return { label: '4', cls: 'bg-[#6B5B50] border-[#403631] text-[#F8F3EA]' };
  }
  const total = b.runs + b.extras;
  return {
    label: total === 0 ? '•' : String(total),
    cls: 'bg-[#F5F0E8] border-[#B6A58F] text-[#403631]',
  };
}

export function ScoreStrip({
  matchState,
  recentBalls = [],
  compact = false,
}: {
  matchState: InningsState;
  recentBalls?: BallEvent[];
  compact?: boolean;
}) {
  return (
    <div className="rounded-sm border-2 border-[#6B5B50] bg-[#403631] p-4 text-[#F8F3EA] shadow-md">
      <div className="border border-dotted border-[#E7DDCE]/40 p-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 font-heading text-xs font-bold uppercase tracking-wider text-[#E7DDCE]">
              <span>🏏 {matchState.battingSide}</span>
              <span>vs</span>
              <span>{matchState.bowlingSide}</span>
              <span className="rounded-xs border border-[#E7DDCE]/30 bg-[#6B5B50]/60 px-1.5 py-0.5 text-[10px]">
                Demo Feed
              </span>
            </div>
            <div className="mt-1 flex items-baseline gap-3">
              <span className="font-mono-num text-3xl sm:text-4xl font-bold tracking-tight text-[#F8F3EA]">
                {matchState.score}/{matchState.wickets}
              </span>
              <span className="font-mono-num text-sm font-semibold text-[#E7DDCE]">
                ({matchState.overs} ov)
              </span>
              <span className="font-mono-num text-xs text-[#C8B79E]">
                RR {matchState.runRate}
              </span>
            </div>
          </div>

          {!compact && (
            <div className="flex flex-col sm:items-end gap-1 text-xs text-[#E7DDCE]">
              <div>
                <span className="text-[#C8B79E]">Batter:</span>{' '}
                <span className="font-bold text-[#F8F3EA]">{matchState.currentBatter}</span>
              </div>
              <div>
                <span className="text-[#C8B79E]">Bowler:</span>{' '}
                <span className="font-bold text-[#F8F3EA]">{matchState.currentBowler}</span>
              </div>
            </div>
          )}
        </div>

        {recentBalls.length > 0 && (
          <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pt-2.5 border-t border-dotted border-[#E7DDCE]/25">
            <span className="font-heading text-[10px] font-bold uppercase tracking-wider text-[#C8B79E] mr-1 shrink-0">
              Recent:
            </span>
            {recentBalls.slice(-8).map((b) => {
              const { label, cls } = ballBadge(b);
              return (
                <motion.span
                  key={b.index}
                  initial={{ scale: 0.75, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className={`inline-flex h-7 min-w-[28px] items-center justify-center rounded-xs border px-1.5 font-mono-num text-xs font-bold shrink-0 ${cls}`}
                  title={`Over ${b.over + 1}.${b.ball}: ${b.batter} (${b.runs} runs)`}
                >
                  {label}
                </motion.span>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
