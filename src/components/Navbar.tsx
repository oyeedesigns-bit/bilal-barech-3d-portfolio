import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, X, ArrowUpRight } from 'lucide-react';
import { personalProfile } from '../data/portfolioData';
import { SectionId, useSpatialWorld } from '../context/SpatialWorldContext';
import { useFocusTrap } from '../utils/focusTrap';
import { getPortalOriginFromEl } from '../utils/portalOrigin';

const NAV_ITEMS: { id: SectionId; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'services', label: 'Services' },
  { id: 'work', label: 'Work' },
  { id: 'process', label: 'Process' },
  { id: 'contact', label: 'Contact' },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const firstMobileLinkRef = useRef<HTMLAnchorElement | null>(null);
  const mobileDrawerRef = useRef<HTMLDivElement | null>(null);
  const { activeSection, zenMode, setZenMode, navigateToSection } = useSpatialWorld();

  useFocusTrap(mobileDrawerRef, mobileOpen);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => {
      firstMobileLinkRef.current?.focus();
    }, 30);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen]);

  const handleNavClick = (id: SectionId, el?: HTMLElement | null) => {
    setMobileOpen(false);
    setZenMode(false);
    navigateToSection(id, getPortalOriginFromEl(el));
  };

  return (
    <>
      <header
        data-interactive-surface="true"
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          zenMode ? '-translate-y-full opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'
        } ${
          scrolled
            ? 'border-b border-[#A8C2D1]/25 bg-[#0E1620]/94 shadow-[0_8px_24px_rgba(4,12,26,0.45)]'
            : 'border-b border-[#A8C2D1]/16 bg-[#0E1620]/76'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:h-[74px] lg:gap-8 lg:px-10">
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('home', e.currentTarget);
            }}
            className="font-display text-[15px] font-extrabold tracking-[0.14em] text-[#F3F9FF] whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#8EB8CC]"
          >
            {personalProfile.wordmark}
          </a>

          {/* Clean Architectural Navigation Links */}
          <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-6 lg:gap-8">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavClick(item.id, e.currentTarget);
                  }}
                  className={`group relative py-2 text-[13px] font-semibold tracking-wide whitespace-nowrap shrink-0 transition-colors duration-150 ${
                    isActive
                      ? 'text-[#8EB8CC]'
                      : 'text-[#DCEBF8] hover:text-[#F3F9FF]'
                  }`}
                >
                  <span>{item.label}</span>
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-x-0 bottom-0 h-[2px] rounded-full transition-all duration-200 ${
                      isActive
                        ? 'scale-x-100 bg-[#8EB8CC]'
                        : 'scale-x-0 bg-[#A8C2D1]/70 group-hover:scale-x-100'
                    }`}
                  />
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <a
              href="#contact"
              onClick={(e) => {
                e.preventDefault();
                handleNavClick('contact', e.currentTarget);
              }}
              className="ice-hardware-btn hidden sm:inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#8EB8CC] px-4 py-2 text-xs font-bold tracking-wide text-[#0E1620] whitespace-nowrap shrink-0 transition-all duration-150 hover:bg-[#F3F9FF] active:scale-[0.98]"
            >
              <span>Let&apos;s Talk</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>

            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[#A8C2D1]/40 bg-[#162230] text-[#F3F9FF] transition-colors hover:border-[#8EB8CC] md:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            ref={mobileDrawerRef}
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-40 flex flex-col justify-between overflow-y-auto bg-[#0E1620] px-6 pt-24 pb-8 md:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile Navigation"
          >
            <nav className="flex flex-col divide-y divide-[#A8C2D1]/20 border-t border-b border-[#A8C2D1]/20">
              {NAV_ITEMS.map((item, idx) => (
                <motion.a
                  key={item.id}
                  ref={idx === 0 ? firstMobileLinkRef : undefined}
                  href={`#${item.id}`}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.22, delay: idx * 0.03 }}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavClick(item.id, e.currentTarget);
                  }}
                  className={`flex items-center justify-between py-4 font-display text-2xl font-bold transition-colors ${
                    activeSection === item.id ? 'text-[#8EB8CC]' : 'text-[#F3F9FF]'
                  }`}
                >
                  <span>{item.label}</span>
                  <span className="font-mono text-xs text-[#A8C2D1] tabular-nums">
                    0{idx + 1}
                  </span>
                </motion.a>
              ))}
            </nav>

            <div className="mt-8 flex flex-col gap-3">
              <a
                href="#contact"
                onClick={(e) => {
                  e.preventDefault();
                  handleNavClick('contact', e.currentTarget);
                }}
                className="inline-flex min-h-[48px] items-center justify-center rounded-lg bg-[#8EB8CC] px-6 py-3 text-sm font-bold text-[#0E1620] transition-colors hover:bg-[#F3F9FF]"
              >
                Let&apos;s Talk
              </a>
              <a
                href={personalProfile.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[48px] items-center justify-center rounded-lg border border-[#A8C2D1]/40 bg-[#1B2A3A] px-6 py-3 text-sm font-semibold text-[#F3F9FF]"
              >
                WhatsApp: {personalProfile.phoneDisplay}
              </a>
              <a
                href={personalProfile.phoneHref}
                className="inline-flex min-h-[48px] items-center justify-center rounded-lg border border-[#A8C2D1]/30 bg-[#162230] px-6 py-3 font-mono text-sm font-semibold text-[#C8DCEB] tabular-nums"
              >
                Call: {personalProfile.phoneDisplay}
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
