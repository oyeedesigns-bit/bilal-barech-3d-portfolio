import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { ProjectCaseStudy, projectsData } from '../data/portfolioData';
import { useFocusTrap } from '../utils/focusTrap';

interface ProjectModalProps {
  project: ProjectCaseStudy | null;
  onClose: () => void;
  onSelectProject: (project: ProjectCaseStudy) => void;
  onEnquireAboutProject: (serviceCategory: string) => void;
}

export default function ProjectModal({
  project,
  onClose,
  onSelectProject,
  onEnquireAboutProject,
}: ProjectModalProps) {
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const modalPanelRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  // Interactive device showcase states
  const [aiStageIndex, setAiStageIndex] = useState(0);

  useFocusTrap(modalPanelRef, Boolean(project));

  useEffect(() => {
    setGalleryIndex(0);
    setLightboxOpen(false);
    setAiStageIndex(0);
  }, [project?.id]);

  useEffect(() => {
    if (!project) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const focusTimer = window.setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 20);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lightboxOpen) setLightboxOpen(false);
        else onClose();
      } else if (e.key === 'ArrowRight' && project.gallery.length > 1) {
        const tag = (document.activeElement as HTMLElement | null)?.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
          setGalleryIndex((prev) => (prev + 1) % project.gallery.length);
        }
      } else if (e.key === 'ArrowLeft' && project.gallery.length > 1) {
        const tag = (document.activeElement as HTMLElement | null)?.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
          setGalleryIndex((prev) => (prev - 1 + project.gallery.length) % project.gallery.length);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus?.();
    };
  }, [project, lightboxOpen, onClose]);

  const currentFrame = project
    ? (project.gallery[galleryIndex] ?? {
        src: project.image,
        alt: project.imageAlt,
        caption: project.title,
      })
    : null;

  const relatedProjects = project
    ? projectsData.filter((item) => item.id !== project.id).slice(0, 2)
    : [];

  return (
    <AnimatePresence>
      {project && currentFrame && (
        <div
          key={project.id}
          className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto bg-[#0E1620]/88 px-4 py-8 sm:py-12"
          role="dialog"
          aria-modal="true"
          aria-labelledby="case-study-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            ref={modalPanelRef}
            initial={{ opacity: 0, y: 20, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-5xl overflow-hidden rounded-2xl border border-[#8EB8CC]/45 bg-[#EEF6FC] text-[#0E1620] shadow-2xl"
          >
            {/* Sticky Modal Header */}
            <div className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-[#A8C2D1]/25 bg-[#101923] px-6 py-4 text-[#F3F9FF] sm:px-8">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#C8DCEB]">
                <span className="font-mono font-semibold text-[#8EB8CC] tabular-nums">{project.number}</span>
                <span aria-hidden="true">·</span>
                <span>{project.category}</span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#A8C2D1]">{project.label}</span>
              </div>

              <button
                ref={closeButtonRef}
                type="button"
                onClick={onClose}
                aria-label="Close case study"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#8EB8CC]/45 bg-[#162230] text-[#F3F9FF] transition-colors hover:border-[#A8C2D1] hover:text-[#8EB8CC]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 sm:p-8 lg:p-12">
              {/* Explicit Self-Initiated Concept Banner */}
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#A8C2D1]/30 bg-[#101923] px-4 py-3 text-xs text-[#F3F9FF]">
                <span className="font-semibold text-[#8EB8CC]">
                  {project.label} — Self-Initiated Studio Work
                </span>
                <span className="text-[#C8DCEB]">
                  Created to demonstrate craft &amp; strategy. No fabricated client metrics.
                </span>
              </div>

              <h2
                id="case-study-title"
                className="font-display text-2xl font-extrabold tracking-tight text-[#0E1620] sm:text-4xl lg:text-[2.75rem]"
              >
                {project.title}
              </h2>
              <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#0E1620]/80">
                {project.summary}
              </p>

              {/* Interactive Multi-Frame Gallery Stage */}
              <div className="mt-8 overflow-hidden rounded-2xl border border-[#A8C2D1]/35 bg-[#0E1620]">
                <div className="relative">
                  <img
                    src={currentFrame.src}
                    alt={currentFrame.alt}
                    referrerPolicy="no-referrer"
                    className={`w-full object-cover transition-all duration-300 ${
                      lightboxOpen ? 'max-h-[78vh] bg-[#0E1620] object-contain' : 'aspect-[4/3]'
                    }`}
                  />

                  {project.gallery.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setGalleryIndex(
                            (prev) => (prev - 1 + project.gallery.length) % project.gallery.length
                          )
                        }
                        aria-label="Previous gallery image"
                        className="absolute top-1/2 left-4 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#8EB8CC]/50 bg-[#101923]/90 text-[#F3F9FF] shadow-sm transition-colors hover:border-[#A8C2D1] hover:text-[#8EB8CC]"
                      >
                        <ChevronLeft className="h-5 w-5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setGalleryIndex((prev) => (prev + 1) % project.gallery.length)
                        }
                        aria-label="Next gallery image"
                        className="absolute top-1/2 right-4 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#8EB8CC]/50 bg-[#101923]/90 text-[#F3F9FF] shadow-sm transition-colors hover:border-[#A8C2D1] hover:text-[#8EB8CC]"
                      >
                        <ChevronRight className="h-5 w-5" />
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() => setLightboxOpen((z) => !z)}
                    aria-label={lightboxOpen ? 'Exit expanded view' : 'Expand image view'}
                    className="absolute right-4 bottom-4 inline-flex items-center gap-1.5 rounded-lg border border-[#8EB8CC]/50 bg-[#101923]/90 px-3 py-1.5 text-xs font-medium text-[#F3F9FF] shadow-sm transition-colors hover:border-[#A8C2D1] hover:text-[#8EB8CC]"
                  >
                    {lightboxOpen ? (
                      <>
                        <Minimize2 className="h-3.5 w-3.5" />
                        <span>Standard View</span>
                      </>
                    ) : (
                      <>
                        <Maximize2 className="h-3.5 w-3.5" />
                        <span>Inspect View</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Gallery Caption & Thumbnail Strip */}
                <div className="flex flex-col justify-between gap-4 border-t border-[#A8C2D1]/25 bg-[#101923] px-5 py-4 text-[#F3F9FF] sm:flex-row sm:items-center">
                  <div>
                    <p className="font-mono text-[11px] text-[#8EB8CC] tabular-nums">
                      Frame 0{galleryIndex + 1} / 0{project.gallery.length}
                    </p>
                    <p className="mt-1 text-xs text-[#C8DCEB]">{currentFrame.caption}</p>
                  </div>

                  {project.gallery.length > 1 && (
                    <div className="flex items-center gap-2">
                      {project.gallery.map((frame, idx) => (
                        <button
                          key={frame.src}
                          type="button"
                          onClick={() => setGalleryIndex(idx)}
                          aria-label={`View gallery frame ${idx + 1}`}
                          className={`h-12 w-16 overflow-hidden rounded-lg border transition-all ${
                            galleryIndex === idx
                              ? 'border-[#8EB8CC] ring-1 ring-[#8EB8CC]'
                              : 'border-[#A8C2D1]/35 opacity-65 hover:opacity-100'
                          }`}
                        >
                          <img
                            src={frame.src}
                            alt=""
                            className="h-full w-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Structured 10-Section Case Study Breakdown */}
              <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-2">
                <div className="border-t border-[#15528E]/20 pt-5">
                  <p className="text-xs font-semibold text-[#15528E]">01 · Project Overview</p>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#0E1620]">
                    {project.overview}
                  </p>
                </div>

                <div className="border-t border-[#15528E]/20 pt-5">
                  <p className="text-xs font-semibold text-[#15528E]">02 · Project Category</p>
                  <p className="mt-2.5 text-sm font-medium text-[#0E1620]">
                    {project.category} ({project.label})
                  </p>
                  <p className="mt-2 text-xs text-[#0E1620]/75">
                    Methods &amp; Focus: {project.toolsUsed.join(' · ')}
                  </p>
                </div>

                <div className="border-t border-[#15528E]/20 pt-5">
                  <p className="text-xs font-semibold text-[#15528E]">03 · Project Objective</p>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#0E1620]/82">
                    {project.objective}
                  </p>
                </div>

                <div className="border-t border-[#15528E]/20 pt-5">
                  <p className="text-xs font-semibold text-[#15528E]">04 · The Challenge</p>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#0E1620]/82">
                    {project.challenge}
                  </p>
                </div>

                <div className="border-t border-[#15528E]/20 pt-5">
                  <p className="text-xs font-semibold text-[#15528E]">05 · Research &amp; Discovery</p>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#0E1620]/82">
                    {project.researchAndDiscovery}
                  </p>
                </div>

                <div className="border-t border-[#15528E]/20 pt-5">
                  <p className="text-xs font-semibold text-[#15528E]">06 · My Approach</p>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#0E1620]/82">
                    {project.approach}
                  </p>
                </div>

                <div className="border-t border-[#15528E]/20 pt-5 md:col-span-2">
                  <p className="text-xs font-semibold text-[#15528E]">07 · Creative Solution</p>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#0E1620]">
                    {project.creativeSolution}
                  </p>
                </div>

                <div className="border-t border-[#15528E]/20 pt-5">
                  <p className="text-xs font-semibold text-[#15528E]">08 · Final Deliverables</p>
                  <ul className="mt-3 space-y-2">
                    {project.finalDeliverables.map((deliv) => (
                      <li key={deliv} className="flex items-start gap-2.5 text-sm text-[#0E1620]">
                        <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#101923] text-[#8EB8CC]">
                          <Check className="h-3 w-3" />
                        </span>
                        <span>{deliv}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="border-t border-[#15528E]/20 pt-5">
                  <p className="text-xs font-semibold text-[#15528E]">10 · Results &amp; Learnings</p>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#0E1620]/82">
                    {project.resultsOrLearnings}
                  </p>
                </div>
              </div>

              {/* 09 · Realistic Interactive Device & Visual Showcase */}
              <div className="mt-10 rounded-2xl border border-[#8EB8CC]/35 bg-[#101923] p-6 text-[#F3F9FF] sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <p className="text-xs font-semibold text-[#8EB8CC]">
                    09 · Interactive Device &amp; Visual Presentation
                  </p>
                  <span className="font-mono text-[11px] text-[#A8C2D1]">
                    {project.label}
                  </span>
                </div>

                {/* 01 · INTERACTIVE AI WORKFLOW STAGES */}
                {project.showcase.type === 'ai' && project.showcase.aiStages && (
                  <div className="mt-6">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      {project.showcase.aiStages.map((item, idx) => (
                        <button
                          key={item.stage}
                          type="button"
                          onClick={() => setAiStageIndex(idx)}
                          className={`rounded-xl border p-5 text-left transition-colors ${
                            aiStageIndex === idx
                              ? 'border-[#8EB8CC] bg-[#1B2A3A] shadow-sm'
                              : 'border-[#A8C2D1]/30 bg-[#0E1620] hover:border-[#8EB8CC]/70'
                          }`}
                        >
                          <p className="font-mono text-xs font-semibold text-[#8EB8CC]">{item.stage}</p>
                          <p className="mt-2.5 text-xs leading-relaxed text-[#C8DCEB]">
                            {item.detail}
                          </p>
                        </button>
                      ))}
                    </div>
                    <div className="mt-4 rounded-xl border border-[#8EB8CC]/35 bg-[#162230] p-4 text-xs text-[#E4F0FA]">
                      <span className="font-semibold text-[#A8C2D1]">
                        Active Stage Output ({project.showcase.aiStages[aiStageIndex].stage}):
                      </span>{' '}
                      {project.showcase.aiStages[aiStageIndex].detail}
                    </div>
                  </div>
                )}
              </div>

              {/* Modal CTA & Related Recommendations */}
              <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-[#15528E]/20 pt-8 sm:flex-row sm:items-center">
                <div>
                  <p className="font-display text-lg font-bold text-[#0E1620]">
                    Interested in a similar direction?
                  </p>
                  <p className="mt-1 text-xs text-[#0E1620]/75">
                    Request a tailored quote based on your brand and timeline.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onEnquireAboutProject(project.category);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#8EB8CC] px-5 py-2.5 text-xs font-bold text-[#0E1620] whitespace-nowrap transition-colors hover:bg-[#101923] hover:text-[#F3F9FF]"
                >
                  <span>Discuss a Project</span>
                  <ArrowUpRight className="h-4 w-4" />
                </button>
              </div>

              {relatedProjects.length > 0 && (
                <div className="mt-10 border-t border-[#15528E]/20 pt-8">
                  <p className="text-xs font-semibold text-[#15528E]">More Concept Case Studies</p>
                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {relatedProjects.map((rel) => (
                      <button
                        key={rel.id}
                        type="button"
                        onClick={() => onSelectProject(rel)}
                        className="group flex items-center gap-4 rounded-xl border border-[#A8C2D1]/30 bg-[#101923] p-3 text-left text-[#F3F9FF] transition-colors hover:border-[#8EB8CC]"
                      >
                        <img
                          src={rel.image}
                          alt=""
                          loading="lazy"
                          className="h-16 w-20 shrink-0 rounded-lg object-cover"
                          referrerPolicy="no-referrer"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] text-[#8EB8CC]">
                            {rel.category} · {rel.label}
                          </p>
                          <p className="mt-1 truncate font-display text-sm font-bold text-[#F3F9FF] group-hover:text-[#8EB8CC]">
                            {rel.title}
                          </p>
                        </div>
                        <ArrowUpRight className="h-4 w-4 shrink-0 text-[#8EB8CC]" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
