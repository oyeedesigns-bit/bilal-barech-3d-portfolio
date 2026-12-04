import { ReactNode, useEffect, useRef, useState } from 'react';

interface SpatialCard3DProps {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
  glowRadius?: number;
}

export default function SpatialCard3D({
  children,
  className = '',
  maxTilt = 4.5,
  glowRadius = 320,
}: SpatialCard3DProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const sheenRef = useRef<HTMLDivElement | null>(null);
  const [interactive, setInteractive] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mqPointer = window.matchMedia('(pointer: fine) and (hover: hover)');
    const mqMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setInteractive(mqPointer.matches && !mqMotion.matches);
    sync();
    mqPointer.addEventListener('change', sync);
    mqMotion.addEventListener('change', sync);
    return () => {
      mqPointer.removeEventListener('change', sync);
      mqMotion.removeEventListener('change', sync);
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive) return;
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;

    const rotY = (nx - 0.5) * 2 * maxTilt;
    const rotX = -(ny - 0.5) * 2 * maxTilt;

    el.style.transform = `perspective(1100px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translate3d(0, -2px, 0)`;

    if (sheenRef.current) {
      const px = (nx * 100).toFixed(1);
      const py = (ny * 100).toFixed(1);
      sheenRef.current.style.opacity = '1';
      sheenRef.current.style.background = `radial-gradient(${glowRadius}px circle at ${px}% ${py}%, rgba(238,243,247,0.07), rgba(168,194,209,0.04) 45%, transparent 78%)`;
    }
  };

  const handlePointerLeave = () => {
    const el = cardRef.current;
    if (el) {
      el.style.transform = '';
    }
    if (sheenRef.current) {
      sheenRef.current.style.opacity = '0';
    }
  };

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`relative transition-transform duration-200 ease-out will-change-transform ${className}`}
    >
      <div
        ref={sheenRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 rounded-[inherit] opacity-0 transition-opacity duration-200"
      />
      {children}
    </div>
  );
}
