import { SECTION_WAYPOINTS, useSpatialWorld } from '../context/SpatialWorldContext';
import { getPortalOriginFromEl } from '../utils/portalOrigin';

export default function SpatialCompassHUD() {
  const { activeSection, navigateToSection } = useSpatialWorld();

  return (
    <aside
      aria-label="3D Chapter Waypoints"
      data-interactive-surface="true"
      className="fixed top-1/2 right-4 z-30 hidden -translate-y-1/2 flex-col items-end gap-2 xl:flex"
    >
      <nav aria-label="Section depth waypoints" className="flex flex-col items-end gap-1.5">
        {SECTION_WAYPOINTS.map((wp) => {
          const isActive = activeSection === wp.id;
          return (
            <button
              key={wp.id}
              type="button"
              onClick={(e) => navigateToSection(wp.id, getPortalOriginFromEl(e.currentTarget))}
              aria-current={isActive ? 'location' : undefined}
              aria-label={`Travel to ${wp.number} ${wp.label}`}
              className="group flex min-h-[28px] items-center gap-2.5 py-1 pl-3 text-right transition-colors focus-visible:outline-offset-2"
            >
              <span
                className={`rounded-md border px-2 py-0.5 font-mono text-[10px] tracking-[0.12em] uppercase transition-all duration-200 ${
                  isActive
                    ? 'translate-x-0 border-[#8EB8CC]/55 bg-[#101923]/92 text-[#8EB8CC] opacity-100 shadow-sm'
                    : 'translate-x-1 border-[#A8C2D1]/30 bg-[#101923]/90 text-[#F3F9FF] opacity-0 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100'
                }`}
              >
                {wp.number} · {wp.label}
              </span>
              <span
                aria-hidden="true"
                className={`block h-[3px] rounded-full transition-all duration-200 ${
                  isActive
                    ? 'w-7 bg-[#8EB8CC]'
                    : 'w-2.5 bg-[#A8C2D1]/55 group-hover:w-5 group-hover:bg-[#F3F9FF]'
                }`}
              />
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
