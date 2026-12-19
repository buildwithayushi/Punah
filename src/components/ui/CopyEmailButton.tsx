import { useState } from "react";
import { Check, Copy, Mail } from "lucide-react";
import { buildContactEmail, DEVELOPER } from "@/config/developer";
import { cn } from "@/lib/utils";

interface CopyEmailButtonProps {
  variant?: "icon" | "chip";
  className?: string;
}

async function copyTextSafe(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // fall through to textarea fallback
    }
  }

  try {
    const el = document.createElement("textarea");
    el.value = text;
    el.setAttribute("readonly", "");
    el.style.position = "fixed";
    el.style.opacity = "0";
    el.style.left = "-9999px";
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

export function CopyEmailButton({
  variant = "icon",
  className,
}: CopyEmailButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const email = buildContactEmail();
    await copyTextSafe(email);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  if (variant === "chip") {
    return (
      <div className={cn("inline-flex items-center gap-2 relative", className)}>
        <button
          type="button"
          onClick={handleCopy}
          aria-label="Copy email address"
          title="Copy email"
          className="inline-flex items-center gap-2 rounded-xl border border-white/12 bg-[#12121a] px-3.5 py-2 text-xs sm:text-sm font-medium text-[#e4e4e7] transition-colors hover:border-[#ff7a18]/50 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7c3aed]"
        >
          <Mail className="h-4 w-4 text-[#ff7a18]" aria-hidden="true" />
          <span>{copied ? buildContactEmail() : DEVELOPER.maskedEmail}</span>
          {copied ? (
            <Check className="h-3.5 w-3.5 text-[#4ade80]" aria-hidden="true" />
          ) : (
            <Copy className="h-3.5 w-3.5 text-[#a1a1aa]" aria-hidden="true" />
          )}
        </button>

        <span aria-live="polite" className="sr-only">
          {copied ? "Email copied" : ""}
        </span>

        {copied && (
          <span
            aria-hidden="true"
            className="absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg border border-[#22c55e]/35 bg-[#0b1f14] px-2.5 py-1 text-[11px] font-medium text-[#bbf7d0] shadow-lg"
          >
            Email copied
          </span>
        )}
      </div>
    );
  }

  return (
    <div className={cn("relative inline-flex", className)}>
      <button
        type="button"
        onClick={handleCopy}
        aria-label="Copy email address"
        title="Copy email"
        className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#12121a] text-[#a1a1aa] transition-colors hover:border-white/25 hover:text-[#f5f5f7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7c3aed]"
      >
        {copied ? (
          <Check className="h-4 w-4 text-[#4ade80]" aria-hidden="true" />
        ) : (
          <Mail className="h-4 w-4" aria-hidden="true" />
        )}
      </button>

      <span aria-live="polite" className="sr-only">
        {copied ? "Email copied" : ""}
      </span>

      {copied && (
        <span
          aria-hidden="true"
          className="absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg border border-[#22c55e]/35 bg-[#0b1f14] px-2.5 py-1 text-[11px] font-medium text-[#bbf7d0] shadow-lg"
        >
          Email copied
        </span>
      )}
    </div>
  );
}
