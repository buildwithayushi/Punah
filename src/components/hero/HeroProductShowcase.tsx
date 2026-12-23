import { useRef } from "react";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  BadgeCheck,
  Bike,
  BookOpen,
  Calculator,
  Headphones,
  MapPin,
} from "lucide-react";

interface HeroProductShowcaseProps {
  ready: boolean;
  reduced: boolean;
}

interface ShowcaseCard {
  id: string;
  title: string;
  subtitle: string;
  price: string;
  originalPrice: string;
  hostel: string;
  condition: string;
  status: "Available" | "Like New" | "Verified";
  icon: typeof Bike;
  secondaryIcon?: typeof Calculator;
  tag: string;
  zIndex: number;
  positionClass: string;
  rotateBase: number;
  depthOffset: number;
  floatDelay: number;
}

const SHOWCASE_CARDS: ShowcaseCard[] = [
  {
    id: "books",
    title: "Casio fx-991EX + Engg. Maths",
    subtitle: "Sem 1–2 bundle · clean pages",
    price: "₹950",
    originalPrice: "₹1,850",
    hostel: "P.C. Ray",
    condition: "Good",
    status: "Available",
    icon: BookOpen,
    secondaryIcon: Calculator,
    tag: "Bundle",
    zIndex: 10,
    positionClass: "right-0 top-2 sm:right-2 sm:top-0 w-[235px] sm:w-[270px]",
    rotateBase: 3,
    depthOffset: 14,
    floatDelay: 0.9,
  },
  {
    id: "headphones",
    title: "Sony WH-CH720N Headphones",
    subtitle: "ANC · original case included",
    price: "₹4,800",
    originalPrice: "₹9,990",
    hostel: "Rajputana",
    condition: "Like New",
    status: "Like New",
    icon: Headphones,
    tag: "Audio",
    zIndex: 20,
    positionClass: "left-0 bottom-4 sm:left-2 sm:bottom-6 w-[250px] sm:w-[285px]",
    rotateBase: -2.5,
    depthOffset: 24,
    floatDelay: 0.4,
  },
  {
    id: "cycle",
    title: "Hero Sprint 26T Geared Cycle",
    subtitle: "21-speed Shimano · tuned last week",
    price: "₹3,200",
    originalPrice: "₹7,500",
    hostel: "Limbdi",
    condition: "Good",
    status: "Verified",
    icon: Bike,
    tag: "Mobility",
    zIndex: 30,
    positionClass:
      "left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[270px] sm:w-[310px]",
    rotateBase: 0,
    depthOffset: 38,
    floatDelay: 0,
  },
];

/**
 * Sleek studio-lit 2.5D Product Showcase using Framer Motion & CSS perspective.
 * Max 3–4 degree mouse-parallax tilt, gentle vertical float, smooth spring hover lift.
 */
