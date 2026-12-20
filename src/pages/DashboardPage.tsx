import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Check, MapPin, Pause, Play, Trash2 } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { StatusBadge } from "@/components/live-availability/StatusBadge";
import { EmptyState } from "@/components/states/StateViews";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import type { Listing } from "@/data/listings";
import type { BuyerRequest } from "@/data/requests";
import type { AppNotification } from "@/data/notifications";
import {
  deleteListing,
  getListings,
  setListingPaused,
} from "@/services/listingsService";
import {
  answerAvailabilityCheck,
  confirmReceived,
  extendReservation,
  markListingSold,
  releaseReservation,
} from "@/services/listingActionsService";
import { getNotifications } from "@/services/notificationsService";
import {
  getDashboardCounts,
  getMyReservations,
  type DashboardCounts,
  type ReservationItem,
} from "@/services/profileService";
import { getSavedListings } from "@/services/savedService";
import { getRequests } from "@/services/requestsService";
import { cn } from "@/lib/utils";

const TABS = [
  "Overview",
  "My Listings",
  "Saved",
  "Requests",
  "Reservations",
  "Profile",
] as const;
type Tab = (typeof TABS)[number];

const EMPTY_COUNTS: DashboardCounts = {
  activeListings: 0,
  saved: 0,
  activeReservations: 0,
  unreadNotifications: 0,
  openRequests: 0,
};

function CountCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: number;
  accent?: string;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#12121a] p-5">
      <p className="text-xs text-[#a1a1aa]">{label}</p>
      <p className={cn("mt-1 font-display text-3xl font-bold text-[#f5f5f7]", accent)}>
        {value}
      </p>
    </div>
  );
}

