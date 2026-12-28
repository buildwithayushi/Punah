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
    gradient: "from-[#4A1726] via-[#35131F] to-[#250D16]",
    accent: "#E4CD9E",
  },
  Calculators: {
    icon: Calculator,
    gradient: "from-[#3A5A57] via-[#2D4745] to-[#1F3331]",
    accent: "#E4CD9E",
  },
  Cycles: {
    icon: Bike,
    gradient: "from-[#551B2B] via-[#3D1622] to-[#250D16]",
    accent: "#CFA869",
  },
  "Hostel Gear": {
    icon: Coffee,
    gradient: "from-[#5A3F23] via-[#3F2A18] to-[#2A1B10]",
    accent: "#E4CD9E",
  },
  Electronics: {
    icon: Cpu,
    gradient: "from-[#35131F] via-[#28121B] to-[#1D0A11]",
    accent: "#CFA869",
  },
  Stationery: {
    icon: PencilRuler,
    gradient: "from-[#6E283B] via-[#4A1927] to-[#2C0E18]",
    accent: "#E4CD9E",
  },
  Clothes: {
    icon: Shirt,
    gradient: "from-[#466B68] via-[#314D4B] to-[#213533]",
    accent: "#FAF5EC",
  },
  Furniture: {
    icon: Armchair,
    gradient: "from-[#63492B] via-[#42301C] to-[#2B1F12]",
    accent: "#E4CD9E",
  },
  Others: {
    icon: Package,
    gradient: "from-[#4A1F2B] via-[#35131F] to-[#1D0A11]",
    accent: "#CFA869",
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
