import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  POINTS_DISCLAIMER,
  type MatchOverviewResponse,
  type MatchSummary,
} from '@guess-it/shared';
import { motion } from 'framer-motion';
import { ArrowLeft, KeyRound, PlusCircle, Sparkles } from 'lucide-react';
import { api } from '../lib/api';
import { Layout } from '../components/Layout';
import { StatusChip } from '../components/StatusChip';
import { ScoreStrip } from '../components/ScoreStrip';
import { RetroButton } from '../components/retro/RetroButton';
import { RetroRibbon } from '../components/retro/RetroRibbon';

export function MatchOverviewPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [match, setMatch] = useState<MatchSummary | null>(null);
  const [overview, setOverview] = useState<MatchOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    Promise.all([api.listMatches(), api.getMatchOverview(id)])
      .then(([matchesRes, overviewRes]) => {
        if (!active) return;
        const found = matchesRes.matches.find((m) => m.id === id) ?? null;
        setMatch(found);
        setOverview(overviewRes);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load match overview');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const canCreateRoom = match?.status === 'live';

  return (
    <Layout>
      <div className="mb-4">
        <Link
          to="/matches"
          className="inline-flex items-center gap-1.5 font-heading text-xs font-extrabold uppercase tracking-wider text-[#6B5B50] hover:text-[#403631] transition"
        >
          <ArrowLeft className="h-4 w-4" />
          All matches
        </Link>
      </div>

      {loading && (
        <div className="space-y-4">
          <div className="h-32 animate-pulse rounded-sm bg-[#C8B79E]/45 border border-[#B6A58F]" />
          <div className="h-40 animate-pulse rounded-sm bg-[#C8B79E]/45 border border-[#B6A58F]" />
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

      {!loading && !error && match && overview && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-5"
        >
          <div className="retro-kraft-panel rounded-sm border border-[#B6A58F] p-2">
            <div className="rounded-xs border border-dotted border-[#403631]/45 bg-[#F5F0E8]/90 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-heading text-xs font-extrabold uppercase tracking-wider text-[#6B5B50]">
                  🏆 {match.tournament}
                </span>
                <StatusChip status={match.status} />
              </div>

              <h1 className="mt-2 font-heading text-2xl sm:text-3xl font-extrabold text-[#403631]">
                {match.title}
              </h1>
              <p className="mt-1 text-sm text-[#6B5B50]">
                {match.venue} • {match.demoLabel ?? 'Demonstration Match Data'}
              </p>
            </div>
          </div>

          {match.status === 'live' && overview.scoreStrip && (
            <ScoreStrip matchState={overview.scoreStrip} />
          )}

          <div className="retro-kraft-panel rounded-sm border border-[#B6A58F] p-4 sm:p-5">
            <div className="rounded-xs border border-dotted border-[#403631]/40 bg-[#FBF8F3] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <RetroRibbon variant="taupe" size="sm">
                  <span className="inline-flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5" />
                    Broadcast Overview
                  </span>
                </RetroRibbon>
                <span className="rounded-xs border border-[#B6A58F] bg-[#E7DDCE] px-2.5 py-0.5 font-heading text-[10px] font-bold uppercase text-[#403631]">
                  {overview.source === 'llm' ? 'AI Generated' : 'Feed Summary'}
                </span>
              </div>
              <p className="text-base sm:text-lg leading-relaxed text-[#403A36]">
                {overview.overview}
              </p>
            </div>
          </div>

          <div className="retro-kraft-panel rounded-sm border border-[#B6A58F] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-center gap-4">
              <RetroButton
                type="button"
                variant="primary"
                shape="hex"
                stars
                disabled={!canCreateRoom}
                onClick={() => navigate(`/matches/${match.id}/create`)}
              >
                <PlusCircle className="h-4 w-4" />
                Create room
              </RetroButton>

              <RetroButton
                type="button"
                variant="secondary"
                shape="hex"
                stars
                onClick={() => navigate('/join')}
              >
                <KeyRound className="h-4 w-4" />
                Join with code
              </RetroButton>
            </div>

            {!canCreateRoom && (
              <p className="text-xs font-semibold text-[#7A231B] text-center">
                Rooms can only be created for LIVE matches. Pick a LIVE match to play!
              </p>
            )}

            <p className="text-center text-xs font-medium text-[#403631]">
              2,000 points split equally when the host starts • {POINTS_DISCLAIMER}
            </p>
          </div>
        </motion.div>
      )}
    </Layout>
  );
}
