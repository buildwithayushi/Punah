import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  ExternalLink,
  Github,
  Instagram,
  Linkedin,
  Lock,
  MapPin,
  ShieldCheck,
  Users,
} from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { CopyEmailButton } from "@/components/ui/CopyEmailButton";
import { TiltCard } from "@/components/ui/TiltCard";
import { HalftoneBand } from "@/components/landing/HalftoneBand";
import { HeritageStamp } from "@/components/landing/HeritageStamp";
import { GoldenEmbers } from "@/components/landing/GoldenEmbers";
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
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-12">
        <div className="min-w-0 space-y-5 rounded-2xl border border-sandstone bg-ivory-pure p-5 sm:p-8 text-base leading-relaxed text-charcoal-soft shadow-card [overflow-wrap:anywhere]">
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
    <InfoShell title="Privacy Policy" eyebrow="Legal · No login required">
      <p className="text-xs font-mono uppercase tracking-[0.14em] text-brass-dark">
        Last updated: December 2026
      </p>

      <p>
        Punah is a student-built campus marketplace for IIT (BHU), Varanasi. This
        page explains in plain English what information the app actually collects,
        how it is used, who can see it, where it lives, and how to ask for it to
        be deleted.
      </p>

      <section className="space-y-2 pt-2">
        <h2 className="font-editorial text-2xl font-semibold text-maroon-deep">
          1. What data we collect
        </h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong>Google sign-in details:</strong> When you sign in with Google,
            we receive your <code>@itbhu.ac.in</code> email address, display name,
            and profile photo URL. We never see or store your Google password.
          </li>
          <li>
            <strong>Profile details:</strong> During onboarding you can add your
            name, department, batch year, hostel, and an optional WhatsApp number.
          </li>
          <li>
            <strong>Login cookies:</strong> We set an <code>httpOnly</code> cookie
            (<code>sd_session</code>) for up to 14 days so you stay signed in. Only
            a SHA-256 hash of that token is stored in our database. Two temporary
            cookies (<code>sd_oauth_state</code> and <code>sd_oauth_verifier</code>,
            max 10 minutes) protect the Google sign-in step and are cleared right
            afterward.
          </li>
          <li>
            <strong>Listings, photos, and requests:</strong> Titles, descriptions,
            categories, conditions, prices, pickup spots, listing photos, saved
            items, and buyer &ldquo;wanted&rdquo; requests (including max budget).
            For JPEG uploads, camera/EXIF/GPS metadata is stripped on the server
            before saving.
          </li>
          <li>
            <strong>Reservations and messages:</strong> Meetup spot, optional meetup
            note, reservation status/expiry, and messages sent inside a reservation
            thread.
          </li>
          <li>
            <strong>Reviews, reports, and notifications:</strong> Star ratings and
            comments after completed handoffs, listing/user reports (reason and
            details), no-show reports and dispute notes, and in-app notifications.
          </li>
          <li>
            <strong>Browser storage:</strong> Your browser&apos;s session storage
            saves a small flag (<code>punah_preloader_seen</code>) so the intro
            animation plays once per tab session.
          </li>
        </ul>
      </section>

      <section className="space-y-2 pt-2">
        <h2 className="font-editorial text-2xl font-semibold text-maroon-deep">
          2. Why we use it
        </h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>To confirm that accounts belong to IIT (BHU) students.</li>
          <li>To keep you signed in and protect state-changing actions.</li>
          <li>
            To show listings and buyer requests, let you save items, manage holds,
            and coordinate public campus handoffs.
          </li>
          <li>
            To send in-app notifications, calculate seller ratings, and enforce
            anti-spam and safety limits (daily caps, no-show reviews, moderation).
          </li>
        </ul>
      </section>

      <section className="space-y-2 pt-2">
        <h2 className="font-editorial text-2xl font-semibold text-maroon-deep">
          3. Who can see it
        </h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong>Anyone browsing the site:</strong> Listings (title,
            description, price, condition, photos, pickup point, status, and
            seller display name/hostel/rating) and open buyer requests can be
            viewed without logging in. Your email address and WhatsApp number are
            not shown publicly.
          </li>
          <li>
            <strong>Buyer and seller on a reservation:</strong> Meetup notes and
            reservation messages are visible only to the two people on that
            reservation. Your optional WhatsApp number is shared through the
            contact endpoint only <strong>after the seller accepts</strong> the
            reservation, and only with the other party.
          </li>
          <li>
            <strong>Only you:</strong> Your saved items, notifications, and
            reservation history are tied to your signed-in account.
          </li>
          <li>
            <strong>Admins:</strong> Student admins can see moderation reports
            (including reporter name, target, reason, and details), no-show reports
            and dispute notes, and can pause listings or suspend accounts (which
            signs the user out immediately).
          </li>
          <li>
            <strong>Email alerts (when enabled):</strong> If report alert emails
            are configured on the server, the report target, reason, and details
            are sent to admin email addresses using Resend.
          </li>
        </ul>
      </section>

      <section className="space-y-2 pt-2">
        <h2 className="font-editorial text-2xl font-semibold text-maroon-deep">
          4. Where it is stored
        </h2>
        <p>
          Account records, hashed sessions, listings, requests, saved items,
          reservations, messages, reviews, notifications, and reports are stored in{" "}
          <strong>Cloudflare D1</strong> (SQLite). Uploaded listing photos are
          stored in <strong>Cloudflare R2</strong>. The site also loads font files
          from Google Fonts. We do not sell personal data or run ad trackers.
        </p>
      </section>

      <section className="space-y-2 pt-2">
        <h2 className="font-editorial text-2xl font-semibold text-maroon-deep">
          5. How to ask for deletion
        </h2>
        <p>
          Right now there is no one-click &ldquo;Delete account&rdquo; button
          inside the app. You can sign out at any time (which deletes your active
          session immediately), close your requests, and remove your listings
          (deleted listings are hidden using a soft-delete timestamp so past
          reservation, report, and review history stays intact).
        </p>
        <p>
          To ask for your account and personal data to be deleted, email{" "}
          <span className="rounded bg-ivory-warm px-1.5 py-0.5 font-mono text-xs text-maroon-deep border border-sandstone">
            [YOUR_CONTACT_EMAIL]
          </span>{" "}
          from your <code>@itbhu.ac.in</code> address so we can verify it is you
          and process the removal.
        </p>
      </section>
    </InfoShell>
  );
}

