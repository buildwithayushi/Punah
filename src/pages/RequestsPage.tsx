import { lazy, Suspense, useEffect, useState } from "react";
import { Clock, Loader2, MapPin, Plus, Sparkles, X } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { EmptyState, ListingGridSkeleton } from "@/components/states/StateViews";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { CATEGORIES, type Category, type Listing } from "@/data/listings";
import type { BuyerRequest } from "@/data/requests";
import { createRequest, getRequests } from "@/services/requestsService";
import { getListings } from "@/services/listingsService";
import { iHaveThis } from "@/services/listingActionsService";
import type { RemoveTarget } from "@/components/admin/AdminModeUI";
import { cn } from "@/lib/utils";

const LazyAdminRemoveButton = lazy(() =>
  import("@/components/admin/AdminModeUI").then((m) => ({ default: m.AdminRemoveButton }))
);
const LazyAdminRemoveDialog = lazy(() =>
  import("@/components/admin/AdminModeUI").then((m) => ({ default: m.AdminRemoveDialog }))
);
const LazyAdminUndoToast = lazy(() =>
  import("@/components/admin/AdminModeUI").then((m) => ({ default: m.AdminUndoToast }))
);

export function RequestsPage() {
  const { user, isAdmin, adminModeActive } = useAuth();
  const canModerate = isAdmin && adminModeActive;
  const [removeTarget, setRemoveTarget] = useState<RemoveTarget | null>(null);
  const [undoTarget, setUndoTarget] = useState<RemoveTarget | null>(null);
  const [removedSnapshot, setRemovedSnapshot] = useState<Map<string, BuyerRequest>>(() => new Map());
  const [requests, setRequests] = useState<BuyerRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"all" | "mine">("all");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState<"newest" | "budget_desc" | "expiring">("newest");

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [item, setItem] = useState("");
  const [description, setDescription] = useState("");
  const [reqCat, setReqCat] = useState<Category>("Calculators");
  const [budget, setBudget] = useState("700");
  const [daysTotal, setDaysTotal] = useState<7 | 14 | 30>(14);
  const [feedback, setFeedback] = useState<string | null>(null);

  // "I have this" picker: a seller chooses which of their listings to offer.
  const [matchTarget, setMatchTarget] = useState<BuyerRequest | null>(null);
  const [myListings, setMyListings] = useState<Listing[]>([]);
  const [pickerLoading, setPickerLoading] = useState(false);
  const [offeringId, setOfferingId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    const data = await getRequests({
      onlyMine: tab === "mine",
      category,
      sort,
    });
    setRequests(data);
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, category, sort]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!item.trim()) return;
    await createRequest({
      title: item.trim(),
      description: description.trim(),
      category: reqCat,
      budget: Number(budget) || 500,
      daysTotal,
    });
    setItem("");
    setDescription("");
    setDrawerOpen(false);
    setFeedback("Request posted! You will be notified when someone lists a match.");
    load();
  };

  const openMatchPicker = async (req: BuyerRequest) => {
    if (!user) return;
    setMatchTarget(req);
    setPickerLoading(true);
    setMyListings([]);
    try {
      const mine = await getListings({
        sellerId: user.id,
        statuses: ["available"],
      });
      setMyListings(mine);
    } catch {
      setMyListings([]);
    } finally {
      setPickerLoading(false);
    }
  };

  const offerListing = async (listingId: string) => {
    if (!matchTarget) return;
    setOfferingId(listingId);
    setFeedback(null);
    try {
      const result = await iHaveThis(matchTarget.id, listingId);
      if (!result.ok) {
        setFeedback(result.message ?? "Could not offer that listing.");
      } else {
        setMatchTarget(null);
        setFeedback("Offer sent. The requester has been notified.");
        await load();
      }
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : "Could not offer that listing."
      );
    } finally {
      setOfferingId(null);
    }
  };

  return (
    <AppLayout title="Buyer Requests">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 border-b border-sandstone-light pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="font-mono text-[10.5px] uppercase tracking-[0.22em] text-brass-dark">
              Buyer Requests • Keyword Matching
            </div>
            <h1 className="mt-2 font-editorial text-4xl sm:text-5xl font-semibold text-maroon-deep">
              Can&apos;t find it? Ask campus.
            </h1>
            <p className="mt-1 text-sm text-charcoal-muted">
              Post what you need and get pinged when a student lists it.
            </p>
          </div>
          <Button
            variant="gradient"
            className="rounded-full"
            onClick={() => setDrawerOpen(true)}
          >
            <Plus className="h-4 w-4" />
            Post a request
          </Button>
        </div>

        {feedback && (
          <div className="mt-5 rounded-xl border border-river/35 bg-river-tint px-4 py-2.5 text-xs text-river-deep">
            {feedback}
          </div>
        )}

        {/* Tabs & Controls */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-full border border-sandstone bg-ivory-pure p-1">
            {[
              { id: "all", label: "All requests" },
              { id: "mine", label: "My requests" },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as "all" | "mine")}
                className={cn(
                  "rounded-full px-4 py-1.5 text-xs font-semibold transition-colors",
                  tab === t.id
                    ? "bg-maroon text-ivory"
                    : "text-charcoal-soft hover:text-maroon"
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Filter requests by category"
              className="h-11 sm:h-9 max-w-full rounded-full border border-sandstone bg-ivory-pure px-3.5 text-base sm:text-xs font-medium text-charcoal focus:border-maroon focus:outline-none"
            >
              <option value="All">All categories</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={sort}
              onChange={(e) =>
                setSort(e.target.value as "newest" | "budget_desc" | "expiring")
              }
              aria-label="Sort requests"
              className="h-11 sm:h-9 max-w-full rounded-full border border-sandstone bg-ivory-pure px-3.5 text-base sm:text-xs font-medium text-charcoal focus:border-maroon focus:outline-none"
            >
              <option value="newest">Newest</option>
              <option value="budget_desc">Highest budget</option>
              <option value="expiring">Expiring soon</option>
            </select>
          </div>
        </div>

        <div className="mt-6">
          {loading ? (
            <ListingGridSkeleton count={4} />
          ) : requests.length === 0 ? (
            <EmptyState
              title="No requests here yet"
              description="Post what you need so seniors and batchmates can reach out directly."
              actionLabel="Post a request"
              onAction={() => setDrawerOpen(true)}
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {requests.map((req) => (
                <article
                  key={req.id}
                  className="min-w-0 rounded-2xl border border-sandstone-light bg-ivory-pure p-5 shadow-card flex flex-col justify-between hover:border-brass transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full border border-sandstone-light bg-ivory-warm px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-maroon-deep">
                        {req.category}
                      </span>
                      <span
                        className={cn(
                          "rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em]",
                          req.status === "matched"
                            ? "border-river/35 bg-river-tint text-river-deep"
                            : "border-brass/45 bg-brass/15 text-brass-dark"
                        )}
                      >
                        {req.status}
                      </span>
                    </div>

                    <h2 className="mt-3 font-editorial text-2xl font-semibold text-maroon-deep">
                      {req.title}
                    </h2>
                    <p className="mt-1.5 text-xs sm:text-sm text-charcoal-soft">
                      {req.description}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center gap-3 text-xs">
                      <span className="rounded-full border border-brass/40 bg-brass/15 px-3 py-1 font-mono font-semibold text-maroon-deep">
                        Budget: ₹{req.budget}
                      </span>
                      <span className="inline-flex items-center gap-1 text-charcoal-muted">
                        <MapPin className="h-3.5 w-3.5 text-brass-dark" />
                        {req.requesterName} · {req.hostelName}
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-sandstone-light/80 pt-3.5">
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-charcoal-muted">
                      <Clock className="h-3.5 w-3.5 text-brass-dark" />
                      {req.daysLeft}d left
                    </span>

                    <div className="flex flex-wrap items-center gap-2">
                    {req.status === "open" ? (
                      req.isMine ? (
                        <span className="text-xs font-medium text-charcoal-light">
                          Your request
                        </span>
                      ) : user ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="rounded-full"
                          onClick={() => openMatchPicker(req)}
                        >
                          <Sparkles className="h-3.5 w-3.5 text-brass-dark" />
                          I have this
                        </Button>
                      ) : null
                    ) : (
                      <span className="text-xs font-semibold text-river-deep">
                        Matched with listing
                      </span>
                    )}
                    {canModerate && !req.isMine && (
                      <Suspense fallback={null}>
                        <LazyAdminRemoveButton
                          onClick={() =>
                            setRemoveTarget({ type: "request", id: req.id, title: req.title })
                          }
                        />
                      </Suspense>
                    )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Slide-over Post Request Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-maroon-darker/70 backdrop-blur-sm"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="h-full w-full max-w-md border-l border-sandstone bg-ivory-pure p-6 shadow-heritage overflow-y-auto"
          >
            <div className="flex items-center justify-between mb-6 border-b border-sandstone-light pb-4">
              <h2 className="font-editorial text-3xl font-semibold text-maroon-deep">
                Post a request
              </h2>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close request drawer"
                className="rounded-full p-1.5 text-charcoal-muted hover:bg-ivory-warm hover:text-maroon"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label htmlFor="req-item-input" className="mb-1 block text-xs font-semibold text-charcoal-soft">
                  Item needed
                </label>
                <input
                  id="req-item-input"
                  required
                  value={item}
                  onChange={(e) => setItem(e.target.value)}
                  placeholder="e.g. Casio fx-991EX calculator"
                  className="h-11 w-full rounded-xl border border-sandstone bg-ivory px-3.5 text-sm text-charcoal placeholder:text-charcoal-light focus:border-maroon focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="req-desc-input" className="mb-1 block text-xs font-semibold text-charcoal-soft">
                  Details
                </label>
                <textarea
                  id="req-desc-input"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Condition preference, deadline, pickup area..."
                  className="w-full rounded-xl border border-sandstone bg-ivory p-3 text-sm text-charcoal placeholder:text-charcoal-light focus:border-maroon focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="req-cat-input" className="mb-1 block text-xs font-semibold text-charcoal-soft">
                    Category
                  </label>
                  <select
                    id="req-cat-input"
                    value={reqCat}
                    onChange={(e) => setReqCat(e.target.value as Category)}
                    className="h-11 w-full rounded-xl border border-sandstone bg-ivory px-3 text-sm text-charcoal focus:border-maroon focus:outline-none"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="req-budget-input" className="mb-1 block text-xs font-semibold text-charcoal-soft">
                    Max budget (₹)
                  </label>
                  <input
                    id="req-budget-input"
                    type="number"
                    min={50}
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    className="h-11 w-full rounded-xl border border-sandstone bg-ivory px-3 text-sm font-mono text-charcoal focus:border-maroon focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold text-charcoal-soft">
                  Request expires in
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {([7, 14, 30] as const).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDaysTotal(d)}
                      className={cn(
                        "rounded-full border py-2 text-xs font-semibold transition-colors",
                        daysTotal === d
                          ? "border-maroon bg-maroon text-ivory"
                          : "border-sandstone-light bg-ivory text-charcoal-soft hover:border-brass"
                      )}
                    >
                      {d} days
                    </button>
                  ))}
                </div>
              </div>

              <Button type="submit" variant="gradient" size="lg" className="w-full rounded-full mt-2">
                Post request
              </Button>
            </form>
          </div>
        </div>
      )}

      {/* "I have this" listing picker */}
      {matchTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-maroon-darker/75 p-4 backdrop-blur-sm"
          onClick={() => setMatchTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-sandstone bg-ivory-pure p-6 shadow-heritage"
          >
            <div className="mb-1 flex items-center justify-between">
              <h2 className="font-editorial text-2xl font-semibold text-maroon-deep">
                Offer a listing
              </h2>
              <button
                type="button"
                onClick={() => setMatchTarget(null)}
                aria-label="Close listing picker"
                className="rounded-full p-1.5 text-charcoal-muted hover:bg-ivory-warm hover:text-maroon"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mb-4 text-xs text-charcoal-muted">
              Pick one of your available listings to offer for{" "}
              <span className="font-semibold text-maroon-deep">{matchTarget.title}</span>. The
              requester is notified instantly.
            </p>

            {pickerLoading ? (
              <p className="flex items-center gap-2 text-xs text-charcoal-muted">
                <Loader2 className="h-4 w-4 animate-spin text-maroon" />
                Loading your listings...
              </p>
            ) : myListings.length === 0 ? (
              <p className="rounded-xl border border-dashed border-sandstone bg-ivory p-4 text-xs text-charcoal-muted">
                You have no available listings to offer. Post one first, then come
                back.
              </p>
            ) : (
              <div className="max-h-72 space-y-2 overflow-y-auto">
                {myListings.map((l) => (
                  <div
                    key={l.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-sandstone-light bg-ivory p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-editorial text-lg font-semibold text-maroon-deep">
                        {l.title}
                      </p>
                      <p className="font-mono text-[11px] text-charcoal-muted">
                        ₹{l.price} · {l.pickupPoint}
                      </p>
                    </div>
                    <Button
                      variant="gradient"
                      size="sm"
                      className="rounded-full"
                      disabled={offeringId !== null}
                      onClick={() => offerListing(l.id)}
                    >
                      {offeringId === l.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        "Offer"
                      )}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
      {canModerate && (
        <Suspense fallback={null}>
          <LazyAdminRemoveDialog
            target={removeTarget}
            onClose={() => setRemoveTarget(null)}
            onRemoved={({ target }) => {
              const found = requests.find((r) => r.id === target.id);
              if (found) {
                setRemovedSnapshot((prev) => new Map(prev).set(target.id, found));
              }
              setRequests((prev) => prev.filter((r) => r.id !== target.id));
              setUndoTarget(target);
            }}
          />
          <LazyAdminUndoToast
            target={undoTarget}
            onDismiss={() => setUndoTarget(null)}
            onUndone={(target) => {
              const snap = removedSnapshot.get(target.id);
              if (snap) {
                setRequests((prev) => [snap, ...prev]);
              } else {
                void load();
              }
              setUndoTarget(null);
            }}
          />
        </Suspense>
      )}
    </AppLayout>
  );
}
