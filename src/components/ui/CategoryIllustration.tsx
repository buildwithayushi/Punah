import {
  Armchair,
  Bike,
  BookOpen,
  Calculator,
  Coffee,
  Cpu,
  Package,
  PencilRuler,
  Shirt,
} from "lucide-react";
import type { Category } from "@/data/listings";
import { cn } from "@/lib/utils";

interface CategoryIllustrationProps {
  /** Category display name from the database. Unknown values fall back to "Others". */
  category: string;
  imageUrl?: string;
  alt: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const STYLE_MAP: Record<
  Category,
  { icon: typeof BookOpen; gradient: string; accent: string }
> = {
  Books: {
    icon: BookOpen,
    gradient: "from-[#24163d] via-[#151226] to-[#1a1026]",
    accent: "#a78bfa",
  },
  Calculators: {
    icon: Calculator,
    gradient: "from-[#122620] via-[#11191d] to-[#19162a]",
    accent: "#b6ff3b",
  },
  Cycles: {
    icon: Bike,
    gradient: "from-[#2a1914] via-[#17131e] to-[#1a1226]",
    accent: "#ff9b54",
  },
  "Hostel Gear": {
    icon: Coffee,
    gradient: "from-[#2b1f12] via-[#19141d] to-[#151320]",
    accent: "#ffb020",
  },
  Electronics: {
    icon: Cpu,
    gradient: "from-[#132234] via-[#121626] to-[#1b122a]",
    accent: "#60a5fa",
  },
  Stationery: {
    icon: PencilRuler,
    gradient: "from-[#261830] via-[#181422] to-[#231618]",
    accent: "#f472b6",
  },
  Clothes: {
    icon: Shirt,
    gradient: "from-[#1a2433] via-[#151624] to-[#22192b]",
    accent: "#93c5fd",
  },
  Furniture: {
    icon: Armchair,
    gradient: "from-[#261d14] via-[#191520] to-[#141724]",
    accent: "#fdba74",
  },
  Others: {
    icon: Package,
    gradient: "from-[#1e1b2d] via-[#14141f] to-[#1c1a28]",
    accent: "#c4b5fd",
  },
};

/**
 * Clean fallback category illustration used anywhere a listing has no uploaded image yet.
 * When `imageUrl` is present, the real photo renders automatically.
 */
export function CategoryIllustration({
  category,
  imageUrl,
  alt,
  size = "md",
  className,
}: CategoryIllustrationProps) {
  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt={alt}
        className={cn("h-full w-full object-cover", className)}
      />
    );
  }

  const meta = STYLE_MAP[category as Category] ?? STYLE_MAP.Others;
  const Icon = meta.icon;

  const iconSize = {
    sm: "h-7 w-7",
    md: "h-12 w-12",
    lg: "h-20 w-20",
  }[size];

  return (
    <div
      className={cn(
        "relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-br",
        meta.gradient,
        className
      )}
    >
      {/* Subtle geometric dot pattern */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.14]"
        style={{
          backgroundImage:
            "radial-gradient(rgba(255,255,255,0.45) 1px, transparent 1px)",
          backgroundSize: "18px 18px",
        }}
      />
      {/* Soft radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-28 w-28 rounded-full blur-3xl opacity-30"
        style={{ backgroundColor: meta.accent }}
      />
      <Icon
        aria-hidden="true"
        strokeWidth={1.5}
        style={{ color: meta.accent }}
        className={cn(
          "relative z-10 transition-transform duration-300 group-hover:scale-110",
          iconSize
        )}
      />
    </div>
  );
}
