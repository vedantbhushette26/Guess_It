import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { MatchSummary } from '@guess-it/shared';
import { motion } from 'framer-motion';
import { Calendar, ChevronLeft, ChevronRight, MapPin, Play } from 'lucide-react';
import { api } from '../lib/api';
import { Layout } from '../components/Layout';
import { StatusChip } from '../components/StatusChip';
import { RetroSearchBar } from '../components/retro/RetroSearchBar';
import { RetroRibbon } from '../components/retro/RetroRibbon';
import { RetroButton } from '../components/retro/RetroButton';

export function MatchPickerPage() {
  const navigate = useNavigate();
  const [matches, setMatches] = useState<MatchSummary[]>([]);
  const [query, setQuery] = useState('');
  const [featuredIndex, setFeaturedIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api
      .listMatches()
      .then((res) => {
        if (active) setMatches(res.matches);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load matches');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return matches;
    return matches.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        m.venue.toLowerCase().includes(q) ||
        m.tournament.toLowerCase().includes(q) ||
        m.teams.some((t) => t.toLowerCase().includes(q))
    );
  }, [matches, query]);

  const featuredMatch = matches[featuredIndex % Math.max(1, matches.length)] ?? null;
  const firstLiveMatch = matches.find((m) => m.status === 'live') ?? matches[0];

  return (
    <Layout>
      {/* Two-Column Vintage Layout: Wider Left Column (7/12), Narrower Right Column (5/12) */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* LEFT COLUMN */}
        <div className="lg:col-span-7 space-y-5">
          <RetroSearchBar
            value={query}
            onChange={setQuery}
            placeholder="Search matches, teams, or venues..."
          />

          <div className="flex justify-center pt-1">
            <RetroRibbon variant="taupe" size="sm">
              Cricket Match Center
            </RetroRibbon>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <RetroButton
              type="button"
              variant="primary"
              shape="hex"
              stars
              disabled={!firstLiveMatch}
              onClick={() => firstLiveMatch && navigate(`/matches/${firstLiveMatch.id}/create`)}
            >
              Create Room
            </RetroButton>
            <RetroButton
              type="button"
              variant="secondary"
              shape="hex"
              stars
              onClick={() => navigate('/join')}
            >
              Join With Code
            </RetroButton>
          </div>

          {loading && (
            <div className="space-y-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-32 animate-pulse rounded-sm border border-[#B6A58F] bg-[#C8B79E]/45"
                />
              ))}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-sm border-2 border-[#9E3328] bg-[#F4E6E4] p-4 text-sm font-semibold text-[#7A231B]"
            >
              {error}
            </div>
          )}

          {!loading && !error && (
            <div className="space-y-3.5">
              {filteredMatches.length === 0 ? (
                <div className="retro-kraft-panel rounded-sm border border-[#B6A58F] p-6 text-center text-sm text-[#403631]">
                  No matches matched "{query}". Try clearing your search.
                </div>
              ) : (
                filteredMatches.map((match, idx) => (
                  <motion.button
                    key={match.id}
                    type="button"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.04 }}
                    onClick={() => navigate(`/matches/${match.id}`)}
                    className="group w-full retro-kraft-panel rounded-sm border border-[#B6A58F] p-2 text-left transition hover:border-[#403631] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#403631]"
                  >
                    <div className="rounded-xs border border-dotted border-[#403631]/40 bg-[#F5F0E8]/85 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-heading text-[11px] font-extrabold uppercase tracking-wider text-[#6B5B50]">
                          🏆 {match.tournament}
                        </span>
                        <StatusChip status={match.status} />
                      </div>

                      <h2 className="mt-2 font-heading text-lg sm:text-xl font-extrabold text-[#403631] group-hover:underline">
                        {match.teams[0]}{' '}
                        <span className="font-serif italic font-normal text-[#6B5B50]">vs</span>{' '}
                        {match.teams[1]}
                      </h2>

                      <p className="mt-1.5 flex items-center gap-1.5 text-xs text-[#6B5B50]">
                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{match.venue}</span>
                      </p>

                      <div className="mt-3 flex items-center justify-between border-t border-dotted border-[#403631]/25 pt-2.5 text-xs">
                        <span className="inline-flex items-center gap-1.5 text-[#6B5B50]">
                          <Calendar className="h-3.5 w-3.5" />
                          <span>{match.format}</span>
                          {match.isDemo && (
                            <span className="rounded-xs border border-[#B6A58F] bg-[#E7DDCE] px-1.5 py-0.5 font-heading text-[10px] font-bold uppercase text-[#403631]">
                              Demo Data
                            </span>
                          )}
                        </span>
                        <span className="font-heading text-xs font-extrabold uppercase tracking-wider text-[#403631]">
                          Open overview →
                        </span>
                      </div>
                    </div>
                  </motion.button>
                ))
              )}
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Framed "Special Match" Preview Panel */}
        <aside className="lg:col-span-5">
          <div className="retro-kraft-panel rounded-sm border border-[#B6A58F] p-4 sm:p-5 text-center">
            <h2 className="font-heading text-sm font-extrabold uppercase tracking-[0.14em] text-[#403631] flex items-center justify-center gap-2.5">
              <span aria-hidden="true" className="text-[11px]">★</span>
              <span>Featured Match</span>
              <span aria-hidden="true" className="text-[11px]">★</span>
            </h2>

            {/* Dark Espresso Video-Style Preview Box */}
            <div className="mt-3 rounded-xs border border-[#6B5B50] bg-[#403631] p-5 text-[#F8F3EA] shadow-inner min-h-[210px] flex flex-col items-center justify-between">
              {featuredMatch ? (
                <>
                  <div className="w-full flex items-center justify-between text-[10px] font-heading font-bold uppercase tracking-wider text-[#C8B79E]">
                    <span>{featuredMatch.format}</span>
                    <StatusChip status={featuredMatch.status} />
                  </div>

                  <div className="my-3 flex flex-col items-center">
                    <button
                      type="button"
                      onClick={() => navigate(`/matches/${featuredMatch.id}`)}
                      aria-label={`Open ${featuredMatch.title}`}
                      className="flex h-14 w-14 items-center justify-center rounded-full bg-[#C8B79E]/85 text-[#403631] shadow-md transition hover:scale-105 hover:bg-[#F8F3EA] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F8F3EA] cursor-pointer"
                    >
                      <Play className="h-6 w-6 fill-current ml-0.5" />
                    </button>
                    <p className="mt-3 font-heading text-sm font-extrabold uppercase tracking-wide text-[#F8F3EA]">
                      {featuredMatch.teams[0]} vs {featuredMatch.teams[1]}
                    </p>
                    <p className="mt-1 text-xs text-[#C8B79E]">{featuredMatch.venue}</p>
                  </div>

                  <span className="font-heading text-[10px] font-bold uppercase tracking-widest text-[#E7DDCE]/80">
                    Click play to view match overview
                  </span>
                </>
              ) : (
                <div className="my-auto text-xs text-[#C8B79E]">Loading match preview...</div>
              )}
            </div>

            {/* Circular Previous / Next Controls */}
            <div className="mt-3.5 flex items-center justify-center gap-4">
              <button
                type="button"
                aria-label="Previous match"
                disabled={matches.length === 0}
                onClick={() =>
                  setFeaturedIndex((i) => (i - 1 + matches.length) % Math.max(1, matches.length))
                }
                className="retro-scallop flex h-8 w-8 items-center justify-center bg-[#403631] text-[#F8F3EA] transition hover:bg-[#52453E] disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="font-mono-num text-xs font-bold text-[#403631]">
                {matches.length > 0 ? `${(featuredIndex % matches.length) + 1} / ${matches.length}` : '0 / 0'}
              </span>
              <button
                type="button"
                aria-label="Next match"
                disabled={matches.length === 0}
                onClick={() =>
                  setFeaturedIndex((i) => (i + 1) % Math.max(1, matches.length))
                }
                className="retro-scallop flex h-8 w-8 items-center justify-center bg-[#8D7D69] text-[#F8F3EA] transition hover:bg-[#6B5B50] disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </aside>
      </div>
    </Layout>
  );
}
