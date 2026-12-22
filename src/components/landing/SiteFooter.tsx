import { Link } from "react-router-dom";
import { Github, Instagram, Linkedin, ShieldAlert } from "lucide-react";
import { BRAND } from "@/config/brand";
import { DEVELOPER } from "@/config/developer";
import { Wordmark } from "@/components/brand/Wordmark";
import { CopyEmailButton } from "@/components/ui/CopyEmailButton";
import { VoxelCampFooterArt } from "@/components/world/VoxelCampFooterArt";

const LINK_COLUMNS = [
  {
    title: "Product",
    links: [
      { label: "Browse", href: "/browse" },
      { label: "Requests", href: "/requests" },
      { label: "Sell an item", href: "/sell" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About", href: "/about" },
      { label: "Contact", href: "/contact" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Terms", href: "/terms" },
      { label: "Privacy", href: "/privacy" },
      { label: "Safety tips", href: "/safety" },
    ],
  },
];

const SOCIAL_LINKS = [
  {
    label: `${DEVELOPER.name} on GitHub`,
    title: "GitHub",
    href: DEVELOPER.github,
    icon: Github,
  },
  {
    label: `${DEVELOPER.name} on LinkedIn`,
    title: "LinkedIn",
    href: DEVELOPER.linkedin,
    icon: Linkedin,
  },
  {
    label: `${DEVELOPER.name} on Instagram`,
    title: "Instagram",
    href: DEVELOPER.instagram,
    icon: Instagram,
  },
];

export function SiteFooter() {
  return (
    <footer
      className="relative border-t border-white/10 pb-10 overflow-hidden"
      style={{
        background:
          "linear-gradient(180deg, #040915 0%, #091020 55%, #0D1526 100%)",
      }}
    >
      <VoxelCampFooterArt />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-12">
        <div className="grid gap-10 md:grid-cols-12 items-start">
          {/* Brand Column (~40% width) */}
          <div className="md:col-span-5 space-y-4">
            <Link
              to="/"
              className="inline-flex items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7c3aed]"
            >
              <Wordmark size="md" />
            </Link>
            <p className="max-w-xs text-sm leading-relaxed text-[#a1a1aa]">
              Your campus marketplace for second-hand gear—with live
              availability and instant request matching.
            </p>

            {/* Social Row: GitHub, LinkedIn, Instagram, Copy Email Button */}
            <div className="flex items-center gap-2.5 pt-1">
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
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#12121a] text-[#a1a1aa] transition-colors hover:border-white/25 hover:text-[#f5f5f7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7c3aed]"
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </a>
                );
              })}
              <CopyEmailButton variant="icon" />
            </div>
          </div>

          {/* Link Columns */}
          <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-6">
            {LINK_COLUMNS.map((col) => (
              <div
                key={col.title}
                className="rounded-2xl border border-white/10 bg-[#0D1526]/72 p-4 backdrop-blur-md transition-colors hover:border-[#375B87]/55"
              >
                <div className="mb-2.5 h-0.5 w-8 rounded-full bg-[#375B87]" aria-hidden="true" />
                <h3 className="font-display text-xs uppercase tracking-[0.08em] font-semibold text-[#A7B6CB]">
                  {col.title}
                </h3>
                <ul className="mt-3 space-y-2.5">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        to={link.href}
                        className="text-sm text-[#9B9FAB] transition-colors hover:text-[#E2E8F0]"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Safety Tips & Disclaimer */}
        <div
          id="safety-tips"
          className="mt-12 rounded-2xl border border-white/10 bg-[#0D1526]/72 px-4 py-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#9B9FAB] backdrop-blur-md"
        >
          <p className="inline-flex items-center gap-2 text-[#A7B6CB]">
            <ShieldAlert className="h-4 w-4 shrink-0 text-[#60A5FA]" aria-hidden="true" />
            <span>
              <strong className="font-semibold text-[#E2E8F0]">
                Safety tips:
              </strong>{" "}
              meet at public campus spots and check the item before paying.
            </span>
          </p>
          <p className="text-[#9B9FAB]">
            {BRAND.name} connects students. It does not guarantee product
            quality or transaction safety.
          </p>
        </div>

        {/* Bottom Copyright Bar (extra right padding so Back-to-Top never overlaps text) */}
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-white/[0.06] pt-6 sm:pr-16 text-xs text-[#71717a] text-center sm:text-left">
          <p>
            © 2026 {BRAND.name}. Designed and developed by {DEVELOPER.name}
          </p>
          <p>Made at IIT (BHU), Varanasi</p>
        </div>
      </div>
    </footer>
  );
}