const CAMPUS_GUIDE_HUBS = [
  {
    name: "Limbdi Corner (LC)",
    zone: "Social Hub",
    hours: "8:00 AM – 9:30 PM",
    tip: "Bustling chai & hangout hub between classes — ideal for daylight handoffs.",
  },
  {
    name: "Hyderabad Gate",
    zone: "South Gate",
    hours: "7:00 AM – 10:00 PM",
    tip: "Well-lit south entrance with foot traffic all day — great for quick pickups.",
  },
  {
    name: "Rajputana Courtyard Gate",
    zone: "1927 Belt",
    hours: "7:30 AM – 9:00 PM",
    tip: "Right on the Limbdi–Rajputana axis; convenient for cycle test rides.",
  },
  {
    name: "Lecture Theatre Complex (LTC)",
    zone: "Academics",
    hours: "8:00 AM – 7:00 PM",
    tip: "Easy book, calculator, and drafter handoffs between tutorial hours.",
  },
  {
    name: "Vishwanath Temple (VT) Lawns",
    zone: "BHU Core",
    hours: "7:00 AM – 8:30 PM",
    tip: "Open landmark lawns in the heart of BHU — calm spot to test electronics.",
  },
  {
    name: "GSMC / Girls Hostel Main Gate",
    zone: "Girls Zone",
    hours: "7:00 AM – 9:00 PM",
    tip: "Guarded public hostel gate — keep room numbers private and meet outside.",
  },
];

