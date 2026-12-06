import { useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { displayNameSchema, roomCodeSchema } from '@guess-it/shared';
import { ArrowLeft, KeyRound } from 'lucide-react';
import { api } from '../lib/api';
import { useGameStore } from '../store/useGameStore';
import { Layout } from '../components/Layout';
import { RetroButton } from '../components/retro/RetroButton';
import { RetroRibbon } from '../components/retro/RetroRibbon';

export function JoinRoomPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialCode = (searchParams.get('code') ?? '').replace(/\D/g, '').slice(0, 4);

  const setSession = useGameStore((s) => s.setSession);
  const setRoom = useGameStore((s) => s.setRoom);

  const [digits, setDigits] = useState<string[]>(() => [
    initialCode[0] ?? '',
    initialCode[1] ?? '',
    initialCode[2] ?? '',
    initialCode[3] ?? '',
  ]);
  const [displayName, setDisplayName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  function handleDigitChange(index: number, value: string) {
    const clean = value.replace(/\D/g, '');
    if (!clean) {
      const next = [...digits];
      next[index] = '';
      setDigits(next);
      return;
    }

    if (clean.length > 1) {
      const chars = clean.slice(0, 4).split('');
      const next = [chars[0] ?? '', chars[1] ?? '', chars[2] ?? '', chars[3] ?? ''];
      setDigits(next);
      if (chars.length >= 4) {
        nameInputRef.current?.focus();
      } else {
        inputRefs.current[Math.min(3, chars.length)]?.focus();
      }
      return;
    }

    const next = [...digits];
    next[index] = clean[0];
    setDigits(next);

    if (index < 3) {
      inputRefs.current[index + 1]?.focus();
    } else {
      nameInputRef.current?.focus();
    }
  }

  function handleKeyDown(index: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      const next = [...digits];
      next[index - 1] = '';
      setDigits(next);
      inputRefs.current[index - 1]?.focus();
    }
  }

  function handlePaste(e: ClipboardEvent<HTMLInputElement>) {
    const text = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 4);
    if (text.length > 0) {
      e.preventDefault();
      setDigits([text[0] ?? '', text[1] ?? '', text[2] ?? '', text[3] ?? '']);
      if (text.length === 4) {
        nameInputRef.current?.focus();
      } else {
        inputRefs.current[Math.min(3, text.length)]?.focus();
      }
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const code = digits.join('');
    const codeParsed = roomCodeSchema.safeParse(code);
    if (!codeParsed.success) {
      setError('Enter the 4-digit room code');
      return;
    }

    const nameParsed = displayNameSchema.safeParse(displayName);
    if (!nameParsed.success) {
      setError(nameParsed.error.issues[0]?.message ?? 'Invalid display name');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.joinRoom(codeParsed.data, nameParsed.data);
      setSession({
        code: res.code,
        token: res.token,
        playerId: res.player.id,
        displayName: res.player.displayName,
        isHost: false,
      });
      setRoom(res.room);
      navigate(`/room/${res.code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to join room');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Layout>
      <div className="mx-auto max-w-md">
        <Link
          to="/matches"
          className="inline-flex items-center gap-1.5 font-heading text-xs font-extrabold uppercase tracking-wider text-[#6B5B50] hover:text-[#403631] transition mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to matches
        </Link>

        <div className="retro-kraft-panel rounded-sm border border-[#B6A58F] p-2">
          <div className="rounded-xs border border-dotted border-[#403631]/45 bg-[#F5F0E8]/90 p-6">
            <div className="flex justify-center mb-4">
              <RetroRibbon variant="taupe" size="sm">
                <span className="inline-flex items-center gap-1.5">
                  <KeyRound className="h-3.5 w-3.5" />
                  Join Friends
                </span>
              </RetroRibbon>
            </div>

            <h1 className="font-heading text-2xl font-extrabold uppercase text-center text-[#403631]">
              Join with code
            </h1>
            <p className="mt-1 text-center text-sm text-[#6B5B50]">
              Enter the 4-digit room code from your friend and pick your name.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <div>
                <span className="block font-heading text-xs font-extrabold uppercase tracking-wider text-[#403631] mb-2">
                  4-digit room code
                </span>
                <div className="grid grid-cols-4 gap-3">
                  {digits.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        inputRefs.current[idx] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      maxLength={4}
                      aria-label={`Code digit ${idx + 1}`}
                      value={digit}
                      onChange={(e) => handleDigitChange(idx, e.target.value)}
                      onKeyDown={(e) => handleKeyDown(idx, e)}
                      onPaste={handlePaste}
                      className="h-16 w-full rounded-xs border-2 border-[#B6A58F] bg-[#FBF8F3] text-center font-mono-num text-2xl font-bold text-[#403631] focus:border-[#403631] focus:outline-none"
                    />
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="join-display-name"
                  className="block font-heading text-xs font-extrabold uppercase tracking-wider text-[#403631] mb-2"
                >
                  Your display name
                </label>
                <input
                  ref={nameInputRef}
                  id="join-display-name"
                  type="text"
                  maxLength={16}
                  placeholder="e.g. YorkerKing"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full min-h-[46px] rounded-xs border border-[#B6A58F] bg-[#FBF8F3] px-4 py-2.5 text-base text-[#403A36] placeholder:italic placeholder:font-serif placeholder:text-[#8A7B6D] focus:border-[#403631] focus:outline-none"
                />
                <p className="mt-1.5 text-xs text-[#6B5B50]">2 to 16 characters</p>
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
                disabled={submitting}
                className="w-full"
              >
                {submitting ? 'Joining room...' : 'Join room'}
              </RetroButton>
            </form>
          </div>
        </div>
      </div>
    </Layout>
  );
}
