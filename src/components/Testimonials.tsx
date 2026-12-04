import { testimonialsData } from '../data/portfolioData';
import { MessageSquareQuote, ArrowUpRight } from 'lucide-react';
import { useSpatialWorld } from '../context/SpatialWorldContext';
import SpatialCard3D from './SpatialCard3D';
import { getPortalOriginFromEl } from '../utils/portalOrigin';

export default function Testimonials() {
  const { navigateToSection } = useSpatialWorld();

  return (
    <section
      id="testimonials"
      className="pointer-events-none border-b border-[#A8C2D1]/18 bg-transparent py-28 text-[#F3F9FF] lg:py-32"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        <div
          data-interactive-surface="true"
          className="ice-hardware-panel pointer-events-auto grid grid-cols-1 items-end gap-6 rounded-2xl p-6 sm:p-8 lg:grid-cols-12"
        >
          <div className="lg:col-span-7">
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs font-semibold text-[#8EB8CC] tabular-nums">06</span>
              <span className="h-px w-8 bg-[#A8C2D1]/55" aria-hidden="true" />
              <span className="text-xs font-semibold text-[#A8C2D1]">Client Feedback</span>
            </div>
            <h2 className="mt-4 font-display text-3xl leading-[1.06] font-extrabold tracking-[-0.025em] text-[#F3F9FF] sm:text-4xl lg:text-[2.95rem]">
              Trust Is Built Through Good Work.
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-[#C8DCEB] lg:col-span-5 lg:justify-self-end">
            Verified perspectives from collaborations across brand identity, social design, SEO, and short-form video.
          </p>
        </div>

        {testimonialsData.length > 0 ? (
          <div className="pointer-events-auto mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {testimonialsData.map((item) => (
              <SpatialCard3D key={item.id} maxTilt={3.5} className="rounded-2xl">
                <article className="flex h-full flex-col justify-between rounded-2xl border border-[#A8C2D1]/30 bg-[#101923]/76 p-7 text-[#F3F9FF] shadow-[0_10px_28px_rgba(4,12,26,0.4)]">
                  <div>
                    <p className="text-xs font-semibold text-[#8EB8CC]">{item.projectType}</p>
                    <blockquote className="mt-4 text-sm leading-relaxed text-[#F3F9FF]/90">
                      &ldquo;{item.feedback}&rdquo;
                    </blockquote>
                  </div>
                  <div className="mt-6 border-t border-[#A8C2D1]/22 pt-4">
                    <p className="text-sm font-semibold text-[#F3F9FF]">{item.clientName}</p>
                    <p className="mt-0.5 text-xs text-[#C8DCEB]">{item.role}</p>
                  </div>
                </article>
              </SpatialCard3D>
            ))}
          </div>
        ) : (
          <SpatialCard3D maxTilt={2.5} className="pointer-events-auto mt-12 rounded-2xl">
            <div className="rounded-2xl border border-[#A8C2D1]/30 bg-[#101923]/74 p-8 shadow-[0_12px_32px_rgba(4,12,26,0.4)] sm:p-10">
              <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
                <div className="flex items-start gap-5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#8EB8CC]/45 bg-[#162230] text-[#8EB8CC]">
                    <MessageSquareQuote className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-display text-lg font-bold text-[#F3F9FF] sm:text-xl">
                      Client feedback will be featured here as projects are completed.
                    </p>
                    <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#C8DCEB]">
                      Every review published in this space will include verified client name, professional role, project type, and direct feedback.
                    </p>
                  </div>
                </div>

                <a
                  href="#contact"
                  onClick={(e) => {
                    e.preventDefault();
                    navigateToSection('contact', getPortalOriginFromEl(e.currentTarget));
                  }}
                  className="group inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#8EB8CC] px-5 py-2.5 text-xs font-bold text-[#0E1620] whitespace-nowrap shrink-0 shadow-sm transition-colors hover:bg-[#F3F9FF]"
                >
                  <span>Start a Project</span>
                  <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </a>
              </div>
            </div>
          </SpatialCard3D>
        )}
      </div>
    </section>
  );
}
