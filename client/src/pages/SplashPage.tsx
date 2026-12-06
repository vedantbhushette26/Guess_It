import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { POINTS_DISCLAIMER } from '@guess-it/shared';
import { RetroRibbon } from '../components/retro/RetroRibbon';
import { RetroButton } from '../components/retro/RetroButton';

export function SplashPage() {
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => {
      navigate('/matches', { replace: true });
    }, 2500);
    return () => clearTimeout(timer);
  }, [navigate]);

  return (
    <div className="min-h-screen flex flex-col justify-between retro-paper-bg px-4 py-8 text-[#403A36]">
      <div />

      <div className="mx-auto flex max-w-md flex-col items-center text-center">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="retro-kraft-panel rounded-sm border-2 border-[#B6A58F] p-6 sm:p-8 shadow-lg"
        >
          <div className="border border-dotted border-[#403631]/45 bg-[#F5F0E8]/85 px-6 py-7">
            <h1 className="font-script text-5xl sm:text-6xl leading-normal text-[#403631] drop-shadow-[0_1px_0_rgba(255,255,255,0.8)]">
              Guess_It
            </h1>

            <div className="mt-4">
              <RetroRibbon variant="dark" size="sm">
                Cricket Prediction Rooms
              </RetroRibbon>
            </div>

            <p className="mt-5 text-sm text-[#403A36] leading-relaxed">
              Predict live cricket overs with friends. Split 2,000 points, make your calls, and climb the room leaderboard.
            </p>

            <div className="mt-6">
              <RetroButton
                type="button"
                variant="primary"
                shape="hex"
                stars
                onClick={() => navigate('/matches', { replace: true })}
              >
                Get in the game
              </RetroButton>
            </div>

            <p className="mt-4 inline-block rounded-xs border border-[#B6A58F] bg-[#E7DDCE] px-3 py-1 font-heading text-[10px] font-bold uppercase tracking-wider text-[#403631]">
              {POINTS_DISCLAIMER}
            </p>
          </div>
        </motion.div>
      </div>

      <footer className="text-center font-heading text-[11px] font-bold uppercase tracking-wider text-[#6B5B50]">
        {POINTS_DISCLAIMER}
      </footer>
    </div>
  );
}
