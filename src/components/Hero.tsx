import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { personalProfile } from '../data/portfolioData';
import { useSpatialWorld } from '../context/SpatialWorldContext';
import { getPortalOriginFromEl } from '../utils/portalOrigin';

const MARQUEE_DISCIPLINES = [
  'Brand Identity',
  'Graphic Design',
  'Social Media Systems',
  'SEO & Keyword Research',
  'Short-Form Video',
  'AI Creative Workflows',
];

export default function Hero() {
  const { heroDragRef, navigateToSection, prefersReducedMotion, introState } = useSpatialWorld();
  const textColRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (prefersReducedMotion || introState !== 'done' || !textColRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from('[data-hero-reveal]', {
        y: 18,
        opacity: 0,
        duration: 0.62,
        stagger: 0.07,
        delay: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    }, textColRef);
    return () => ctx.revert();
  }, [prefersReducedMotion, introState]);

  return (
    <section
      id="home"
      className="pointer-events-none relative flex min-h-screen flex-col justify-between overflow-hidden border-b border-[#A8C2D1]/18 bg-transparent pt-20 lg:pt-24"
    >
      <div className="relative z-10 mx-auto my-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
        <div className="grid grid-cols-1 items-end gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left Typographic Column inside clean alpine-slate surface */}
          <div
            ref={textColRef}
            data-interactive-surface="true"
            className="ice-hardware-panel pointer-events-auto rounded-2xl p-5 sm:p-7 lg:col-span-5"
          >
            {/* Official Studio Portrait Beside Name */}
            <div
              data-hero-reveal
              className="mb-5 flex items-center gap-4 sm:mb-6"
            >
              <button
                type="button"
                aria-label="Read more about Bilal Barech"
                onClick={(e) =>
                  navigateToSection('about', getPortalOriginFromEl(e.currentTarget))
                }
                className="group relative h-24 w-20 shrink-0 overflow-hidden rounded-xl border border-[#A8C2D1]/55 bg-[#131D29] shadow-[0_10px_24px_rgba(4,12,26,0.42)] transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#8EB8CC] sm:h-32 sm:w-24 lg:h-34 lg:w-26"
              >
                <img
                  src={personalProfile.portraitUrl}
                  alt={personalProfile.portraitAlt}
                  width={1087}
                  height={1447}
                  loading="eager"
                  decoding="async"
                  className="h-full w-full object-cover object-[50%_18%] transition-transform duration-300 group-hover:scale-105"
                />
              </button>

              <div className="min-w-0">
                <p className="text-[11px] font-semibold tracking-wider text-[#8EB8CC] uppercase">
                  Official Portfolio
                </p>
                <p className="mt-1 font-display text-xl font-extrabold tracking-tight text-[#F3F9FF] sm:text-2xl">
                  {personalProfile.name}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#DCEBF8] sm:text-[13px]">
                  {personalProfile.roleTitle}
                </p>
                <p className="mt-1 text-xs font-semibold text-[#A8C2D1]">
                  {personalProfile.shortLocation}
                </p>
              </div>
            </div>

            <h1
              data-hero-reveal
              className="font-display text-[clamp(2rem,3.6vw,3.35rem)] leading-[0.98] font-extrabold tracking-[-0.03em] text-[#F3F9FF]"
            >
              <span className="block">{personalProfile.heroHeadlineLine1}</span>
              <span className="mt-2 block text-[#B6D0DF]">
                {personalProfile.heroHeadlineLine2}
              </span>
            </h1>

            <p
              data-hero-reveal
              className="mt-4 max-w-[46ch] text-[15px] leading-[1.64] text-[#DCEBF8]"
            >
              {personalProfile.heroIntro}
            </p>

            <p
              data-hero-reveal
              className="mt-2 max-w-lg text-xs font-semibold tracking-wide text-[#8EB8CC] sm:text-sm"
            >
              {personalProfile.heroTagline}
            </p>

            <div data-hero-reveal className="mt-6 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onPointerEnter={() => {
                  heroDragRef.current.hovered = true;
                }}
                onPointerLeave={() => {
                  heroDragRef.current.hovered = false;
                }}
                onClick={(e) =>
                  navigateToSection('work', getPortalOriginFromEl(e.currentTarget))
                }
                className="ice-hardware-btn group inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-[#8EB8CC] px-5 py-2.5 text-sm font-bold tracking-wide text-[#0E1620] whitespace-nowrap shrink-0 transition-all duration-150 hover:bg-[#F3F9FF] active:scale-[0.98]"
              >
                <span>Explore My Work</span>
                <ArrowUpRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </button>

              <button
                type="button"
                onClick={(e) =>
                  navigateToSection('contact', getPortalOriginFromEl(e.currentTarget))
                }
                className="inline-flex min-h-[46px] items-center gap-2 rounded-lg border border-[#A8C2D1]/45 bg-[#182433]/85 px-5 py-2.5 text-sm font-semibold tracking-wide text-[#F3F9FF] whitespace-nowrap shrink-0 transition-colors duration-150 hover:border-[#8EB8CC] hover:bg-[#0E1620] hover:text-[#8EB8CC]"
              >
                <span>Let&apos;s Work Together</span>
              </button>
            </div>
          </div>

          {/* Right Wide-Open 3D World Stage — frames Frozen Citadel, Cascade Waterfall, Peaks & Prism */}
          <div className="hidden lg:col-span-7 lg:block lg:min-h-[420px]" aria-hidden="true" />
        </div>
      </div>

      {/* Grounded Metadata & Calm Discipline Strip with Dock Clearance */}
      <div
        data-interactive-surface="true"
        className="pointer-events-auto relative z-10 border-t border-[#A8C2D1]/18 bg-[#0E1620]/78 pb-24 sm:pb-24"
      >
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-2.5 text-xs text-[#C8DCEB] sm:px-6 lg:px-10">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="text-[#F3F9FF]">{personalProfile.qualification}</span>
            <span className="text-[#8EB8CC]" aria-hidden="true">·</span>
            <span>{personalProfile.location}</span>
          </div>

          <a
            href="#about"
            onClick={(e) => {
              e.preventDefault();
              navigateToSection('about', getPortalOriginFromEl(e.currentTarget));
            }}
            className="group inline-flex items-center gap-2 font-semibold text-[#8EB8CC] transition-colors hover:text-[#F3F9FF]"
          >
            <span>Enter Glacial Colonnade</span>
            <ArrowDown className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-y-0.5" />
          </a>
        </div>

        <div className="hidden border-t border-[#A8C2D1]/12 py-1.5 sm:block">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 text-[11px] font-medium tracking-[0.1em] text-[#C8DCEB]/80 uppercase sm:px-6 lg:px-10">
            {MARQUEE_DISCIPLINES.map((item) => (
              <span key={item}>{item}</span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
