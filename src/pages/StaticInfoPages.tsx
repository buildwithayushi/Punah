import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";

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
      <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-1.5 text-sm text-[#a1a1aa] hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to home
        </Link>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#c4b5fd]">
          {eyebrow}
        </p>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-[#f5f5f7]">
          {title}
        </h1>
        <div className="mt-6 space-y-4 rounded-2xl border border-white/10 bg-[#12121a]/80 p-6 sm:p-8 text-sm sm:text-base leading-relaxed text-[#d4d4d8]">
          {children}
        </div>
      </div>
    </AppLayout>
  );
}

export function AboutPage() {
  return (
    <InfoShell title="About SpotDeal" eyebrow="Our Story">
      <p>
        SpotDeal started at IIT (BHU), Varanasi because buying a second-hand
        calculator or passing down a cycle should not mean scrolling through 300
        buried WhatsApp messages.
      </p>
      <p>
        It is designed strictly for verified college students—with live item
        availability, real search filters, and a buyer request board that pings
        you when someone lists what you need.
      </p>
    </InfoShell>
  );
}

export function ContactPage() {
  return (
    <InfoShell title="Contact Us" eyebrow="Support">
      <p>
        Have feedback, spotted a bug, or want to help launch SpotDeal at your
        hostel? Reach out to us at{" "}
        <a
          href="mailto:aayushitiwari0503@gmail.com"
          className="text-[#ff9b54] underline"
        >
          aayushitiwari0503@gmail.com
        </a>
        .
      </p>
    </InfoShell>
  );
}

export function TermsPage() {
  return (
    <InfoShell title="Terms of Use" eyebrow="Legal">
      <p>
        SpotDeal is a student-to-student discovery platform. Users arrange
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
        <li>Always meet at public campus spots (Main Gate, Library, Canteen, or hostel gate).</li>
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
        <p className="font-display text-7xl font-bold text-gradient">404</p>
        <h1 className="mt-4 font-display text-2xl sm:text-3xl font-bold text-[#f5f5f7]">
          This page got buried.
        </h1>
        <p className="mt-2 text-sm text-[#a1a1aa]">
          Unlike WhatsApp listings, you can actually find your way back.
        </p>
        <div className="mt-6 flex gap-3">
          <Link to="/">
            <Button variant="ghost">Back home</Button>
          </Link>
          <Link to="/browse">
            <Button variant="gradient">Browse items</Button>
          </Link>
        </div>
      </div>
    </AppLayout>
  );
}
