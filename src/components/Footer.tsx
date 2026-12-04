import { ArrowUp } from 'lucide-react';
import { personalProfile, socialLinks } from '../data/portfolioData';
import { SectionId, useSpatialWorld } from '../context/SpatialWorldContext';
import { getPortalOriginFromEl } from '../utils/portalOrigin';

const FOOTER_NAV: { id: SectionId; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'services', label: 'Services' },
  { id: 'work', label: 'Work' },
  { id: 'process', label: 'Process' },
  { id: 'contact', label: 'Contact' },
];

export default function Footer() {
  const { navigateToSection } = useSpatialWorld();

  const scrollToTop = (el?: HTMLElement | null) => {
    navigateToSection('home', getPortalOriginFromEl(el));
  };

  return (
    <footer className="relative z-10 border-t border-[#A8C2D1]/25 bg-[#0E1620] pt-20 pb-24 text-[#F3F9FF] sm:pb-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 gap-10 border-b border-[#A8C2D1]/20 pb-14 md:grid-cols-12">
          {/* Brand Column */}
          <div className="md:col-span-5">
            <p className="font-display text-2xl font-extrabold tracking-[0.12em] text-[#F3F9FF]">
              {personalProfile.wordmark}
            </p>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-[#C8DCEB]">
              {personalProfile.footerTagline}
            </p>
            <p className="mt-4 text-xs text-[#8EB8CC]">{personalProfile.location}</p>
          </div>

          {/* Navigation Column */}
          <div className="md:col-span-3">
            <p className="text-xs font-semibold tracking-wide text-[#F3F9FF] uppercase">
              Navigation
            </p>
            <ul className="mt-4 space-y-2.5 text-sm text-[#C8DCEB]">
              {FOOTER_NAV.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      navigateToSection(item.id, getPortalOriginFromEl(e.currentTarget));
                    }}
                    className="transition-colors duration-150 hover:text-[#8EB8CC]"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact & Social Placeholders Column */}
          <div className="md:col-span-4">
            <p className="text-xs font-semibold tracking-wide text-[#F3F9FF] uppercase">
              Direct Contact &amp; Profiles
            </p>
            <ul className="mt-4 space-y-2.5 text-sm text-[#C8DCEB]">
              <li>
                <a
                  href={`mailto:${personalProfile.email}`}
                  className="transition-colors duration-150 hover:text-[#8EB8CC]"
                >
                  {personalProfile.email}
                </a>
              </li>
              <li>
                <a
                  href={personalProfile.phoneHref}
                  className="font-mono tabular-nums transition-colors duration-150 hover:text-[#8EB8CC]"
                >
                  Phone: {personalProfile.phoneDisplay}
                </a>
              </li>
              <li>
                <a
                  href={personalProfile.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono tabular-nums transition-colors duration-150 hover:text-[#A8C2D1]"
                >
                  WhatsApp: {personalProfile.phoneDisplay}
                </a>
              </li>
            </ul>

            <div className="mt-6 border-t border-[#A8C2D1]/20 pt-4">
              <p className="text-[11px] text-[#C8DCEB]/75">Studio Channels &amp; Direct Inquiry</p>
              <div className="mt-2.5 flex flex-wrap gap-x-5 gap-y-2 text-xs">
                {socialLinks.map((social) => (
                  <a
                    key={social.platform}
                    href={social.href}
                    title={social.label}
                    onClick={(e) => {
                      if (social.href === '#contact') {
                        e.preventDefault();
                        navigateToSection('contact', getPortalOriginFromEl(e.currentTarget));
                      }
                    }}
                    className="text-[#C8DCEB] transition-colors duration-150 hover:text-[#8EB8CC]"
                  >
                    {social.platform}
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Copyright & Back to Top */}
        <div className="mt-8 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <p className="text-xs text-[#C8DCEB]/75">
            &copy; 2026 {personalProfile.name}. All rights reserved.
          </p>

          <button
            type="button"
            onClick={(e) => scrollToTop(e.currentTarget)}
            className="group inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#A8C2D1]/40 bg-[#162230] px-4 py-2 text-xs font-semibold text-[#F3F9FF] transition-colors duration-150 hover:border-[#8EB8CC] hover:text-[#8EB8CC]"
          >
            <span>Back to Top</span>
            <ArrowUp className="h-3.5 w-3.5 transition-transform duration-150 group-hover:-translate-y-0.5" />
          </button>
        </div>
      </div>
    </footer>
  );
}
