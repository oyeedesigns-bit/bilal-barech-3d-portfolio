import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  X,
} from 'lucide-react';
import { realLogoProjects, RealLogoProject } from '../data/portfolioData';
import { useSpatialWorld } from '../context/SpatialWorldContext';
import { useFocusTrap } from '../utils/focusTrap';
import SpatialCard3D from './SpatialCard3D';

type BackdropPreview = 'original' | 'light' | 'dark' | 'checker';

interface LogoDesignGalleryProps {
  onRequestLogo: () => void;
  hasNextSection?: boolean;
}

export default function LogoDesignGallery({
  onRequestLogo,
  hasNextSection = true,
}: LogoDesignGalleryProps) {
  const { requestedLogoId, setRequestedLogoId } = useSpatialWorld();
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [backdropMode, setBackdropMode] = useState<BackdropPreview>('original');
  const [failedSrcs, setFailedSrcs] = useState<Record<string, boolean>>({});
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const modalPanelRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useFocusTrap(modalPanelRef, selectedIdx !== null);

  useEffect(() => {
    if (!requestedLogoId) return;
    const matchIdx = realLogoProjects.findIndex((l) => l.id === requestedLogoId);
    if (matchIdx >= 0) {
      setSelectedIdx(matchIdx);
    }
    setRequestedLogoId(null);
  }, [requestedLogoId, setRequestedLogoId]);

  const selectedLogo: RealLogoProject | null =
    selectedIdx !== null ? (realLogoProjects[selectedIdx] ?? null) : null;

  useEffect(() => {
    if (selectedIdx === null) return;
    setBackdropMode('original');
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 20);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedIdx(null);
      } else if (e.key === 'ArrowRight') {
        setSelectedIdx((prev) =>
          prev === null ? 0 : (prev + 1) % realLogoProjects.length
        );
      } else if (e.key === 'ArrowLeft') {
        setSelectedIdx((prev) =>
          prev === null
            ? 0
            : (prev - 1 + realLogoProjects.length) % realLogoProjects.length
        );
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus?.();
    };
  }, [selectedIdx]);

  const getModalStageStyle = (logo: RealLogoProject): React.CSSProperties => {
    if (backdropMode === 'light') {
      return { backgroundColor: '#FFFFFF' };
    }
    if (backdropMode === 'dark') {
      return { backgroundColor: '#0E1620' };
    }
    if (backdropMode === 'checker') {
      return {
        backgroundColor: '#EEF6FC',
        backgroundImage:
          'linear-gradient(45deg, rgba(21, 82, 142, 0.16) 25%, transparent 25%), linear-gradient(-45deg, rgba(21, 82, 142, 0.16) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(21, 82, 142, 0.16) 75%), linear-gradient(-45deg, transparent 75%, rgba(21, 82, 142, 0.16) 75%)',
        backgroundSize: '24px 24px',
        backgroundPosition: '0 0, 0 12px, 12px -12px, -12px 0px',
      };
    }
    return { backgroundColor: logo.plateColor };
  };

  return (
    <div
      className={
        hasNextSection ? 'mb-14 border-b border-[#A8C2D1]/25 pb-14' : ''
      }
    >
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2.5 text-xs text-[#C8DCEB]">
            <span className="font-mono font-semibold text-[#8EB8CC] tabular-nums">Logo Design</span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-[#A8C2D1]">Original Logo Portfolio</span>
          </div>
          <h3 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-[#F3F9FF] sm:text-3xl">
            Selected Brand Marks &amp; Emblems
          </h3>
        </div>
        <p className="max-w-md text-xs leading-relaxed text-[#C8DCEB]/85 sm:text-right">
          Real uploaded logo designs displayed in their original proportions, colors, and transparency with zero alteration. Click any mark to inspect in full view.
        </p>
      </div>

      {/* Balanced 2 + 3 Architectural Gallery Grid */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-6">
        {realLogoProjects.map((logo, idx) => {
          const colSpanClass = idx < 2 ? 'lg:col-span-3' : 'lg:col-span-2';
          const imgFailed = Boolean(failedSrcs[logo.src]);

          return (
            <SpatialCard3D
              key={logo.id}
              maxTilt={3.5}
              className={`rounded-2xl ${colSpanClass}`}
            >
              <motion.article
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.35, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
                className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#A8C2D1]/30 bg-[#101923]/88 text-[#F3F9FF] shadow-[0_14px_36px_rgba(4,12,26,0.44)] transition-colors duration-200 hover:border-[#8EB8CC]"
              >
                {/* Calibrated Logo Stage — Preserves 100% Aspect Ratio & Transparency, Zero Cropping */}
                <button
                  type="button"
                  onClick={() => setSelectedIdx(idx)}
                  aria-label={`Inspect ${logo.title} logo in full resolution`}
                  className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden p-6 sm:p-8 focus-visible:outline-offset-[-4px]"
                  style={{ backgroundColor: logo.plateColor }}
                >
                  {!imgFailed ? (
                    <img
                      src={logo.src}
                      alt={logo.alt}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedSrcs((prev) => ({ ...prev, [logo.src]: true }))
                      }
                      className="h-auto max-h-full w-auto max-w-full object-contain transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center p-6 text-center">
                      <span className="font-mono text-xs text-[#8EB8CC]">{logo.number}</span>
                      <p className="mt-1 font-display text-base font-bold text-[#F3F9FF]">
                        {logo.title}
                      </p>
                    </div>
                  )}

                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute right-3 bottom-3 inline-flex h-8 w-8 items-center justify-center rounded-lg border opacity-0 transition-opacity duration-200 group-hover:opacity-100 ${
                      logo.defaultBackdrop === 'light'
                        ? 'border-[#15528E]/35 bg-[#EEF6FC]/95 text-[#0E1620]'
                        : 'border-[#8EB8CC]/45 bg-[#0E1620]/90 text-[#F3F9FF]'
                    }`}
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                  </span>
                </button>

                {/* Editorial Caption & Metadata (Zero Pills) */}
                <div className="flex flex-1 flex-col justify-between border-t border-[#A8C2D1]/20 p-6">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#C8DCEB]">
                      <span className="font-mono font-semibold text-[#8EB8CC] tabular-nums">{logo.number}</span>
                      <span aria-hidden="true">·</span>
                      <span>{logo.style}</span>
                      <span aria-hidden="true">·</span>
                      <span>{logo.sector}</span>
                    </div>

                    <h4 className="mt-2.5 font-display text-lg font-bold tracking-tight text-[#F3F9FF]">
                      <button
                        type="button"
                        onClick={() => setSelectedIdx(idx)}
                        className="text-left transition-colors hover:text-[#8EB8CC]"
                      >
                        {logo.title}
                      </button>
                    </h4>

                    <p className="mt-2 text-xs leading-relaxed text-[#C8DCEB]">
                      {logo.description}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-[#A8C2D1]/18 pt-4 text-xs">
                    <span className="font-mono text-[11px] text-[#A8C2D1] tabular-nums">
                      {logo.dimensions}
                    </span>

                    <button
                      type="button"
                      onClick={() => setSelectedIdx(idx)}
                      className="group/btn inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-[#8EB8CC] px-3.5 py-1.5 font-bold text-[#0E1620] whitespace-nowrap transition-colors hover:bg-[#F3F9FF]"
                    >
                      <span>Inspect Mark</span>
                      <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5" />
                    </button>
                  </div>
                </div>
              </motion.article>
            </SpatialCard3D>
          );
        })}
      </div>

      {/* Full-Resolution Logo Inspection Lightbox */}
      <AnimatePresence>
        {selectedLogo && selectedIdx !== null && (
          <div
            className="fixed inset-0 z-[75] flex items-center justify-center overflow-y-auto bg-[#0E1620]/88 px-4 py-6 sm:py-10"
            role="dialog"
            aria-modal="true"
            aria-labelledby="logo-lightbox-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelectedIdx(null);
            }}
          >
            <motion.div
              ref={modalPanelRef}
              initial={{ opacity: 0, y: 14, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-full max-w-4xl overflow-hidden rounded-2xl border border-[#8EB8CC]/45 bg-[#EEF6FC] text-[#0E1620] shadow-2xl"
            >
              {/* Top Bar */}
              <div className="flex items-center justify-between gap-4 border-b border-[#A8C2D1]/25 bg-[#101923] px-5 py-4 text-[#F3F9FF] sm:px-7">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#C8DCEB]">
                  <span className="font-mono font-semibold text-[#8EB8CC] tabular-nums">
                    Logo {selectedLogo.number} / 0{realLogoProjects.length}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedLogo.style}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{selectedLogo.dimensions}</span>
                </div>

                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={() => setSelectedIdx(null)}
                  aria-label="Close logo preview"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#8EB8CC]/45 bg-[#162230] text-[#F3F9FF] transition-colors hover:border-[#A8C2D1] hover:text-[#8EB8CC]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Uncropped Original Artboard Stage */}
              <div
                className="relative flex min-h-[300px] items-center justify-center p-8 transition-colors duration-200 sm:min-h-[430px] sm:p-12"
                style={getModalStageStyle(selectedLogo)}
              >
                <img
                  src={selectedLogo.src}
                  alt={selectedLogo.alt}
                  referrerPolicy="no-referrer"
                  className="max-h-[58vh] w-auto max-w-full object-contain"
                />

                <button
                  type="button"
                  onClick={() =>
                    setSelectedIdx(
                      (selectedIdx - 1 + realLogoProjects.length) %
                        realLogoProjects.length
                    )
                  }
                  aria-label="Previous logo"
                  className="absolute top-1/2 left-3 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#8EB8CC]/50 bg-[#101923]/90 text-[#F3F9FF] shadow-sm transition-colors hover:border-[#A8C2D1] hover:text-[#8EB8CC] sm:left-4"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setSelectedIdx((selectedIdx + 1) % realLogoProjects.length)
                  }
                  aria-label="Next logo"
                  className="absolute top-1/2 right-3 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#8EB8CC]/50 bg-[#101923]/90 text-[#F3F9FF] shadow-sm transition-colors hover:border-[#A8C2D1] hover:text-[#8EB8CC] sm:right-4"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>

              {/* Studio Backdrop Switcher + Details */}
              <div className="border-t border-[#15528E]/20 bg-[#EEF6FC] px-5 py-5 sm:px-7">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <h4
                      id="logo-lightbox-title"
                      className="font-display text-xl font-bold text-[#0E1620]"
                    >
                      {selectedLogo.title}
                    </h4>
                    <p className="mt-1 max-w-xl text-xs leading-relaxed text-[#0E1620]/80">
                      {selectedLogo.description}
                    </p>
                  </div>

                  {/* Backdrop Preview Switcher */}
                  <div
                    role="group"
                    aria-label="Preview backdrop surface"
                    className="flex flex-wrap items-center gap-1 rounded-lg border border-[#A8C2D1]/30 bg-[#101923] p-1 shrink-0"
                  >
                    {(
                      [
                        { id: 'original', label: 'Original' },
                        { id: 'light', label: 'Light' },
                        { id: 'dark', label: 'Dark' },
                        ...(selectedLogo.hasTransparency
                          ? [{ id: 'checker' as const, label: 'Alpha Grid' }]
                          : []),
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setBackdropMode(opt.id)}
                        className={`min-h-[32px] rounded-md px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                          backdropMode === opt.id
                            ? 'bg-[#8EB8CC] text-[#0E1620]'
                            : 'text-[#C8DCEB] hover:text-[#8EB8CC]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#15528E]/18 pt-4">
                  <span className="text-xs font-medium text-[#0E1620]/70">
                    Original artwork · Aspect ratio preserved
                  </span>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedIdx(null);
                      onRequestLogo();
                    }}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#8EB8CC] px-5 py-2 text-xs font-bold text-[#0E1620] whitespace-nowrap transition-colors hover:bg-[#101923] hover:text-[#F3F9FF]"
                  >
                    <span>Request a Custom Logo</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
