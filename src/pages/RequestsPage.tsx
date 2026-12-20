import { useEffect, useState } from "react";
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
import { cn } from "@/lib/utils";

export function RequestsPage() {
  const { user } = useAuth();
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
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#f5f5f7]">
              Can&apos;t find it? Ask campus.
            </h1>
            <p className="mt-1 text-sm text-[#a1a1aa]">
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
          <div className="mt-5 rounded-xl border border-[#22c55e]/35 bg-[#22c55e]/10 px-4 py-2.5 text-xs text-[#bbf7d0]">
            {feedback}
          </div>
        )}

        {/* Tabs & Controls */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-full border border-white/10 bg-[#12121a] p-1">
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
                    ? "bg-white/10 text-white"
                    : "text-[#a1a1aa] hover:text-white"
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Filter requests by category"
              className="h-9 rounded-xl border border-white/12 bg-[#12121a] px-3 text-xs text-[#f5f5f7]"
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
              className="h-9 rounded-xl border border-white/12 bg-[#12121a] px-3 text-xs text-[#f5f5f7]"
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
            <div className="grid gap-4 md:grid-cols-2">
              {requests.map((req) => (
                <article
                  key={req.id}
                  className="rounded-2xl border border-white/10 bg-[#12121a]/85 p-5 backdrop-blur-xl flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[10px] font-medium text-[#d4d4d8]">
                        {req.category}
                      </span>
                      <span
                        className={cn(
                          "rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase",
                          req.status === "matched"
                            ? "border-[#22c55e]/35 bg-[#22c55e]/12 text-[#4ade80]"
                            : "border-[#7c3aed]/35 bg-[#7c3aed]/15 text-[#c4b5fd]"
                        )}
                      >
                        {req.status}
                      </span>
                    </div>

                    <h2 className="mt-3 font-display text-lg font-bold text-[#f5f5f7]">
                      {req.title}
                    </h2>
                    <p className="mt-1.5 text-xs sm:text-sm text-[#a1a1aa]">
                      {req.description}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-[#d4d4d8]">
                      <span className="rounded-lg bg-[#ff7a18]/15 px-2.5 py-1 font-semibold text-[#ff9b54]">
                        Budget: ₹{req.budget}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#a1a1aa]">
                        <MapPin className="h-3.5 w-3.5 text-[#ff7a18]" />
                        {req.requesterName} · {req.hostelName}
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-white/[0.06] pt-3.5">
                    <span className="inline-flex items-center gap-1 text-[11px] text-[#a1a1aa]">
                      <Clock className="h-3.5 w-3.5" />
                      {req.daysLeft}d left
                    </span>

                    {req.status === "open" ? (
                      req.isMine ? (
                        <span className="text-xs font-medium text-[#71717a]">
                          Your request
                        </span>
                      ) : user ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openMatchPicker(req)}
                        >
                          <Sparkles className="h-3.5 w-3.5 text-[#ff7a18]" />
                          I have this
                        </Button>
                      ) : null
                    ) : (
                      <span className="text-xs font-medium text-[#4ade80]">
                        Matched with listing
                      </span>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Slide-over Post Request Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/70">
          <div className="h-full w-full max-w-md border-l border-white/12 bg-[#12121a] p-6 overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-display text-xl font-bold text-[#f5f5f7]">
                Post a request
              </h2>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close request drawer"
                className="rounded-lg p-1.5 text-[#a1a1aa] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label htmlFor="req-item-input" className="mb-1 block text-xs font-medium text-[#d4d4d8]">
                  Item needed
                </label>
                <input
                  id="req-item-input"
                  required
                  value={item}
                  onChange={(e) => setItem(e.target.value)}
                  placeholder="e.g. Casio fx-991EX calculator"
                  className="h-11 w-full rounded-xl border border-white/12 bg-[#0a0a0f] px-3.5 text-sm text-[#f5f5f7]"
                />
              </div>

              <div>
                <label htmlFor="req-desc-input" className="mb-1 block text-xs font-medium text-[#d4d4d8]">
                  Details
                </label>
                <textarea
                  id="req-desc-input"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Condition preference, deadline, pickup area..."
                  className="w-full rounded-xl border border-white/12 bg-[#0a0a0f] p-3 text-sm text-[#f5f5f7]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="req-cat-input" className="mb-1 block text-xs font-medium text-[#d4d4d8]">
                    Category
                  </label>
                  <select
                    id="req-cat-input"
                    value={reqCat}
                    onChange={(e) => setReqCat(e.target.value as Category)}
                    className="h-11 w-full rounded-xl border border-white/12 bg-[#0a0a0f] px-3 text-sm text-[#f5f5f7]"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="req-budget-input" className="mb-1 block text-xs font-medium text-[#d4d4d8]">
                    Max budget (₹)
                  </label>
                  <input
                    id="req-budget-input"
                    type="number"
                    min={50}
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    className="h-11 w-full rounded-xl border border-white/12 bg-[#0a0a0f] px-3 text-sm text-[#f5f5f7]"
                  />
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-medium text-[#d4d4d8]">
                  Request expires in
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {([7, 14, 30] as const).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDaysTotal(d)}
                      className={cn(
                        "rounded-xl border py-2 text-xs font-semibold",
                        daysTotal === d
                          ? "border-[#7c3aed] bg-[#7c3aed]/20 text-white"
                          : "border-white/10 bg-[#0a0a0f] text-[#a1a1aa]"
                      )}
                    >
                      {d} days
                    </button>
                  ))}
                </div>
              </div>

              <Button type="submit" variant="gradient" size="lg" className="w-full mt-2">
                Post request
              </Button>
            </form>
          </div>
        </div>
      )}

      {/* "I have this" listing picker */}
      {matchTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md rounded-2xl border border-white/12 bg-[#12121a] p-6">
            <div className="mb-1 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#f5f5f7]">
                Offer a listing
              </h2>
              <button
                type="button"
                onClick={() => setMatchTarget(null)}
                aria-label="Close listing picker"
                className="rounded-lg p-1.5 text-[#a1a1aa] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mb-4 text-xs text-[#a1a1aa]">
              Pick one of your available listings to offer for{" "}
              <span className="text-[#e4e4e7]">{matchTarget.title}</span>. The
              requester is notified instantly.
            </p>

            {pickerLoading ? (
              <p className="flex items-center gap-2 text-xs text-[#a1a1aa]">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading your listings...
              </p>
            ) : myListings.length === 0 ? (
              <p className="rounded-xl border border-white/10 bg-[#0a0a0f] p-3 text-xs text-[#a1a1aa]">
                You have no available listings to offer. Post one first, then come
                back.
              </p>
            ) : (
              <div className="max-h-72 space-y-2 overflow-y-auto">
                {myListings.map((l) => (
                  <div
                    key={l.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0a0a0f] p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#f5f5f7]">
                        {l.title}
                      </p>
                      <p className="text-[11px] text-[#a1a1aa]">
                        ₹{l.price} · {l.pickupPoint}
                      </p>
                    </div>
                    <Button
                      variant="gradient"
                      size="sm"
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
    </AppLayout>
  );
}
