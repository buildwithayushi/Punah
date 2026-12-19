import { useCallback, useEffect, useState } from "react";
import { Loader2, Shield } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import {
  getAdminCounts,
  getOpenReports,
  setReportStatus,
  type AdminCounts,
  type AdminReport,
} from "@/services/adminService";

export function AdminPage() {
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [counts, setCounts] = useState<AdminCounts | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [nextReports, nextCounts] = await Promise.all([
        getOpenReports(),
        getAdminCounts(),
      ]);
      setReports(nextReports);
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

  const resolve = async (id: string, status: "resolved" | "dismissed") => {
    const previous = reports;
    setReports((prev) => prev.filter((r) => r.id !== id));
    setCounts((prev) => (prev ? { ...prev, openReports: Math.max(0, prev.openReports - 1) } : prev));
    try {
      await setReportStatus(id, status);
    } catch (err) {
      setReports(previous);
      setError(err instanceof Error ? err.message : "Could not update the report.");
    }
  };

  return (
    <AppLayout title="Admin Moderation">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="flex items-center gap-2 text-[#4ade80] text-xs font-semibold uppercase tracking-wider">
          <Shield className="h-4 w-4" />
          Moderation
        </div>
        <h1 className="mt-2 font-display text-3xl font-bold text-[#f5f5f7]">
          Moderation Queue
        </h1>

        {error && (
          <p className="mt-4 rounded-2xl border border-[#ef4444]/40 bg-[#ef4444]/10 p-4 text-sm text-[#fca5a5]">
            {error}
          </p>
        )}

        <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-white/10 bg-[#12121a] p-5">
            <p className="text-xs text-[#a1a1aa]">Open reports</p>
            <p className="mt-1 font-display text-3xl font-bold">
              {counts ? counts.openReports : "—"}
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#12121a] p-5">
            <p className="text-xs text-[#a1a1aa]">Active students</p>
            <p className="mt-1 font-display text-3xl font-bold">
              {counts ? counts.students : "—"}
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#12121a] p-5 col-span-2 sm:col-span-1">
            <p className="text-xs text-[#a1a1aa]">Categories</p>
            <p className="mt-1 font-display text-3xl font-bold">
              {counts ? counts.categories : "—"}
            </p>
          </div>
        </div>

        <div className="mt-8 space-y-3">
          {loading ? (
            <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-[#12121a] p-6 text-sm text-[#a1a1aa]">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Loading reports...
            </div>
          ) : reports.length === 0 ? (
            <p className="rounded-2xl border border-white/10 bg-[#12121a] p-6 text-sm text-[#a1a1aa]">
              No pending reports.
            </p>
          ) : (
            reports.map((r) => (
              <div
                key={r.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#12121a] p-4"
              >
                <div>
                  <p className="font-display text-base font-bold text-[#f5f5f7]">
                    {r.listingTitle ?? "Deleted listing"}
                  </p>
                  <p className="text-xs text-[#a1a1aa]">
                    {r.reason}
                    {r.details ? ` · ${r.details}` : ""}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => resolve(r.id, "dismissed")}
                  >
                    Dismiss
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => resolve(r.id, "resolved")}
                  >
                    Remove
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
