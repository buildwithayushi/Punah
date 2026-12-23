import { Link } from "react-router-dom";
import { Github, Instagram, Linkedin, ShieldAlert } from "lucide-react";
import { BRAND } from "@/config/brand";
import { DEVELOPER } from "@/config/developer";
import { Wordmark } from "@/components/brand/Wordmark";
import { CopyEmailButton } from "@/components/ui/CopyEmailButton";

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
    <footer className="relative border-t border-white/[0.08] bg-[#09090B] pb-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-14">
        <div className="grid gap-10 md:grid-cols-12 items-start">
          {/* Brand Column */}
          <div className="md:col-span-5 space-y-4">
            <Link
              to="/"
              className="inline-flex items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
            >
              <Wordmark size="md" />
            </Link>
            <p className="max-w-xs text-sm leading-relaxed text-[#A1A1AA]">
              Your campus marketplace for second-hand gear—with live
              availability and instant request matching.
            </p>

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
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.08] bg-[#121215] text-[#A1A1AA] transition-colors hover:border-white/20 hover:text-[#FAFAFA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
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
                className="rounded-2xl border border-white/[0.08] bg-[#121215] p-4 transition-colors hover:border-white/[0.15]"
              >
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#FAFAFA]">
                  {col.title}
                </h3>
                <ul className="mt-3 space-y-2.5">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        to={link.href}
                        className="text-sm text-[#A1A1AA] transition-colors hover:text-[#FAFAFA]"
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

        {/* Safety Tips Banner */}
        <div
          id="safety-tips"
          className="mt-10 rounded-2xl border border-white/[0.08] bg-[#121215] px-4 py-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#A1A1AA]"
        >
          <p className="inline-flex items-center gap-2 text-[#FAFAFA]">
            <ShieldAlert className="h-4 w-4 shrink-0 text-[#10B981]" aria-hidden="true" />
            <span>
              <strong className="font-semibold">Safety tips:</strong>{" "}
              <span className="text-[#A1A1AA]">
                meet at public campus spots and check the item before paying.
              </span>
            </span>
          </p>
          <p className="text-[#71717A]">
            {BRAND.name} connects students. It does not guarantee product
            quality or transaction safety.
          </p>
        </div>

        {/* Copyright */}
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-white/[0.06] pt-6 sm:pr-16 text-xs text-[#71717A] text-center sm:text-left">
          <p>
            © 2026 {BRAND.name}. Designed and developed by {DEVELOPER.name}
          </p>
          <p>Made at IIT (BHU), Varanasi</p>
        </div>
      </div>
    </footer>
  );
}