export function HeroProductShowcase({
  ready,
  reduced,
}: HeroProductShowcaseProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);

  const springConfig = { stiffness: 180, damping: 24, mass: 0.8 };
  const rotateY = useSpring(
    useTransform(pointerX, [-0.5, 0.5], [-3.5, 3.5]),
    springConfig
  );
  const rotateX = useSpring(
    useTransform(pointerY, [-0.5, 0.5], [3.5, -3.5]),
    springConfig
  );

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reduced || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    pointerX.set(Math.max(-0.5, Math.min(0.5, x)));
    pointerY.set(Math.max(-0.5, Math.min(0.5, y)));
  };

  const handleMouseLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ perspective: "1200px" }}
      className="relative mx-auto flex h-[380px] w-full max-w-[540px] items-center justify-center sm:h-[460px] lg:h-[500px]"
    >
      {/* Subtle studio top-light radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-6 rounded-full opacity-60"
        style={{
          background:
            "radial-gradient(circle at 50% 42%, rgba(250, 250, 250, 0.065), rgba(16, 185, 129, 0.055) 38%, transparent 70%)",
        }}
      />

      {/* Tilting 2.5D stage */}
      <motion.div
        style={
          reduced
            ? undefined
            : {
                rotateX,
                rotateY,
                transformStyle: "preserve-3d",
              }
        }
        className="relative h-full w-full"
      >
        {SHOWCASE_CARDS.map((card, idx) => {
          const Icon = card.icon;
          const SecondaryIcon = card.secondaryIcon;
          const isCenter = card.id === "cycle";

          return (
            <motion.div
              key={card.id}
              initial={
                reduced
                  ? false
                  : {
                      opacity: 0,
                      y: 26,
                      scale: 0.94,
                      rotate: card.rotateBase,
                    }
              }
              animate={
                ready || reduced
                  ? {
                      opacity: 1,
                      y: 0,
                      scale: 1,
                      rotate: card.rotateBase,
                    }
                  : { opacity: 0, y: 26, scale: 0.94 }
              }
              transition={{
                duration: 0.58,
                delay: reduced ? 0 : 0.14 + idx * 0.09,
                ease: [0.22, 1, 0.36, 1],
              }}
              style={{
                zIndex: card.zIndex,
                transformStyle: "preserve-3d",
              }}
              className={`absolute ${card.positionClass}`}
            >
              {/* Gentle idle vertical float wrapper */}
              <motion.div
                animate={
                  reduced
                    ? undefined
                    : {
                        y: [0, isCenter ? -6 : -4.5, 0],
                      }
                }
                transition={{
                  duration: isCenter ? 5.6 : 6.4,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: card.floatDelay,
                }}
                whileHover={
                  reduced
                    ? undefined
                    : {
                        y: -10,
                        scale: 1.028,
                        zIndex: 40,
                        transition: {
                          type: "spring",
                          stiffness: 340,
                          damping: 22,
                        },
                      }
                }
                className="group relative overflow-hidden rounded-2xl border border-white/[0.1] bg-[#121215]/95 p-3.5 sm:p-4 backdrop-blur-xl shadow-[0_32px_70px_-24px_rgba(0,0,0,0.92),inset_0_1px_0_rgba(255,255,255,0.08)] transition-colors duration-200 hover:border-white/[0.22]"
              >
                {/* Studio product preview plate */}
                <div className="relative flex h-24 sm:h-28 items-center justify-center overflow-hidden rounded-xl border border-white/[0.06] bg-gradient-to-br from-[#1C1C21] via-[#141418] to-[#0B0B0E]">
                  {/* Crisp top-edge studio rim light */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent"
                  />

                  {/* Subtle mint ambient reflection on primary card */}
                  {isCenter && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -bottom-8 h-24 w-44 rounded-full bg-[#10B981]/15 blur-2xl"
                    />
                  )}

                  {/* Top-left category pill */}
                  <span className="absolute left-2.5 top-2.5 rounded-full border border-white/[0.08] bg-[#09090B]/80 px-2 py-0.5 text-[10px] font-medium text-[#A1A1AA]">
                    {card.tag}
                  </span>

                  {/* Top-right verified / live pill */}
                  <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full border border-[#10B981]/30 bg-[#10B981]/12 px-2 py-0.5 text-[10px] font-semibold text-[#10B981]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                    {card.status === "Available" ? "Live" : card.status}
                  </span>

                  {/* Clean crisp studio vector visual */}
                  <div className="relative flex items-center justify-center gap-2 text-[#FAFAFA]">
                    <div className="flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-2xl border border-white/[0.09] bg-[#09090B]/70 shadow-[0_12px_28px_-12px_rgba(0,0,0,0.8)] transition-transform duration-300 group-hover:scale-105">
                      <Icon
                        className="h-6 w-6 sm:h-7 sm:w-7 text-[#FAFAFA]"
                        strokeWidth={1.6}
                      />
                    </div>
                    {SecondaryIcon && (
                      <div className="-ml-4 mt-4 flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.1] bg-[#18181B] shadow-lg">
                        <SecondaryIcon
                          className="h-4 w-4 text-[#10B981]"
                          strokeWidth={1.8}
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Meta */}
                <div className="mt-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#10B981]">
                      <BadgeCheck className="h-3 w-3" />
                      @itbhu verified
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] text-[#A1A1AA]">
                      <MapPin className="h-2.5 w-2.5" />
                      {card.hostel}
                    </span>
                  </div>

                  <h3 className="mt-1.5 font-display text-sm sm:text-[15px] font-semibold leading-snug text-[#FAFAFA] line-clamp-1">
                    {card.title}
                  </h3>
                  <p className="mt-0.5 text-[11px] text-[#A1A1AA] line-clamp-1">
                    {card.subtitle}
                  </p>

                  <div className="mt-3 flex items-center justify-between border-t border-white/[0.07] pt-2.5">
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-display text-base sm:text-lg font-bold tracking-tight text-[#FAFAFA]">
                        {card.price}
                      </span>
                      <span className="text-[11px] text-[#71717A] line-through">
                        {card.originalPrice}
                      </span>
                    </div>
                    <span className="rounded-full border border-white/[0.08] bg-[#18181B] px-2.5 py-0.5 text-[10px] font-medium text-[#FAFAFA]">
                      {card.condition}
                    </span>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          );
        })}
      </motion.div>
    </div>
  );
}
