import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Check, Trash2 } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { StatusBadge } from "@/components/live-availability/StatusBadge";
import { EmptyState } from "@/components/states/StateViews";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import type { Listing } from "@/data/listings";
import {
  deleteListing,
  getListings,
  updateListingStatus,
} from "@/services/listingsService";
import { cn } from "@/lib/utils";

const TABS = ["Overview", "My Listings", "Saved", "Profile"] as const;
type Tab = (typeof TABS)[number];

export function DashboardPage() {
  const { user, savedIds, needsOnboarding } = useAuth();
  const [tab, setTab] = useState<Tab>("Overview");
  const [listings, setListings] = useState<Listing[]>([]);

  const load = async () => {
    const items = await getListings({ showSold: true });
    setListings(items);
  };

  useEffect(() => {
    load();
  }, []);

  const handleMarkSold = async (id: string) => {
    await updateListingStatus(id, "sold");
    load();
  };

  const handleDelete = async (id: string) => {
    await deleteListing(id);
    load();
  };

  const savedListings = listings.filter((i) => savedIds.includes(i.id));

  return (
    <AppLayout title="Dashboard">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 lg:flex-row">
          {/* Sidebar / Top Tabs */}
          <aside className="lg:w-56 shrink-0">
            <div className="flex lg:flex-col gap-1.5 overflow-x-auto pb-2 lg:pb-0">
              {TABS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTab(t)}
                  className={cn(
                    "shrink-0 rounded-xl px-4 py-2.5 text-left text-sm font-medium transition-colors",
                    tab === t
                      ? "bg-[#7c3aed]/20 text-white border border-[#7c3aed]/35"
                      : "text-[#a1a1aa] hover:bg-white/[0.04] hover:text-white"
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
          </aside>

          <div className="flex-1 min-w-0">
            {tab === "Overview" && (
              <div className="space-y-6">
                <div>
                  <h1 className="font-display text-3xl font-bold text-[#f5f5f7]">
                    Hey, {user?.name.split(" ")[0] ?? "Student"}
                  </h1>
                  <p className="mt-1 text-sm text-[#a1a1aa]">
                    {[user?.hostelName, user?.departmentName, user?.year]
                      .filter(Boolean)
                      .join(" · ") || "Verified campus member"}
                  </p>
                </div>

                {needsOnboarding && (
                  <div className="flex flex-col gap-3 rounded-2xl border border-[#ff7a18]/35 bg-[#ff7a18]/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm text-[#fed7aa]">
                      Finish your profile so buyers can find and trust you.
                    </p>
                    <Link to="/onboarding" className="shrink-0">
                      <Button variant="gradient" size="sm" className="rounded-full">
                        Complete profile
                      </Button>
                    </Link>
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  <div className="rounded-2xl border border-white/10 bg-[#12121a] p-5">
                    <p className="text-xs text-[#a1a1aa]">Active listings</p>
                    <p className="mt-1 font-display text-3xl font-bold text-[#f5f5f7]">
                      {listings.filter((i) => i.status === "available").length}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-[#12121a] p-5">
                    <p className="text-xs text-[#a1a1aa]">Saved items</p>
                    <p className="mt-1 font-display text-3xl font-bold text-[#f5f5f7]">
                      {savedIds.length}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-[#12121a] p-5 col-span-2 sm:col-span-1">
                    <p className="text-xs text-[#a1a1aa]">Sold items</p>
                    <p className="mt-1 font-display text-3xl font-bold text-[#4ade80]">
                      {listings.filter((i) => i.status === "sold").length}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <Link to="/sell">
                    <Button variant="gradient">Post new listing</Button>
                  </Link>
                  <Link to="/requests">
                    <Button variant="ghost">View buyer requests</Button>
                  </Link>
                </div>
              </div>
            )}

            {tab === "My Listings" && (
              <div className="space-y-3">
                <h2 className="font-display text-2xl font-bold text-[#f5f5f7] mb-4">
                  My Listings
                </h2>
                {listings.slice(0, 5).map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#12121a] p-4"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="truncate font-display text-base font-bold text-[#f5f5f7]">
                          {item.title}
                        </h3>
                        <StatusBadge status={item.status} />
                      </div>
                      <p className="mt-1 text-xs text-[#a1a1aa]">
                        ₹{item.price} · {item.enquiriesCount} enquiries ·{" "}
                        {item.pickupPoint}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {item.status !== "sold" && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleMarkSold(item.id)}
                        >
                          <Check className="h-3.5 w-3.5" />
                          Mark sold
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        aria-label={`Delete ${item.title}`}
                        onClick={() => handleDelete(item.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-[#f87171]" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {tab === "Saved" && (
              <div>
                <h2 className="font-display text-2xl font-bold text-[#f5f5f7] mb-4">
                  Saved Items
                </h2>
                {savedListings.length === 0 ? (
                  <EmptyState
                    title="No saved items yet"
                    description="Tap the heart on any listing in Browse to keep track of it."
                  />
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {savedListings.map((item) => (
                      <Link
                        key={item.id}
                        to={`/listing/${item.id}`}
                        className="rounded-2xl border border-white/10 bg-[#12121a] p-4 hover:border-white/25 transition-colors"
                      >
                        <StatusBadge status={item.status} />
                        <h3 className="mt-2 font-display text-base font-bold text-[#f5f5f7]">
                          {item.title}
                        </h3>
                        <p className="text-sm font-semibold text-[#f5f5f7] mt-1">
                          ₹{item.price}
                        </p>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === "Profile" && (
              <div className="rounded-2xl border border-white/10 bg-[#12121a] p-6 space-y-4 max-w-lg">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#7c3aed] to-[#ff7a18] font-display text-lg font-bold text-white">
                    {user?.initials}
                  </div>
                  <div className="min-w-0">
                    <h2 className="truncate font-display text-xl font-bold text-[#f5f5f7]">
                      {user?.name}
                    </h2>
                    <p className="truncate text-xs text-[#a1a1aa]">{user?.email}</p>
                  </div>
                </div>

                <dl className="grid grid-cols-1 gap-y-2 text-sm text-[#d4d4d8]">
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#a1a1aa]">Department</dt>
                    <dd className="text-right">
                      {user?.departmentName || "Not set"}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#a1a1aa]">Batch</dt>
                    <dd className="text-right">
                      {user?.batchYear ?? "Not set"}
                      {user?.year ? ` · ${user.year}` : ""}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#a1a1aa]">Hostel</dt>
                    <dd className="text-right">{user?.hostelName || "Not set"}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#a1a1aa]">Role</dt>
                    <dd className="text-right capitalize">{user?.role}</dd>
                  </div>
                </dl>

                <Link to="/onboarding">
                  <Button variant="ghost" size="sm" className="w-full">
                    Edit my details
                  </Button>
                </Link>
                <p className="text-xs text-[#71717a]">
                  This info comes from your IIT BHU student account and the
                  details you confirmed at sign-up.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
