import { AlertTriangle, Inbox } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ListingGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div
      className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
      aria-busy="true"
      aria-label="Loading listings"
    >
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="inventory-slot rounded-xl p-4 animate-pulse"
        >
          <div className="h-40 rounded-xl bg-white/[0.06]" />
          <div className="mt-4 h-4 w-3/4 rounded bg-white/[0.08]" />
          <div className="mt-2 h-3 w-1/2 rounded bg-white/[0.06]" />
          <div className="mt-4 flex justify-between">
            <div className="h-5 w-16 rounded bg-white/[0.08]" />
            <div className="h-5 w-20 rounded-full bg-white/[0.06]" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="rounded-2xl border-2 border-dashed border-[#ff9f43]/30 bg-[#16181d]/75 px-6 py-14 text-center">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-[#ff9f43]/35 bg-[#ff9f43]/15 text-[#fde68a]">
        <Inbox className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="font-display text-xl font-bold text-[#FAFAFA]">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm text-[#a1a1aa]">{description}</p>
      {actionLabel && onAction && (
        <Button variant="gradient" size="sm" onClick={onAction} className="mt-5 rounded-full">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

export function ErrorState({
  message = "Something went wrong while loading this content.",
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="rounded-2xl border border-[#ef4444]/35 bg-[#2a1215]/60 px-6 py-12 text-center"
    >
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ef4444]/15 text-[#f87171]">
        <AlertTriangle className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="font-display text-lg font-bold text-[#FAFAFA]">
        Could not load data
      </h3>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-[#fca5a5]">{message}</p>
      {onRetry && (
        <Button variant="ghost" size="sm" onClick={onRetry} className="mt-4">
          Try again
        </Button>
      )}
    </div>
  );
}
