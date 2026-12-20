import { useEffect, useRef } from "react";
import { useIsMobile, usePrefersReducedMotion } from "@/hooks/useMediaPreferences";

interface SnowParticlesProps {
  className?: string;
}

/**
 * Lightweight 2D canvas falling pixel-snow layer.
 * Automatically pauses off-screen, reduces density on mobile, and disables
 * when `prefers-reduced-motion` is enabled.
 */
export function SnowParticles({ className }: SnowParticlesProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isMobile = useIsMobile(768);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    if (reduced) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const count = isMobile ? 22 : 52;
    let width = (canvas.width = canvas.offsetWidth || window.innerWidth);
    let height = (canvas.height = canvas.offsetHeight || window.innerHeight);

    const flakes = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: 2 + Math.floor(Math.random() * 3),
      speed: 0.35 + Math.random() * 0.75,
      drift: (Math.random() - 0.5) * 0.25,
      alpha: 0.25 + Math.random() * 0.5,
    }));

    let inView = true;
    const observer =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(([entry]) => {
            inView = entry.isIntersecting;
          })
        : null;
    observer?.observe(canvas);

    const onResize = () => {
      width = canvas.width = canvas.offsetWidth || window.innerWidth;
      height = canvas.height = canvas.offsetHeight || window.innerHeight;
    };
    window.addEventListener("resize", onResize);

    let rafId = 0;
    const draw = () => {
      if (inView) {
        ctx.clearRect(0, 0, width, height);
        for (const f of flakes) {
          f.y += f.speed;
          f.x += f.drift;
          if (f.y > height) {
            f.y = -f.size;
            f.x = Math.random() * width;
          }
          if (f.x < 0) f.x = width;
          if (f.x > width) f.x = 0;
          ctx.fillStyle = `rgba(224, 242, 254, ${f.alpha})`;
          ctx.fillRect(Math.round(f.x), Math.round(f.y), f.size, f.size);
        }
      }
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      observer?.disconnect();
    };
  }, [isMobile, reduced]);

  if (reduced) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className ?? ""}`}
    />
  );
}
