import { Link } from "react-router-dom";
import { Github, Instagram, Linkedin } from "lucide-react";
import { DEVELOPER } from "@/config/developer";
import { CopyEmailButton } from "@/components/ui/CopyEmailButton";

const MARKETPLACE_LINKS = [
  { num: "01", label: "Browse", to: "/browse" },
  { num: "02", label: "Categories", href: "#categories" },
  { num: "03", label: "Sell an Item", to: "/sell" },
  { num: "04", label: "Requests", to: "/requests" },
  { num: "05", label: "Dashboard", to: "/dashboard" },
];

const CATEGORY_LINKS = [
  { num: "01", label: "Books", to: "/browse?cat=Books" },
  { num: "02", label: "Hostel Gear", to: "/browse?cat=Hostel%20Gear" },
  { num: "03", label: "Electronics", to: "/browse?cat=Electronics" },
  { num: "04", label: "Furniture", to: "/browse?cat=Furniture" },
  { num: "05", label: "Cycles", to: "/browse?cat=Cycles" },
];

const INFO_LINKS = [
  { num: "01", label: "About", to: "/about" },
  { num: "02", label: "Safety", to: "/safety" },
  { num: "03", label: "Terms", to: "/terms" },
  { num: "04", label: "Privacy", to: "/privacy" },
  { num: "05", label: "Contact", to: "/contact" },
];

const SOCIAL_LINKS = [
  { label: `${DEVELOPER.name} on GitHub`, title: "GitHub", href: DEVELOPER.github, icon: Github },
  { label: `${DEVELOPER.name} on LinkedIn`, title: "LinkedIn", href: DEVELOPER.linkedin, icon: Linkedin },
  { label: `${DEVELOPER.name} on Instagram`, title: "Instagram", href: DEVELOPER.instagram, icon: Instagram },
];

function FooterPill({
  num,
  label,
  to,
  href,
}: {
  num: string;
  label: string;
  to?: string;
  href?: string;
}) {
  const cls =
    "group inline-flex w-fit items-center gap-2.5 rounded-full border border-brass/30 bg-[#431120]/45 px-4 py-2 text-xs sm:text-[13px] text-ivory/85 transition-all hover:border-brass-pale hover:bg-brass/15 hover:text-ivory";

  const inner = (
    <>
      <span className="font-mono text-[10px] tracking-[0.14em] text-brass-pale/80 group-hover:text-brass-pale">
        {num}
      </span>
      <span>{label}</span>
    </>
  );

  if (href) {
    return (
      <a href={href} className={cls}>
        {inner}
      </a>
    );
  }
  return (
    <Link to={to || "/"} className={cls}>
      {inner}
    </Link>
  );
}

/**
 * Exact deep-maroon dot-grid footer from muse.ai preview (Img 3) with pill-bordered
 * numbered links and an animated hollow outlined monumental `PUNAH पुनः` SVG wordmark.
 */
export function SiteFooter() {
  return (
    <footer className="maroon-dot-grid relative overflow-hidden border-t border-brass/25 text-ivory">
      <div className="mx-auto max-w-[1440px] px-5 pt-16 pb-8 sm:px-10 xl:px-20">
        {/* Top grid */}
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12 pb-12">
          <div className="md:col-span-4 space-y-4">
            <Link
              to="/"
              className="inline-flex items-baseline gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass rounded-md"
            >
              <span className="font-editorial text-3xl sm:text-4xl font-semibold tracking-[0.06em] text-ivory">
                PUNAH
              </span>
              <span className="text-brass-pale/60">—</span>
              <span className="font-devanagari italic text-2xl text-brass-pale">पुनः</span>
            </Link>
            <div className="space-y-1 text-sm text-ivory/70 leading-relaxed">
              <div>IIT (BHU), Varanasi</div>
              <div className="max-w-xs">
                Community marketplace built for students, by students.
              </div>
              <div className="pt-1 font-devanagari text-sm text-brass-pale/90">
                वस्तूनां पुनः उपयोगः
              </div>
            </div>
            <div className="flex items-center gap-2.5 pt-2">
              {SOCIAL_LINKS.map((social) => {
                const Icon = social.icon;
                return (
                  <a
                    key={social.title}
                    href={social.href}
                    aria-label={social.label}
                    title={social.title}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-brass/30 bg-[#2A0A14]/70 text-ivory/75 transition-colors hover:border-brass-pale hover:text-brass-pale"
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </a>
                );
              })}
              <CopyEmailButton variant="icon" />
            </div>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-brass-pale/75 mb-3">
              Marketplace
            </div>
            <div className="flex flex-col gap-2">
              {MARKETPLACE_LINKS.map((item) => (
                <FooterPill key={item.label} {...item} />
              ))}
            </div>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-brass-pale/75 mb-3">
              Categories
            </div>
            <div className="flex flex-col gap-2">
              {CATEGORY_LINKS.map((item) => (
                <FooterPill key={item.label} {...item} />
              ))}
            </div>
          </div>

          <div className="md:col-span-2 space-y-2.5">
            <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-brass-pale/75 mb-3">
              Campus
            </div>
            <div className="flex flex-col gap-2">
              {INFO_LINKS.map((item) => (
                <FooterPill key={item.label} {...item} />
              ))}
            </div>
          </div>
        </div>

        {/* Animated hollow outlined monumental PUNAH पुनः wordmark (Img 3) */}
        <div className="relative w-full pt-4 pb-6 select-none overflow-hidden">
          <svg
            viewBox="0 0 1200 260"
            className="w-full h-auto"
            aria-label="PUNAH पुनः"
            role="img"
          >
            {/* Subtle base outline */}
            <text
              x="50%"
              y="182"
              textAnchor="middle"
              fill="none"
              stroke="rgba(178,138,74,0.28)"
              strokeWidth="1.2"
              style={{
                fontFamily: '"Cormorant Garamond", Georgia, serif',
                fontSize: "194px",
                fontWeight: 500,
                letterSpacing: "0.04em",
              }}
            >
              PUNAH पुनः
            </text>
            {/* Animated flowing antique gold stroke */}
            <text
              x="50%"
              y="182"
              textAnchor="middle"
              fill="none"
              stroke="#E4CD9E"
              strokeWidth="1.5"
              className="punah-footer-stroke"
              style={{
                fontFamily: '"Cormorant Garamond", Georgia, serif',
                fontSize: "194px",
                fontWeight: 500,
                letterSpacing: "0.04em",
              }}
            >
              PUNAH पुनः
            </text>
          </svg>
        </div>

        {/* Bottom legal line */}
        <div className="flex flex-col gap-2 border-t border-ivory/15 pt-5 pb-10 sm:pb-0 sm:pr-14 text-[11px] text-ivory/60 sm:flex-row sm:items-center sm:justify-between">
          <span>
            © 2026 Punah. Designed and developed by Ayushi Tiwari. · Made at IIT (BHU), Varanasi.
            An independent student initiative; not an official IIT (BHU) service.
          </span>
          <span className="font-devanagari text-xs text-brass-pale/85 shrink-0">
            पुनः उपयोगः, पुनः जीवनम्।
          </span>
        </div>
      </div>
    </footer>
  );
}
