import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Maximize2, X } from 'lucide-react';
import { personalProfile } from '../data/portfolioData';
import { useSpatialWorld } from '../context/SpatialWorldContext';
import { useFocusTrap } from '../utils/focusTrap';
import SpatialCard3D from './SpatialCard3D';

gsap.registerPlugin(ScrollTrigger);

export default function About() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [portraitOpen, setPortraitOpen] = useState(false);
  const lightboxRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const prevFocusRef = useRef<HTMLElement | null>(null);
  const { prefersReducedMotion } = useSpatialWorld();

  useFocusTrap(lightboxRef, portraitOpen);

  useEffect(() => {
    if (!portraitOpen) return;
    prevFocusRef.current = document.activeElement as HTMLElement | null;
    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 20);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPortraitOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
      prevFocusRef.current?.focus?.();
    };
  }, [portraitOpen]);

  useEffect(() => {
    if (prefersReducedMotion || !sectionRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from('[data-about-reveal]', {
        y: 20,
        opacity: 0,
        duration: 0.55,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 78%',
          once: true,
        },
      });
    }, sectionRef);
    return () => ctx.revert();
  }, [prefersReducedMotion]);

  return (
    <section
      ref={sectionRef}
      id="about"
      className="pointer-events-none border-b border-[#A8C2D1]/18 bg-transparent py-28 text-[#F3F9FF] lg:py-36"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-14">
          {/* Left Column: Official Studio Portrait Frame */}
          <div data-about-reveal className="pointer-events-auto flex flex-col justify-between lg:col-span-5">
            <SpatialCard3D
              maxTilt={4.5}
              className="relative flex aspect-[4/5] w-full flex-col justify-end overflow-hidden rounded-2xl border border-[#A8C2D1]/35 bg-[#101923] shadow-[0_14px_36px_rgba(4,12,26,0.45)]"
            >
              <button
                type="button"
                onClick={() => setPortraitOpen(true)}
                aria-label="Inspect full studio portrait of Bilal Barech"
                className="group relative h-full w-full overflow-hidden bg-[#162230] text-left focus-visible:outline-offset-[-3px]"
              >
                <img
                  src={personalProfile.portraitUrl}
                  alt={personalProfile.portraitAlt}
                  width={1087}
                  height={1447}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover object-[50%_15%] transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />

                <span className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-lg border border-[#A8C2D1]/40 bg-[#101923]/88 px-2.5 py-1 text-[11px] font-semibold text-[#EEF3F7] transition-colors group-hover:border-[#8EB8CC] group-hover:text-[#8EB8CC]">
                  <Maximize2 className="h-3 w-3" />
                  <span>Inspect</span>
                </span>

                {/* Subtle Bottom Readability Gradient & Nameplate */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#0E1620]/94 via-[#0E1620]/55 to-transparent"
                />

                <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3">
                  <div>
                    <p className="font-display text-sm font-bold text-[#F3F9FF]">
                      {personalProfile.name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#C8DCEB]">
                      {personalProfile.shortLocation}
                    </p>
                  </div>
                  <span className="font-mono text-[11px] font-medium text-[#8EB8CC] tabular-nums">
                    30°11&apos;N · 66°59&apos;E
                  </span>
                </div>
              </button>
            </SpatialCard3D>
          </div>

          {/* Right Column: Tactile Translucent Arctic Glass Bio Panel */}
          <div
            data-interactive-surface="true"
            className="ice-hardware-panel pointer-events-auto flex flex-col justify-between rounded-2xl p-6 sm:p-8 lg:col-span-7 lg:p-10"
          >
            <div>
              <div data-about-reveal className="flex items-center gap-3">
                <span className="font-mono text-xs font-semibold text-[#8EB8CC] tabular-nums">01</span>
                <span className="h-px w-8 bg-[#A8C2D1]/50" aria-hidden="true" />
                <span className="text-xs font-semibold text-[#A8C2D1]">About</span>
              </div>

              <h2
                data-about-reveal
                className="mt-4 font-display text-3xl leading-[1.06] font-extrabold tracking-[-0.025em] text-[#F3F9FF] sm:text-4xl lg:text-[2.95rem]"
              >
                {personalProfile.aboutHeading}
              </h2>

              <div
                data-about-reveal
                className="mt-7 max-w-[62ch] space-y-4 text-[15px] leading-[1.72] text-[#DCEBF8] sm:text-base"
              >
                {personalProfile.aboutParagraphs.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>

              <div data-about-reveal className="mt-9 border-t border-[#A8C2D1]/20 pt-6">
                <h3 className="text-xs font-semibold tracking-wide text-[#A8C2D1] uppercase">
                  Core Focus Areas
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#C8DCEB]">
                  {personalProfile.coreInterests.map((interest, index) => (
                    <span key={interest}>
                      <span className="font-semibold text-[#F3F9FF]">{interest}</span>
                      {index < personalProfile.coreInterests.length - 1 && (
                        <span className="mx-2.5 font-bold text-[#8EB8CC]" aria-hidden="true">
                          ·
                        </span>
                      )}
                    </span>
                  ))}
                </p>
              </div>
            </div>

            {/* Clean 2x2 Arctic Frost Spec Grid */}
            <dl
              data-about-reveal
              className="mt-10 grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-[#A8C2D1]/25 bg-[#A8C2D1]/20 sm:grid-cols-2"
            >
              <div className="bg-[#162230]/80 p-5 transition-colors hover:bg-[#1B2A3A]">
                <dt className="text-xs font-semibold text-[#8EB8CC]">Name</dt>
                <dd className="mt-1.5 text-sm font-bold text-[#F3F9FF]">
                  {personalProfile.name}
                </dd>
              </div>
              <div className="bg-[#162230]/80 p-5 transition-colors hover:bg-[#1B2A3A]">
                <dt className="text-xs font-semibold text-[#8EB8CC]">Location</dt>
                <dd className="mt-1.5 text-sm font-bold text-[#F3F9FF]">
                  {personalProfile.shortLocation}
                </dd>
              </div>
              <div className="bg-[#162230]/80 p-5 transition-colors hover:bg-[#1B2A3A]">
                <dt className="text-xs font-semibold text-[#8EB8CC]">Qualification</dt>
                <dd className="mt-1.5 text-sm font-bold text-[#F3F9FF]">
                  {personalProfile.qualification}
                </dd>
              </div>
              <div className="bg-[#162230]/80 p-5 transition-colors hover:bg-[#1B2A3A]">
                <dt className="text-xs font-semibold text-[#8EB8CC]">Focus</dt>
                <dd className="mt-1.5 text-sm font-bold text-[#F3F9FF]">
                  {personalProfile.focus}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      {/* Studio Portrait Inspection Modal */}
      {portraitOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Official studio portrait of Bilal Barech"
          onClick={() => setPortraitOpen(false)}
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#09111B]/88 p-4 sm:p-6"
        >
          <div
            ref={lightboxRef}
            onClick={(e) => e.stopPropagation()}
            className="ice-hardware-panel relative flex w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#A8C2D1]/45 bg-[#101923] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#A8C2D1]/20 px-5 py-3.5">
              <div>
                <p className="font-display text-sm font-bold text-[#EEF3F7]">
                  {personalProfile.name}
                </p>
                <p className="text-[11px] text-[#8EB8CC]">
                  {personalProfile.roleTitle}
                </p>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={() => setPortraitOpen(false)}
                aria-label="Close studio portrait view"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#A8C2D1]/35 bg-[#162230] text-[#EEF3F7] transition-colors hover:border-[#8EB8CC] hover:text-[#8EB8CC]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="bg-[#0B121B] p-4">
              <img
                src={personalProfile.portraitUrl}
                alt={personalProfile.portraitAlt}
                width={1087}
                height={1447}
                className="mx-auto max-h-[72vh] w-auto rounded-xl object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
