import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, Images } from 'lucide-react';
import {
  projectCategories,
  projectsData,
  ProjectCaseStudy,
  ProjectCategory,
} from '../data/portfolioData';
import { useSpatialWorld } from '../context/SpatialWorldContext';
import SpatialCard3D from './SpatialCard3D';
import LogoDesignGallery from './LogoDesignGallery';
import SocialMediaGallery from './SocialMediaGallery';
import SeoResearchGallery from './SeoResearchGallery';
import VideoEditingGallery from './VideoEditingGallery';

gsap.registerPlugin(ScrollTrigger);

interface PortfolioProps {
  activeCategory: ProjectCategory;
  onCategoryChange: (cat: ProjectCategory) => void;
  onSelectProject: (project: ProjectCaseStudy) => void;
  onRequestLogo: () => void;
  onRequestSocialDesign: () => void;
  onRequestSeoService: () => void;
  onRequestVideoEdit: () => void;
}

export default function Portfolio({
  activeCategory,
  onCategoryChange,
  onSelectProject,
  onRequestLogo,
  onRequestSocialDesign,
  onRequestSeoService,
  onRequestVideoEdit,
}: PortfolioProps) {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [cardFrameIdx, setCardFrameIdx] = useState<Record<string, number>>({});
  const sectionRef = useRef<HTMLElement | null>(null);
  const {
    setHoveredWorkCategory,
    requestedProjectId,
    setRequestedProjectId,
    prefersReducedMotion,
  } = useSpatialWorld();

  useEffect(() => {
    if (!requestedProjectId) return;
    const match = projectsData.find((project) => project.id === requestedProjectId);
    if (match) {
      onSelectProject(match);
    }
    setRequestedProjectId(null);
  }, [requestedProjectId, setRequestedProjectId, onSelectProject]);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.from('[data-work-header]', {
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
    }, el);

    return () => ctx.revert();
  }, [prefersReducedMotion]);

  const filteredProjects =
    activeCategory === 'All Work'
      ? projectsData
      : projectsData.filter((project) => project.category === activeCategory);

  return (
    <section
      ref={sectionRef}
      id="work"
      className="pointer-events-none border-b border-[#A8C2D1]/18 bg-transparent py-28 text-[#F3F9FF] lg:py-36"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        <div
          data-interactive-surface="true"
          className="ice-hardware-panel pointer-events-auto rounded-2xl p-6 sm:p-8"
        >
          <div
            data-work-header
            className="grid grid-cols-1 items-end gap-6 lg:grid-cols-12"
          >
            <div className="lg:col-span-7">
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs font-semibold text-[#8EB8CC] tabular-nums">04</span>
                <span className="h-px w-8 bg-[#A8C2D1]/55" aria-hidden="true" />
                <span className="text-xs font-semibold text-[#A8C2D1]">Selected Work</span>
              </div>
              <h2 className="mt-4 font-display text-3xl leading-[1.06] font-extrabold tracking-[-0.025em] text-[#F3F9FF] sm:text-4xl lg:text-[2.95rem]">
                Selected Work. Creative Thinking.
              </h2>
            </div>

            <p className="max-w-md text-sm leading-relaxed text-[#C8DCEB] lg:col-span-5 lg:justify-self-end">
              Real uploaded logo marks, social media creatives, and short-form video edits are showcased alongside clearly labeled <span className="font-semibold text-[#8EB8CC]">Concept Projects</span>—demonstrating authentic visual craft and strategy without fabricated client claims.
            </p>
          </div>

          {/* Category Filter Controls */}
          <div
            role="tablist"
            aria-label="Filter projects by category"
            className="mt-8 flex flex-wrap items-center gap-2 border-t border-[#A8C2D1]/22 pt-6"
            onKeyDown={(e) => {
              if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
              const currentIdx = projectCategories.indexOf(activeCategory);
              if (currentIdx === -1) return;
              e.preventDefault();
              const nextIdx =
                e.key === 'ArrowRight'
                  ? (currentIdx + 1) % projectCategories.length
                  : (currentIdx - 1 + projectCategories.length) % projectCategories.length;
              const nextCat = projectCategories[nextIdx];
              onCategoryChange(nextCat);
              setHoveredWorkCategory(nextCat === 'All Work' ? null : nextCat);
            }}
          >
            {projectCategories.map((category) => {
              const active = activeCategory === category;
              return (
                <button
                  key={category}
                  role="tab"
                  aria-selected={active}
                  aria-controls="portfolio-grid"
                  type="button"
                  onMouseEnter={() => setHoveredWorkCategory(category === 'All Work' ? null : category)}
                  onMouseLeave={() => setHoveredWorkCategory(activeCategory === 'All Work' ? null : activeCategory)}
                  onClick={() => {
                    onCategoryChange(category);
                    setHoveredWorkCategory(category === 'All Work' ? null : category);
                  }}
                  className={`min-h-[40px] rounded-lg border px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-all duration-150 ${
                    active
                      ? 'border-[#F3F9FF]/70 bg-[#8EB8CC] text-[#0E1620] shadow-sm'
                      : 'border-[#A8C2D1]/35 bg-[#162230]/78 text-[#A8C2D1] hover:border-[#8EB8CC] hover:text-[#F3F9FF]'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>

        {/* Portfolio Grid */}
        <div
          id="portfolio-grid"
          role="tabpanel"
          aria-label={`${activeCategory} projects`}
          className="mt-10"
        >
          {(activeCategory === 'All Work' || activeCategory === 'Logo & Branding') && (
            <div
              id="gallery-logos"
              className="pointer-events-auto"
              onMouseEnter={() => setHoveredWorkCategory('Logo & Branding')}
              onMouseLeave={() => setHoveredWorkCategory(activeCategory === 'All Work' ? null : activeCategory)}
            >
              <LogoDesignGallery
                onRequestLogo={onRequestLogo}
                hasNextSection={
                  activeCategory === 'All Work' || filteredProjects.length > 0
                }
              />
            </div>
          )}

          {(activeCategory === 'All Work' || activeCategory === 'Social Media Design') && (
            <div
              id="gallery-social"
              className="pointer-events-auto"
              onMouseEnter={() => setHoveredWorkCategory('Social Media Design')}
              onMouseLeave={() => setHoveredWorkCategory(activeCategory === 'All Work' ? null : activeCategory)}
            >
              <SocialMediaGallery
                onRequestSocialDesign={onRequestSocialDesign}
                hasNextSection={
                  activeCategory === 'All Work' || filteredProjects.length > 0
                }
              />
            </div>
          )}

          {(activeCategory === 'All Work' || activeCategory === 'SEO & Research') && (
            <div
              id="gallery-seo"
              className="pointer-events-auto"
              onMouseEnter={() => setHoveredWorkCategory('SEO & Research')}
              onMouseLeave={() => setHoveredWorkCategory(activeCategory === 'All Work' ? null : activeCategory)}
            >
              <SeoResearchGallery
                onRequestSeoService={onRequestSeoService}
                hasNextSection={
                  activeCategory === 'All Work' || filteredProjects.length > 0
                }
              />
            </div>
          )}

          {(activeCategory === 'All Work' || activeCategory === 'Video Editing') && (
            <div
              id="gallery-video"
              className="pointer-events-auto"
              onMouseEnter={() => setHoveredWorkCategory('Video Editing')}
              onMouseLeave={() => setHoveredWorkCategory(activeCategory === 'All Work' ? null : activeCategory)}
            >
              <VideoEditingGallery
                onRequestVideoEdit={onRequestVideoEdit}
                hasNextSection={filteredProjects.length > 0}
              />
            </div>
          )}

          {filteredProjects.length > 0 && (
            <motion.div
              id="gallery-ai"
              layout
              className="pointer-events-auto grid grid-cols-1 gap-8 md:grid-cols-2"
            >
              <AnimatePresence mode="popLayout">
                {filteredProjects.map((project) => {
                  const activeFrameIndex = cardFrameIdx[project.id] ?? 0;
                  const activeFrame = project.gallery[activeFrameIndex] ?? {
                    src: project.image,
                    alt: project.imageAlt,
                    caption: project.title,
                  };
                  const imgFailed = failedImages[`${project.id}-${activeFrameIndex}`];

                  return (
                    <SpatialCard3D
                      key={project.id}
                      maxTilt={3.5}
                      className="rounded-2xl"
                    >
                      <motion.article
                        layout
                        onMouseEnter={() => setHoveredWorkCategory(project.category)}
                        onMouseLeave={() => setHoveredWorkCategory(activeCategory === 'All Work' ? null : activeCategory)}
                        initial={{ opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.98 }}
                        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                        className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#A8C2D1]/35 bg-[#131D29]/82 text-[#F3F9FF] shadow-[0_14px_38px_rgba(4,12,26,0.46)] transition-colors duration-200 hover:border-[#8EB8CC]"
                      >
                        {/* Large Project Mockup Stage */}
                        <div className="relative flex flex-col bg-[#0E1620]">
                          <button
                            type="button"
                            onClick={() => onSelectProject(project)}
                            aria-label={`Open case study for ${project.title}`}
                            className="relative block aspect-[4/3] w-full overflow-hidden text-left focus-visible:outline-offset-[-4px]"
                          >
                            {!imgFailed ? (
                              <img
                                src={activeFrame.src}
                                alt={activeFrame.alt}
                                loading="lazy"
                                referrerPolicy="no-referrer"
                                onError={() =>
                                  setFailedImages((prev) => ({
                                    ...prev,
                                    [`${project.id}-${activeFrameIndex}`]: true,
                                  }))
                                }
                                className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                              />
                            ) : (
                              <div className="flex h-full w-full flex-col items-center justify-center bg-[#101923] p-8 text-center">
                                <span className="font-mono text-xs text-[#8EB8CC]">{project.number}</span>
                                <p className="mt-2 font-display text-lg font-bold text-[#F3F9FF]">
                                  {project.title}
                                </p>
                              </div>
                            )}

                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0E1620]/40 via-transparent to-transparent opacity-60 transition-opacity duration-200 group-hover:opacity-35"
                            />
                          </button>

                          {/* Quick Studio Frame Switcher Bar */}
                          {project.gallery.length > 1 && (
                            <div className="flex items-center justify-between gap-3 border-t border-[#A8C2D1]/22 bg-[#101923] px-5 py-2">
                              <span className="truncate text-[11px] text-[#C8DCEB]">
                                {activeFrame.caption}
                              </span>
                              <div className="flex items-center gap-1 shrink-0">
                                {project.gallery.map((frame, fIdx) => (
                                  <button
                                    key={frame.src}
                                    type="button"
                                    onClick={() =>
                                      setCardFrameIdx((prev) => ({ ...prev, [project.id]: fIdx }))
                                    }
                                    aria-label={`Preview frame ${fIdx + 1} for ${project.title}`}
                                    aria-pressed={activeFrameIndex === fIdx}
                                    className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-md p-1 transition-opacity"
                                  >
                                    <span
                                      className={`block h-6 w-8 overflow-hidden rounded border transition-all ${
                                        activeFrameIndex === fIdx
                                          ? 'border-[#8EB8CC] opacity-100 ring-1 ring-[#8EB8CC]/45'
                                          : 'border-[#A8C2D1]/35 opacity-65 hover:opacity-100'
                                      }`}
                                    >
                                      <img
                                        src={frame.src}
                                        alt=""
                                        loading="lazy"
                                        className="h-full w-full object-cover"
                                        referrerPolicy="no-referrer"
                                      />
                                    </span>
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Editorial Case Study Summary Panel */}
                        <div className="flex flex-1 flex-col justify-between p-7 sm:p-8">
                          <div>
                            <div className="flex flex-wrap items-center gap-2 text-xs text-[#C8DCEB]">
                              <span className="font-mono font-semibold text-[#8EB8CC] tabular-nums">
                                {project.number}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{project.category}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-[#F3F9FF]">{project.label}</span>
                            </div>

                            <h3 className="mt-4 font-display text-xl font-bold tracking-tight text-[#F3F9FF] sm:text-2xl">
                              <button
                                type="button"
                                onClick={() => onSelectProject(project)}
                                className="text-left transition-colors duration-150 hover:text-[#8EB8CC]"
                              >
                                {project.title}
                              </button>
                            </h3>

                            <p className="mt-3 text-sm leading-[1.68] text-[#C8DCEB]">
                              {project.summary}
                            </p>

                            {/* Highlighted Deliverables Preview */}
                            <div className="mt-5 border-t border-[#A8C2D1]/18 pt-4">
                              <p className="text-[11px] font-semibold tracking-wide text-[#A8C2D1] uppercase">
                                Included Deliverables
                              </p>
                              <p className="mt-1.5 text-xs leading-relaxed text-[#C8DCEB]">
                                {project.finalDeliverables.slice(0, 3).join(' · ')}
                              </p>
                            </div>
                          </div>

                          <div className="mt-8 flex items-center justify-between border-t border-[#A8C2D1]/18 pt-5">
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#C8DCEB]">
                              <Images className="h-3.5 w-3.5 text-[#8EB8CC]" />
                              <span>{project.gallery.length} Studio Views</span>
                            </span>

                            <button
                              type="button"
                              onClick={() => onSelectProject(project)}
                              className="group/link inline-flex items-center gap-1.5 rounded-lg bg-[#8EB8CC] px-4 py-2 text-xs font-bold text-[#0E1620] whitespace-nowrap transition-colors hover:bg-[#F3F9FF]"
                            >
                              <span>Explore Case Study</span>
                              <ArrowUpRight className="h-4 w-4 transition-transform duration-150 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5" />
                            </button>
                          </div>
                        </div>
                      </motion.article>
                    </SpatialCard3D>
                  );
                })}
              </AnimatePresence>
            </motion.div>
          )}
        </div>
      </div>
    </section>
  );
}
