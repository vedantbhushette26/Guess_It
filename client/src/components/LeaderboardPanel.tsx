import type { PlayerPublic } from '@guess-it/shared';
import { motion } from 'framer-motion';
import { Trophy } from 'lucide-react';

export function LeaderboardPanel({
  leaderboard,
  currentPlayerId,
  title = 'Live Leaderboard',
}: {
  leaderboard: PlayerPublic[];
  currentPlayerId?: string | null;
  title?: string;
}) {
  return (
    <section
      aria-label="Leaderboard"
      className="retro-kraft-panel rounded-sm border border-[#B6A58F] p-4"
    >
      <div className="flex items-center justify-between mb-3 pb-2 border-b border-dotted border-[#403631]/30">
        <h2 className="font-heading text-sm font-extrabold uppercase tracking-[0.08em] text-[#403631] flex items-center gap-2">
          <Trophy className="h-4 w-4 text-[#403631]" />
          {title}
        </h2>
        <span className="font-heading text-[11px] font-bold uppercase text-[#6B5B50]">
          {leaderboard.length} players
        </span>
      </div>

      <ol className="space-y-2">
        {leaderboard.map((player, idx) => {
          const isMe = player.id === currentPlayerId;
          const rank = idx + 1;
          return (
            <motion.li
              key={player.id}
              layout
              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              className={`flex items-center justify-between rounded-xs border px-3 py-2.5 ${
                isMe
                  ? 'border-2 border-dotted border-[#403631] bg-[#F5F0E8]'
                  : 'border-[#B6A58F] bg-[#EFE7DA]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className={`retro-scallop flex h-7 w-7 shrink-0 items-center justify-center font-mono-num text-xs font-bold ${
                    rank === 1
                      ? 'bg-[#403631] text-[#F8F3EA]'
                      : rank === 2
                      ? 'bg-[#6B5B50] text-[#F8F3EA]'
                      : 'bg-[#C8B79E] text-[#403631]'
                  }`}
                >
                  #{rank}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-sm font-bold text-[#403A36]">
                      {player.displayName}
                    </span>
                    {isMe && (
                      <span className="rounded-xs bg-[#403631] px-1.5 py-0.5 font-heading text-[9px] font-extrabold uppercase text-[#F8F3EA]">
                        You
                      </span>
                    )}
                    {player.isHost && (
                      <span className="rounded-xs border border-[#6B5B50] bg-[#E7DDCE] px-1.5 py-0.5 font-heading text-[9px] font-bold uppercase text-[#403631]">
                        Host
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#6B5B50]">
                    {player.correctPredictions} correct{' '}
                    {player.correctPredictions === 1 ? 'call' : 'calls'}
                  </p>
                </div>
              </div>

              <div className="text-right shrink-0 ml-2">
                <span className="font-mono-num text-sm font-bold text-[#403631]">
                  {player.balance.toLocaleString()}
                </span>
                <span className="block font-heading text-[9px] font-bold uppercase tracking-wider text-[#6B5B50]">
                  pts
                </span>
              </div>
            </motion.li>
          );
        })}
      </ol>
    </section>
  );
}
