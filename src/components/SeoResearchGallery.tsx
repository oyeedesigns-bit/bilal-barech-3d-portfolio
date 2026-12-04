import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowUpRight,
  BarChart3,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  FileSearch,
  GitBranch,
  MapPin,
  Search,
  X,
} from 'lucide-react';
import {
  seoResearchProjects,
  SeoResearchProject,
} from '../data/seoResearchData';
import { useSpatialWorld } from '../context/SpatialWorldContext';
import { useFocusTrap } from '../utils/focusTrap';
import SpatialCard3D from './SpatialCard3D';

interface SeoResearchGalleryProps {
  onRequestSeoService: () => void;
  hasNextSection?: boolean;
}

function getProjectIcon(type: SeoResearchProject['type']) {
  switch (type) {
    case 'audit':
      return FileSearch;
    case 'keywords':
      return Search;
    case 'competitor':
      return BarChart3;
    case 'strategy':
      return GitBranch;
    case 'local':
      return MapPin;
  }
}

function CardVisualPreview({ project }: { project: SeoResearchProject }) {
  if (project.type === 'audit' && project.auditData) {
    return (
      <div className="rounded-xl border border-[#A8C2D1]/25 bg-[#0B121B]/75 p-4 text-[#F3F9FF] sm:p-5">
        <div className="flex items-center justify-between text-[11px] text-[#C8DCEB]">
          <span className="font-mono font-semibold text-[#8EB8CC]">AUDIT ASSESSMENT MATRIX</span>
          <span>Demonstration Readiness</span>
        </div>
        <div className="mt-3.5 space-y-2.5">
          {project.auditData.readinessBars.map((bar) => (
            <div key={bar.label}>
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-[#F3F9FF]">{bar.label}</span>
                <span className="font-mono text-[#8EB8CC] tabular-nums">
                  {bar.score}/100
                </span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#1B2A3A]">
                <div
                  className="h-full rounded-full bg-[#8EB8CC]"
                  style={{ width: `${bar.score}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (project.type === 'keywords' && project.keywordData) {
    return (
      <div className="rounded-xl border border-[#A8C2D1]/25 bg-[#0B121B]/75 p-4 text-[#F3F9FF] sm:p-5">
        <div className="flex items-center justify-between text-[11px] text-[#C8DCEB]">
          <span className="font-mono font-semibold text-[#8EB8CC]">INTENT &amp; TIER PREVIEW</span>
          <span>Illustrative Example</span>
        </div>
        <div className="mt-3 flex h-2 w-full overflow-hidden rounded-full bg-[#1B2A3A]">
          <div className="h-full bg-[#8D9FB0]" style={{ width: '30%' }} />
          <div className="h-full bg-[#8EB8CC]" style={{ width: '35%' }} />
          <div className="h-full bg-[#A8C2D1]" style={{ width: '35%' }} />
        </div>
        <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#C8DCEB]">
          <span>Transactional 30%</span>
          <span>Commercial 35%</span>
          <span>Informational 35%</span>
        </div>
        <div className="mt-3.5 space-y-2 border-t border-[#A8C2D1]/20 pt-3">
          {project.keywordData.keywords.slice(0, 3).map((row) => (
            <div
              key={row.keyword}
              className="flex items-center justify-between gap-2 text-[11px]"
            >
              <span className="truncate font-mono text-[#F3F9FF]">
                {row.keyword}
              </span>
              <span className="shrink-0 font-semibold text-[#A8C2D1]">{row.tier}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (project.type === 'competitor' && project.competitorData) {
    return (
      <div className="rounded-xl border border-[#A8C2D1]/25 bg-[#0B121B]/75 p-4 text-[#F3F9FF] sm:p-5">
        <div className="flex items-center justify-between text-[11px] text-[#C8DCEB]">
          <span className="font-mono font-semibold text-[#8EB8CC]">DEMO BENCHMARK SNAPSHOT</span>
          <span>4 Fictional Sites</span>
        </div>
        <div className="mt-3 space-y-2">
          {project.competitorData.comparisonMatrix.map((site) => (
            <div
              key={site.siteName}
              className="flex items-center justify-between gap-3 border-b border-[#A8C2D1]/20 pb-2 text-[11px] last:border-b-0 last:pb-0"
            >
              <span
                className={`truncate font-medium ${
                  site.isTarget ? 'text-[#8EB8CC] font-semibold' : 'text-[#F3F9FF]'
                }`}
              >
                {site.siteName}
              </span>
              <span className="shrink-0 text-[#C8DCEB]/85">
                {site.contentFormats}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (project.type === 'strategy' && project.strategyData) {
    return (
      <div className="rounded-xl border border-[#A8C2D1]/25 bg-[#0B121B]/75 p-4 text-[#F3F9FF] sm:p-5">
        <div className="flex items-center justify-between text-[11px] text-[#C8DCEB]">
          <span className="font-mono font-semibold text-[#8EB8CC]">PILLAR &amp; SPOKE ARCHITECTURE</span>
          <span>4-Week Plan</span>
        </div>
        <div className="mt-3 space-y-2.5">
          {project.strategyData.topicClusters.map((cluster) => (
            <div
              key={cluster.pillarSlug}
              className="rounded-lg border border-[#8D9FB0]/40 bg-[#1B2A3A] p-3"
            >
              <p className="truncate font-mono text-[11px] text-[#8EB8CC]">
                {cluster.pillarSlug}
              </p>
              <p className="mt-0.5 truncate text-xs font-semibold text-[#F3F9FF]">
                {cluster.pillarTitle}
              </p>
              <p className="mt-1 text-[11px] text-[#C8DCEB]/85">
                {cluster.spokes.length} linked spoke guides
              </p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (project.type === 'local' && project.localData) {
    return (
      <div className="rounded-xl border border-[#A8C2D1]/25 bg-[#0B121B]/75 p-4 text-[#F3F9FF] sm:p-5">
        <div className="flex items-center justify-between text-[11px] text-[#C8DCEB]">
          <span className="font-mono font-semibold text-[#8EB8CC]">LOCAL GBP &amp; LANDING BLUEPRINT</span>
          <span>Demo Study</span>
        </div>
        <div className="mt-3 space-y-2">
          {project.localData.gbpChecklist.slice(0, 4).map((item) => (
            <div
              key={item.item}
              className="flex items-start justify-between gap-2 text-[11px]"
            >
              <span className="flex items-start gap-1.5 text-[#F3F9FF]">
                <Check className="mt-0.5 h-3 w-3 shrink-0 text-[#8EB8CC]" />
                <span>{item.item}</span>
              </span>
              <span className="shrink-0 font-mono text-[#A8C2D1]">
                {item.priority}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return null;
}

export default function SeoResearchGallery({
  onRequestSeoService,
  hasNextSection = true,
}: SeoResearchGalleryProps) {
  const { requestedSeoId, setRequestedSeoId } = useSpatialWorld();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [keywordTierFilter, setKeywordTierFilter] = useState<
    'All' | 'Primary' | 'Secondary' | 'Long-Tail'
  >('All');
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const modalPanelRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!requestedSeoId) return;
    if (seoResearchProjects.some((p) => p.id === requestedSeoId)) {
      setSelectedId(requestedSeoId);
    }
    setRequestedSeoId(null);
  }, [requestedSeoId, setRequestedSeoId]);

  const selectedIndex = useMemo(() => {
    if (!selectedId) return -1;
    return seoResearchProjects.findIndex((p) => p.id === selectedId);
  }, [selectedId]);

  const selectedProject: SeoResearchProject | null =
    selectedIndex >= 0 ? seoResearchProjects[selectedIndex] : null;

  useFocusTrap(modalPanelRef, Boolean(selectedProject));

  useEffect(() => {
    setKeywordTierFilter('All');
  }, [selectedId]);

  useEffect(() => {
    if (!selectedProject) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 20);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedId(null);
      } else if (e.key === 'ArrowRight') {
        setSelectedId((prev) => {
          const idx = seoResearchProjects.findIndex((p) => p.id === prev);
          const next = idx === -1 ? 0 : (idx + 1) % seoResearchProjects.length;
          return seoResearchProjects[next].id;
        });
      } else if (e.key === 'ArrowLeft') {
        setSelectedId((prev) => {
          const idx = seoResearchProjects.findIndex((p) => p.id === prev);
          const next =
            idx === -1
              ? 0
              : (idx - 1 + seoResearchProjects.length) %
                seoResearchProjects.length;
          return seoResearchProjects[next].id;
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
  }, [selectedProject]);

  const stepModal = (delta: number) => {
    if (selectedIndex < 0) return;
    const nextIdx =
      (selectedIndex + delta + seoResearchProjects.length) %
      seoResearchProjects.length;
    setSelectedId(seoResearchProjects[nextIdx].id);
  };

  return (
    <div
      className={
        hasNextSection ? 'mb-14 border-b border-[#A8C2D1]/25 pb-14' : ''
      }
    >
      {/* Section Header */}
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#C8DCEB]">
            <span className="font-mono font-semibold text-[#8EB8CC] tabular-nums">
              SEO &amp; Research
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-[#A8C2D1]">
              Concept Project / Self-Initiated Demonstration
            </span>
          </div>
          <h3 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-[#F3F9FF] sm:text-3xl">
            SEO &amp; Digital Research
          </h3>
        </div>
        <p className="max-w-md text-xs leading-relaxed text-[#C8DCEB]/85 sm:text-right">
          Five structured demonstration reports covering technical audits, keyword architecture, competitor benchmarking, content strategy, and local SEO—built around fictional sample websites with no fabricated client results.
        </p>
      </div>

      {/* Flagship + 2x2 Report Cards Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {seoResearchProjects.map((project, idx) => {
          const Icon = getProjectIcon(project.type);
          const isFeatured = idx === 0;

          return (
            <SpatialCard3D
              key={project.id}
              maxTilt={isFeatured ? 2.5 : 3.5}
              className={`rounded-2xl ${isFeatured ? 'lg:col-span-2' : ''}`}
            >
              <motion.article
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{
                  duration: 0.32,
                  delay: idx * 0.04,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className={`group flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-[#A8C2D1]/30 bg-[#101923]/88 p-6 text-[#F3F9FF] shadow-[0_14px_36px_rgba(4,12,26,0.44)] transition-colors duration-200 hover:border-[#8EB8CC] sm:p-7 ${
                  isFeatured ? 'lg:grid lg:grid-cols-12 lg:gap-8' : ''
                }`}
              >
                <div
                  className={`flex flex-col justify-between ${
                    isFeatured ? 'lg:col-span-7' : ''
                  }`}
                >
                  <div>
                    {/* Metadata Line (Zero Pill Clutter) */}
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#C8DCEB]">
                      <span className="font-mono font-semibold text-[#8EB8CC] tabular-nums">
                        {project.number}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{project.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-[#A8C2D1]">
                        {project.badgeLabel}
                      </span>
                    </div>

                    <div className="mt-4 flex items-start gap-3.5">
                      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#A8C2D1]/30 bg-[#162230] text-[#8EB8CC]">
                        <Icon className="h-5 w-5" />
                      </span>
                      <div>
                        <h4 className="font-display text-xl font-bold tracking-tight text-[#F3F9FF]">
                          <button
                            type="button"
                            onClick={() => setSelectedId(project.id)}
                            className="text-left transition-colors hover:text-[#8EB8CC]"
                          >
                            {project.title}
                          </button>
                        </h4>
                        <p className="mt-1 font-mono text-[11px] text-[#8EB8CC]">
                          {project.sampleSubject}
                        </p>
                      </div>
                    </div>

                    <p className="mt-4 text-sm leading-relaxed text-[#C8DCEB]">
                      {project.shortIntroduction}
                    </p>

                    {/* Objective & Highlights */}
                    <div className="mt-5 grid grid-cols-1 gap-3 border-t border-[#A8C2D1]/18 pt-4 sm:grid-cols-3">
                      {project.summaryMetrics.map((metric) => (
                        <div key={metric.label}>
                          <p className="font-mono text-[11px] text-[#8EB8CC]">
                            {metric.label}
                          </p>
                          <p className="mt-0.5 font-display text-base font-bold text-[#F3F9FF]">
                            {metric.value}
                          </p>
                          <p className="text-[11px] text-[#C8DCEB]/80">
                            {metric.note}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {!isFeatured && (
                    <div className="mt-5">
                      <CardVisualPreview project={project} />
                    </div>
                  )}

                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#A8C2D1]/18 pt-4">
                    <span className="text-xs font-medium text-[#A8C2D1]">
                      {project.deliverables.length} Structured Deliverables
                    </span>

                    <button
                      type="button"
                      onClick={() => setSelectedId(project.id)}
                      className="group/btn inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#8EB8CC] px-4 py-1.5 text-xs font-bold text-[#0E1620] whitespace-nowrap transition-colors hover:bg-[#F3F9FF]"
                    >
                      <span>Explore Full Report</span>
                      <ArrowUpRight className="h-4 w-4 transition-transform duration-150 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5" />
                    </button>
                  </div>
                </div>

                {isFeatured && (
                  <div className="mt-6 flex flex-col justify-between gap-4 lg:col-span-5 lg:mt-0">
                    <CardVisualPreview project={project} />
                    <div className="rounded-xl border border-[#A8C2D1]/25 bg-[#0B121B]/80 p-4 text-[#F3F9FF]">
                      <p className="text-[11px] font-semibold text-[#8EB8CC] uppercase">
                        Key Findings Snapshot
                      </p>
                      <ul className="mt-2.5 space-y-2 text-xs text-[#C8DCEB]">
                        {project.keyFindings.slice(0, 3).map((finding) => (
                          <li key={finding} className="flex items-start gap-2">
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8EB8CC]" />
                            <span>{finding}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </motion.article>
            </SpatialCard3D>
          );
        })}
      </div>

      {/* Full Interactive SEO Research Report Modal */}
      <AnimatePresence>
        {selectedProject && (
          <div
            className="fixed inset-0 z-[75] flex items-start justify-center overflow-y-auto bg-[#0E1620]/88 px-4 py-6 sm:py-10"
            role="dialog"
            aria-modal="true"
            aria-labelledby="seo-report-modal-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelectedId(null);
            }}
          >
            <motion.div
              ref={modalPanelRef}
              initial={{ opacity: 0, y: 16, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-full max-w-5xl overflow-hidden rounded-2xl border border-[#8EB8CC]/45 bg-[#EEF6FC] text-[#0E1620] shadow-2xl"
            >
              {/* Sticky Modal Top Header */}
              <div className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-[#A8C2D1]/25 bg-[#101923] px-6 py-4 text-[#F3F9FF] sm:px-8">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#C8DCEB]">
                  <span className="font-mono font-semibold text-[#8EB8CC] tabular-nums">
                    Report {selectedProject.number} / 0
                    {seoResearchProjects.length}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedProject.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-[#A8C2D1]">
                    {selectedProject.badgeLabel}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => stepModal(-1)}
                    aria-label="Previous SEO research report"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#8EB8CC]/45 bg-[#162230] text-[#F3F9FF] transition-colors hover:border-[#A8C2D1] hover:text-[#8EB8CC]"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepModal(1)}
                    aria-label="Next SEO research report"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#8EB8CC]/45 bg-[#162230] text-[#F3F9FF] transition-colors hover:border-[#A8C2D1] hover:text-[#8EB8CC]"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                  <button
                    ref={closeBtnRef}
                    type="button"
                    onClick={() => setSelectedId(null)}
                    aria-label="Close SEO research report"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#8EB8CC]/45 bg-[#162230] text-[#F3F9FF] transition-colors hover:border-[#A8C2D1] hover:text-[#8EB8CC]"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>

              {/* Report Body */}
              <div className="p-6 sm:p-10">
                <p className="font-mono text-xs font-semibold text-[#15528E]">
                  {selectedProject.sampleSubject}
                </p>
                <h4
                  id="seo-report-modal-title"
                  className="mt-2 font-display text-2xl font-extrabold tracking-tight text-[#0E1620] sm:text-4xl"
                >
                  {selectedProject.title}
                </h4>
                <p className="mt-4 max-w-3xl text-sm leading-relaxed text-[#0E1620]/80">
                  {selectedProject.shortIntroduction}
                </p>

                {/* Objective + Process & Methodology */}
                <div className="mt-8 grid grid-cols-1 gap-6 border-t border-[#15528E]/20 pt-8 md:grid-cols-12">
                  <div className="rounded-xl border border-[#A8C2D1]/25 bg-[#101923] p-6 text-[#F3F9FF] md:col-span-5">
                    <p className="text-xs font-semibold text-[#8EB8CC]">
                      01 · Research Objective
                    </p>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#E4F0FA]">
                      {selectedProject.researchObjective}
                    </p>

                    <p className="mt-6 text-xs font-semibold text-[#8EB8CC]">
                      02 · Deliverables Included
                    </p>
                    <ul className="mt-3 space-y-2 text-xs text-[#C8DCEB]">
                      {selectedProject.deliverables.map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8EB8CC]" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-[#15528E]/20 bg-[#15528E]/8 p-6 md:col-span-7">
                    <p className="text-xs font-semibold text-[#15528E]">
                      03 · Process &amp; Methodology
                    </p>
                    <ol className="mt-3 space-y-3">
                      {selectedProject.processAndMethodology.map((step, i) => (
                        <li
                          key={step}
                          className="flex items-start gap-3 text-sm leading-relaxed text-[#0E1620]/85"
                        >
                          <span className="font-mono text-xs font-bold text-[#15528E] tabular-nums">
                            0{i + 1}
                          </span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>

                {/* PROJECT-SPECIFIC INTERACTIVE REPORT EXHIBITS */}
                {selectedProject.type === 'audit' && selectedProject.auditData && (
                  <div className="mt-8 space-y-6">
                    {/* Site Structure + Readiness */}
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                      <div className="rounded-xl border border-[#15528E]/20 bg-[#15528E]/8 p-6">
                        <p className="text-xs font-semibold text-[#15528E]">
                          Website Structure Analysis
                        </p>
                        <div className="mt-4 space-y-2.5">
                          {selectedProject.auditData.siteStructureTree.map((node) => (
                            <div
                              key={node.path}
                              className="flex flex-col justify-between gap-1 rounded-lg border border-[#15528E]/20 bg-[#F7FBFF] px-4 py-2.5 sm:flex-row sm:items-center"
                            >
                              <div>
                                <span className="font-mono text-xs font-semibold text-[#15528E]">
                                  {node.path}
                                </span>
                                <p className="text-xs text-[#0E1620]/75">{node.role}</p>
                              </div>
                              <span className="shrink-0 font-mono text-[11px] text-[#0E1620]/65">
                                {node.depth}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="rounded-xl border border-[#A8C2D1]/25 bg-[#101923] p-6 text-[#F3F9FF]">
                        <p className="text-xs font-semibold text-[#8EB8CC]">
                          Audit Category Assessment (Sample Demonstration)
                        </p>
                        <div className="mt-4 space-y-3.5">
                          {selectedProject.auditData.readinessBars.map((bar) => (
                            <div key={bar.label}>
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-medium text-[#F3F9FF]">
                                  {bar.label}
                                </span>
                                <span className="font-mono text-[#8EB8CC] tabular-nums">
                                  {bar.score}/100
                                </span>
                              </div>
                              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#1B2A3A]">
                                <div
                                  className="h-full rounded-full bg-[#8EB8CC]"
                                  style={{ width: `${bar.score}%` }}
                                />
                              </div>
                              <p className="mt-1 text-[11px] text-[#C8DCEB]/85">
                                {bar.note}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Technical SEO Checklist */}
                    <div className="overflow-hidden rounded-xl border border-[#15528E]/25 bg-[#F7FBFF]">
                      <div className="border-b border-[#A8C2D1]/25 bg-[#101923] px-6 py-3.5">
                        <p className="text-xs font-semibold text-[#8EB8CC]">
                          Technical SEO Checklist
                        </p>
                      </div>
                      <div className="overflow-x-auto p-6">
                        <table className="w-full min-w-[600px] text-left text-xs">
                          <thead>
                            <tr className="border-b border-[#15528E]/20 text-[#15528E]">
                              <th className="py-2.5 pr-4 font-semibold">Area</th>
                              <th className="py-2.5 pr-4 font-semibold">Diagnostic Check</th>
                              <th className="py-2.5 pr-4 font-semibold">Status</th>
                              <th className="py-2.5 font-semibold">Action Plan</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#15528E]/15">
                            {selectedProject.auditData.technicalChecklist.map((row) => (
                              <tr key={row.check}>
                                <td className="py-3 pr-4 font-mono font-semibold text-[#0E1620]">
                                  {row.area}
                                </td>
                                <td className="py-3 pr-4 text-[#0E1620]">
                                  {row.check}
                                </td>
                                <td className="py-3 pr-4 font-mono font-bold">
                                  <span
                                    className={`inline-block rounded px-2 py-0.5 text-[11px] ${
                                      row.status === 'Pass'
                                        ? 'bg-[#8EB8CC] text-[#0E1620]'
                                        : row.status === 'Priority'
                                          ? 'bg-[#D96B84] text-[#0E1620]'
                                          : 'bg-[#15528E] text-[#F3F9FF]'
                                    }`}
                                  >
                                    {row.status}
                                  </span>
                                </td>
                                <td className="py-3 text-[#0E1620]/80">
                                  {row.recommendation}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Meta Title & Description Review */}
                    <div className="overflow-hidden rounded-xl border border-[#15528E]/25 bg-[#F7FBFF]">
                      <div className="border-b border-[#A8C2D1]/25 bg-[#101923] px-6 py-3.5">
                        <p className="text-xs font-semibold text-[#8EB8CC]">
                          Meta Title &amp; Meta Description Review
                        </p>
                      </div>
                      <div className="divide-y divide-[#15528E]/18 p-6">
                        {selectedProject.auditData.metaReviews.map((meta) => (
                          <div
                            key={meta.page}
                            className="grid grid-cols-1 gap-4 py-4 first:pt-0 last:pb-0 md:grid-cols-3"
                          >
                            <div>
                              <p className="font-mono text-xs font-semibold text-[#15528E]">
                                {meta.page}
                              </p>
                              <p className="mt-1 text-xs text-[#0E1620]/70">
                                Current: <span className="line-through">{meta.currentTitle}</span>
                              </p>
                            </div>
                            <div>
                              <p className="text-[11px] font-semibold text-[#15528E]">
                                Recommended Title
                              </p>
                              <p className="mt-1 text-xs font-semibold text-[#0E1620]">
                                {meta.recommendedTitle}
                              </p>
                            </div>
                            <div>
                              <p className="text-[11px] font-semibold text-[#15528E]">
                                Recommended Description
                              </p>
                              <p className="mt-1 text-xs leading-relaxed text-[#0E1620]/80">
                                {meta.recommendedDescription}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Heading Structure + Internal Linking + Image/Mobile/Speed Notes */}
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                      <div className="rounded-xl border border-[#15528E]/20 bg-[#15528E]/8 p-6">
                        <p className="text-xs font-semibold text-[#15528E]">
                          Heading Structure Cleanup
                        </p>
                        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <div className="rounded-lg border border-[#A8324E]/45 bg-[#F7FBFF] p-4">
                            <p className="font-mono text-[11px] font-semibold text-[#A8324E]">
                              BEFORE (ISSUES)
                            </p>
                            <ul className="mt-2.5 space-y-2 text-xs text-[#0E1620]/80">
                              {selectedProject.auditData.headingBeforeAfter.before.map(
                                (item) => (
                                  <li key={item}>{item}</li>
                                )
                              )}
                            </ul>
                          </div>
                          <div className="rounded-lg border border-[#8EB8CC]/65 bg-[#101923] p-4 text-[#F3F9FF]">
                            <p className="font-mono text-[11px] font-semibold text-[#8EB8CC]">
                              AFTER (SEMANTIC)
                            </p>
                            <ul className="mt-2.5 space-y-2 text-xs text-[#E4F0FA]">
                              {selectedProject.auditData.headingBeforeAfter.after.map(
                                (item) => (
                                  <li key={item}>{item}</li>
                                )
                              )}
                            </ul>
                          </div>
                        </div>

                        <p className="mt-6 text-xs font-semibold text-[#15528E]">
                          Internal Linking Opportunities
                        </p>
                        <ul className="mt-2.5 space-y-2 text-xs text-[#0E1620]/80">
                          {selectedProject.auditData.internalLinkingNotes.map((n) => (
                            <li key={n} className="flex items-start gap-2">
                              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#15528E]" />
                              <span>{n}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="space-y-4 rounded-xl border border-[#15528E]/20 bg-[#15528E]/8 p-6">
                        <div>
                          <p className="text-xs font-semibold text-[#15528E]">
                            Image Optimization Recommendations
                          </p>
                          <ul className="mt-2 space-y-1.5 text-xs text-[#0E1620]/80">
                            {selectedProject.auditData.imageOptimizationNotes.map((n) => (
                              <li key={n}>· {n}</li>
                            ))}
                          </ul>
                        </div>
                        <div className="border-t border-[#15528E]/18 pt-4">
                          <p className="text-xs font-semibold text-[#15528E]">
                            Mobile Usability Observations
                          </p>
                          <ul className="mt-2 space-y-1.5 text-xs text-[#0E1620]/80">
                            {selectedProject.auditData.mobileUsabilityNotes.map((n) => (
                              <li key={n}>· {n}</li>
                            ))}
                          </ul>
                        </div>
                        <div className="border-t border-[#15528E]/18 pt-4">
                          <p className="text-xs font-semibold text-[#15528E]">
                            Page Speed Improvements
                          </p>
                          <ul className="mt-2 space-y-1.5 text-xs text-[#0E1620]/80">
                            {selectedProject.auditData.pageSpeedNotes.map((n) => (
                              <li key={n}>· {n}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#8EB8CC]/65 bg-[#101923] p-5 text-xs leading-relaxed text-[#F3F9FF]">
                      <span className="font-semibold text-[#8EB8CC]">Audit Summary: </span>
                      {selectedProject.auditData.auditSummary}
                    </div>
                  </div>
                )}

                {selectedProject.type === 'keywords' && selectedProject.keywordData && (
                  <div className="mt-8 space-y-6">
                    <div className="rounded-xl border border-[#15528E]/25 bg-[#15528E]/8 p-4 text-xs text-[#0E1620]/85">
                      <span className="font-semibold text-[#15528E]">Note: </span>
                      {selectedProject.keywordData.disclaimer}
                    </div>

                    <div className="overflow-hidden rounded-xl border border-[#15528E]/25 bg-[#F7FBFF]">
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#A8C2D1]/25 bg-[#101923] px-6 py-3.5">
                        <p className="text-xs font-semibold text-[#8EB8CC]">
                          Keyword Research &amp; Page Mapping Table
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {(['All', 'Primary', 'Secondary', 'Long-Tail'] as const).map(
                            (tier) => (
                              <button
                                key={tier}
                                type="button"
                                onClick={() => setKeywordTierFilter(tier)}
                                className={`min-h-[34px] rounded-md px-3 py-1 text-[11px] font-semibold transition-colors ${
                                  keywordTierFilter === tier
                                    ? 'bg-[#8EB8CC] text-[#0E1620]'
                                    : 'border border-[#A8C2D1]/40 bg-[#162230] text-[#F3F9FF] hover:border-[#8EB8CC] hover:text-[#8EB8CC]'
                                }`}
                              >
                                {tier}
                              </button>
                            )
                          )}
                        </div>
                      </div>

                      <div className="overflow-x-auto p-6">
                        <table className="w-full min-w-[740px] text-left text-xs">
                          <thead>
                            <tr className="border-b border-[#15528E]/20 text-[#15528E]">
                              <th className="py-2.5 pr-4 font-semibold">Keyword</th>
                              <th className="py-2.5 pr-4 font-semibold">Tier</th>
                              <th className="py-2.5 pr-4 font-semibold">Intent</th>
                              <th className="py-2.5 pr-4 font-semibold">Group</th>
                              <th className="py-2.5 pr-4 font-semibold">Target Page</th>
                              <th className="py-2.5 font-semibold">Example Demand Tier</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#15528E]/15">
                            {selectedProject.keywordData.keywords
                              .filter(
                                (row) =>
                                  keywordTierFilter === 'All' ||
                                  row.tier === keywordTierFilter
                              )
                              .map((row) => (
                                <tr key={row.keyword}>
                                  <td className="py-3 pr-4 font-mono font-semibold text-[#15528E]">
                                    {row.keyword}
                                  </td>
                                  <td className="py-3 pr-4 font-semibold text-[#0E1620]">{row.tier}</td>
                                  <td className="py-3 pr-4 text-[#0E1620]/80">{row.intent}</td>
                                  <td className="py-3 pr-4 text-[#0E1620]/80">{row.cluster}</td>
                                  <td className="py-3 pr-4 font-mono text-[#0E1620]">
                                    {row.targetPage}
                                  </td>
                                  <td className="py-3 text-[#0E1620]/80">
                                    {row.illustrativeDemand}
                                  </td>
                                </tr>
                              ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                      {selectedProject.keywordData.contentOpportunities.map((opp) => (
                        <div
                          key={opp.targetPage}
                          className="rounded-xl border border-[#A8C2D1]/25 bg-[#101923] p-5 text-[#F3F9FF]"
                        >
                          <p className="font-mono text-[11px] text-[#8EB8CC]">
                            {opp.targetPage}
                          </p>
                          <p className="mt-1.5 font-display text-sm font-bold text-[#F3F9FF]">
                            {opp.cluster}
                          </p>
                          <p className="mt-2 text-xs leading-relaxed text-[#C8DCEB]/85">
                            {opp.topicIdea}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selectedProject.type === 'competitor' &&
                  selectedProject.competitorData && (
                    <div className="mt-8 space-y-6">
                      <div className="rounded-xl border border-[#15528E]/25 bg-[#15528E]/8 p-4 text-xs text-[#0E1620]/85">
                        <span className="font-semibold text-[#15528E]">Note: </span>
                        {selectedProject.competitorData.disclaimer}
                      </div>

                      <div className="overflow-hidden rounded-xl border border-[#15528E]/25 bg-[#F7FBFF]">
                        <div className="border-b border-[#A8C2D1]/25 bg-[#101923] px-6 py-3.5">
                          <p className="text-xs font-semibold text-[#8EB8CC]">
                            Competitor Website &amp; Structure Comparison
                          </p>
                        </div>
                        <div className="overflow-x-auto p-6">
                          <table className="w-full min-w-[780px] text-left text-xs">
                            <thead>
                              <tr className="border-b border-[#15528E]/20 text-[#15528E]">
                                <th className="py-2.5 pr-4 font-semibold">Demonstration Site</th>
                                <th className="py-2.5 pr-4 font-semibold">URL Depth</th>
                                <th className="py-2.5 pr-4 font-semibold">Content Formats</th>
                                <th className="py-2.5 pr-4 font-semibold">Strength</th>
                                <th className="py-2.5 font-semibold">Weakness</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#15528E]/15">
                              {selectedProject.competitorData.comparisonMatrix.map(
                                (site) => (
                                  <tr key={site.siteName}>
                                    <td
                                      className={`py-3.5 pr-4 font-semibold ${
                                        site.isTarget
                                          ? 'text-[#15528E]'
                                          : 'text-[#0E1620]'
                                      }`}
                                    >
                                      {site.siteName}
                                    </td>
                                    <td className="py-3.5 pr-4 text-[#0E1620]/80">
                                      {site.urlDepth}
                                    </td>
                                    <td className="py-3.5 pr-4 text-[#0E1620]">
                                      {site.contentFormats}
                                    </td>
                                    <td className="py-3.5 pr-4 text-[#0E1620]/80">
                                      {site.strength}
                                    </td>
                                    <td className="py-3.5 text-[#0E1620]/80">
                                      {site.weakness}
                                    </td>
                                  </tr>
                                )
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      <div className="overflow-hidden rounded-xl border border-[#15528E]/25 bg-[#F7FBFF]">
                        <div className="border-b border-[#A8C2D1]/25 bg-[#101923] px-6 py-3.5">
                          <p className="text-xs font-semibold text-[#8EB8CC]">
                            Keyword &amp; Content Gap Opportunities
                          </p>
                        </div>
                        <div className="divide-y divide-[#15528E]/18 p-6">
                          {selectedProject.competitorData.keywordGaps.map((gap) => (
                            <div
                              key={gap.topicOpportunity}
                              className="grid grid-cols-1 gap-4 py-4 first:pt-0 last:pb-0 md:grid-cols-3"
                            >
                              <div>
                                <p className="font-semibold text-xs text-[#0E1620]">
                                  {gap.topicOpportunity}
                                </p>
                                <p className="mt-1 text-[11px] font-medium text-[#15528E]">
                                  {gap.competitorCoverage}
                                </p>
                              </div>
                              <p className="text-xs text-[#0E1620]/80">
                                Gap: {gap.targetGap}
                              </p>
                              <p className="text-xs font-medium text-[#0E1620]">
                                Plan: {gap.recommendedAction}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                {selectedProject.type === 'strategy' &&
                  selectedProject.strategyData && (
                    <div className="mt-8 space-y-6">
                      {/* Audience + Intent Funnel */}
                      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                        <div className="rounded-xl border border-[#15528E]/20 bg-[#15528E]/8 p-6">
                          <p className="text-xs font-semibold text-[#15528E]">
                            Target Audience &amp; Search Intent Funnel
                          </p>
                          <ul className="mt-3 space-y-2 text-xs text-[#0E1620]/80">
                            {selectedProject.strategyData.targetAudience.map((aud) => (
                              <li key={aud}>· {aud}</li>
                            ))}
                          </ul>
                          <div className="mt-5 space-y-2.5 border-t border-[#15528E]/18 pt-4">
                            {selectedProject.strategyData.searchIntentPlan.map((st) => (
                              <div
                                key={st.stage}
                                className="rounded-lg border border-[#15528E]/20 bg-[#F7FBFF] p-3"
                              >
                                <div className="flex items-center justify-between text-xs">
                                  <span className="font-semibold text-[#0E1620]">
                                    {st.stage}
                                  </span>
                                  <span className="font-mono font-semibold text-[#15528E]">
                                    {st.intent}
                                  </span>
                                </div>
                                <p className="mt-1 text-xs text-[#0E1620]/75">
                                  {st.pageType} — {st.goal}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Topic Clusters */}
                        <div className="rounded-xl border border-[#A8C2D1]/25 bg-[#101923] p-6 text-[#F3F9FF]">
                          <p className="text-xs font-semibold text-[#8EB8CC]">
                            Topic Clusters (Hub &amp; Spoke Architecture)
                          </p>
                          <div className="mt-4 space-y-4">
                            {selectedProject.strategyData.topicClusters.map(
                              (cluster) => (
                                <div
                                  key={cluster.pillarSlug}
                                  className="rounded-lg border border-[#8D9FB0]/40 bg-[#1B2A3A] p-4"
                                >
                                  <p className="font-mono text-[11px] text-[#8EB8CC]">
                                    PILLAR: {cluster.pillarSlug}
                                  </p>
                                  <p className="mt-1 font-display text-sm font-bold text-[#F3F9FF]">
                                    {cluster.pillarTitle}
                                  </p>
                                  <ul className="mt-3 space-y-1.5 border-t border-[#A8C2D1]/25 pt-3 text-xs text-[#C8DCEB]">
                                    {cluster.spokes.map((sp) => (
                                      <li key={sp.targetKeyword}>
                                        → {sp.title}{' '}
                                        <span className="font-mono text-[11px] text-[#A8C2D1]">
                                          ({sp.targetKeyword})
                                        </span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              )
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Editorial Content Calendar */}
                      <div className="overflow-hidden rounded-xl border border-[#15528E]/25 bg-[#F7FBFF]">
                        <div className="border-b border-[#A8C2D1]/25 bg-[#101923] px-6 py-3.5">
                          <p className="text-xs font-semibold text-[#8EB8CC]">
                            4-Week Sample Editorial Content Calendar
                          </p>
                        </div>
                        <div className="overflow-x-auto p-6">
                          <table className="w-full min-w-[660px] text-left text-xs">
                            <thead>
                              <tr className="border-b border-[#15528E]/20 text-[#15528E]">
                                <th className="py-2.5 pr-4 font-semibold">Sprint</th>
                                <th className="py-2.5 pr-4 font-semibold">Recommended Topic</th>
                                <th className="py-2.5 pr-4 font-semibold">Format</th>
                                <th className="py-2.5 pr-4 font-semibold">Intent</th>
                                <th className="py-2.5 font-semibold">Internal Link Target</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#15528E]/15">
                              {selectedProject.strategyData.contentCalendar.map((row) => (
                                <tr key={row.week}>
                                  <td className="py-3 pr-4 font-mono font-semibold text-[#15528E]">
                                    {row.week}
                                  </td>
                                  <td className="py-3 pr-4 font-medium text-[#0E1620]">
                                    {row.topic}
                                  </td>
                                  <td className="py-3 pr-4 text-[#0E1620]/80">
                                    {row.format}
                                  </td>
                                  <td className="py-3 pr-4 text-[#0E1620]/80">
                                    {row.searchIntent}
                                  </td>
                                  <td className="py-3 font-mono text-[#0E1620]">
                                    {row.internalLinkTarget}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {/* Article Structure + On-page/Internal Linking */}
                      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                        <div className="rounded-xl border border-[#15528E]/20 bg-[#15528E]/8 p-6">
                          <p className="text-xs font-semibold text-[#15528E]">
                            Suggested Content Structure Wireframe
                          </p>
                          <div className="mt-4 space-y-2">
                            {selectedProject.strategyData.articleStructureTemplate.map(
                              (row) => (
                                <div
                                  key={row.tag + row.section}
                                  className="flex items-start gap-3 rounded-lg border border-[#15528E]/20 bg-[#F7FBFF] px-4 py-2.5 text-xs"
                                >
                                  <span className="w-12 shrink-0 font-mono font-semibold text-[#15528E]">
                                    {row.tag}
                                  </span>
                                  <span className="text-[#0E1620]">{row.section}</span>
                                </div>
                              )
                            )}
                          </div>
                        </div>

                        <div className="space-y-4 rounded-xl border border-[#15528E]/20 bg-[#15528E]/8 p-6">
                          <div>
                            <p className="text-xs font-semibold text-[#15528E]">
                              On-Page Optimization Plan
                            </p>
                            <ul className="mt-2 space-y-1.5 text-xs text-[#0E1620]/80">
                              {selectedProject.strategyData.onPagePlan.map((item) => (
                                <li key={item}>· {item}</li>
                              ))}
                            </ul>
                          </div>
                          <div className="border-t border-[#15528E]/18 pt-4">
                            <p className="text-xs font-semibold text-[#15528E]">
                              Internal Linking Strategy
                            </p>
                            <ul className="mt-2 space-y-1.5 text-xs text-[#0E1620]/80">
                              {selectedProject.strategyData.internalLinkingRules.map(
                                (item) => (
                                  <li key={item}>· {item}</li>
                                )
                              )}
                            </ul>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                {selectedProject.type === 'local' && selectedProject.localData && (
                  <div className="mt-8 space-y-6">
                    <div className="rounded-xl border border-[#15528E]/25 bg-[#15528E]/8 p-4 text-xs text-[#0E1620]/85">
                      <span className="font-semibold text-[#15528E]">Note: </span>
                      {selectedProject.localData.disclaimer}
                    </div>

                    <div className="overflow-hidden rounded-xl border border-[#15528E]/25 bg-[#F7FBFF]">
                      <div className="border-b border-[#A8C2D1]/25 bg-[#101923] px-6 py-3.5">
                        <p className="text-xs font-semibold text-[#8EB8CC]">
                          Google Business Profile Optimization Checklist
                        </p>
                      </div>
                      <div className="overflow-x-auto p-6">
                        <table className="w-full min-w-[660px] text-left text-xs">
                          <thead>
                            <tr className="border-b border-[#15528E]/20 text-[#15528E]">
                              <th className="py-2.5 pr-4 font-semibold">Area</th>
                              <th className="py-2.5 pr-4 font-semibold">Action Item</th>
                              <th className="py-2.5 pr-4 font-semibold">Priority</th>
                              <th className="py-2.5 font-semibold">Guidance</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#15528E]/15">
                            {selectedProject.localData.gbpChecklist.map((row) => (
                              <tr key={row.item}>
                                <td className="py-3 pr-4 font-mono font-semibold text-[#15528E]">
                                  {row.category}
                                </td>
                                <td className="py-3 pr-4 text-[#0E1620]">{row.item}</td>
                                <td className="py-3 pr-4 font-mono font-semibold text-[#15528E]">
                                  {row.priority}
                                </td>
                                <td className="py-3 text-[#0E1620]/80">{row.notes}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                      <div className="rounded-xl border border-[#15528E]/20 bg-[#15528E]/8 p-6">
                        <p className="text-xs font-semibold text-[#15528E]">
                          Business Category Research
                        </p>
                        <div className="mt-4 space-y-3">
                          {selectedProject.localData.businessCategories.map((cat) => (
                            <div
                              key={cat.categoryName}
                              className="rounded-lg border border-[#15528E]/20 bg-[#F7FBFF] p-3.5"
                            >
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-semibold text-[#0E1620]">
                                  {cat.categoryName}
                                </span>
                                <span className="font-mono font-semibold text-[#15528E]">
                                  {cat.role}
                                </span>
                              </div>
                              <p className="mt-1 text-xs text-[#0E1620]/75">
                                {cat.rationale}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="rounded-xl border border-[#A8C2D1]/25 bg-[#101923] p-6 text-[#F3F9FF]">
                        <p className="text-xs font-semibold text-[#8EB8CC]">
                          Local Keyword Opportunities
                        </p>
                        <div className="mt-4 space-y-2.5">
                          {selectedProject.localData.localKeywords.map((kw) => (
                            <div
                              key={kw.keyword}
                              className="rounded-lg border border-[#8D9FB0]/40 bg-[#1B2A3A] p-3.5"
                            >
                              <p className="font-mono text-xs text-[#8EB8CC]">
                                {kw.keyword}
                              </p>
                              <p className="mt-1 text-xs text-[#F3F9FF]">
                                Target: {kw.targetLandingPage} · {kw.intent}
                              </p>
                              <p className="mt-0.5 text-[11px] text-[#C8DCEB]/85">
                                Placement: {kw.pageElement}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                      <div className="rounded-xl border border-[#15528E]/20 bg-[#15528E]/8 p-6">
                        <p className="text-xs font-semibold text-[#15528E]">
                          Local Landing Page Recommendations
                        </p>
                        <ul className="mt-3 space-y-2 text-xs text-[#0E1620]/80">
                          {selectedProject.localData.landingPageRecommendations.map(
                            (item) => (
                              <li key={item}>· {item}</li>
                            )
                          )}
                        </ul>
                      </div>
                      <div className="rounded-xl border border-[#15528E]/20 bg-[#15528E]/8 p-6">
                        <p className="text-xs font-semibold text-[#15528E]">
                          Review Management &amp; Local Visibility Plan
                        </p>
                        <ul className="mt-3 space-y-2 text-xs text-[#0E1620]/80">
                          {selectedProject.localData.reviewManagementPlan.map(
                            (item) => (
                              <li key={item}>· {item}</li>
                            )
                          )}
                          {selectedProject.localData.visibilityStrategy.map((item) => (
                            <li key={item}>· {item}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                )}

                {/* Key Findings & Final Recommendations */}
                <div className="mt-8 grid grid-cols-1 gap-6 border-t border-[#15528E]/20 pt-8 md:grid-cols-2">
                  <div className="rounded-xl border border-[#A8C2D1]/25 bg-[#101923] p-6 text-[#F3F9FF]">
                    <p className="text-xs font-semibold text-[#8EB8CC]">
                      Key Findings
                    </p>
                    <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-[#E4F0FA]">
                      {selectedProject.keyFindings.map((finding) => (
                        <li key={finding} className="flex items-start gap-2">
                          <Compass className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8EB8CC]" />
                          <span>{finding}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-[#15528E]/25 bg-[#15528E]/8 p-6">
                    <p className="text-xs font-semibold text-[#15528E]">
                      Final Recommendations
                    </p>
                    <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-[#0E1620]">
                      {selectedProject.finalRecommendations.map((rec) => (
                        <li key={rec} className="flex items-start gap-2">
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#15528E]" />
                          <span>{rec}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Modal Footer CTA */}
                <div className="mt-8 flex flex-col items-start justify-between gap-4 border-t border-[#15528E]/20 pt-6 sm:flex-row sm:items-center">
                  <span className="text-xs font-medium text-[#0E1620]/75">
                    {selectedProject.badgeLabel} · Honest research methodology, zero fabricated metrics
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedId(null);
                      onRequestSeoService();
                    }}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#8EB8CC] px-5 py-2.5 text-xs font-bold text-[#0E1620] whitespace-nowrap transition-colors hover:bg-[#101923] hover:text-[#F3F9FF]"
                  >
                    <span>Request an SEO &amp; Research Audit</span>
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
