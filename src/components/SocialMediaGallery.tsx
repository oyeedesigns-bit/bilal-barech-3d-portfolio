import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  X,
} from 'lucide-react';
import {
  realSocialDesigns,
  RealSocialDesign,
  SocialDesignFilter,
  socialDesignFilters,
} from '../data/portfolioData';
import { useSpatialWorld } from '../context/SpatialWorldContext';
import { useFocusTrap } from '../utils/focusTrap';
import SpatialCard3D from './SpatialCard3D';

interface SocialMediaGalleryProps {
  onRequestSocialDesign: () => void;
  hasNextSection?: boolean;
}

export default function SocialMediaGallery({
  onRequestSocialDesign,
  hasNextSection = true,
}: SocialMediaGalleryProps) {
  const { requestedSocialId, setRequestedSocialId } = useSpatialWorld();
  const [activeFilter, setActiveFilter] = useState<SocialDesignFilter>('All');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [failedSrcs, setFailedSrcs] = useState<Record<string, boolean>>({});
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const modalPanelRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!requestedSocialId) return;
    setActiveFilter('All');
    setSelectedId(requestedSocialId);
    setRequestedSocialId(null);
  }, [requestedSocialId, setRequestedSocialId]);

  // Strict deduplication safeguard: guarantee every unique uploaded asset appears once
  const uniqueDesigns = useMemo(() => {
    const seen = new Set<string>();
    return realSocialDesigns.filter((item) => {
      if (seen.has(item.src)) return false;
      seen.add(item.src);
      return true;
    });
  }, []);

  const filteredDesigns = useMemo(() => {
    if (activeFilter === 'All') return uniqueDesigns;
    return uniqueDesigns.filter((design) =>
      design.filterTags.includes(activeFilter)
    );
  }, [activeFilter, uniqueDesigns]);

  const filterCounts = useMemo(() => {
    const counts: Record<SocialDesignFilter, number> = {
      All: uniqueDesigns.length,
      'Instagram Posts': 0,
      'Promotional Designs': 0,
      'Marketing Creatives': 0,
      'Facebook Designs': 0,
      'Advertisement Creatives': 0,
    };
    for (const design of uniqueDesigns) {
      for (const tag of design.filterTags) {
        counts[tag] += 1;
      }
    }
    return counts;
  }, [uniqueDesigns]);

  const selectedIndex = useMemo(() => {
    if (!selectedId) return -1;
    return filteredDesigns.findIndex((item) => item.id === selectedId);
  }, [filteredDesigns, selectedId]);

  const selectedDesign: RealSocialDesign | null =
    selectedIndex >= 0 ? filteredDesigns[selectedIndex] : null;

  useFocusTrap(modalPanelRef, Boolean(selectedDesign));

  useEffect(() => {
    if (!selectedDesign) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 20);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedId(null);
      } else if (e.key === 'ArrowRight' && filteredDesigns.length > 0) {
        setSelectedId((prev) => {
          const idx = filteredDesigns.findIndex((d) => d.id === prev);
          const next = idx === -1 ? 0 : (idx + 1) % filteredDesigns.length;
          return filteredDesigns[next].id;
        });
      } else if (e.key === 'ArrowLeft' && filteredDesigns.length > 0) {
        setSelectedId((prev) => {
          const idx = filteredDesigns.findIndex((d) => d.id === prev);
          const next =
            idx === -1
              ? 0
              : (idx - 1 + filteredDesigns.length) % filteredDesigns.length;
          return filteredDesigns[next].id;
        });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus?.();
    };
  }, [selectedDesign, filteredDesigns]);

  const stepModal = (delta: number) => {
    if (filteredDesigns.length === 0 || selectedIndex < 0) return;
    const nextIdx =
      (selectedIndex + delta + filteredDesigns.length) % filteredDesigns.length;
    setSelectedId(filteredDesigns[nextIdx].id);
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
            <span className="font-mono font-semibold text-[#8EB8CC] tabular-nums">
              Social Media Design
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-[#A8C2D1]">
              Original Social Creatives
            </span>
          </div>
          <h3 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-[#F3F9FF] sm:text-3xl">
            Campaign Posts, Ads &amp; Promotional Graphics
          </h3>
        </div>
        <p className="max-w-md text-xs leading-relaxed text-[#C8DCEB]/85 sm:text-right">
          {uniqueDesigns.length} unique uploaded social media creatives displayed in their exact original aspect ratios with zero duplicates or cropping. Click any card for a full-resolution preview.
        </p>
      </div>

      {/* Category Filter Tabs (Only Non-Empty Categories) */}
      <div
        role="tablist"
        aria-label="Filter social media designs by format"
        className="mb-8 flex flex-wrap items-center gap-2"
        onKeyDown={(e) => {
          if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
          const currentIdx = socialDesignFilters.indexOf(activeFilter);
          if (currentIdx === -1) return;
          e.preventDefault();
          const nextIdx =
            e.key === 'ArrowRight'
              ? (currentIdx + 1) % socialDesignFilters.length
              : (currentIdx - 1 + socialDesignFilters.length) %
                socialDesignFilters.length;
          setActiveFilter(socialDesignFilters[nextIdx]);
        }}
      >
        {socialDesignFilters.map((filterName) => {
          const isActive = activeFilter === filterName;
          return (
            <button
              key={filterName}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls="social-media-grid"
              onClick={() => setActiveFilter(filterName)}
              className={`inline-flex min-h-[38px] items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-all duration-150 ${
                isActive
                  ? 'border-[#8EB8CC] bg-[#8EB8CC] text-[#0E1620] shadow-sm'
                  : 'border-[#A8C2D1]/35 bg-[#101923] text-[#A8C2D1] hover:border-[#8EB8CC] hover:text-[#F3F9FF]'
              }`}
            >
              <span>{filterName}</span>
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  isActive ? 'text-[#0E1620]/80' : 'text-[#8EB8CC]/85'
                }`}
              >
                {filterCounts[filterName]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Clean Ordered Responsive Grid Preserving Each Design's Original Aspect Ratio */}
      <div
        id="social-media-grid"
        role="tabpanel"
        aria-label={`${activeFilter} social media designs`}
        className="grid grid-cols-1 items-start gap-6 md:grid-cols-2 lg:grid-cols-3"
      >
        {filteredDesigns.map((design, idx) => {
          const imgFailed = Boolean(failedSrcs[design.src]);
          return (
            <SpatialCard3D
              key={design.id}
              maxTilt={3.5}
              className="rounded-2xl"
            >
              <motion.article
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.28,
                  delay: Math.min(idx * 0.03, 0.24),
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="group flex flex-col overflow-hidden rounded-2xl border border-[#A8C2D1]/30 bg-[#101923]/88 text-[#F3F9FF] shadow-[0_14px_36px_rgba(4,12,26,0.44)] transition-colors duration-200 hover:border-[#8EB8CC]"
              >
                {/* Exact Original Aspect Ratio Stage — Zero Cropping, Zero Distortion */}
                <button
                  type="button"
                  onClick={() => setSelectedId(design.id)}
                  aria-label={`Preview ${design.title} in full resolution`}
                  className="relative block w-full overflow-hidden bg-[#0E1620] text-left focus-visible:outline-offset-[-4px]"
                  style={{ aspectRatio: `${design.width} / ${design.height}` }}
                >
                  {!imgFailed ? (
                    <img
                      src={design.src}
                      alt={design.alt}
                      width={design.width}
                      height={design.height}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedSrcs((prev) => ({ ...prev, [design.src]: true }))
                      }
                      className="block h-full w-full object-contain transition-transform duration-300 ease-out group-hover:scale-[1.015]"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center">
                      <span className="font-mono text-xs text-[#8EB8CC]">
                        {design.number}
                      </span>
                      <p className="mt-1 font-display text-base font-bold text-[#F3F9FF]">
                        {design.title}
                      </p>
                    </div>
                  )}

                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute right-3 bottom-3 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#8EB8CC]/50 bg-[#101923]/90 text-[#F3F9FF] opacity-0 transition-opacity duration-200 group-hover:opacity-100"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                  </span>
                </button>

                {/* Editorial Card Details */}
                <div className="border-t border-[#A8C2D1]/20 p-6">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#C8DCEB]">
                    <span className="font-mono font-semibold text-[#8EB8CC] tabular-nums">
                      {design.number}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{design.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{design.platform}</span>
                  </div>

                  <h4 className="mt-2.5 font-display text-lg font-bold tracking-tight text-[#F3F9FF]">
                    <button
                      type="button"
                      onClick={() => setSelectedId(design.id)}
                      className="text-left transition-colors hover:text-[#8EB8CC]"
                    >
                      {design.title}
                    </button>
                  </h4>

                  <p className="mt-2 text-xs leading-relaxed text-[#C8DCEB]">
                    {design.description}
                  </p>

                  <div className="mt-5 flex items-center justify-between border-t border-[#A8C2D1]/18 pt-4 text-xs">
                    <span className="font-mono text-[11px] text-[#A8C2D1] tabular-nums">
                      {design.dimensions}
                    </span>

                    <button
                      type="button"
                      onClick={() => setSelectedId(design.id)}
                      className="group/btn inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-[#8EB8CC] px-3.5 py-1.5 font-bold text-[#0E1620] whitespace-nowrap transition-colors hover:bg-[#F3F9FF]"
                    >
                      <span>Preview Design</span>
                      <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5" />
                    </button>
                  </div>
                </div>
              </motion.article>
            </SpatialCard3D>
          );
        })}
      </div>

      {/* Full-Resolution Lightbox Modal */}
      <AnimatePresence>
        {selectedDesign && (
          <div
            className="fixed inset-0 z-[75] flex items-center justify-center overflow-y-auto bg-[#0E1620]/88 px-4 py-6 sm:py-10"
            role="dialog"
            aria-modal="true"
            aria-labelledby="social-lightbox-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelectedId(null);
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
                    Creative {String(selectedIndex + 1).padStart(2, '0')} /{' '}
                    {String(filteredDesigns.length).padStart(2, '0')}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedDesign.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {selectedDesign.dimensions}
                  </span>
                </div>

                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={() => setSelectedId(null)}
                  aria-label="Close social media design preview"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#8EB8CC]/45 bg-[#162230] text-[#F3F9FF] transition-colors hover:border-[#A8C2D1] hover:text-[#8EB8CC]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Uncropped Original Artwork Preview Stage */}
              <div className="relative flex min-h-[300px] items-center justify-center bg-[#0E1620] p-6 sm:min-h-[460px] sm:p-10">
                <img
                  src={selectedDesign.src}
                  alt={selectedDesign.alt}
                  width={selectedDesign.width}
                  height={selectedDesign.height}
                  referrerPolicy="no-referrer"
                  className="max-h-[66vh] w-auto max-w-full rounded-lg object-contain shadow-md"
                />

                {filteredDesigns.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => stepModal(-1)}
                      aria-label="Previous social media design"
                      className="absolute top-1/2 left-3 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#8EB8CC]/50 bg-[#101923]/90 text-[#F3F9FF] shadow-sm transition-colors hover:border-[#A8C2D1] hover:text-[#8EB8CC] sm:left-4"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => stepModal(1)}
                      aria-label="Next social media design"
                      className="absolute top-1/2 right-3 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#8EB8CC]/50 bg-[#101923]/90 text-[#F3F9FF] shadow-sm transition-colors hover:border-[#A8C2D1] hover:text-[#8EB8CC] sm:right-4"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </>
                )}
              </div>

              {/* Metadata & Enquiry CTA */}
              <div className="border-t border-[#15528E]/20 bg-[#EEF6FC] px-5 py-5 sm:px-7">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#0E1620]/70">
                      <span className="font-mono font-semibold text-[#15528E] tabular-nums">
                        {selectedDesign.number}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{selectedDesign.platform}</span>
                      <span aria-hidden="true">·</span>
                      <span>Original aspect ratio preserved</span>
                    </div>
                    <h4
                      id="social-lightbox-title"
                      className="mt-1.5 font-display text-xl font-bold text-[#0E1620]"
                    >
                      {selectedDesign.title}
                    </h4>
                    <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-[#0E1620]/80">
                      {selectedDesign.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedId(null);
                      onRequestSocialDesign();
                    }}
                    className="inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-lg bg-[#8EB8CC] px-5 py-2 text-xs font-bold text-[#0E1620] whitespace-nowrap transition-colors hover:bg-[#101923] hover:text-[#F3F9FF]"
                  >
                    <span>Request a Social Design</span>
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
