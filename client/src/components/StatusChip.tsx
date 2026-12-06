import type { MatchStatus } from '@guess-it/shared';

export function StatusChip({ status }: { status: MatchStatus }) {
  if (status === 'live') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-xs border border-[#7A231B] bg-[#9E3328] px-2.5 py-0.5 font-heading text-[10px] font-extrabold uppercase tracking-widest text-[#F8F3EA] shadow-xs">
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#F8F3EA] opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-[#F8F3EA]" />
        </span>
        LIVE 🔥
      </span>
    );
  }

  if (status === 'upcoming') {
    return (
      <span className="inline-flex items-center rounded-xs border border-[#6B5B50] bg-[#E7DDCE] px-2.5 py-0.5 font-heading text-[10px] font-extrabold uppercase tracking-widest text-[#403631]">
        UPCOMING
      </span>
    );
  }

  return (
    <span className="inline-flex items-center rounded-xs border border-[#6B5B50] bg-[#403631] px-2.5 py-0.5 font-heading text-[10px] font-extrabold uppercase tracking-widest text-[#F8F3EA]">
      COMPLETED
    </span>
  );
}
