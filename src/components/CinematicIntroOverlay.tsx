import { useEffect, useState } from 'react';
import { FastForward } from 'lucide-react';
import { personalProfile } from '../data/portfolioData';
import { useSpatialWorld } from '../context/SpatialWorldContext';

export default function CinematicIntroOverlay() {
  const { introState, skipIntro } = useSpatialWorld();
  const [stage, setStage] = useState<'peaks' | 'forest' | 'identity'>('peaks');

  useEffect(() => {
    if (introState !== 'playing') return;
    setStage('peaks');

    const t1 = window.setTimeout(() => setStage('forest'), 3100);
    const t2 = window.setTimeout(() => setStage('identity'), 5800);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ') {
        skipIntro();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [introState, skipIntro]);

  if (introState !== 'playing') return null;

  return (
    <div
      aria-label="Mountain world aerial opening"
      className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between px-5 pt-24 pb-20 sm:px-10 sm:pb-24"
    >
      {/* Top documentary elevation tag */}
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between">
        <div className="rounded-lg border border-[#A8C2D1]/35 bg-[#0E1620]/72 px-3.5 py-1.5">
          <p className="font-mono text-[10px] font-semibold tracking-[0.2em] text-[#A8C2D1] uppercase">
            {stage === 'peaks' && 'High Cordillera · Altitude 4,200m'}
            {stage === 'forest' && 'Conifer Gorge & Mountain River'}
            {stage === 'identity' && 'Alpine Valley Entrance'}
          </p>
        </div>
      </div>

      {/* Center documentary title reveal as camera sweeps down toward the valley */}
      <div className="mx-auto my-auto flex w-full max-w-4xl flex-col items-center text-center">
        <div
          className={`transition-all duration-700 ${
            stage === 'identity'
              ? 'translate-y-0 opacity-100'
              : 'translate-y-3 opacity-0'
          }`}
        >
          <p className="font-mono text-[11px] font-semibold tracking-[0.26em] text-[#CBD8E2] uppercase">
            Welcome To The World Of
          </p>
          <h2 className="mt-2 font-display text-[clamp(2.2rem,5.4vw,4.6rem)] leading-none font-extrabold tracking-[0.04em] text-[#F4F8FB] drop-shadow-[0_6px_28px_rgba(8,14,22,0.75)]">
            {personalProfile.wordmark}
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-xs font-medium tracking-wide text-[#DCE7F0] drop-shadow-[0_2px_10px_rgba(8,14,22,0.85)] sm:text-sm">
            {personalProfile.roleTitle}
          </p>
        </div>
      </div>

      {/* Bottom Skippable Control */}
      <div className="mx-auto flex w-full max-w-7xl items-center justify-end">
        <button
          type="button"
          onClick={skipIntro}
          className="ice-hardware-panel pointer-events-auto inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-[#A8C2D1]/45 bg-[#0E1620]/88 px-4 py-1.5 text-xs font-semibold tracking-wide text-[#EEF3F7] transition-colors hover:border-[#8EB8CC] hover:bg-[#162230]"
        >
          <span>Skip Intro</span>
          <FastForward className="h-3.5 w-3.5 text-[#8EB8CC]" />
        </button>
      </div>
    </div>
  );
}
