import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Compass,
  Eye,
  EyeOff,
  Film,
  Home,
  Mountain,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { SECTION_WAYPOINTS, useSpatialWorld } from '../context/SpatialWorldContext';
import { WORLD_DESTINATIONS, WorldViewpointId } from '../three/worldDestinations';
import { getPortalOriginFromEl } from '../utils/portalOrigin';
import { createNatureAudioEngine, NatureAudioEngine } from '../utils/natureAudio';

const VIEWPOINT_PRESETS: { id: WorldViewpointId; label: string }[] = [
  { id: 'west-ridge', label: 'West Peak' },
  { id: 'east-glacier', label: 'East Glacier' },
  { id: 'north-summit', label: 'North Summit' },
  { id: 'waterfall-gorge', label: 'Waterfall' },
  { id: 'tarn-sanctuary', label: 'Tarn Lake' },
  { id: 'stag-clearing', label: 'Wildlife Clearing' },
  { id: 'observatory-gyro', label: 'Observatory' },
];

export default function SpatialWorldDock() {
  const {
    activeSection,
    zenMode,
    toggleZenMode,
    activeViewpoint,
    focusViewpoint,
    clearViewpoint,
    introState,
    replayIntro,
    tourActive,
    toggleTour,
    freeLookRef,
    navigateToSection,
    prefersReducedMotion,
  } = useSpatialWorld();
  const [collapsed, setCollapsed] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const audioRef = useRef<NatureAudioEngine | null>(null);

  useEffect(() => {
    return () => {
      audioRef.current?.dispose();
      audioRef.current = null;
    };
  }, []);

  if (introState === 'playing') return null;

  const handleToggleSound = async () => {
    if (!audioRef.current) {
      audioRef.current = createNatureAudioEngine();
    }
    const nextState = await audioRef.current.toggle();
    setSoundOn(nextState);
  };

  const currentIdx = Math.max(
    0,
    SECTION_WAYPOINTS.findIndex((w) => w.id === activeSection)
  );
  const currentWp = SECTION_WAYPOINTS[currentIdx] ?? SECTION_WAYPOINTS[0];
  const currentDest =
    WORLD_DESTINATIONS.find((d) => d.id === currentWp.id) ?? WORLD_DESTINATIONS[0];

  const stepSection = (delta: -1 | 1, el: HTMLElement) => {
    const nextIdx =
      (currentIdx + delta + SECTION_WAYPOINTS.length) % SECTION_WAYPOINTS.length;
    navigateToSection(SECTION_WAYPOINTS[nextIdx].id, getPortalOriginFromEl(el));
  };

  const adjustCameraZoom = (delta: number) => {
    freeLookRef.current.zoom = Math.max(
      -4.5,
      Math.min(4.5, freeLookRef.current.zoom + delta)
    );
  };

  const resetCameraLook = () => {
    freeLookRef.current.yaw = 0;
    freeLookRef.current.pitch = 0;
    freeLookRef.current.zoom = 0;
  };

  const handleReturnToTrail = () => {
    clearViewpoint();
    if (zenMode) {
      toggleZenMode();
    }
  };

  const handleReturnHome = (el: HTMLElement) => {
    clearViewpoint();
    resetCameraLook();
    navigateToSection('home', getPortalOriginFromEl(el));
  };

  return (
    <div
      data-interactive-surface="true"
      className={`pointer-events-none fixed bottom-3 z-40 flex flex-col gap-2 ${
        zenMode
          ? 'inset-x-0 items-center px-3 sm:bottom-5'
          : 'left-3 right-[68px] items-start sm:inset-x-0 sm:bottom-5 sm:items-center sm:px-44'
      }`}
    >
      {!collapsed && zenMode && (
        <div className="ice-hardware-panel pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-xl px-2.5 py-1.5">
          <span className="inline-flex items-center gap-1.5 px-1.5 text-[10px] font-semibold tracking-[0.12em] text-[#8EB8CC] uppercase">
            <Mountain className="h-3 w-3" />
            <span>Lookouts</span>
          </span>
          {VIEWPOINT_PRESETS.map((preset) => {
            const isSelected = activeViewpoint?.id === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => focusViewpoint(preset.id)}
                className={`min-h-[28px] rounded-lg border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                  isSelected
                    ? 'border-[#EEF3F7]/70 bg-[#8EB8CC] text-[#0E1620]'
                    : 'border-[#A8C2D1]/30 bg-[#131D29] text-[#CBD8E2] hover:border-[#8EB8CC] hover:text-[#EEF3F7]'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
          {activeViewpoint && (
            <button
              type="button"
              onClick={clearViewpoint}
              className="inline-flex min-h-[28px] items-center gap-1 rounded-lg border border-[#A8C2D1]/40 bg-[#182433] px-2.5 py-0.5 text-[11px] font-semibold text-[#8EB8CC] transition-colors hover:border-[#8EB8CC] hover:text-[#EEF3F7]"
            >
              <ArrowLeft className="h-3 w-3" />
              <span>Trail Path</span>
            </button>
          )}
        </div>
      )}

      {collapsed ? (
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          aria-label="Expand 3D world controls"
          className="ice-hardware-panel pointer-events-auto inline-flex min-h-[38px] items-center gap-2 rounded-xl px-3.5 py-1.5 text-[11px] font-semibold text-[#EEF3F7] transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0"
        >
          <ChevronUp className="h-3.5 w-3.5 text-[#8EB8CC]" />
          <span className="font-mono text-[#8EB8CC] tabular-nums">
            {activeViewpoint ? 'VIEW' : currentWp.number}
          </span>
          <span className="truncate max-w-[140px] sm:max-w-none">
            {activeViewpoint ? activeViewpoint.title : currentDest.title}
          </span>
        </button>
      ) : (
        <div className="ice-hardware-panel pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-2xl px-2 py-1.5 sm:flex-nowrap sm:gap-2 sm:px-3 sm:py-2">
          {/* Return to Main View */}
          <button
            type="button"
            onClick={(e) => handleReturnHome(e.currentTarget)}
            aria-label="Return to main valley entrance view"
            title="Return to Main View (Home)"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#A8C2D1]/30 bg-[#131D29] text-[#CBD8E2] transition-colors hover:border-[#8EB8CC] hover:text-[#EEF3F7] active:scale-95"
          >
            <Home className="h-3.5 w-3.5" />
          </button>

          {/* Chamber Steppers */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={(e) => stepSection(-1, e.currentTarget)}
              aria-label="Previous 3D destination"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#A8C2D1]/30 bg-[#131D29] text-[#CBD8E2] transition-colors hover:border-[#8EB8CC] hover:text-[#EEF3F7] active:scale-95"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div className="min-w-[104px] max-w-[136px] px-1.5 text-center sm:min-w-[168px] sm:max-w-[200px]">
              <p className="truncate font-mono text-[9px] font-semibold tracking-[0.12em] text-[#8EB8CC] uppercase tabular-nums">
                {activeViewpoint
                  ? activeViewpoint.subtitle
                  : `${currentWp.number} · ${Math.round(currentDest.camPos[2])}m`}
              </p>
              <p className="truncate font-display text-[11px] font-bold text-[#EEF3F7] sm:text-xs">
                {activeViewpoint ? activeViewpoint.title : currentDest.title}
              </p>
            </div>

            <button
              type="button"
              onClick={(e) => stepSection(1, e.currentTarget)}
              aria-label="Next 3D destination"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#A8C2D1]/30 bg-[#131D29] text-[#CBD8E2] transition-colors hover:border-[#8EB8CC] hover:text-[#EEF3F7] active:scale-95"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <span className="hidden h-5 w-px shrink-0 bg-[#A8C2D1]/22 sm:inline-block" aria-hidden="true" />

          {/* Return to Trail (when inspecting a clicked mountain or landmark viewpoint) */}
          {activeViewpoint && (
            <button
              type="button"
              onClick={handleReturnToTrail}
              className="inline-flex min-h-[32px] shrink-0 items-center gap-1 rounded-lg border border-[#8EB8CC]/70 bg-[#182433] px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap text-[#EEF3F7] transition-colors hover:border-[#EEF3F7] hover:bg-[#1F2D3E]"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#8EB8CC]" />
              <span>Trail</span>
            </button>
          )}

          {/* Guided Cinematic Tour */}
          {!prefersReducedMotion && (
            <button
              type="button"
              aria-pressed={tourActive}
              onClick={toggleTour}
              title={tourActive ? 'Pause guided valley tour' : 'Start guided valley tour'}
              className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-semibold whitespace-nowrap transition-colors active:scale-[0.98] ${
                tourActive
                  ? 'border-[#8EB8CC] bg-[#8EB8CC] text-[#0E1620]'
                  : 'border-[#A8C2D1]/35 bg-[#131D29] text-[#CBD8E2] hover:border-[#8EB8CC] hover:text-[#EEF3F7]'
              }`}
            >
              {tourActive ? (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">Pause</span>
                </>
              ) : (
                <>
                  <Compass className="h-3.5 w-3.5 text-[#8EB8CC]" />
                  <span className="hidden md:inline">Tour</span>
                </>
              )}
            </button>
          )}

          {/* Inspect 3D World (Zen Free-Look Mode) */}
          <button
            type="button"
            aria-pressed={zenMode}
            onClick={toggleZenMode}
            className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-bold whitespace-nowrap transition-colors active:scale-[0.98] ${
              zenMode
                ? 'ice-hardware-btn border-[#EEF3F7]/70 bg-[#8EB8CC] text-[#0E1620]'
                : 'border-[#8EB8CC]/45 bg-[#182433] text-[#8EB8CC] hover:border-[#8EB8CC] hover:bg-[#1F2D3E] hover:text-[#EEF3F7]'
            }`}
          >
            {zenMode ? (
              <>
                <EyeOff className="h-3.5 w-3.5" />
                <span>Show UI</span>
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Explore 3D</span>
              </>
            )}
          </button>

          {zenMode && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => adjustCameraZoom(-1.0)}
                aria-label="Zoom out in 3D view"
                title="Step camera back"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#A8C2D1]/35 bg-[#131D29] text-[#CBD8E2] transition-colors hover:border-[#8EB8CC] hover:text-[#EEF3F7] active:scale-95"
              >
                <ZoomOut className="h-3.5 w-3.5 text-[#A8C2D1]" />
              </button>
              <button
                type="button"
                onClick={() => adjustCameraZoom(1.0)}
                aria-label="Zoom in in 3D view"
                title="Move camera closer"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#A8C2D1]/35 bg-[#131D29] text-[#CBD8E2] transition-colors hover:border-[#8EB8CC] hover:text-[#EEF3F7] active:scale-95"
              >
                <ZoomIn className="h-3.5 w-3.5 text-[#A8C2D1]" />
              </button>
              <button
                type="button"
                onClick={resetCameraLook}
                aria-label="Recenter camera view"
                title="Drag sky or use WASD / Arrows to explore · R recenters · Esc exits"
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#A8C2D1]/35 bg-[#131D29] px-2 text-[11px] font-medium text-[#CBD8E2] transition-colors hover:border-[#8EB8CC] hover:text-[#EEF3F7]"
              >
                <RotateCcw className="h-3 w-3 text-[#8EB8CC]" />
                <span className="hidden lg:inline">Recenter</span>
              </button>
              {!prefersReducedMotion && (
                <button
                  type="button"
                  onClick={replayIntro}
                  aria-label="Replay aerial mountain intro"
                  title="Replay Aerial Mountain Intro"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#A8C2D1]/35 bg-[#131D29] text-[#A8C2D1] transition-colors hover:border-[#8EB8CC] hover:text-[#EEF3F7]"
                >
                  <Film className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={handleToggleSound}
            aria-pressed={soundOn}
            aria-label={soundOn ? 'Mute ambient mountain sound' : 'Play ambient mountain sound'}
            title={soundOn ? 'Mute wind, river & birds' : 'Listen to mountain wind, river & birds'}
            className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors ${
              soundOn
                ? 'border-[#8EB8CC]/75 bg-[#1D2D3E] text-[#8EB8CC]'
                : 'border-[#A8C2D1]/25 bg-[#131D29]/90 text-[#A8C2D1] hover:border-[#8EB8CC] hover:text-[#EEF3F7]'
            }`}
          >
            {soundOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => setCollapsed(true)}
            aria-label="Minimize 3D dock"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#A8C2D1]/25 bg-[#131D29]/90 text-[#A8C2D1] transition-colors hover:border-[#8EB8CC] hover:text-[#EEF3F7]"
          >
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}


