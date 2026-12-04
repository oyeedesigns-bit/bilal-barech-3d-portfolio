import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, Check } from 'lucide-react';
import { servicesData, ProjectCategory, ServiceItem } from '../data/portfolioData';
import { useSpatialWorld } from '../context/SpatialWorldContext';
import SpatialCard3D from './SpatialCard3D';
import { getPortalOriginFromEl } from '../utils/portalOrigin';

gsap.registerPlugin(ScrollTrigger);

interface ServicesProps {
  onSelectServiceForContact: (serviceTitle: string) => void;
  onExploreCategory: (category: ProjectCategory) => void;
}

function ServiceHeaderIllustration({ index }: { index: number }) {
  const shapes = [
    <svg viewBox="0 0 120 40" className="h-9 w-24" fill="none" aria-hidden="true">
      <rect x="2" y="8" width="24" height="24" rx="4" stroke="#8EB8CC" strokeWidth="1.6" />
      <circle cx="42" cy="20" r="12" stroke="#F3F9FF" strokeOpacity="0.85" strokeWidth="1.6" />
      <line x1="62" y1="20" x2="116" y2="20" stroke="#A8C2D1" strokeWidth="1.75" />
    </svg>,
    <svg viewBox="0 0 120 40" className="h-9 w-24" fill="none" aria-hidden="true">
      <rect x="4" y="6" width="20" height="28" rx="3" stroke="#A8C2D1" strokeWidth="1.75" />
      <rect x="30" y="6" width="20" height="28" rx="3" stroke="#8EB8CC" strokeWidth="1.75" />
      <rect x="56" y="6" width="20" height="28" rx="3" stroke="#8D9FB0" strokeWidth="1.75" />
    </svg>,
    <svg viewBox="0 0 120 40" className="h-9 w-24" fill="none" aria-hidden="true">
      <path d="M6 30L28 18L48 24L74 8" stroke="#8EB8CC" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="74" cy="8" r="3.5" fill="#F3F9FF" />
    </svg>,
    <svg viewBox="0 0 120 40" className="h-9 w-24" fill="none" aria-hidden="true">
      <rect x="4" y="12" width="32" height="16" rx="2" stroke="#F3F9FF" strokeOpacity="0.7" strokeWidth="1.6" />
      <rect x="40" y="8" width="38" height="24" rx="2" stroke="#8EB8CC" strokeWidth="1.6" />
      <line x1="59" y1="4" x2="59" y2="36" stroke="#A8C2D1" strokeWidth="1.5" />
    </svg>,
    <svg viewBox="0 0 120 40" className="h-9 w-24" fill="none" aria-hidden="true">
      <circle cx="20" cy="20" r="11" stroke="#A8C2D1" strokeWidth="1.75" />
      <circle cx="48" cy="20" r="11" stroke="#8D9FB0" strokeWidth="1.75" />
      <circle cx="76" cy="20" r="11" stroke="#8EB8CC" strokeWidth="1.75" />
    </svg>,
  ];
  return shapes[index % shapes.length];
}

