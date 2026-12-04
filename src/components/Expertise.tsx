import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight } from 'lucide-react';
import { expertiseItems, ExpertiseItem, ProjectCategory } from '../data/portfolioData';
import { useSpatialWorld } from '../context/SpatialWorldContext';
import { getPortalOriginFromEl } from '../utils/portalOrigin';
import SpatialCard3D from './SpatialCard3D';

gsap.registerPlugin(ScrollTrigger);

const EXPERTISE_TO_CATEGORY: ProjectCategory[] = [
  'Logo & Branding',
  'Social Media Design',
  'SEO & Research',
  'Video Editing',
  'AI Creative Work',
];

function ExpertiseVisual({ type }: { type: ExpertiseItem['visualType'] }) {
  switch (type) {
    case 'geometry':
      return (
        <svg viewBox="0 0 64 64" className="h-12 w-12" fill="none" aria-hidden="true">
          <rect x="10" y="10" width="28" height="28" rx="4" stroke="#F3F9FF" strokeWidth="1.6" />
          <circle
            cx="38"
            cy="38"
            r="14"
            fill="#8EB8CC"
            fillOpacity="0.18"
            stroke="#8EB8CC"
            strokeWidth="1.6"
          />
          <path d="M10 38L38 10" stroke="#A8C2D1" strokeWidth="1.75" />
        </svg>
      );
    case 'network':
      return (
        <svg viewBox="0 0 64 64" className="h-12 w-12" fill="none" aria-hidden="true">
          <circle cx="32" cy="14" r="5" fill="#A8C2D1" fillOpacity="0.22" stroke="#A8C2D1" strokeWidth="1.6" />
          <circle cx="14" cy="46" r="5" stroke="#8EB8CC" strokeWidth="1.6" />
          <circle cx="50" cy="46" r="5" stroke="#F3F9FF" strokeWidth="1.6" />
          <path d="M29 18L17 42M35 18L47 42M19 46H45" stroke="#8D9FB0" strokeWidth="1.75" />
        </svg>
      );
    case 'radar':
      return (
        <svg viewBox="0 0 64 64" className="h-12 w-12" fill="none" aria-hidden="true">
          <circle cx="32" cy="32" r="22" stroke="#A8C2D1" strokeWidth="1.6" />
          <circle cx="32" cy="32" r="13" stroke="#F3F9FF" strokeOpacity="0.55" strokeWidth="1.2" strokeDasharray="3 3" />
          <circle cx="32" cy="32" r="4" fill="#8EB8CC" />
          <path d="M32 32L48 16" stroke="#A8E2FC" strokeWidth="1.85" strokeLinecap="round" />
        </svg>
      );
    case 'timeline':
      return (
        <svg viewBox="0 0 64 64" className="h-12 w-12" fill="none" aria-hidden="true">
          <rect x="8" y="14" width="48" height="36" rx="6" stroke="#8D9FB0" strokeWidth="1.75" />
          <path
            d="M27 25L40 32L27 39V25Z"
            fill="#8EB8CC"
            fillOpacity="0.25"
            stroke="#8EB8CC"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M14 44H50" stroke="#A8C2D1" strokeWidth="1.75" />
        </svg>
      );
    case 'prism':
      return (
        <svg viewBox="0 0 64 64" className="h-12 w-12" fill="none" aria-hidden="true">
          <polygon
            points="32,8 54,48 10,48"
            stroke="#F3F9FF"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <polygon
            points="32,20 44,44 20,44"
            fill="#8EB8CC"
            fillOpacity="0.22"
            stroke="#8EB8CC"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}

const CARD_TOP_ACCENTS = [
  'border-t-2 border-t-[#8EB8CC]',
  'border-t-2 border-t-[#A8C2D1]',
  'border-t-2 border-t-[#A8E2FC]',
  'border-t-2 border-t-[#8D9FB0]',
  'border-t-2 border-t-[#8EB8CC]',
];

export default function Expertise() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [lockedIdx, setLockedIdx] = useState<number | null>(null);
  const {
    focusedExpertiseIdx,
    setFocusedExpertiseIdx,
    navigateToWorkCategory,
    prefersReducedMotion,
  } = useSpatialWorld();

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.from('[data-expertise-header]', {
        y: 18,
        opacity: 0,
        duration: 0.65,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: el,
          start: 'top 80%',
          once: true,
        },
      });

      gsap.from('[data-expertise-card]', {
        y: 16,
        opacity: 0,
        duration: 0.55,
        stagger: 0.06,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '[data-expertise-grid]',
          start: 'top 82%',
          once: true,
        },
      });
    }, el);

    return () => ctx.revert();
  }, [prefersReducedMotion]);

  return (
    <section
      ref={sectionRef}
      id="expertise"
      className="pointer-events-none border-b border-[#A8C2D1]/18 bg-transparent py-28 text-[#F3F9FF] lg:py-36"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        <div
          data-expertise-header
          data-interactive-surface="true"
          className="ice-hardware-panel pointer-events-auto grid grid-cols-1 items-end gap-6 rounded-2xl p-6 sm:p-8 lg:grid-cols-12"
        >
          <div className="lg:col-span-7">
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs font-semibold text-[#8EB8CC] tabular-nums">02</span>
              <span className="h-px w-8 bg-[#A8C2D1]/55" aria-hidden="true" />
              <span className="text-xs font-semibold text-[#C8DCEB]">Expertise</span>
            </div>
            <h2 className="mt-4 font-display text-3xl leading-[1.06] font-extrabold tracking-[-0.025em] text-[#F3F9FF] sm:text-4xl lg:text-[2.95rem]">
              What I Bring to the Table.
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[#C8DCEB] lg:col-span-5 lg:justify-self-end">
            Five interconnected disciplines mirrored in the crystal monoliths of this frozen amphitheater—click any card to lock its 3D crystal or jump straight into matching work.
          </p>
        </div>

        {/* Floating Spatial Bento Matrix (2 top + 3 bottom on desktop) */}
        <div
          data-expertise-grid
          className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-6"
        >
          {expertiseItems.map((item, idx) => {
            const colSpanClass =
              idx < 2
                ? 'lg:col-span-3'
                : idx === 4
                  ? 'md:col-span-2 lg:col-span-2'
                  : 'lg:col-span-2';
            const isHighlighted = focusedExpertiseIdx === idx || lockedIdx === idx;
            const targetCategory = EXPERTISE_TO_CATEGORY[idx] ?? 'All Work';

            return (
              <SpatialCard3D
                key={item.id}
                maxTilt={4}
                className={`pointer-events-auto rounded-2xl ${colSpanClass}`}
              >
                <article
                  data-expertise-card
                  onMouseEnter={() => setFocusedExpertiseIdx(idx)}
                  onMouseLeave={() => setFocusedExpertiseIdx(lockedIdx)}
                  onClick={() => {
                    const next = lockedIdx === idx ? null : idx;
                    setLockedIdx(next);
                    setFocusedExpertiseIdx(next ?? idx);
                  }}
                  className={`group relative flex h-full cursor-pointer flex-col justify-between rounded-2xl border p-7 shadow-[0_14px_38px_rgba(4,12,26,0.42)] transition-colors duration-200 sm:p-8 ${
                    CARD_TOP_ACCENTS[idx % CARD_TOP_ACCENTS.length]
                  } ${
                    isHighlighted
                      ? 'border-[#8EB8CC] bg-[#1B2A3A]/88'
                      : 'border-[#A8C2D1]/30 bg-[#101923]/72 hover:border-[#8EB8CC]/70'
                  }`}
                >
                  <div className="relative z-20">
                    <div className="flex items-start justify-between gap-4">
                      <span className="font-mono text-xs font-semibold text-[#8EB8CC] tabular-nums">
                        {item.number}
                      </span>
                      <div className="transition-transform duration-200 ease-out group-hover:-translate-y-0.5 group-hover:scale-105">
                        <ExpertiseVisual type={item.visualType} />
                      </div>
                    </div>

                    <h3 className="mt-7 font-display text-xl font-bold tracking-tight text-[#F3F9FF] sm:text-2xl">
                      {item.title}
                    </h3>
                    <p className="mt-3 max-w-md text-sm leading-[1.68] text-[#C8DCEB]">
                      {item.description}
                    </p>
                  </div>

                  <div className="relative z-20 mt-8 border-t border-[#A8C2D1]/22 pt-5">
                    <ul className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs font-medium text-[#F3F9FF]/90">
                      {item.skills.map((skill) => (
                        <li key={skill} className="truncate">
                          {skill}
                        </li>
                      ))}
                    </ul>

                    <div className="mt-5 flex items-center justify-between border-t border-[#A8C2D1]/16 pt-4">
                      <span className="text-xs font-medium text-[#A8C2D1]">
                        {lockedIdx === idx ? 'Locked in 3D view' : 'Select card to focus'}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigateToWorkCategory(
                            targetCategory,
                            getPortalOriginFromEl(e.currentTarget)
                          );
                        }}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[#A8C2D1]/35 bg-[#162230] px-3 py-1 text-xs font-semibold text-[#EEF3F7] transition-colors hover:border-[#8EB8CC] hover:text-[#8EB8CC]"
                      >
                        <span>Explore Work</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              </SpatialCard3D>
            );
          })}
        </div>
      </div>
    </section>
  );
}