export function DashboardPage() {
  const { user, needsOnboarding } = useAuth();
  const [tab, setTab] = useState<Tab>("Overview");
  const [counts, setCounts] = useState<DashboardCounts>(EMPTY_COUNTS);
  const [listings, setListings] = useState<Listing[]>([]);
  const [saved, setSaved] = useState<Listing[]>([]);
  const [requests, setRequests] = useState<BuyerRequest[]>([]);
  const [reservations, setReservations] = useState<ReservationItem[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionBusy, setActionBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Every row here is a real query scoped to the signed-in user by RLS.
  const load = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [c, mine, savedItems, myRequests, res, notifs] = await Promise.all([
        getDashboardCounts(),
        getListings({ sellerId: user.id, showSold: true }),
        getSavedListings(),
        getRequests({ onlyMine: true }),
        getMyReservations(),
        getNotifications(),
      ]);
      setCounts(c);
      setListings(mine);
      setSaved(savedItems);
      setRequests(myRequests);
      setReservations(res);
      setNotifications(notifs);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleMarkSold = async (id: string) => {
    await markListingSold(id);
    await load();
  };

  const handleTogglePause = async (id: string, paused: boolean) => {
    await setListingPaused(id, paused);
    await load();
  };

  const handleDelete = async (id: string) => {
    await deleteListing(id);
    await load();
  };

  // Runs a server-validated action, surfaces any error, then refetches.
  const runAction = async (
    key: string,
    fn: () => Promise<{ ok: boolean; message?: string } | void>
  ) => {
    setActionBusy(key);
    setActionError(null);
    try {
      const result = await fn();
      if (result && "ok" in result && !result.ok) {
        setActionError(result.message ?? "That action could not be completed.");
      }
      await load();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "That action failed.");
    } finally {
      setActionBusy(null);
    }
  };

  const nowMs = Date.now();
  const activeReservations = reservations.filter(
    (r) => r.status === "active" && new Date(r.expiresAt).getTime() > nowMs
  );
  // Latest live hold per listing, for the "reserved" rows in My Listings.
  const activeResByListing = new Map(activeReservations.map((r) => [r.listingId, r]));
  const staleChecks = notifications.filter(
    (n) => n.type === "listing_still_available_check" && !n.read && n.listingId
  );
  const hasActions = activeReservations.length > 0 || staleChecks.length > 0;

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
            {actionError && (
              <p className="mb-4 rounded-xl border border-[#ef4444]/40 bg-[#ef4444]/10 px-4 py-2.5 text-xs text-[#fca5a5]">
                {actionError}
              </p>
            )}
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
                  <CountCard label="Active listings" value={counts.activeListings} />
                  <CountCard label="Saved items" value={counts.saved} />
                  <CountCard
                    label="Active reservations"
                    value={counts.activeReservations}
                  />
                  <CountCard
                    label="Unread notifications"
                    value={counts.unreadNotifications}
                  />
                  <CountCard label="Open requests" value={counts.openRequests} />
                </div>

                {hasActions && (
                  <div className="rounded-2xl border border-[#ff7a18]/35 bg-[#ff7a18]/[0.07] p-5">
                    <h2 className="font-display text-lg font-bold text-[#f5f5f7]">
                      Action needed
                    </h2>
                    <div className="mt-3 space-y-3">
                      {activeReservations.map((r) => (
                        <div
                          key={r.id}
                          className="rounded-xl border border-white/10 bg-[#0a0a0f]/70 p-4"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <Link
                              to={`/listing/${r.listingId}`}
                              className="truncate font-display text-sm font-bold text-[#f5f5f7] hover:text-[#c4b5fd]"
                            >
                              {r.listing?.title ?? "Listing"}
                            </Link>
                            <span className="shrink-0 rounded-full border border-white/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase text-[#d4d4d8]">
                              {r.role === "seller" ? "Buyer waiting" : "Reserved"}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-[#a1a1aa]">
                            {r.role === "seller"
                              ? "A buyer reserved your item."
                              : "You reserved this item. Confirm once you have it."}
                            {r.meetupPoint ? ` · Meet: ${r.meetupPoint}` : ""}
                          </p>
                          <div className="mt-3 flex flex-wrap gap-2">
                            {r.role === "seller" ? (
                              <>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  disabled={actionBusy !== null}
                                  onClick={() =>
                                    runAction(`rel-${r.id}`, () =>
                                      releaseReservation(r.listingId)
                                    )
                                  }
                                >
                                  Release
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  disabled={actionBusy !== null}
                                  onClick={() =>
                                    runAction(`ext-${r.id}`, () =>
                                      extendReservation(r.listingId)
                                    )
                                  }
                                >
                                  Extend 24h
                                </Button>
                                <Button
                                  size="sm"
                                  variant="gradient"
                                  disabled={actionBusy !== null}
                                  onClick={() =>
                                    runAction(`sold-${r.id}`, () =>
                                      markListingSold(r.listingId, r.buyerId)
                                    )
                                  }
                                >
                                  Mark sold to buyer
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  disabled={actionBusy !== null}
                                  onClick={() =>
                                    runAction(`soldout-${r.id}`, () =>
                                      markListingSold(r.listingId, null)
                                    )
                                  }
                                >
                                  Sold elsewhere
                                </Button>
                              </>
                            ) : (
                              <>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  disabled={actionBusy !== null}
                                  onClick={() =>
                                    runAction(`can-${r.id}`, () =>
                                      releaseReservation(r.listingId)
                                    )
                                  }
                                >
                                  Cancel reservation
                                </Button>
                                <Button
                                  size="sm"
                                  variant="gradient"
                                  disabled={actionBusy !== null}
                                  onClick={() =>
                                    runAction(`rcv-${r.id}`, () =>
                                      confirmReceived(r.listingId)
                                    )
                                  }
                                >
                                  Confirm received
                                </Button>
                              </>
                            )}
                          </div>
                        </div>
                      ))}

                      {staleChecks.map((n) => (
                        <div
                          key={n.id}
                          className="rounded-xl border border-white/10 bg-[#0a0a0f]/70 p-4"
                        >
                          <Link
                            to={`/listing/${n.listingId}`}
                            className="font-display text-sm font-bold text-[#f5f5f7] hover:text-[#c4b5fd]"
                          >
                            Is this still available?
                          </Link>
                          <p className="mt-1 text-[11px] text-[#a1a1aa]">
                            {n.body || "Buyers saw this listing a while ago."}
                          </p>
                          <div className="mt-3 flex flex-wrap gap-2">
                            <Button
                              size="sm"
                              variant="gradient"
                              disabled={actionBusy !== null}
                              onClick={() =>
                                runAction(`yes-${n.id}`, () =>
                                  answerAvailabilityCheck(n.listingId!, true)
                                )
                              }
                            >
                              Yes, still available
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={actionBusy !== null}
                              onClick={() =>
                                runAction(`no-${n.id}`, () =>
                                  answerAvailabilityCheck(n.listingId!, false)
                                )
                              }
                            >
                              No, pause it
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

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
                {listings.length === 0 ? (
                  <EmptyState
                    title="You haven't listed anything yet"
                    description="Post your first item and it will appear here with live status."
                    actionLabel="Post a listing"
                    onAction={() => {
                      window.location.href = "/sell";
                    }}
                  />
                ) : (
                  listings.map((item) => {
                    const res = activeResByListing.get(item.id);
                    return (
                    <div
                      key={item.id}
                      className="rounded-2xl border border-white/10 bg-[#12121a] p-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <Link
                              to={`/listing/${item.id}`}
                              className="truncate font-display text-base font-bold text-[#f5f5f7] hover:text-[#c4b5fd]"
                            >
                              {item.title}
                            </Link>
                            <StatusBadge status={item.status} />
                          </div>
                          <p className="mt-1 text-xs text-[#a1a1aa] inline-flex items-center gap-1">
                            ₹{item.price}
                            <span aria-hidden="true">·</span>
                            <MapPin className="h-3 w-3 text-[#ff7a18]" />
                            {item.pickupPoint}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {item.status !== "sold" && (
                            <>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() =>
                                  handleTogglePause(item.id, item.status !== "paused")
                                }
                              >
                                {item.status === "paused" ? (
                                  <>
                                    <Play className="h-3.5 w-3.5" />
                                    Resume
                                  </>
                                ) : (
                                  <>
                                    <Pause className="h-3.5 w-3.5" />
                                    Pause
                                  </>
                                )}
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleMarkSold(item.id)}
                              >
                                <Check className="h-3.5 w-3.5" />
                                Mark sold
                              </Button>
                            </>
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

                      {/* Who reserved it + the seller's post-reservation actions. */}
                      {item.status === "reserved" && res && (
                        <div className="mt-3 rounded-xl border border-[#f59e0b]/35 bg-[#f59e0b]/10 p-3">
                          <p className="text-xs text-[#fde68a]">
                            Reserved by {res.counterpart?.name ?? "a buyer"}
                            {res.counterpart?.hostel
                              ? ` · ${res.counterpart.hostel}`
                              : ""}
                          </p>
                          <p className="mt-1 text-[11px] text-[#d4d4d8]">
                            Meet: {res.meetupPoint || item.pickupPoint || "to confirm"}
                            {res.meetupTimeNote ? ` · ${res.meetupTimeNote}` : ""}
                          </p>
                          <div className="mt-2 flex flex-wrap gap-2">
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={actionBusy !== null}
                              onClick={() =>
                                runAction(`rel-${res.id}`, () =>
                                  releaseReservation(item.id)
                                )
                              }
                            >
                              Release
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={actionBusy !== null}
                              onClick={() =>
                                runAction(`ext-${res.id}`, () =>
                                  extendReservation(item.id)
                                )
                              }
                            >
                              Extend 24h
                            </Button>
                            <Button
                              size="sm"
                              variant="gradient"
                              disabled={actionBusy !== null}
                              onClick={() =>
                                runAction(`sold-${res.id}`, () =>
                                  markListingSold(item.id, res.buyerId)
                                )
                              }
                            >
                              Mark sold to {res.counterpart?.name ?? "this buyer"}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={actionBusy !== null}
                              onClick={() =>
                                runAction(`soldout-${res.id}`, () =>
                                  markListingSold(item.id, null)
                                )
                              }
                            >
                              Sold elsewhere
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                    );
                  })
                )}
              </div>
            )}

            {tab === "Saved" && (
              <div>
                <h2 className="font-display text-2xl font-bold text-[#f5f5f7] mb-4">
                  Saved Items
                </h2>
                {saved.length === 0 ? (
                  <EmptyState
                    title="No saved items yet"
                    description="Tap the heart on any listing in Browse to keep track of it."
                  />
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {saved.map((item) => (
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

            {tab === "Requests" && (
              <div>
                <h2 className="font-display text-2xl font-bold text-[#f5f5f7] mb-4">
                  My Requests
                </h2>
                {requests.length === 0 ? (
                  <EmptyState
                    title="No requests yet"
                    description="Post what you're looking for and get pinged when someone lists a match."
                    actionLabel="Post a request"
                    onAction={() => {
                      window.location.href = "/requests";
                    }}
                  />
                ) : (
                  <div className="space-y-3">
                    {requests.map((req) => (
                      <div
                        key={req.id}
                        className="rounded-2xl border border-white/10 bg-[#12121a] p-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-display text-base font-bold text-[#f5f5f7]">
                            {req.title}
                          </h3>
                          <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[10px] font-semibold uppercase text-[#d4d4d8]">
                            {req.status}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#a1a1aa]">
                          Budget ₹{req.budget} · {req.daysLeft}d left
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === "Reservations" && (
              <div>
                <h2 className="font-display text-2xl font-bold text-[#f5f5f7] mb-4">
                  Reservations
                </h2>
                {reservations.length === 0 ? (
                  <EmptyState
                    title="No reservations yet"
                    description="When you reserve an item or someone reserves yours, it shows up here."
                  />
                ) : (
                  <div className="space-y-3">
                    {reservations.map((r) => (
                      <div
                        key={r.id}
                        className="rounded-2xl border border-white/10 bg-[#12121a] p-4"
                      >
                        <Link
                          to={`/listing/${r.listingId}`}
                          className="block hover:text-[#c4b5fd]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="font-display text-base font-bold text-[#f5f5f7]">
                              {r.listing?.title ?? "Listing"}
                            </h3>
                            <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[10px] font-semibold uppercase text-[#d4d4d8]">
                              {r.status}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-[#a1a1aa]">
                            You are the {r.role} ·{" "}
                            {r.meetupPoint ? `Meet: ${r.meetupPoint}` : "Meetup to confirm"}
                          </p>
                        </Link>
                        {/* Buyer confirms receipt after the seller marked it
                            sold to them. */}
                        {r.listing?.buyerConfirmPending && (
                          <div className="mt-3 flex flex-wrap gap-2">
                            <Button
                              size="sm"
                              variant="gradient"
                              disabled={actionBusy !== null}
                              onClick={() =>
                                runAction(`rcv-${r.id}`, () =>
                                  confirmReceived(r.listingId)
                                )
                              }
                            >
                              <Check className="h-3.5 w-3.5" />
                              Confirm received
                            </Button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === "Profile" && (
              <div className="rounded-2xl border border-white/10 bg-[#12121a] p-6 space-y-4 max-w-lg">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#7c3aed] to-[#ff7a18] font-display text-lg font-bold text-white">
                    {user?.avatarUrl ? (
                      <img
                        src={user.avatarUrl}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      user?.initials
                    )}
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
                  details you confirmed at sign-up. Saving changes updates both
                  the database and the interface.
                </p>
              </div>
            )}

            {loading && tab === "Overview" && (
              <p className="mt-4 text-xs text-[#71717a]">Loading your stats...</p>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
