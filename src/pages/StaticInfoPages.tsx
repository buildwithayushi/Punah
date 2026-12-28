import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Github,
  Instagram,
  Linkedin,
} from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { CopyEmailButton } from "@/components/ui/CopyEmailButton";
import { DEVELOPER } from "@/config/developer";

function InfoShell({
  title,
  eyebrow,
  children,
}: {
  title: string;
  eyebrow: string;
  children: React.ReactNode;
}) {
  return (
    <AppLayout title={title}>
      <section className="burgundy-stage relative overflow-hidden py-14 sm:py-20 text-ivory border-b border-brass/30">
        <div aria-hidden="true" className="heritage-grid pointer-events-none absolute inset-0 opacity-40" />
        <div className="relative z-10 mx-auto max-w-3xl px-4 sm:px-6">
          <Link
            to="/"
            className="mb-6 inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-brass-pale/85 hover:text-ivory transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to home
          </Link>
          <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.24em] text-brass-pale">
            {eyebrow}
          </p>
          <h1 className="mt-2 font-editorial text-4xl sm:text-6xl font-medium leading-[1.02] text-ivory">
            {title}
          </h1>
        </div>
      </section>
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="space-y-5 rounded-2xl border border-sandstone bg-ivory-pure p-6 sm:p-8 text-sm sm:text-base leading-relaxed text-charcoal-soft shadow-card">
          {children}
        </div>
      </div>
    </AppLayout>
  );
}

