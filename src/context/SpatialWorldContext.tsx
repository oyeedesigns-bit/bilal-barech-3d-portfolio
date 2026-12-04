import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  ReactNode,
} from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ProjectCategory } from '../data/portfolioData';
import { WORLD_VIEWPOINTS, WorldViewpoint, WorldViewpointId } from '../three/worldDestinations';
import { getPortalOriginFromEl } from '../utils/portalOrigin';

gsap.registerPlugin(ScrollTrigger);

export type SectionId =
  | 'home'
  | 'about'
  | 'expertise'
  | 'services'
  | 'work'
  | 'process'
  | 'testimonials'
  | 'contact';

export interface SectionWaypoint {
  id: SectionId;
  number: string;
  label: string;
}

export const SECTION_WAYPOINTS: SectionWaypoint[] = [
  { id: 'home', number: '00', label: 'Home' },
  { id: 'about', number: '01', label: 'About' },
  { id: 'expertise', number: '02', label: 'Expertise' },
  { id: 'services', number: '03', label: 'Services' },
  { id: 'work', number: '04', label: 'Selected Work' },
  { id: 'process', number: '05', label: 'Process' },
  { id: 'testimonials', number: '06', label: 'Feedback' },
  { id: 'contact', number: '07', label: 'Contact' },
];

export interface TransitionVisualState {
  active: boolean;
  from: SectionId;
  to: SectionId;
  direction: 1 | -1;
  label: string;
  number: string;
}

export interface HeroDragState {
  active: boolean;
  hovered: boolean;
  offsetX: number;
  offsetY: number;
}

export interface FreeLookState {
  yaw: number;
  pitch: number;
  zoom: number;
  dragging: boolean;
}

export interface PortalOrigin {
  /** Normalized screen X in 0..1 */
  x: number;
  /** Normalized screen Y in 0..1 */
  y: number;
}

export interface CameraWarpState {
  pulse: number;
  direction: number;
  bank: number;
}

export interface Hovered3DTargetInfo {
  id: string;
  label: string;
  subtitle: string;
}

export type IntroState = 'playing' | 'done';

interface SpatialWorldContextValue {
  activeSection: SectionId;
  zenMode: boolean;
  setZenMode: React.Dispatch<React.SetStateAction<boolean>>;
  toggleZenMode: () => void;
  introState: IntroState;
  skipIntro: () => void;
  replayIntro: () => void;
  tourActive: boolean;
  toggleTour: () => void;
  stopTour: () => void;
  scrollProgressRef: React.MutableRefObject<number>;
  cameraWarpRef: React.MutableRefObject<CameraWarpState>;
  heroDragRef: React.MutableRefObject<HeroDragState>;
  freeLookRef: React.MutableRefObject<FreeLookState>;
  activeProcessStage: number;
  setActiveProcessStage: React.Dispatch<React.SetStateAction<number>>;
  focusedExpertiseIdx: number | null;
  setFocusedExpertiseIdx: React.Dispatch<React.SetStateAction<number | null>>;
  selectedWorkCategory: ProjectCategory;
  setSelectedWorkCategory: React.Dispatch<React.SetStateAction<ProjectCategory>>;
  hoveredWorkCategory: ProjectCategory | null;
  setHoveredWorkCategory: React.Dispatch<React.SetStateAction<ProjectCategory | null>>;
  hovered3DTarget: Hovered3DTargetInfo | null;
  setHovered3DTarget: React.Dispatch<React.SetStateAction<Hovered3DTargetInfo | null>>;
  requestedLogoId: string | null;
  setRequestedLogoId: React.Dispatch<React.SetStateAction<string | null>>;
  requestedSocialId: string | null;
  setRequestedSocialId: React.Dispatch<React.SetStateAction<string | null>>;
  requestedVideoId: string | null;
  setRequestedVideoId: React.Dispatch<React.SetStateAction<string | null>>;
  requestedSeoId: string | null;
  setRequestedSeoId: React.Dispatch<React.SetStateAction<string | null>>;
  requestedProjectId: string | null;
  setRequestedProjectId: React.Dispatch<React.SetStateAction<string | null>>;
  activeViewpoint: WorldViewpoint | null;
  focusViewpoint: (viewpointId: WorldViewpointId, origin?: PortalOrigin) => void;
  clearViewpoint: () => void;
  openLogoFrom3D: (logoId: string, origin?: PortalOrigin) => void;
  openSocialFrom3D: (socialId: string, origin?: PortalOrigin) => void;
  openVideoFrom3D: (videoId: string, origin?: PortalOrigin) => void;
  openSeoFrom3D: (seoId: string, origin?: PortalOrigin) => void;
  openProjectFrom3D: (projectId: string, origin?: PortalOrigin) => void;
  transitionState: TransitionVisualState | null;
  prefersReducedMotion: boolean;
  navigateToSection: (
    targetId: SectionId,
    origin?: PortalOrigin,
    options?: { skipHistory?: boolean }
  ) => void;
  navigateToWorkCategory: (category: ProjectCategory, origin?: PortalOrigin) => void;
  cancelNavigation: () => void;
}

