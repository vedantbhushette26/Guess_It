import type { ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { POINTS_DISCLAIMER } from '@guess-it/shared';
import { Award, HelpCircle, Radio, Share2, ShieldCheck, Trophy } from 'lucide-react';
import { RetroRibbon } from './retro/RetroRibbon';
import { RetroButton } from './retro/RetroButton';

interface LayoutProps {
  children: ReactNode;
  rightSlot?: ReactNode;
  hideHeader?: boolean;
}

const NAV_ITEMS = [
  { label: 'Matches', to: '/matches' },
  { label: 'Featured', to: '/matches/ind-pak-t20wc-2027' },
  { label: 'Create', to: '/create' },
  { label: 'Join Room', to: '/join' },
  { label: 'Intro', to: '/' },
];

export function Layout({ children, rightSlot, hideHeader = false }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex flex-col retro-paper-bg text-[#403A36]">
      {!hideHeader && (
        <header className="mx-auto w-full max-w-5xl px-4 pt-6 pb-3">
          {/* Centered Script Title & Brand Ribbon */}
          <div className="flex flex-col items-center text-center">
            <Link
              to="/matches"
              className="group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#403631] rounded-lg px-3"
            >
              <span className="font-script text-4xl sm:text-5xl leading-normal text-[#403631] tracking-tight drop-shadow-[0_1px_0_rgba(255,255,255,0.7)]">
                Guess_It
              </span>
            </Link>
            <div className="mt-4">
              <RetroRibbon variant="dark" size="md">
                Cricket Prediction Rooms
              </RetroRibbon>
            </div>
          </div>

          {/* 5-Item Segmented Beige Navigation Bar */}
          <nav
            aria-label="Primary navigation"
            className="mt-5 retro-kraft-panel rounded-md border border-[#B6A58F] px-2 py-1.5"
          >
            <ul className="grid grid-cols-2 sm:grid-cols-5 items-center divide-y sm:divide-y-0 sm:divide-x divide-[#6B5B50]/25">
              {NAV_ITEMS.map((item) => {
                const isActive =
                  item.to === '/'
                    ? location.pathname === '/'
                    : item.to === '/create'
                    ? location.pathname === '/create' ||
                      location.pathname.endsWith('/create')
                    : location.pathname === item.to ||
                      (item.to === '/matches' &&
                        location.pathname.startsWith('/room/'));

                return (
                  <li key={item.to} className="flex justify-center px-1 py-0.5">
                    <Link
                      to={item.to}
                      className={`w-full text-center rounded-xs px-3 py-2 font-heading text-xs sm:text-sm font-extrabold uppercase tracking-[0.08em] transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#403631] ${
                        isActive
                          ? 'bg-[#A8967F]/65 text-[#2E2622] border-2 border-dotted border-[#403631] shadow-inner'
                          : 'text-[#F8F3EA] hover:text-[#403631] hover:bg-[#E7DDCE]/40 border-2 border-transparent'
                      }`}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          {rightSlot && (
            <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
              {rightSlot}
            </div>
          )}
        </header>
      )}

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-4 sm:py-6">{children}</main>

      <footer className="mx-auto w-full max-w-5xl px-4 pb-6 pt-3 space-y-4">
        {/* Footer Controls: Back + Scalloped Badges + Next */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <RetroButton
            type="button"
            variant="primary"
            shape="rect"
            onClick={() => navigate(-1)}
            aria-label="Go back"
          >
            ◀ Back
          </RetroButton>

          <div
            aria-label="Quick highlights"
            className="flex flex-wrap items-center justify-center gap-2.5"
          >
            <Link
              to="/matches"
              aria-label="All Cricket Matches"
              className="retro-scallop flex h-10 w-10 items-center justify-center bg-[#C8B79E] text-[#F8F3EA] hover:bg-[#B6A58F] transition"
              title="All Matches"
            >
              <Trophy className="h-4 w-4" />
            </Link>
            <Link
              to="/matches/ind-pak-t20wc-2027"
              aria-label="Live Match Replay"
              className="retro-scallop flex h-10 w-10 items-center justify-center bg-[#403631] text-[#F8F3EA] hover:bg-[#52453E] transition"
              title="Live Match"
            >
              <Radio className="h-4 w-4" />
            </Link>
            <Link
              to="/join"
              aria-label="Join with 4-digit Code"
              className="retro-scallop flex h-10 w-10 items-center justify-center bg-[#C8B79E] text-[#F8F3EA] hover:bg-[#B6A58F] transition"
              title="Join Room"
            >
              <Share2 className="h-4 w-4" />
            </Link>
            <span
              aria-hidden="true"
              className="retro-scallop hidden sm:flex h-10 w-10 items-center justify-center bg-[#C8B79E] text-[#F8F3EA]"
            >
              <Award className="h-4 w-4" />
            </span>
            <span
              aria-hidden="true"
              className="retro-scallop hidden sm:flex h-10 w-10 items-center justify-center bg-[#C8B79E] text-[#F8F3EA]"
            >
              <ShieldCheck className="h-4 w-4" />
            </span>
          </div>

          <RetroButton
            type="button"
            variant="primary"
            shape="rect"
            onClick={() => navigate('/join')}
            aria-label="Next page"
          >
            Next ▶
          </RetroButton>
        </div>

        {/* Full-width Rounded Beige Copyright & Disclaimer Strip */}
        <div className="retro-taupe-panel flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#9E8D77] px-4 py-2.5 text-[11px] font-heading font-bold uppercase tracking-wider text-[#F8F3EA]">
          <span>{POINTS_DISCLAIMER} • GUESS_IT CRICKET ROOMS</span>
          <Link
            to="/matches"
            className="inline-flex items-center gap-1 text-[#403631] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#403631] rounded"
          >
            <span>Help</span>
            <HelpCircle className="h-3.5 w-3.5" />
          </Link>
        </div>
      </footer>
    </div>
  );
}