export function AboutPage() {
  const [imgError, setImgError] = useState(false);

  return (
    <InfoShell title="About Punah" eyebrow="Our Story">
      <p>
        Punah started at IIT (BHU), Varanasi because buying a second-hand
        calculator or passing down a cycle should not mean scrolling through 300
        buried WhatsApp messages.
      </p>
      <p>
        It is designed strictly for verified college students—with live item
        availability, real search filters, and a buyer request board that pings
        you when someone lists what you need.
      </p>

      {/* Built By Block */}
      <div className="mt-8 border-t border-sandstone-light pt-6">
        <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.22em] text-brass-dark mb-4">
          Built by
        </p>
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          {/* Easy photo swap: add /src/assets/ayushi.jpg and it displays automatically */}
          <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full border-2 border-brass bg-maroon p-[2px]">
            {!imgError ? (
              <img
                src="/src/assets/ayushi.jpg"
                alt={DEVELOPER.name}
                onError={() => setImgError(true)}
                className="h-full w-full rounded-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center rounded-full bg-maroon-deep font-editorial text-2xl font-semibold text-brass-pale">
                {DEVELOPER.initials}
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <h2 className="font-editorial text-2xl font-semibold text-maroon-deep">
              {DEVELOPER.name}
            </h2>
            <p className="text-sm text-charcoal-muted">{DEVELOPER.role}</p>

            <div className="flex flex-wrap items-center gap-2 pt-2">
              <a
                href={DEVELOPER.github}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-sandstone bg-ivory px-3.5 py-1.5 text-xs font-medium text-charcoal-soft hover:border-maroon hover:text-maroon"
              >
                <Github className="h-3.5 w-3.5" />
                GitHub
              </a>
              <a
                href={DEVELOPER.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-sandstone bg-ivory px-3.5 py-1.5 text-xs font-medium text-charcoal-soft hover:border-maroon hover:text-maroon"
              >
                <Linkedin className="h-3.5 w-3.5" />
                LinkedIn
              </a>
              <a
                href={DEVELOPER.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-sandstone bg-ivory px-3.5 py-1.5 text-xs font-medium text-charcoal-soft hover:border-maroon hover:text-maroon"
              >
                <Instagram className="h-3.5 w-3.5" />
                Instagram
              </a>
              <CopyEmailButton variant="chip" />
            </div>
          </div>
        </div>

        <div className="mt-6">
          <a
            href={DEVELOPER.repo}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Button variant="gradient" size="sm" className="rounded-full">
              View source on GitHub
              <ExternalLink className="h-3.5 w-3.5" />
            </Button>
          </a>
        </div>
      </div>
    </InfoShell>
  );
}

export function ContactPage() {
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    setSent(true);
  };

  return (
    <InfoShell title="Contact" eyebrow="Get in touch">
      <p>
        Have feedback, spotted a bug, or want to collaborate on Punah? Copy
        my email or reach out on socials below.
      </p>

      <div className="flex flex-wrap items-center gap-2.5 pt-1">
        <CopyEmailButton variant="chip" />
        <a
          href={DEVELOPER.linkedin}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full border border-sandstone bg-ivory px-3.5 py-2 text-xs font-medium text-charcoal-soft hover:border-maroon hover:text-maroon"
        >
          <Linkedin className="h-4 w-4 text-brass-dark" />
          LinkedIn
        </a>
        <a
          href={DEVELOPER.instagram}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full border border-sandstone bg-ivory px-3.5 py-2 text-xs font-medium text-charcoal-soft hover:border-maroon hover:text-maroon"
        >
          <Instagram className="h-4 w-4 text-maroon" />
          Instagram
        </a>
        <a
          href={DEVELOPER.github}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full border border-sandstone bg-ivory px-3.5 py-2 text-xs font-medium text-charcoal-soft hover:border-maroon hover:text-maroon"
        >
          <Github className="h-4 w-4 text-charcoal" />
          GitHub
        </a>
      </div>

      {/* UI-only Message Form */}
      <div className="mt-6 border-t border-sandstone-light pt-6">
        <h2 className="font-editorial text-2xl font-semibold text-maroon-deep mb-3">
          Send a quick note
        </h2>
        {sent ? (
          <div className="flex items-center gap-2.5 rounded-xl border border-river/35 bg-river-tint px-4 py-3 text-sm text-river-deep">
            <CheckCircle2 className="h-5 w-5 text-river shrink-0" />
            Thanks! This form is a UI preview — use the copy email button above
            to reach me directly.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              aria-label="Your name"
              className="h-10 w-full rounded-xl border border-sandstone bg-ivory px-3.5 text-sm text-charcoal placeholder:text-charcoal-light focus:border-maroon focus:outline-none"
            />
            <textarea
              rows={3}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Your message..."
              aria-label="Your message"
              className="w-full rounded-xl border border-sandstone bg-ivory p-3.5 text-sm text-charcoal placeholder:text-charcoal-light focus:border-maroon focus:outline-none"
            />
            <Button type="submit" variant="gradient" size="sm" className="rounded-full">
              Send message
            </Button>
          </form>
        )}
      </div>
    </InfoShell>
  );
}

export function TermsPage() {
  return (
    <InfoShell title="Terms of Use" eyebrow="Legal">
      <p>
        Punah is a student-to-student discovery platform. Users arrange
        meetups and payments directly. Always verify the item in person before
        paying.
      </p>
      <p>
        Prohibited items, spam, misleading listings, and impersonation are not
        allowed and may be removed by student moderators.
      </p>
    </InfoShell>
  );
}

export function PrivacyPage() {
  return (
    <InfoShell title="Privacy Policy" eyebrow="Legal">
      <p>
        This preview runs entirely in your browser with mock data. No personal
        information, emails, or uploaded photos are sent to any server yet.
      </p>
    </InfoShell>
  );
}

export function SafetyTipsPage() {
  return (
    <InfoShell title="Campus Safety Tips" eyebrow="Stay Safe">
      <ul className="list-disc space-y-2 pl-5">
        <li>
          Always meet at public campus spots (Main Gate, Library, Canteen, or
          hostel gate).
        </li>
        <li>Inspect and test electronics, calculators, and cycles before paying.</li>
        <li>Never share OTPs or send advance payments to unverified accounts.</li>
        <li>Use the Report button if a listing feels suspicious.</li>
      </ul>
    </InfoShell>
  );
}

export function NotFoundPage() {
  return (
    <AppLayout title="Page not found">
      <div className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-24 text-center">
        <div className="font-devanagari text-3xl text-brass-dark">शून्यम्</div>
        <p className="mt-2 font-editorial text-7xl sm:text-8xl font-medium text-maroon-deep">404</p>
        <h1 className="mt-3 font-editorial text-3xl sm:text-4xl font-semibold text-maroon-deep">
          This page got buried.
        </h1>
        <p className="mt-2 text-sm text-charcoal-muted">
          Unlike WhatsApp listings, you can actually find your way back.
        </p>
        <div className="mt-6 flex gap-3">
          <Link to="/">
            <Button variant="ghost" className="rounded-full">Back home</Button>
          </Link>
          <Link to="/browse">
            <Button variant="gradient" className="rounded-full">Browse items</Button>
          </Link>
        </div>
      </div>
    </AppLayout>
  );
}
