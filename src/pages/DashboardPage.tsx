import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Check, MapPin, Pause, Play, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { StatusBadge } from "@/components/live-availability/StatusBadge";
import { EmptyState } from "@/components/states/StateViews";
import { Button } from "@/components/ui/button";
import { CountdownBadge } from "@/components/ui/CountdownBadge";
import { TiltCard } from "@/components/ui/TiltCard";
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
    <TiltCard maxTilt={3.5} className="rounded-xl">
      <div className="h-full rounded-xl border border-sandstone-light bg-ivory-pure p-5 shadow-card">
        <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-charcoal-muted">
          {label}
        </p>
        <p className={cn("mt-1.5 font-mono text-3xl font-semibold tabular-nums text-maroon-deep", accent)}>
          {value}
        </p>
      </div>
    </TiltCard>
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
                    "shrink-0 min-h-[44px] lg:min-h-0 rounded-full px-4 py-2 text-left text-xs font-semibold transition-colors",
                    tab === t
                      ? "bg-maroon text-ivory shadow-sm"
                      : "border border-sandstone-light bg-ivory-pure text-charcoal-soft hover:border-brass hover:text-maroon"
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
          </aside>

          <div className="flex-1 min-w-0">
            {actionError && (
              <p className="mb-4 rounded-xl border border-maroon/40 bg-maroon/10 px-4 py-2.5 text-xs text-maroon-deep">
                {actionError}
              </p>
            )}
            {tab === "Overview" && (
              <div className="space-y-6">
                <div className="flex flex-col gap-4 rounded-2xl border border-brass/30 bg-maroon-deep p-6 sm:p-8 text-ivory shadow-heritage sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-4">
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-brass/60 bg-maroon font-editorial text-2xl font-semibold text-brass-pale">
                      {user?.initials ?? "P"}
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h1 className="font-editorial text-3xl sm:text-4xl font-semibold leading-none text-ivory">
                          Hey, {user?.name.split(" ")[0] ?? "Student"}
                        </h1>
                        <span className="inline-flex items-center gap-1 rounded-full border border-brass/40 bg-brass/15 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-brass-pale">
                          <ShieldCheck className="h-3 w-3" />
                          Verified
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs sm:text-sm text-ivory/75">
                        {[user?.hostelName, user?.departmentName, user?.year]
                          .filter(Boolean)
                          .join(" · ") || "Verified campus member"}
                      </p>
                    </div>
                  </div>
                  <Link
                    to="/sell"
                    className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full bg-brass px-5 py-2.5 text-xs sm:text-sm font-semibold text-maroon-deep shadow-brass transition-colors hover:bg-brass-light"
                  >
                    <Plus className="h-4 w-4" />
                    <span>List an item</span>
                  </Link>
                </div>

                {needsOnboarding && (
                  <div className="flex flex-col gap-3 rounded-2xl border border-brass/50 bg-ivory-warm px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm text-maroon-deep">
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
                  <div className="rounded-2xl border border-brass/45 bg-ivory-pure p-5 shadow-card">
                    <h2 className="font-editorial text-2xl font-semibold text-maroon-deep">
                      Action needed
                    </h2>
                    <div className="mt-3 space-y-3">
                      {activeReservations.map((r) => (
                        <div
                          key={r.id}
                          className="rounded-xl border border-sandstone-light bg-ivory p-4"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <Link
                              to={`/listing/${r.listingId}`}
                              className="truncate font-editorial text-lg font-semibold text-maroon-deep hover:underline"
                            >
                              {r.listing?.title ?? "Listing"}
                            </Link>
                            <div className="flex shrink-0 items-center gap-2">
                              {r.expiresAt && (
                                <CountdownBadge
                                  expiresAt={r.expiresAt}
                                  compact
                                  className="rounded-full border border-sandstone bg-ivory-pure px-2.5 py-0.5 text-[10px]"
                                />
                              )}
                              <span className="rounded-full border border-brass/45 bg-brass/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-maroon-deep">
                                {r.role === "seller" ? "Buyer waiting" : "Reserved"}
                              </span>
                            </div>
                          </div>
                          <p className="mt-1 text-[11px] text-charcoal-muted">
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
                          className="rounded-xl border border-sandstone-light bg-ivory p-4"
                        >
                          <Link
                            to={`/listing/${n.listingId}`}
                            className="font-editorial text-lg font-semibold text-maroon-deep hover:underline"
                          >
                            Is this still available?
                          </Link>
                          <p className="mt-1 text-[11px] text-charcoal-muted">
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
                    <Button variant="gradient" className="rounded-full">Post new listing</Button>
                  </Link>
                  <Link to="/requests">
                    <Button variant="ghost" className="rounded-full">View buyer requests</Button>
                  </Link>
                </div>
              </div>
            )}

            {tab === "My Listings" && (
              <div className="space-y-3">
                <h2 className="font-editorial text-3xl font-semibold text-maroon-deep mb-4">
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
                      className="rounded-2xl border border-sandstone-light bg-ivory-pure p-4 shadow-card"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <Link
                              to={`/listing/${item.id}`}
                              className="truncate font-editorial text-xl font-semibold text-maroon-deep hover:underline"
                            >
                              {item.title}
                            </Link>
                            <StatusBadge status={item.status} />
                          </div>
                          <p className="mt-1 text-xs text-charcoal-muted inline-flex items-center gap-1">
                            <span className="font-mono font-semibold text-charcoal">₹{item.price}</span>
                            <span aria-hidden="true">·</span>
                            <MapPin className="h-3 w-3 text-brass-dark" />
                            {item.pickupPoint}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {item.status !== "sold" && (
                            <>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="rounded-full"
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
                                className="rounded-full"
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
                            className="rounded-full"
                            aria-label={`Delete ${item.title}`}
                            onClick={() => handleDelete(item.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-maroon" />
                          </Button>
                        </div>
                      </div>

                      {/* Who reserved it + the seller's post-reservation actions. */}
                      {item.status === "reserved" && res && (
                        <div className="mt-3 rounded-xl border border-brass/45 bg-ivory-warm p-3">
                          <p className="text-xs font-semibold text-maroon-deep">
                            Reserved by {res.counterpart?.name ?? "a buyer"}
                            {res.counterpart?.hostel
                              ? ` · ${res.counterpart.hostel}`
                              : ""}
                          </p>
                          <p className="mt-1 text-[11px] text-charcoal-soft">
                            Meet: {res.meetupPoint || item.pickupPoint || "to confirm"}
                            {res.meetupTimeNote ? ` · ${res.meetupTimeNote}` : ""}
                          </p>
                          <div className="mt-2 flex flex-wrap gap-2">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="rounded-full"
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
                              className="rounded-full"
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
                              className="rounded-full"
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
                              className="rounded-full"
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
                <h2 className="font-editorial text-3xl font-semibold text-maroon-deep mb-4">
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
                        className="rounded-2xl border border-sandstone-light bg-ivory-pure p-4 shadow-card hover:border-brass transition-colors"
                      >
                        <StatusBadge status={item.status} />
                        <h3 className="mt-2 font-editorial text-xl font-semibold text-maroon-deep">
                          {item.title}
                        </h3>
                        <p className="font-mono text-sm font-semibold text-charcoal mt-1">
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
                <h2 className="font-editorial text-3xl font-semibold text-maroon-deep mb-4">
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
                        className="rounded-2xl border border-sandstone-light bg-ivory-pure p-4 shadow-card"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-editorial text-xl font-semibold text-maroon-deep">
                            {req.title}
                          </h3>
                          <span className="rounded-full border border-brass/45 bg-brass/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-maroon-deep">
                            {req.status}
                          </span>
                        </div>
                        <p className="mt-1 font-mono text-xs text-charcoal-muted">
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
                <h2 className="font-editorial text-3xl font-semibold text-maroon-deep mb-4">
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
                        className="rounded-2xl border border-sandstone-light bg-ivory-pure p-4 shadow-card"
                      >
                        <Link
                          to={`/listing/${r.listingId}`}
                          className="block hover:opacity-85"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="font-editorial text-xl font-semibold text-maroon-deep">
                              {r.listing?.title ?? "Listing"}
                            </h3>
                            <span className="rounded-full border border-sandstone bg-ivory-warm px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-maroon-deep">
                              {r.status}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-charcoal-muted">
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
                              className="rounded-full"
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
              <div className="rounded-2xl border border-sandstone bg-ivory-pure p-6 space-y-4 max-w-lg shadow-card">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-full border border-brass/50 bg-maroon font-editorial text-xl font-semibold text-brass-pale">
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
                    <h2 className="truncate font-editorial text-2xl font-semibold text-maroon-deep">
                      {user?.name}
                    </h2>
                    <p className="truncate text-xs text-charcoal-muted">{user?.email}</p>
                  </div>
                </div>

                <dl className="grid grid-cols-1 gap-y-2 border-t border-sandstone-light pt-4 text-sm text-charcoal-soft">
                  <div className="flex justify-between gap-4">
                    <dt className="text-charcoal-muted">Department</dt>
                    <dd className="text-right font-medium text-charcoal">
                      {user?.departmentName || "Not set"}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-charcoal-muted">Batch</dt>
                    <dd className="text-right font-medium text-charcoal">
                      {user?.batchYear ?? "Not set"}
                      {user?.year ? ` · ${user.year}` : ""}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-charcoal-muted">Hostel</dt>
                    <dd className="text-right font-medium text-charcoal">{user?.hostelName || "Not set"}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-charcoal-muted">Role</dt>
                    <dd className="text-right font-medium capitalize text-charcoal">{user?.role}</dd>
                  </div>
                </dl>

                <Link to="/onboarding">
                  <Button variant="ghost" size="sm" className="w-full rounded-full mt-2">
                    Edit my details
                  </Button>
                </Link>
                <p className="text-xs text-charcoal-muted">
                  This info comes from your IIT BHU student account and the
                  details you confirmed at sign-up. Saving changes updates both
                  the database and the interface.
                </p>
              </div>
            )}

            {loading && tab === "Overview" && (
              <p className="mt-4 text-xs text-charcoal-muted">Loading your stats...</p>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
