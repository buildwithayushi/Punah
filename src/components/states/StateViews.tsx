import { AlertTriangle, Inbox } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ListingGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading listings">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="rounded-2xl border border-sandstone-light bg-ivory-pure p-4 animate-pulse shadow-sm">
          <div className="h-40 rounded-xl bg-ivory-warm" />
          <div className="mt-4 h-4 w-3/4 rounded bg-ivory-warm" />
          <div className="mt-2 h-3 w-1/2 rounded bg-ivory-warm" />
          <div className="mt-4 flex justify-between">
            <div className="h-5 w-16 rounded bg-ivory-warm" />
            <div className="h-5 w-20 rounded-full bg-ivory-warm" />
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
    <div className="rounded-2xl border-2 border-dashed border-sandstone bg-ivory-pure px-6 py-14 text-center shadow-sm">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-brass/50 bg-brass/15 text-maroon">
        <Inbox className="h-6 w-6" aria-hidden="true" />
      </div>
      <div className="font-devanagari text-2xl text-brass-dark">शून्यम्</div>
      <h3 className="mt-1 font-editorial text-3xl font-semibold text-maroon-deep">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm text-charcoal-muted">{description}</p>
      {actionLabel && onAction && (
        <Button variant="default" size="sm" onClick={onAction} className="mt-5 rounded-full">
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
    <div role="alert" className="rounded-2xl border border-maroon/35 bg-maroon/[0.06] px-6 py-12 text-center">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-maroon/15 text-maroon">
        <AlertTriangle className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="font-editorial text-xl font-semibold text-maroon-deep">Could not load data</h3>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-maroon-soft">{message}</p>
      {onRetry && (
        <Button variant="ghost" size="sm" onClick={onRetry} className="mt-4">
          Try again
        </Button>
      )}
    </div>
  );
}
