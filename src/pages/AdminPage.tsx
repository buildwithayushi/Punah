import { useCallback, useEffect, useState } from "react";
import { Loader2, Shield } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import {
  adminBlockUser,
  adminHideListing,
  getAdminCounts,
  getNoShowReports,
  getOpenReports,
  resolveNoShowReport,
  resolveReport,
  type AdminCounts,
  type AdminNoShow,
  type AdminReport,
} from "@/services/adminService";

export function AdminPage() {
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [noShows, setNoShows] = useState<AdminNoShow[]>([]);
  const [counts, setCounts] = useState<AdminCounts | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [nextReports, nextNoShows, nextCounts] = await Promise.all([
        getOpenReports(),
        getNoShowReports(),
        getAdminCounts(),
      ]);
      setReports(nextReports);
      setNoShows(nextNoShows);
      setCounts(nextCounts);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load the moderation queue.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const resolve = async (id: string, action: "remove" | "dismiss") => {
    const previous = reports;
    setReports((prev) => prev.filter((r) => r.id !== id));
    setCounts((prev) => (prev ? { ...prev, openReports: Math.max(0, prev.openReports - 1) } : prev));
    try {
      await resolveReport(id, action);
    } catch (err) {
      setReports(previous);
      setError(err instanceof Error ? err.message : "Could not update the report.");
    }
  };

  const handleHideListing = async (listingId: string) => {
    try {
      await adminHideListing(listingId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not hide listing.");
    }
  };

  const handleBlockUser = async (userId: string) => {
    try {
      await adminBlockUser(userId, true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not block user.");
    }
  };

  const handleResolveNoShow = async (id: string, action: "uphold" | "dismiss") => {
    const previous = noShows;
    setNoShows((prev) => prev.filter((n) => n.id !== id));
    try {
      await resolveNoShowReport(id, action);
    } catch (err) {
      setNoShows(previous);
      setError(err instanceof Error ? err.message : "Could not resolve no-show report.");
    }
  };

  return (
    <AppLayout title="Admin Moderation">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="flex items-center gap-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.2em] text-river-deep">
          <Shield className="h-4 w-4 text-river" />
          Moderation
        </div>
        <h1 className="mt-2 font-editorial text-4xl font-semibold text-maroon-deep">
          Moderation Queue
        </h1>

        {error && (
          <p className="mt-4 rounded-2xl border border-maroon/40 bg-maroon/10 p-4 text-sm text-maroon-deep">
            {error}
          </p>
        )}

        <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-4">
          <div className="rounded-xl border border-sandstone-light bg-ivory-pure p-5 shadow-card">
            <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-charcoal-muted">Open reports</p>
            <p className="mt-1.5 font-mono text-3xl font-semibold tabular-nums text-maroon-deep">
              {counts ? counts.openReports : "—"}
            </p>
          </div>
          <div className="rounded-xl border border-sandstone-light bg-ivory-pure p-5 shadow-card">
            <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-charcoal-muted">Active students</p>
            <p className="mt-1.5 font-mono text-3xl font-semibold tabular-nums text-maroon-deep">
              {counts ? counts.students : "—"}
            </p>
          </div>
          <div className="rounded-xl border border-sandstone-light bg-ivory-pure p-5 shadow-card col-span-2 sm:col-span-1">
            <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-charcoal-muted">Categories</p>
            <p className="mt-1.5 font-mono text-3xl font-semibold tabular-nums text-maroon-deep">
              {counts ? counts.categories : "—"}
            </p>
          </div>
        </div>

        <div className="mt-8 space-y-3">
          {loading ? (
            <div className="flex items-center gap-2 rounded-2xl border border-sandstone-light bg-ivory-pure p-6 text-sm text-charcoal-muted shadow-card">
              <Loader2 className="h-4 w-4 animate-spin text-maroon" aria-hidden="true" />
              Loading reports...
            </div>
          ) : reports.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-sandstone bg-ivory-pure p-6 text-sm text-charcoal-muted">
              No pending reports.
            </p>
          ) : (
            reports.map((r) => (
              <div
                key={r.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-sandstone-light bg-ivory-pure p-4 shadow-card"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-editorial text-xl font-semibold text-maroon-deep">
                      {r.listingTitle ?? r.reportedUserName ?? "Reported item"}
                    </p>
                    <span className="rounded-full border border-brass/40 bg-ivory-warm px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-maroon-deep">
                      {r.status}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-charcoal-soft">
                    {r.reason}
                    {r.details ? ` · ${r.details}` : ""}
                  </p>
                  <p className="mt-1 text-[11px] text-charcoal-muted">
                    Reported by {r.reporterName} · {new Date(r.createdAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {r.listingId && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="rounded-full"
                      onClick={() => handleHideListing(r.listingId!)}
                    >
                      Hide
                    </Button>
                  )}
                  {r.reportedUserId && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="rounded-full"
                      onClick={() => handleBlockUser(r.reportedUserId!)}
                    >
                      Block user
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="rounded-full"
                    onClick={() => resolve(r.id, "dismiss")}
                  >
                    Dismiss
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-full"
                    onClick={() => resolve(r.id, "remove")}
                  >
                    Remove
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* No-show reports queue */}
        <h2 className="mt-10 font-editorial text-2xl font-semibold text-maroon-deep">
          No-Show Reports
        </h2>
        <div className="mt-3 space-y-3">
          {noShows.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-sandstone bg-ivory-pure p-6 text-sm text-charcoal-muted">
              No pending no-show reports.
            </p>
          ) : (
            noShows.map((n) => (
              <div
                key={n.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-sandstone-light bg-ivory-pure p-4 shadow-card"
              >
                <div>
                  <p className="font-editorial text-xl font-semibold text-maroon-deep">
                    {n.buyerName} · {n.listingTitle}
                  </p>
                  <p className="text-xs text-charcoal-muted">
                    {n.reason} ({n.status})
                    {n.disputeNote ? ` · Dispute: ${n.disputeNote}` : ""}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="rounded-full"
                    onClick={() => handleResolveNoShow(n.id, "dismiss")}
                  >
                    Dismiss
                  </Button>
                  <Button
                    variant="gradient"
                    size="sm"
                    className="rounded-full"
                    onClick={() => handleResolveNoShow(n.id, "uphold")}
                  >
                    Uphold
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </AppLayout>
  );
}