const SpatialWorldContext = createContext<SpatialWorldContextValue | null>(null);

export function SpatialWorldProvider({ children }: { children: ReactNode }) {
  const [activeSection, setActiveSection] = useState<SectionId>('home');
  const [zenMode, setZenMode] = useState(false);
  const [tourActive, setTourActive] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  const [introState, setIntroState] = useState<IntroState>(() => {
    if (typeof window === 'undefined') return 'done';
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const rawHash = window.location.hash.replace(/^#/, '');
    const startsElsewhere = Boolean(rawHash && rawHash !== 'home' && SECTION_WAYPOINTS.some((w) => w.id === rawHash));
    return reduced || startsElsewhere ? 'done' : 'playing';
  });
  const [activeProcessStage, setActiveProcessStage] = useState(0);
  const [focusedExpertiseIdx, setFocusedExpertiseIdx] = useState<number | null>(null);
  const [selectedWorkCategory, setSelectedWorkCategory] =
    useState<ProjectCategory>('All Work');
  const [hoveredWorkCategory, setHoveredWorkCategory] =
    useState<ProjectCategory | null>(null);
  const [hovered3DTarget, setHovered3DTarget] =
    useState<Hovered3DTargetInfo | null>(null);
  const [requestedLogoId, setRequestedLogoId] = useState<string | null>(null);
  const [requestedSocialId, setRequestedSocialId] = useState<string | null>(null);
  const [requestedVideoId, setRequestedVideoId] = useState<string | null>(null);
  const [requestedSeoId, setRequestedSeoId] = useState<string | null>(null);
  const [requestedProjectId, setRequestedProjectId] = useState<string | null>(null);
  const [activeViewpoint, setActiveViewpoint] = useState<WorldViewpoint | null>(null);
  const [transitionState, setTransitionState] =
    useState<TransitionVisualState | null>(null);

  const scrollProgressRef = useRef(0);
  const cameraWarpRef = useRef<CameraWarpState>({ pulse: 0, direction: 1, bank: 0 });
  const heroDragRef = useRef<HeroDragState>({
    active: false,
    hovered: false,
    offsetX: 0,
    offsetY: 0,
  });
  const freeLookRef = useRef<FreeLookState>({
    yaw: 0,
    pitch: 0,
    zoom: 0,
    dragging: false,
  });

  const activeSectionRef = useRef<SectionId>('home');
  const activeTweenRef = useRef<gsap.core.Timeline | null>(null);

  useEffect(() => {
    activeSectionRef.current = activeSection;
  }, [activeSection]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncMotion = () => {
      setPrefersReducedMotion(mq.matches);
      if (mq.matches) {
        setIntroState('done');
        setTourActive(false);
      }
    };
    syncMotion();
    mq.addEventListener('change', syncMotion);
    return () => mq.removeEventListener('change', syncMotion);
  }, []);

  const skipIntro = useCallback(() => {
    setIntroState('done');
  }, []);

  const stopTour = useCallback(() => {
    setTourActive(false);
  }, []);

  const toggleTour = useCallback(() => {
    setIntroState('done');
    setTourActive((prev) => !prev);
  }, []);

  const toggleZenMode = useCallback(() => {
    setZenMode((prev) => {
      if (prev) {
        setActiveViewpoint(null);
      }
      return !prev;
    });
  }, []);

  const focusViewpoint = useCallback((viewpointId: WorldViewpointId) => {
    const vp = WORLD_VIEWPOINTS[viewpointId];
    if (!vp) return;
    setIntroState('done');
    setTourActive(false);
    freeLookRef.current.yaw = 0;
    freeLookRef.current.pitch = 0;
    freeLookRef.current.zoom = 0;
    setActiveViewpoint(vp);
    setZenMode(true);
  }, []);

  const clearViewpoint = useCallback(() => {
    setActiveViewpoint(null);
    freeLookRef.current.yaw = 0;
    freeLookRef.current.pitch = 0;
    freeLookRef.current.zoom = 0;
  }, []);

  // Reset freeLook & viewpoint gracefully on Escape when inspecting 3D space
  useEffect(() => {
    if (!zenMode && !activeViewpoint) {
      freeLookRef.current.yaw = 0;
      freeLookRef.current.pitch = 0;
      freeLookRef.current.zoom = 0;
      freeLookRef.current.dragging = false;
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveViewpoint(null);
        setZenMode(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [zenMode, activeViewpoint]);

  useEffect(() => {
    const updateScrollMetrics = () => {
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      scrollProgressRef.current = Math.min(1, Math.max(0, window.scrollY / maxScroll));

      const focalY = window.scrollY + window.innerHeight * 0.36;
      let current: SectionId = 'home';
      for (const wp of SECTION_WAYPOINTS) {
        const el = document.getElementById(wp.id);
        if (!el) continue;
        if (el.offsetTop <= focalY) {
          current = wp.id;
        }
      }
      if (current !== activeSectionRef.current) {
        activeSectionRef.current = current;
        setActiveSection(current);
      }
    };

    updateScrollMetrics();
    window.addEventListener('scroll', updateScrollMetrics, { passive: true });
    window.addEventListener('resize', updateScrollMetrics, { passive: true });

    return () => {
      window.removeEventListener('scroll', updateScrollMetrics);
      window.removeEventListener('resize', updateScrollMetrics);
    };
  }, []);

  const cancelNavigation = useCallback(() => {
    if (activeTweenRef.current) {
      activeTweenRef.current.kill();
      activeTweenRef.current = null;
    }
    gsap.to(cameraWarpRef.current, {
      pulse: 0,
      bank: 0,
      duration: 0.24,
      ease: 'power2.out',
      overwrite: true,
    });
    setTransitionState(null);
  }, []);

  useEffect(() => {
    const onUserInterrupt = () => {
      if (activeTweenRef.current) {
        cancelNavigation();
      }
      setTourActive(false);
    };
    window.addEventListener('wheel', onUserInterrupt, { passive: true });
    window.addEventListener('touchstart', onUserInterrupt, { passive: true });
    return () => {
      window.removeEventListener('wheel', onUserInterrupt);
      window.removeEventListener('touchstart', onUserInterrupt);
    };
  }, [cancelNavigation]);

  const navigateToSection = useCallback(
    (
      targetId: SectionId,
      origin?: PortalOrigin,
      options?: { skipHistory?: boolean }
    ) => {
      const targetEl = document.getElementById(targetId);
      if (!targetEl) return;

      setIntroState('done');
      setTourActive(false);
      setActiveViewpoint(null);

      const targetIndex = SECTION_WAYPOINTS.findIndex((w) => w.id === targetId);
      const currentIndex = SECTION_WAYPOINTS.findIndex(
        (w) => w.id === activeSectionRef.current
      );
      const waypoint = SECTION_WAYPOINTS[targetIndex] ?? SECTION_WAYPOINTS[0];

      const navbarOffset = targetId === 'home' ? 0 : 72;
      const targetScrollY = Math.max(
        0,
        Math.min(
          targetEl.getBoundingClientRect().top + window.scrollY - navbarOffset,
          document.documentElement.scrollHeight - window.innerHeight
        )
      );

      if (!options?.skipHistory && window.location.hash !== `#${targetId}`) {
        try {
          window.history.pushState({ section: targetId }, '', `#${targetId}`);
        } catch {
          // Ignore restricted history updates
        }
      }

      if (prefersReducedMotion) {
        window.scrollTo({ top: targetScrollY, behavior: 'auto' });
        activeSectionRef.current = targetId;
        setActiveSection(targetId);
        return;
      }

      if (activeTweenRef.current) {
        activeTweenRef.current.kill();
        activeTweenRef.current = null;
      }

      const startY = window.scrollY;
      const distance = Math.abs(targetScrollY - startY);
      const direction: 1 | -1 = targetScrollY >= startY ? 1 : -1;
      const duration = Math.min(1.28, Math.max(0.72, distance / 4600 + 0.68));

      const fromId = activeSectionRef.current;
      const isSignificantTravel = distance > 80 && targetIndex !== currentIndex;

      if (isSignificantTravel) {
        setTransitionState({
          active: true,
          from: fromId,
          to: targetId,
          direction,
          label: waypoint.label,
          number: waypoint.number,
        });
      }

      const scrollProxy = { y: startY };
      const tl = gsap.timeline({
        onComplete: () => {
          activeTweenRef.current = null;
          setTransitionState(null);
          activeSectionRef.current = targetId;
          setActiveSection(targetId);
        },
      });

      activeTweenRef.current = tl;

      tl.to(
        scrollProxy,
        {
          y: targetScrollY,
          duration,
          ease: 'power3.inOut',
          onUpdate: () => {
            window.scrollTo({ top: scrollProxy.y, behavior: 'auto' });
          },
        },
        0
      );

      if (isSignificantTravel) {
        const lateralSign = origin ? (origin.x >= 0.5 ? 1 : -1) : direction;
        cameraWarpRef.current.direction = direction;

        tl.to(
          cameraWarpRef.current,
          {
            pulse: 1,
            bank: lateralSign * 0.014,
            duration: duration * 0.45,
            ease: 'power2.in',
          },
          0
        ).to(
          cameraWarpRef.current,
          {
            pulse: 0,
            bank: 0,
            duration: duration * 0.55,
            ease: 'power3.out',
          },
          duration * 0.45
        );
      }
    },
    [prefersReducedMotion]
  );

  const replayIntro = useCallback(() => {
    if (prefersReducedMotion) return;
    setZenMode(false);
    setActiveViewpoint(null);
    setTourActive(false);
    if (activeTweenRef.current) {
      activeTweenRef.current.kill();
      activeTweenRef.current = null;
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
    scrollProgressRef.current = 0;
    freeLookRef.current.yaw = 0;
    freeLookRef.current.pitch = 0;
    freeLookRef.current.zoom = 0;
    activeSectionRef.current = 'home';
    setActiveSection('home');
    setIntroState('playing');
  }, [prefersReducedMotion]);

  const navigateToWorkCategory = useCallback(
    (category: ProjectCategory, origin?: PortalOrigin) => {
      setZenMode(false);
      setTourActive(false);
      setIntroState('done');
      setSelectedWorkCategory(category);
      setHoveredWorkCategory(category === 'All Work' ? null : category);
      navigateToSection('work', origin);
    },
    [navigateToSection]
  );

  const openLogoFrom3D = useCallback(
    (logoId: string, origin?: PortalOrigin) => {
      setZenMode(false);
      setActiveViewpoint(null);
      setSelectedWorkCategory('Logo & Branding');
      setRequestedLogoId(logoId);
      if (activeSectionRef.current !== 'work') {
        navigateToSection('work', origin);
      }
    },
    [navigateToSection]
  );

  const openSocialFrom3D = useCallback(
    (socialId: string, origin?: PortalOrigin) => {
      setZenMode(false);
      setActiveViewpoint(null);
      setSelectedWorkCategory('Social Media Design');
      setRequestedSocialId(socialId);
      if (activeSectionRef.current !== 'work') {
        navigateToSection('work', origin);
      }
    },
    [navigateToSection]
  );

  const openVideoFrom3D = useCallback(
    (videoId: string, origin?: PortalOrigin) => {
      setZenMode(false);
      setActiveViewpoint(null);
      setSelectedWorkCategory('Video Editing');
      setRequestedVideoId(videoId);
      if (activeSectionRef.current !== 'work') {
        navigateToSection('work', origin);
      }
    },
    [navigateToSection]
  );

  const openSeoFrom3D = useCallback(
    (seoId: string, origin?: PortalOrigin) => {
      setZenMode(false);
      setActiveViewpoint(null);
      setSelectedWorkCategory('SEO & Research');
      setRequestedSeoId(seoId);
      if (activeSectionRef.current !== 'work') {
        navigateToSection('work', origin);
      }
    },
    [navigateToSection]
  );

  const openProjectFrom3D = useCallback(
    (projectId: string, origin?: PortalOrigin) => {
      setZenMode(false);
      setActiveViewpoint(null);
      setSelectedWorkCategory('AI Creative Work');
      setRequestedProjectId(projectId);
      if (activeSectionRef.current !== 'work') {
        navigateToSection('work', origin);
      }
    },
    [navigateToSection]
  );

  useEffect(() => {
    const onHashAnchorClick = (e: MouseEvent) => {
      if (e.defaultPrevented) return;
      const target = (e.target as HTMLElement | null)?.closest<HTMLAnchorElement>(
        'a[href^="#"]'
      );
      if (!target) return;
      const hash = target.getAttribute('href')?.slice(1) as SectionId | undefined;
      if (!hash) return;
      if (SECTION_WAYPOINTS.some((w) => w.id === hash)) {
        e.preventDefault();
        navigateToSection(hash, getPortalOriginFromEl(target));
      }
    };
    document.addEventListener('click', onHashAnchorClick);
    return () => document.removeEventListener('click', onHashAnchorClick);
  }, [navigateToSection]);

  useEffect(() => {
    const initialRaw = window.location.hash.replace(/^#/, '') as SectionId;
    const initialSection: SectionId = SECTION_WAYPOINTS.some((w) => w.id === initialRaw)
      ? initialRaw
      : 'home';
    try {
      if (!window.history.state?.section) {
        window.history.replaceState(
          { section: initialSection },
          '',
          initialSection === 'home' && !window.location.hash
            ? window.location.pathname
            : `#${initialSection}`
        );
      }
    } catch {
      // Ignore restricted history updates
    }
    if (initialSection !== 'home') {
      const timer = window.setTimeout(() => {
        navigateToSection(initialSection, undefined, { skipHistory: true });
      }, 60);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [navigateToSection]);

  useEffect(() => {
    const resolveHashSection = (): SectionId => {
      const raw = window.location.hash.replace(/^#/, '') as SectionId;
      return SECTION_WAYPOINTS.some((w) => w.id === raw) ? raw : 'home';
    };

    const onPopState = (e: PopStateEvent) => {
      const stateSec = (e.state as { section?: SectionId } | null)?.section;
      const targetId =
        stateSec && SECTION_WAYPOINTS.some((w) => w.id === stateSec)
          ? stateSec
          : resolveHashSection();
      navigateToSection(targetId, undefined, { skipHistory: true });
    };

    const onHashChange = () => {
      navigateToSection(resolveHashSection(), undefined, { skipHistory: true });
    };

    window.addEventListener('popstate', onPopState);
    window.addEventListener('hashchange', onHashChange);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('hashchange', onHashChange);
    };
  }, [navigateToSection]);

  const value = useMemo<SpatialWorldContextValue>(
    () => ({
      activeSection,
      zenMode,
      setZenMode,
      toggleZenMode,
      introState,
      skipIntro,
      replayIntro,
      tourActive,
      toggleTour,
      stopTour,
      scrollProgressRef,
      cameraWarpRef,
      heroDragRef,
      freeLookRef,
      activeProcessStage,
      setActiveProcessStage,
      focusedExpertiseIdx,
      setFocusedExpertiseIdx,
      selectedWorkCategory,
      setSelectedWorkCategory,
      hoveredWorkCategory,
      setHoveredWorkCategory,
      hovered3DTarget,
      setHovered3DTarget,
      requestedLogoId,
      setRequestedLogoId,
      requestedSocialId,
      setRequestedSocialId,
      requestedVideoId,
      setRequestedVideoId,
      requestedSeoId,
      setRequestedSeoId,
      requestedProjectId,
      setRequestedProjectId,
      activeViewpoint,
      focusViewpoint,
      clearViewpoint,
      openLogoFrom3D,
      openSocialFrom3D,
      openVideoFrom3D,
      openSeoFrom3D,
      openProjectFrom3D,
      transitionState,
      prefersReducedMotion,
      navigateToSection,
      navigateToWorkCategory,
      cancelNavigation,
    }),
    [
      activeSection,
      zenMode,
      toggleZenMode,
      introState,
      skipIntro,
      replayIntro,
      tourActive,
      toggleTour,
      stopTour,
      activeProcessStage,
      focusedExpertiseIdx,
      selectedWorkCategory,
      hoveredWorkCategory,
      hovered3DTarget,
      requestedLogoId,
      requestedSocialId,
      requestedVideoId,
      requestedSeoId,
      requestedProjectId,
      activeViewpoint,
      focusViewpoint,
      clearViewpoint,
      openLogoFrom3D,
      openSocialFrom3D,
      openVideoFrom3D,
      openSeoFrom3D,
      openProjectFrom3D,
      transitionState,
      prefersReducedMotion,
      navigateToSection,
      navigateToWorkCategory,
      cancelNavigation,
    ]
  );

  return (
    <SpatialWorldContext.Provider value={value}>
      {children}
    </SpatialWorldContext.Provider>
  );
}

export function useSpatialWorld(): SpatialWorldContextValue {
  const ctx = useContext(SpatialWorldContext);
  if (!ctx) {
    throw new Error('useSpatialWorld must be used inside SpatialWorldProvider');
  }
  return ctx;
}