export function SafetyTipsPage() {
  return (
    <AppLayout title="Campus Guide & Safety">
      <div className="min-h-[100dvh]">
        {/* Burgundy Heritage Masthead */}
        <section className="burgundy-stage relative overflow-hidden pt-20 pb-20 text-ivory">
          <div className="heritage-grid pointer-events-none absolute inset-0 opacity-45" />
          <GoldenEmbers count={14} />

          <div className="relative z-10 mx-auto flex max-w-7xl flex-col gap-6 px-5 sm:px-10 md:flex-row md:items-end md:justify-between">
            <div className="max-w-3xl">
              <div className="font-mono text-[10.5px] uppercase tracking-[0.24em] text-brass-pale">
                Safety, Charter &amp; Campus Heritage •{" "}
                <span className="font-devanagari text-xs">नियमावली</span>
              </div>
              <h1 className="mt-3 font-editorial text-5xl sm:text-7xl font-medium leading-[1.0] tracking-[-0.02em]">
                Safe Exchanges Across{" "}
                <span className="italic text-brass-pale">IIT (BHU).</span>
              </h1>
              <p className="mt-4 max-w-2xl text-sm sm:text-base leading-relaxed text-ivory/80">
                Punah is an independent student-built community marketplace crafted specifically for
                IIT (BHU), Varanasi. Trust comes from verified institutional email access, clear
                reservation rules, and public daylight handoffs.
              </p>
            </div>
            <HeritageStamp className="hidden md:flex h-28 w-28 shrink-0" variant="light" />
          </div>
        </section>

        <HalftoneBand from="burgundy" to="sandstone" heightClass="h-12 sm:h-16" />

        <div className="sandstone-surface py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-5 sm:px-10">
            {/* Fair-Use Reservation Rules */}
            <div className="grid grid-cols-1 gap-px border border-sandstone bg-sandstone sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  icon: Clock,
                  title: "24h / 48h",
                  label: "Hold Duration",
                  desc: "Pending holds last 24 hours; accepted holds extend to 48 hours automatically.",
                },
                {
                  icon: Users,
                  title: "Max 3",
                  label: "Active Holds / Buyer",
                  desc: "Up to 3 active holds, 3 per item, 3 per seller, and 3 per day (IST).",
                },
                {
                  icon: ShieldCheck,
                  title: "5 / Day",
                  label: "Listing Limit",
                  desc: "Up to 5 new listings per student each day (IST) to keep the feed clean.",
                },
                {
                  icon: Lock,
                  title: "@itbhu.ac.in",
                  label: "Verified Access",
                  desc: "Personal Gmail, Yahoo, or Outlook accounts are strictly blocked.",
                },
              ].map((rule) => {
                const Icon = rule.icon;
                return (
                  <div key={rule.label} className="bg-ivory-pure p-7 transition-colors hover:bg-ivory">
                    <Icon className="h-5 w-5 text-brass-dark" />
                    <div className="mt-4 font-editorial text-3xl font-semibold text-maroon-deep break-words">
                      {rule.title}
                    </div>
                    <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.18em] text-river-deep">
                      {rule.label}
                    </div>
                    <p className="mt-2.5 text-xs leading-relaxed text-charcoal-muted">{rule.desc}</p>
                  </div>
                );
              })}
            </div>

            {/* Pickup Hubs */}
            <div className="mt-20">
              <div className="font-mono text-[10.5px] uppercase tracking-[0.24em] text-brass-dark">
                Public Daylight Exchange Spots
              </div>
              <h2 className="mt-2 font-editorial text-4xl sm:text-5xl font-medium text-maroon-deep">
                Recommended Pickup Landmarks
              </h2>
              <p className="mt-2 text-sm text-charcoal-muted">
                Always inspect items in well-lit public campus spaces. Never publish exact hostel
                room numbers on listings.
              </p>
              <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                {CAMPUS_GUIDE_HUBS.map((hub) => (
                  <TiltCard key={hub.name} maxTilt={4} className="rounded-xl">
                    <div className="h-full rounded-xl border border-sandstone-light bg-ivory-pure p-6 shadow-card">
                      <div className="flex items-center gap-2 font-editorial text-2xl font-semibold text-maroon-deep">
                        <MapPin className="h-4 w-4 text-brass-dark shrink-0" />
                        <span>{hub.name}</span>
                      </div>
                      <div className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-river-deep">
                        {hub.zone} • {hub.hours}
                      </div>
                      <p className="mt-3 text-xs leading-relaxed text-charcoal-muted">{hub.tip}</p>
                    </div>
                  </TiltCard>
                ))}
              </div>
            </div>

            {/* Safety Checklist */}
            <div className="mt-16 rounded-2xl border border-sandstone-light bg-ivory-pure p-6 sm:p-8 shadow-card">
              <h2 className="font-editorial text-3xl font-semibold text-maroon-deep">
                Before You Pay
              </h2>
              <ul className="mt-4 list-disc space-y-2.5 pl-5 text-sm leading-relaxed text-charcoal-soft">
                <li>Always meet at public campus spots (Main Gate, Library, Canteen, or hostel gate).</li>
                <li>Inspect and test electronics, calculators, and cycles before paying.</li>
                <li>Never share OTPs or send advance payments to unverified accounts.</li>
                <li>Use the Report button on any live listing page if something feels suspicious.</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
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
