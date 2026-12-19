import { useState } from "react";
import { Shield } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";

const INITIAL_REPORTS = [
  { id: "rep-1", listing: "Bluetooth Speaker", reason: "Misleading listing", hostel: "Rajputana Hostel" },
  { id: "rep-2", listing: "Old Phone Charger", reason: "Suspicious user", hostel: "P.C. Ray Hostel" },
];

export function AdminPage() {
  const [reports, setReports] = useState(INITIAL_REPORTS);

  return (
    <AppLayout title="Admin Moderation">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="flex items-center gap-2 text-[#4ade80] text-xs font-semibold uppercase tracking-wider">
          <Shield className="h-4 w-4" />
          Admin Preview (UI Only)
        </div>
        <h1 className="mt-2 font-display text-3xl font-bold text-[#f5f5f7]">
          Moderation Queue
        </h1>

        <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-white/10 bg-[#12121a] p-5">
            <p className="text-xs text-[#a1a1aa]">Open reports</p>
            <p className="mt-1 font-display text-3xl font-bold">{reports.length}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#12121a] p-5">
            <p className="text-xs text-[#a1a1aa]">Verified users</p>
            <p className="mt-1 font-display text-3xl font-bold">850</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#12121a] p-5 col-span-2 sm:col-span-1">
            <p className="text-xs text-[#a1a1aa]">Categories</p>
            <p className="mt-1 font-display text-3xl font-bold">9</p>
          </div>
        </div>

        <div className="mt-8 space-y-3">
          {reports.length === 0 ? (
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
                    {r.listing}
                  </p>
                  <p className="text-xs text-[#a1a1aa]">
                    {r.reason} · {r.hostel}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setReports((prev) => prev.filter((x) => x.id !== r.id))}
                  >
                    Dismiss
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setReports((prev) => prev.filter((x) => x.id !== r.id))}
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
