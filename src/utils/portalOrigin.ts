import type { PortalOrigin } from '../context/SpatialWorldContext';

export function getPortalOriginFromEl(el: HTMLElement | null | undefined): PortalOrigin | undefined {
  if (!el || typeof window === 'undefined') return undefined;
  const rect = el.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return undefined;
  const cx = (rect.left + rect.width * 0.5) / Math.max(1, window.innerWidth);
  const cy = 1 - (rect.top + rect.height * 0.5) / Math.max(1, window.innerHeight);
  return {
    x: Math.min(0.88, Math.max(0.12, cx)),
    y: Math.min(0.85, Math.max(0.15, cy)),
  };
}
