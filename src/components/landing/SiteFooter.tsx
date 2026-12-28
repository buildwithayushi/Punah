import { Link } from "react-router-dom";
import { Github, Instagram, Linkedin } from "lucide-react";
import { DEVELOPER } from "@/config/developer";
import { PunahMark } from "@/components/brand/PunahMark";
import { VaranasiLiveClock } from "@/components/landing/CampusTelemetry";
import { CopyEmailButton } from "@/components/ui/CopyEmailButton";

const INDEX_LINKS = [
  { label: "Marketplace", to: "/browse" },
  { label: "List an Item", to: "/sell" },
  { label: "Buyer Requests", to: "/requests" },
  { label: "My Campus Desk", to: "/dashboard" },
  { label: "Campus Guide & Safety", to: "/safety" },
];

const LEGAL_LINKS = [
  { label: "About", to: "/about" },
  { label: "Contact", to: "/contact" },
  { label: "Terms", to: "/terms" },
  { label: "Privacy", to: "/privacy" },
];

const SOCIAL_LINKS = [
  { label: `${DEVELOPER.name} on GitHub`, title: "GitHub", href: DEVELOPER.github, icon: Github },
  { label: `${DEVELOPER.name} on LinkedIn`, title: "LinkedIn", href: DEVELOPER.linkedin, icon: Linkedin },
  { label: `${DEVELOPER.name} on Instagram`, title: "Instagram", href: DEVELOPER.instagram, icon: Instagram },
];

/**
 * Exact punah-ref Footer.tsx with monumental gradient PUNAH wordmark,
 * existing SpotDeal routes only, real social links, and VaranasiLiveClock.
 */
export function SiteFooter() {
  return (
    <footer className="relative overflow-hidden border-t border-brass/25 bg-[#1B090F] text-ivory">
      <div className="mx-auto max-w-[1440px] px-5 pt-16 pb-6 sm:px-10 xl:pr-20">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12 pb-14 border-b border-ivory/15">
          {/* Brand Info */}
          <div className="md:col-span-5 space-y-5">
            <div className="flex items-center gap-3">
              <PunahMark className="h-8 w-8" variant="brass" />
              <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-brass-pale">
                IIT (BHU), Varanasi • Student Built
              </span>
            </div>
            <p className="max-w-sm font-editorial italic text-2xl sm:text-3xl leading-snug text-ivory/95">
              “What leaves one room, finds a home in another.”
            </p>
            <VaranasiLiveClock variant="dark" />
            <div className="flex items-center gap-2 pt-1">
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
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-brass/30 bg-maroon-darker/65 text-ivory/75 transition-colors hover:border-brass-pale hover:text-brass-pale"
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                );
              })}
              <CopyEmailButton variant="icon" />
            </div>
          </div>

          {/* Navigation */}
          <div className="md:col-span-3">
            <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-brass-pale">
              Index
            </div>
            <ul className="mt-4 space-y-2.5 text-sm text-ivory/75">
              {INDEX_LINKS.map((item) => (
                <li key={item.to}>
                  <Link to={item.to} className="hover:text-brass-pale transition-colors">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-5 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-ivory/55">
              {LEGAL_LINKS.map((item) => (
                <Link key={item.to} to={item.to} className="hover:text-brass-pale transition-colors">
                  {item.label}
                </Link>
              ))}
            </div>
          </div>

          {/* Campus Charter */}
          <div className="md:col-span-4">
            <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-brass-pale">
              Campus Charter
            </div>
            <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-ivory/65">
              <li>
                Verified login strictly via{" "}
                <code className="text-brass-pale">@iitbhu.ac.in</code> &amp;{" "}
                <code className="text-brass-pale">@itbhu.ac.in</code>.
              </li>
              <li>
                Independent student-built community marketplace — not an official institute website.
              </li>
              <li>
                Meet publicly at Limbdi Corner, Hyderabad Gate, LTC, or VT Lawns. Room numbers stay
                private.
              </li>
              <li>
                Made at IIT (BHU), Varanasi.
              </li>
            </ul>
          </div>
        </div>

        {/* Dot Studio / Impasto Signature Monumental Edge-to-Edge Wordmark */}
        <div className="relative flex flex-col items-center pt-6 pb-2 select-none">
          <div className="flex w-full items-baseline justify-between font-editorial text-[21vw] sm:text-[17vw] font-medium leading-[0.82] tracking-[-0.04em] text-transparent bg-clip-text bg-gradient-to-b from-ivory/95 via-brass-pale/75 to-brass-dark/20">
            <span>PUNAH</span>
          </div>
          <div className="mt-4 flex w-full flex-col gap-2 text-[10.5px] font-mono uppercase tracking-[0.2em] text-ivory/45 sm:flex-row sm:items-center sm:justify-between sm:pr-14">
            <span>
              <span className="font-devanagari text-xs normal-case tracking-normal text-brass-pale/80">
                पुनः • वस्तूनां पुनः उपयोगः
              </span>{" "}
              — Built for students, by students
            </span>
            <span>© 2026 Punah. Designed and developed by Ayushi Tiwari.</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
