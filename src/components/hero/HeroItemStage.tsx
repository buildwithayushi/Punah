import { useEffect, useState } from "react";
import {
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { useIsMobile, usePrefersReducedMotion } from "@/hooks/useMediaPreferences";

interface HeroItemStageProps {
  sectionRef: React.RefObject<HTMLElement>;
}

interface CampusHeroItem {
  id: string;
  label: string;
  src: string;
  fileName: string;
  /** Desktop container position & size */
  desktopClass: string;
  /** Mobile (<768px) position & size — only items with showOnMobile render on mobile */
  mobileClass?: string;
  showOnMobile?: boolean;
  /** Layer z-index */
  zIndex: number;
  /** Base tilt angle in degrees */
  baseRotate: number;
  /** Depth multiplier for mouse parallax (higher = closer to viewer = moves more) */
  depth: number;
  /** Idle vertical float amplitude (px) & duration (s) & subtle rotation swing */
  floatY: number;
  floatDuration: number;
  floatRotate: number;
  /** Staggered drop-in delay on load (s) */
  dropDelay: number;
  /** Outward spread vector [dx, dy] when scrolling */
  spread: [number, number];
  /** Eagerly load centerpiece */
  priority?: boolean;
}

const ITEMS: CampusHeroItem[] = [
  // Far / midground items (desktop only)
  {
    id: "lab-coat",
    label: "Lab coat",
    src: "/hero/lab-coat.png",
    fileName: "lab-coat.png",
    desktopClass: "right-[6%] top-[4%] w-[18%] max-w-[132px]",
    zIndex: 8,
    baseRotate: 8,
    depth: 0.52,
    floatY: 7,
    floatDuration: 6.4,
    floatRotate: 2.2,
    dropDelay: 0.24,
    spread: [54, -46],
  },
  {
    id: "drafter",
    label: "Engineering drafter",
    src: "/hero/drafter.png",
    fileName: "drafter.png",
    desktopClass: "right-[1%] top-[34%] w-[19%] max-w-[138px]",
    zIndex: 10,
    baseRotate: -10,
    depth: 0.7,
    floatY: 8,
    floatDuration: 5.8,
    floatRotate: 2.8,
    dropDelay: 0.36,
    spread: [78, -8],
  },
  {
    id: "kettle",
    label: "Electric kettle",
    src: "/hero/kettle.png",
    fileName: "kettle.png",
    desktopClass: "left-[0%] top-[44%] w-[16.5%] max-w-[120px]",
    zIndex: 12,
    baseRotate: -5,
    depth: 0.82,
    floatY: 7,
    floatDuration: 6.1,
    floatRotate: 2.0,
    dropDelay: 0.44,
    spread: [-74, -6],
  },

  // 4 core campus items (desktop + mobile)
  {
    id: "lamp",
    label: "Table lamp",
    src: "/hero/lamp.png",
    fileName: "lamp.png",
    desktopClass: "left-[9%] top-[5%] w-[21%] max-w-[152px]",
    mobileClass: "left-[2%] top-[2%] w-[26%] max-w-[96px]",
    showOnMobile: true,
    zIndex: 14,
    baseRotate: -6,
    depth: 0.65,
    floatY: 9,
    floatDuration: 5.4,
    floatRotate: 2.5,
    dropDelay: 0.16,
    spread: [-64, -52],
  },
  {
    id: "bicycle",
    label: "Campus bicycle",
    src: "/hero/bicycle.png",
    fileName: "bicycle.png",
    desktopClass: "left-[16%] bottom-[13%] w-[68%] max-w-[490px]",
    mobileClass: "left-[12%] bottom-[13%] w-[76%] max-w-[290px]",
    showOnMobile: true,
    zIndex: 20,
    baseRotate: -2,
    depth: 1.0,
    floatY: 10,
    floatDuration: 4.8,
    floatRotate: 1.2,
    dropDelay: 0.04,
    spread: [0, 0],
    priority: true,
  },
  {
    id: "books",
    label: "Stack of books",
    src: "/hero/books.png",
    fileName: "books.png",
    desktopClass: "left-[4%] bottom-[6%] w-[27%] max-w-[196px]",
    mobileClass: "left-[0%] bottom-[3%] w-[32%] max-w-[116px]",
    showOnMobile: true,
    zIndex: 28,
    baseRotate: 5,
    depth: 1.32,
    floatY: 11,
    floatDuration: 5.1,
    floatRotate: 2.4,
    dropDelay: 0.28,
    spread: [-68, 42],
  },
  {
    id: "calculator",
    label: "Scientific calculator",
    src: "/hero/calculator.png",
    fileName: "calculator.png",
    desktopClass: "right-[8%] bottom-[5%] w-[18%] max-w-[130px]",
    mobileClass: "right-[1%] bottom-[2%] w-[23%] max-w-[84px]",
    showOnMobile: true,
    zIndex: 30,
    baseRotate: 9,
    depth: 1.5,
    floatY: 12,
    floatDuration: 4.5,
    floatRotate: 3.1,
    dropDelay: 0.34,
    spread: [66, 44],
  },
];

function PlaceholderBadge({
  label,
  fileName,
}: {
  label: string;
  fileName: string;
}) {
  return (
    <div
      role="img"
      aria-label={`${label} placeholder — add /public/hero/${fileName}`}
      className="sd-launch-body flex aspect-square w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#17245C]/25 bg-[#FFFFFF]/72 px-2 py-2 text-center shadow-[0_14px_28px_-14px_rgba(23,36,92,0.22)] backdrop-blur-md"
    >
      <span className="inline-block h-2 w-2 rounded-full bg-[#FF5A4E] mb-1.5" aria-hidden="true" />
      <span className="text-[10px] sm:text-[11px] font-bold leading-tight text-[#17245C]">
        {label}
      </span>
      <span className="mt-1 rounded bg-[#17245C]/[0.07] px-1.5 py-0.5 text-[8px] sm:text-[9px] font-medium text-[#17245C]/65 break-all leading-tight">
        /hero/{fileName}
      </span>
    </div>
  );
}

function HeroFloatingItem({
  item,
  isMobile,
  reduced,
  mouseX,
  mouseY,
  scrollYProgress,
}: {
  item: CampusHeroItem;
  isMobile: boolean;
  reduced: boolean;
  mouseX: MotionValue<number>;
  mouseY: MotionValue<number>;
  scrollYProgress: MotionValue<number>;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const isCycle = item.id === "bicycle";

  // Mouse parallax scaled by depth (disabled on mobile & reduced motion)
  const px = useTransform(mouseX, [-0.5, 0.5], [-26 * item.depth, 26 * item.depth]);
  const py = useTransform(mouseY, [-0.5, 0.5], [-20 * item.depth, 20 * item.depth]);
  const tiltY = useTransform(mouseX, [-0.5, 0.5], [-6 * Math.min(item.depth, 1.2), 6 * Math.min(item.depth, 1.2)]);
  const tiltX = useTransform(mouseY, [-0.5, 0.5], [5 * Math.min(item.depth, 1.2), -5 * Math.min(item.depth, 1.2)]);

  // Scroll choreography: bicycle rotates & scales slightly; others spread outward
  const spreadX = useTransform(scrollYProgress, [0, 1], [0, item.spread[0]]);
  const spreadY = useTransform(scrollYProgress, [0, 1], [0, item.spread[1]]);
  const cycleScrollRotate = useTransform(scrollYProgress, [0, 1], [0, -7]);
  const cycleScrollScale = useTransform(scrollYProgress, [0, 1], [1, 1.07]);

  const positionClass = isMobile ? item.mobileClass ?? "" : item.desktopClass;
  const disableParallax = isMobile || reduced;

  return (
    <motion.div
      style={{
        zIndex: item.zIndex,
        x: reduced ? 0 : isCycle ? (disableParallax ? 0 : px) : spreadX,
        y: reduced ? 0 : isCycle ? (disableParallax ? 0 : py) : spreadY,
        rotate: reduced ? 0 : isCycle ? cycleScrollRotate : 0,
        scale: reduced ? 1 : isCycle ? cycleScrollScale : 1,
      }}
      className={`pointer-events-none absolute ${positionClass} will-change-transform`}
    >
      {/* Secondary mouse parallax wrapper for non-cycle items */}
      <motion.div
        style={
          disableParallax || isCycle
            ? undefined
            : { x: px, y: py, rotateX: tiltX, rotateY: tiltY }
        }
        className="relative w-full will-change-transform"
      >
        {/* Soft oval contact shadow that shrinks and fades as item rises */}
        <motion.div
          aria-hidden="true"
          animate={
            reduced
              ? { scaleX: 1, opacity: 0.24 }
              : {
                  scaleX: [0.88, 1.06, 0.88],
                  opacity: [0.16, 0.3, 0.16],
                }
          }
          transition={{
            duration: item.floatDuration,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className={`absolute left-[10%] right-[10%] rounded-full bg-[#17245C] blur-[14px] will-change-transform ${
            isCycle ? "-bottom-[2%] h-6 sm:h-7" : "-bottom-[8%] h-4 sm:h-5"
          }`}
        />

        {/* Load drop-in with soft spring bounce */}
        <motion.div
          initial={
            reduced
              ? false
              : { y: -96, opacity: 0, scale: 0.9, rotate: item.baseRotate - 10 }
          }
          animate={{ y: 0, opacity: 1, scale: 1, rotate: item.baseRotate }}
          transition={{
            type: "spring",
            stiffness: 190,
            damping: 16,
            mass: 0.9,
            delay: reduced ? 0 : item.dropDelay,
          }}
          className="relative w-full will-change-transform"
        >
          {/* Independent idle float & subtle rotation */}
          <motion.div
            animate={
              reduced
                ? undefined
                : {
                    y: [-item.floatY, item.floatY * 0.65, -item.floatY],
                    rotate: [-item.floatRotate, item.floatRotate, -item.floatRotate],
                  }
            }
            transition={{
              duration: item.floatDuration,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            className="relative w-full will-change-transform"
          >
            {imgFailed ? (
              <PlaceholderBadge label={item.label} fileName={item.fileName} />
            ) : (
              <img
                src={item.src}
                alt={item.label}
                loading={item.priority ? "eager" : "lazy"}
                decoding={item.priority ? "sync" : "async"}
                fetchPriority={item.priority ? "high" : "auto"}
                onError={() => setImgFailed(true)}
                className={`w-full h-auto select-none object-contain ${
                  isCycle
                    ? "drop-shadow-[0_24px_34px_rgba(23,36,92,0.22)]"
                    : "drop-shadow-[0_16px_24px_rgba(23,36,92,0.18)]"
                }`}
              />
            )}
          </motion.div>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

/**
 * Right-side 3D campus cluster:
 * - Desktop: 7 items (bicycle centerpiece + calculator, lab coat, engineering drafter,
 *   books, table lamp, electric kettle) with varied depth, drop-in bounce, independent
 *   float + synced shadow, mouse 3D parallax, and scroll spread.
 * - Mobile (<768px): compact cluster with ONLY 4 items (bicycle, calculator, books, lamp)
 *   and zero mouse parallax.
 * - Animates only transform and opacity; respects prefers-reduced-motion.
 */
export function HeroItemStage({ sectionRef }: HeroItemStageProps) {
  const reduced = usePrefersReducedMotion();
  const isMobile = useIsMobile(768);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Desktop-only smoothed mouse coordinates
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const mouseX = useSpring(rawX, { stiffness: 90, damping: 20, mass: 0.7 });
  const mouseY = useSpring(rawY, { stiffness: 90, damping: 20, mass: 0.7 });

  useEffect(() => {
    if (reduced || isMobile || !mounted) return;
    const onMove = (e: MouseEvent) => {
      rawX.set(e.clientX / window.innerWidth - 0.5);
      rawY.set(e.clientY / window.innerHeight - 0.5);
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, [reduced, isMobile, mounted, rawX, rawY]);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });

  const visibleItems = isMobile
    ? ITEMS.filter((item) => item.showOnMobile)
    : ITEMS;

  return (
    <div
      style={{ perspective: "1200px" }}
      className="relative mx-auto w-full max-w-[380px] aspect-[10/8.6] sm:max-w-[520px] sm:aspect-[10/8.2] lg:aspect-auto lg:h-[580px] lg:max-w-none select-none overflow-visible"
    >
      {visibleItems.map((item) => (
        <HeroFloatingItem
          key={item.id}
          item={item}
          isMobile={isMobile}
          reduced={reduced}
          mouseX={mouseX}
          mouseY={mouseY}
          scrollYProgress={scrollYProgress}
        />
      ))}
    </div>
  );
}