export default function Services({
  onSelectServiceForContact,
  onExploreCategory,
}: ServicesProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const { navigateToSection, setHoveredWorkCategory, prefersReducedMotion } =
    useSpatialWorld();

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.from('[data-services-card]', {
        y: 18,
        opacity: 0,
        duration: 0.55,
        stagger: 0.06,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '[data-services-grid]',
          start: 'top 82%',
          once: true,
        },
      });
    }, el);

    return () => ctx.revert();
  }, [prefersReducedMotion]);

  const handleContactService = (service: ServiceItem, el?: HTMLElement | null) => {
    onSelectServiceForContact(service.title);
    navigateToSection('contact', getPortalOriginFromEl(el));
  };

  const handleLearnMore = (service: ServiceItem, el?: HTMLElement | null) => {
    onExploreCategory(service.relatedCategory);
    setHoveredWorkCategory(service.relatedCategory);
    navigateToSection('work', getPortalOriginFromEl(el));
  };

  return (
    <section
      ref={sectionRef}
      id="services"
      className="pointer-events-none border-b border-[#A8C2D1]/18 bg-transparent py-28 text-[#F3F9FF] lg:py-36"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        <div
          data-interactive-surface="true"
          className="ice-hardware-panel pointer-events-auto grid grid-cols-1 items-end gap-6 rounded-2xl p-6 sm:p-8 lg:grid-cols-12"
        >
          <div className="lg:col-span-7">
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs font-semibold text-[#8EB8CC] tabular-nums">03</span>
              <span className="h-px w-8 bg-[#A8C2D1]/55" aria-hidden="true" />
              <span className="text-xs font-semibold text-[#A8C2D1]">Services</span>
            </div>
            <h2 className="mt-4 font-display text-3xl leading-[1.06] font-extrabold tracking-[-0.025em] text-[#F3F9FF] sm:text-4xl lg:text-[2.95rem]">
              How I Can Help Your Business.
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[#C8DCEB] lg:col-span-5 lg:justify-self-end">
            Custom-scoped creative and digital marketing support tailored to your goals. Quotes are prepared transparently after reviewing your requirements.
          </p>
        </div>

        {/* Balanced 2 + 3 Frosted Pavilion Service Cards */}
        <div
          data-services-grid
          className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-6"
        >
          {servicesData.map((service, idx) => {
            const colSpanClass =
              idx < 2
                ? 'lg:col-span-3'
                : idx === 4
                  ? 'md:col-span-2 lg:col-span-2'
                  : 'lg:col-span-2';

            return (
              <SpatialCard3D
                key={service.id}
                maxTilt={4}
                className={`pointer-events-auto rounded-2xl ${colSpanClass}`}
              >
                <article
                  data-services-card
                  className="group flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-[#A8C2D1]/30 bg-[#101923]/72 shadow-[0_14px_36px_rgba(4,12,26,0.42)] transition-colors duration-200 hover:border-[#8EB8CC]/75"
                >
                  <div>
                    <div className="flex items-center justify-between border-b border-[#A8C2D1]/22 bg-[#162230]/82 px-7 py-5">
                      <ServiceHeaderIllustration index={idx} />
                      <span className="font-mono text-xs font-semibold text-[#8EB8CC] tabular-nums">
                        {service.number} · {service.pricingNote}
                      </span>
                    </div>

                    <div className="p-7 pb-0">
                      <h3 className="font-display text-xl font-bold tracking-tight text-[#F3F9FF] sm:text-2xl">
                        {service.title}
                      </h3>

                      <p className="mt-3 text-sm leading-[1.68] text-[#C8DCEB]">
                        {service.shortDescription}
                      </p>

                      <div className="mt-6">
                        <p className="text-xs font-semibold tracking-wide text-[#A8C2D1] uppercase">
                          Deliverables
                        </p>
                        <ul className="mt-3 space-y-2.5">
                          {service.deliverables.map((item) => (
                            <li key={item} className="flex items-start gap-2.5 text-sm text-[#F3F9FF]/90">
                              <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#1B2A3A] text-[#8EB8CC] border border-[#8EB8CC]/45">
                                <Check className="h-2.5 w-2.5" strokeWidth={3} />
                              </span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>

                  <div className="mt-8 flex items-center justify-between gap-3 border-t border-[#A8C2D1]/20 px-7 py-5">
                    <button
                      type="button"
                      onClick={(e) => handleLearnMore(service, e.currentTarget)}
                      className="group/btn inline-flex items-center gap-1.5 text-xs font-bold text-[#A8C2D1] whitespace-nowrap transition-colors hover:text-[#8EB8CC]"
                    >
                      <span>Learn More</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover/btn:translate-x-0.5" />
                    </button>

                    <button
                      type="button"
                      onClick={(e) => handleContactService(service, e.currentTarget)}
                      className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-[#8EB8CC] px-4 py-2 text-xs font-bold text-[#0E1620] whitespace-nowrap shrink-0 shadow-xs transition-all duration-150 hover:bg-[#F3F9FF] active:scale-[0.98]"
                    >
                      Contact Me
                    </button>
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
