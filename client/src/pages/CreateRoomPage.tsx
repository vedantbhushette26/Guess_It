import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  displayNameSchema,
  ROOM_MILESTONES,
  roomMilestoneSchema,
  type MatchSummary,
} from '@guess-it/shared';
import { ArrowLeft, CheckCircle2, Flag, Users } from 'lucide-react';
import { api } from '../lib/api';
import { useGameStore } from '../store/useGameStore';
import { Layout } from '../components/Layout';
import { RetroButton } from '../components/retro/RetroButton';
import { RetroRibbon } from '../components/retro/RetroRibbon';

export function CreateRoomPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const setSession = useGameStore((s) => s.setSession);
  const setRoom = useGameStore((s) => s.setRoom);

  const [match, setMatch] = useState<MatchSummary | null>(null);
  const [hostName, setHostName] = useState('');
  const [milestone, setMilestone] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    api.listMatches().then((res) => {
      setMatch(res.matches.find((m) => m.id === id) ?? null);
    });
  }, [id]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!id) return;
    setError(null);

    const milestoneParsed = roomMilestoneSchema.safeParse(milestone);
    if (!milestoneParsed.success) {
      setError('Please choose a milestone before creating a room');
      return;
    }

    const nameParsed = displayNameSchema.safeParse(hostName);
    if (!nameParsed.success) {
      setError(nameParsed.error.issues[0]?.message ?? 'Invalid display name');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.createRoom(id, nameParsed.data, milestoneParsed.data);
      setSession({
        code: res.code,
        token: res.token,
        playerId: res.player.id,
        displayName: res.player.displayName,
        isHost: true,
      });
      setRoom(res.room);
      navigate(`/room/${res.code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create room');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Layout>
      <div className="mx-auto max-w-lg">
        <Link
          to={id ? `/matches/${id}` : '/matches'}
          className="inline-flex items-center gap-1.5 font-heading text-xs font-extrabold uppercase tracking-wider text-[#6B5B50] hover:text-[#403631] transition mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to match
        </Link>

        <div className="retro-kraft-panel rounded-sm border border-[#B6A58F] p-2">
          <div className="rounded-xs border border-dotted border-[#403631]/45 bg-[#F5F0E8]/90 p-6">
            <div className="flex justify-center mb-4">
              <RetroRibbon variant="taupe" size="sm">
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5" />
                  Host Room
                </span>
              </RetroRibbon>
            </div>

            <h1 className="font-heading text-2xl font-extrabold uppercase text-center text-[#403631]">
              Create room
            </h1>
            {match && (
              <p className="mt-1 text-center text-sm text-[#6B5B50]">
                Match: <span className="font-bold text-[#403631]">{match.title}</span>
              </p>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              {/* Required Milestone Picker */}
              <div>
                <span className="flex items-center gap-1.5 font-heading text-xs font-extrabold uppercase tracking-wider text-[#403631] mb-2">
                  <Flag className="h-3.5 w-3.5" />
                  1. Choose a room milestone <span className="text-[#9E3328]">*</span>
                </span>
                <div className="grid gap-2.5 sm:grid-cols-2" role="radiogroup" aria-label="Room milestone">
                  {ROOM_MILESTONES.map((item) => {
                    const selected = milestone === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => {
                          setMilestone(item.id);
                          setError(null);
                        }}
                        className={`rounded-xs border p-3 text-left transition cursor-pointer ${
                          selected
                            ? 'border-2 border-dotted border-[#F8F3EA] bg-[#403631] text-[#F8F3EA] shadow-sm'
                            : 'border-[#B6A58F] bg-[#FBF8F3] text-[#403A36] hover:bg-[#E7DDCE]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-heading text-xs font-extrabold uppercase tracking-wide">
                            {item.label}
                          </span>
                          {selected && (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#E7DDCE]" />
                          )}
                        </div>
                        <p
                          className={`mt-1 text-[11px] leading-snug ${
                            selected ? 'text-[#E7DDCE]' : 'text-[#6B5B50]'
                          }`}
                        >
                          {item.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
                {!milestone && (
                  <p className="mt-1.5 text-[11px] font-semibold text-[#7A231B]">
                    Select a milestone to unlock room creation.
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="host-name"
                  className="block font-heading text-xs font-extrabold uppercase tracking-wider text-[#403631] mb-2"
                >
                  2. Your display name
                </label>
                <input
                  id="host-name"
                  type="text"
                  maxLength={16}
                  placeholder="e.g. CaptainVirat"
                  value={hostName}
                  onChange={(e) => setHostName(e.target.value)}
                  className="w-full min-h-[46px] rounded-xs border border-[#B6A58F] bg-[#FBF8F3] px-4 py-2.5 text-base text-[#403A36] placeholder:italic placeholder:font-serif placeholder:text-[#8A7B6D] focus:border-[#403631] focus:outline-none"
                />
                <p className="mt-1.5 text-xs text-[#6B5B50]">
                  2 to 16 characters. You’ll get a 4-digit code to share with up to 9 friends.
                </p>
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-xs border border-[#9E3328] bg-[#F4E6E4] p-3 text-xs font-semibold text-[#7A231B]"
                >
                  {error}
                </p>
              )}

              <RetroButton
                type="submit"
                variant="primary"
                shape="rect"
                stars
                disabled={!milestone || submitting}
                className="w-full"
              >
                {submitting ? 'Creating room...' : 'Generate 4-digit room code'}
              </RetroButton>
            </form>
          </div>
        </div>
      </div>
    </Layout>
  );
}
