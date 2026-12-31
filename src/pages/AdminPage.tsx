import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2, RotateCcw, Shield, ShieldAlert } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { ApiClientError } from "@/lib/api";
import {
  adminBlockUser,
  adminHideListing,
  adminRestoreListing,
  adminRestoreRequest,
  enterAdminMode,
  getAdminCounts,
  getNoShowReports,
  getOpenReports,
  getRemovedItems,
  resolveNoShowReport,
  resolveReport,
  type AdminCounts,
  type AdminNoShow,
  type AdminReport,
  type RemovedListingItem,
  type RemovedRequestItem,
} from "@/services/adminService";
import { cn } from "@/lib/utils";

type AdminTab = "queue" | "removed";

export function AdminPage() {
  const { adminModeActive, setAdminModeState, handleAdminModeExpired } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState<AdminTab>("queue");
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [noShows, setNoShows] = useState<AdminNoShow[]>([]);
  const [counts, setCounts] = useState<AdminCounts | null>(null);
  const [removedListings, setRemovedListings] = useState<RemovedListingItem[]>([]);
  const [removedRequests, setRemovedRequests] = useState<RemovedRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [entering, setEntering] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleApiErr = useCallback(
    (err: unknown, fallback: string) => {
      if (err instanceof ApiClientError && err.code === "ADMIN_MODE_EXPIRED") {
        handleAdminModeExpired();
        return;
      }
      setError(err instanceof Error ? err.message : fallback);
    },
    [handleAdminModeExpired]
  );

  const load = useCallback(async () => {
    if (!adminModeActive) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [nextReports, nextNoShows, nextCounts, nextRemoved] = await Promise.all([
        getOpenReports(),
        getNoShowReports(),
        getAdminCounts(),
        getRemovedItems(),
      ]);
      setReports(nextReports);
      setNoShows(nextNoShows);
      setCounts(nextCounts);
      setRemovedListings(nextRemoved.listings);
      setRemovedRequests(nextRemoved.requests);
      if (nextRemoved.adminModeUntil) setAdminModeState(true, nextRemoved.adminModeUntil);
    } catch (err) {
      handleApiErr(err, "Could not load the moderation queue.");
    } finally {
      setLoading(false);
    }
  }, [adminModeActive, handleApiErr, setAdminModeState]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleEnterMode = async () => {
    setEntering(true);
    setError(null);
    try {
      const res = await enterAdminMode();
      setAdminModeState(res.adminModeActive, res.adminModeUntil);
    } catch (err) {
      if (err instanceof ApiClientError && err.code === "REAUTH_REQUIRED") {
        setError("Your session is older than 12 hours. Please sign in again.");
        setTimeout(() => navigate("/login"), 1200);
      } else {
        setError(err instanceof Error ? err.message : "Could not enter admin mode.");
      }
    } finally {
      setEntering(false);
    }
  };

  const resolve = async (id: string, action: "remove" | "dismiss") => {
    const previous = reports;
    setReports((prev) => prev.filter((r) => r.id !== id));
    setCounts((prev) => (prev ? { ...prev, openReports: Math.max(0, prev.openReports - 1) } : prev));
    try {
      await resolveReport(id, action);
    } catch (err) {
      setReports(previous);
      handleApiErr(err, "Could not update the report.");
    }
  };

  const handleHideListing = async (listingId: string) => {
    try {
      await adminHideListing(listingId);
    } catch (err) {
      handleApiErr(err, "Could not hide listing.");
    }
  };

  const handleBlockUser = async (userId: string) => {
    try {
      await adminBlockUser(userId, true);
    } catch (err) {
      handleApiErr(err, "Could not block user.");
    }
  };

  const handleResolveNoShow = async (id: string, action: "uphold" | "dismiss") => {
    const previous = noShows;
    setNoShows((prev) => prev.filter((n) => n.id !== id));
    try {
      await resolveNoShowReport(id, action);
    } catch (err) {
      setNoShows(previous);
      handleApiErr(err, "Could not resolve no-show report.");
    }
  };

  const handleRestoreListing = async (id: string) => {
    setBusyId(`l-${id}`);
    setError(null);
    setFeedback(null);
    try {
      const res = await adminRestoreListing(id);
      if (res.adminModeUntil) setAdminModeState(true, res.adminModeUntil);
      setRemovedListings((prev) => prev.filter((x) => x.id !== id));
      setFeedback("Listing restored and visible in Browse again.");
    } catch (err) {
      handleApiErr(err, "Could not restore listing.");
    } finally {
      setBusyId(null);
    }
  };

  const handleRestoreRequest = async (id: string) => {
    setBusyId(`r-${id}`);
    setError(null);
    setFeedback(null);
    try {
      const res = await adminRestoreRequest(id);
      if (res.adminModeUntil) setAdminModeState(true, res.adminModeUntil);
      setRemovedRequests((prev) => prev.filter((x) => x.id !== id));
      setFeedback("Request restored and visible on the board again.");
    } catch (err) {
      handleApiErr(err, "Could not restore request.");
    } finally {
      setBusyId(null);
    }
  };

  const totalRemoved = removedListings.length + removedRequests.length;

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
          <p role="alert" className="mt-4 rounded-2xl border border-maroon/40 bg-maroon/10 p-4 text-sm text-maroon-deep">
            {error}
          </p>
        )}

        {feedback && (
          <p role="status" className="mt-4 rounded-2xl border border-river/35 bg-river-tint p-4 text-sm text-river-deep">
            {feedback}
          </p>
        )}

        {!adminModeActive ? (
          <div className="mt-6 rounded-2xl border border-amber-300 bg-amber-50 p-6 space-y-4">
            <div className="flex items-start gap-3">
              <ShieldAlert className="h-5 w-5 shrink-0 text-amber-800 mt-0.5" />
              <div>
                <h2 className="font-editorial text-2xl font-semibold text-amber-950">
                  Admin mode is off
                </h2>
                <p className="mt-1 text-sm text-amber-900">
                  Turn on Admin mode (from the button below or your avatar menu) to review reports and remove or restore listings and requests. Sessions older than 12 hours must sign in again.
                </p>
              </div>
            </div>
            <Button
              variant="default"
              className="rounded-full bg-red-800 hover:bg-red-900 border-red-900"
              onClick={handleEnterMode}
              disabled={entering}
            >
              {entering && <Loader2 className="h-4 w-4 animate-spin" />}
              Enter Admin mode
            </Button>
          </div>
        ) : (
          <>
            <div className="mt-6 inline-flex flex-wrap gap-1 rounded-full border border-sandstone bg-ivory-pure p-1">
              <button
                type="button"
                onClick={() => setTab("queue")}
                className={cn(
                  "min-h-[40px] rounded-full px-4 py-1.5 text-xs font-semibold transition-colors",
                  tab === "queue" ? "bg-maroon text-ivory" : "text-charcoal-soft hover:text-maroon"
                )}
              >
                Reports Queue
              </button>
              <button
                type="button"
                onClick={() => setTab("removed")}
                className={cn(
                  "min-h-[40px] rounded-full px-4 py-1.5 text-xs font-semibold transition-colors",
                  tab === "removed" ? "bg-maroon text-ivory" : "text-charcoal-soft hover:text-maroon"
                )}
              >
                Removed items ({totalRemoved})
              </button>
            </div>

            {tab === "queue" ? (
              <>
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
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-editorial text-xl font-semibold text-maroon-deep [overflow-wrap:anywhere]">
                              {r.listingTitle ?? r.reportedUserName ?? "Reported item"}
                            </p>
                            <span className="rounded-full border border-brass/40 bg-ivory-warm px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-maroon-deep">
                              {r.status}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-charcoal-soft [overflow-wrap:anywhere]">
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
                        <div className="min-w-0">
                          <p className="font-editorial text-xl font-semibold text-maroon-deep [overflow-wrap:anywhere]">
                            {n.buyerName} · {n.listingTitle}
                          </p>
                          <p className="text-xs text-charcoal-muted [overflow-wrap:anywhere]">
                            {n.reason} ({n.status})
                            {n.disputeNote ? ` · Dispute: ${n.disputeNote}` : ""}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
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
              </>
            ) : (
              <div className="mt-6 space-y-8">
                <section>
                  <h2 className="font-editorial text-2xl font-semibold text-maroon-deep mb-3">
                    Removed listings ({removedListings.length})
                  </h2>
                  {removedListings.length === 0 ? (
                    <p className="rounded-2xl border border-dashed border-sandstone bg-ivory-pure p-6 text-sm text-charcoal-muted">
                      No removed listings.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {removedListings.map((item) => (
                        <div
                          key={item.id}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-sandstone-light bg-ivory-pure p-4 shadow-card"
                        >
                          <div className="min-w-0">
                            <p className="font-editorial text-xl font-semibold text-maroon-deep [overflow-wrap:anywhere]">
                              {item.title}
                            </p>
                            <p className="text-xs text-charcoal-soft [overflow-wrap:anywhere]">
                              ₹{item.price} · {item.category} · by {item.ownerName}
                            </p>
                            <p className="mt-1 text-xs text-red-800 [overflow-wrap:anywhere]">
                              Reason: {item.removalReason || "—"}
                            </p>
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            className="rounded-full shrink-0"
                            disabled={busyId === `l-${item.id}`}
                            onClick={() => handleRestoreListing(item.id)}
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            {busyId === `l-${item.id}` ? "Restoring..." : "Restore"}
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <section>
                  <h2 className="font-editorial text-2xl font-semibold text-maroon-deep mb-3">
                    Removed requests ({removedRequests.length})
                  </h2>
                  {removedRequests.length === 0 ? (
                    <p className="rounded-2xl border border-dashed border-sandstone bg-ivory-pure p-6 text-sm text-charcoal-muted">
                      No removed requests.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {removedRequests.map((req) => (
                        <div
                          key={req.id}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-sandstone-light bg-ivory-pure p-4 shadow-card"
                        >
                          <div className="min-w-0">
                            <p className="font-editorial text-xl font-semibold text-maroon-deep [overflow-wrap:anywhere]">
                              {req.title}
                            </p>
                            <p className="text-xs text-charcoal-soft [overflow-wrap:anywhere]">
                              Budget ₹{req.budget} · {req.category} · by {req.ownerName}
                            </p>
                            <p className="mt-1 text-xs text-red-800 [overflow-wrap:anywhere]">
                              Reason: {req.removalReason || "—"}
                            </p>
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            className="rounded-full shrink-0"
                            disabled={busyId === `r-${req.id}`}
                            onClick={() => handleRestoreRequest(req.id)}
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            {busyId === `r-${req.id}` ? "Restoring..." : "Restore"}
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            )}
          </>
        )}
      </div>
    </AppLayout>
  );
}
