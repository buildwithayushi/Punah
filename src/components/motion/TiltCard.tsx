import { useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/hooks/useMediaPreferences";
import { cn } from "@/lib/utils";

interface TiltCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  glowColor?: string;
  maxTilt?: number;
}

export function TiltCard({
  children,
  className,
  glowColor = "rgba(124, 58, 237, 0.22)",
  maxTilt = 6,
  ...props
}: TiltCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const [style, setStyle] = useState<{
    transform: string;
    glowX: number;
    glowY: number;
    active: boolean;
  }>({
    transform: "perspective(900px) rotateX(0deg) rotateY(0deg)",
    glowX: 50,
    glowY: 50,
    active: false,
  });

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reduced || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rotateY = (px - 0.5) * maxTilt * 2;
    const rotateX = (0.5 - py) * maxTilt * 2;

    setStyle({
      transform: `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(1.01,1.01,1.01)`,
      glowX: px * 100,
      glowY: py * 100,
      active: true,
    });
  };

  const onLeave = () => {
    setStyle((prev) => ({
      ...prev,
      transform: "perspective(900px) rotateX(0deg) rotateY(0deg)",
      active: false,
    }));
  };

  return (
    <div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      style={{
        transform: style.transform,
        transition: style.active
          ? "transform 90ms ease-out"
          : "transform 350ms cubic-bezier(0.22, 1, 0.36, 1)",
      }}
      className={cn(
        "relative overflow-hidden rounded-2xl border border-white/10 bg-[#12121A]/80 backdrop-blur-xl will-change-transform",
        className
      )}
      {...props}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: style.active && !reduced ? 1 : 0,
          background: `radial-gradient(380px circle at ${style.glowX}% ${style.glowY}%, ${glowColor}, transparent 68%)`,
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
