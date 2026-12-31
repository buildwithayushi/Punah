import { lazy, Suspense, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Heart,
  LayoutGrid,
  List,
  MapPin,
  SlidersHorizontal,
  Star,
  X,
} from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { CategoryIllustration } from "@/components/ui/CategoryIllustration";
import { TiltCard } from "@/components/ui/TiltCard";
import {
  EmptyState,
  ErrorState,
  ListingGridSkeleton,
} from "@/components/states/StateViews";
import { StatusBadge } from "@/components/live-availability/StatusBadge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import {
  CATEGORIES,
  type ItemCondition,
  type Listing,
} from "@/data/listings";
import { getListings } from "@/services/listingsService";
import { getRequests } from "@/services/requestsService";
import { getHostels, type Hostel } from "@/services/hostelsService";
import type { BuyerRequest } from "@/data/requests";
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

const CONDITIONS: ItemCondition[] = ["New", "Like New", "Good", "Fair"];

export function BrowsePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, isAdmin, adminModeActive, savedIds, toggleSaved } = useAuth();
  const [removeTarget, setRemoveTarget] = useState<RemoveTarget | null>(null);
  const [undoTarget, setUndoTarget] = useState<RemoveTarget | null>(null);
  const [removedSnapshot, setRemovedSnapshot] = useState<Map<string, Listing>>(() => new Map());
  const canModerate = isAdmin && adminModeActive;

  const urlQuery = searchParams.get("q") ?? "";
  const [category, setCategory] = useState(searchParams.get("cat") ?? "All");
  const [conditions, setConditions] = useState<ItemCondition[]>([]);
  const [hostelId, setHostelId] = useState(searchParams.get("hostel") ?? "all");
  const [showSold, setShowSold] = useState(false);
  const [minPrice, setMinPrice] = useState<string>("");
  const [maxPrice, setMaxPrice] = useState<string>("");
  const [sort, setSort] = useState<"newest" | "price_asc" | "price_desc">(
    "newest"
  );
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  const [listings, setListings] = useState<Listing[]>([]);
  const [requests, setRequests] = useState<BuyerRequest[]>([]);
  const [hostels, setHostels] = useState<Hostel[]>([]);
  const [visibleCount, setVisibleCount] = useState(6);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getHostels().then(setHostels).catch(() => setHostels([]));
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [items, reqs] = await Promise.all([
        getListings({
          query: urlQuery,
          category,
          conditions,
          hostelId,
          showSold,
          minPrice: minPrice.trim() !== "" && Number(minPrice) >= 0 ? Number(minPrice) : undefined,
          maxPrice: maxPrice.trim() !== "" && Number(maxPrice) >= 0 ? Number(maxPrice) : undefined,
          sort,
        }),
        getRequests({ status: "open" }),
      ]);
      setListings(items);
      setRequests(reqs);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load listings.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlQuery, category, conditions, hostelId, showSold, minPrice, maxPrice, sort]);

  const toggleCondition = (cond: ItemCondition) => {
    setConditions((prev) =>
      prev.includes(cond) ? prev.filter((c) => c !== cond) : [...prev, cond]
    );
  };

  const clearFilters = () => {
    setCategory("All");
    setConditions([]);
    setHostelId("all");
    setShowSold(false);
    setMinPrice("");
    setMaxPrice("");
    setSort("newest");
    setSearchParams({}, { replace: true });
  };

  const filtersPanel = (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-maroon-deep">
          Refine Feed
        </h2>
        <button
          type="button"
          onClick={clearFilters}
          className="text-xs font-medium text-charcoal-muted hover:text-maroon hover:underline"
        >
          Clear all
        </button>
      </div>

      {/* Price range (blank = no limit) */}
      <div className="border-t border-sandstone-light/70 pt-5">
        <p className="mb-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-charcoal-soft">
          Price range (₹)
        </p>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min={0}
            max={1000000}
            inputMode="numeric"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            placeholder="Min"
            aria-label="Minimum price"
            className="h-9 w-full rounded-lg border border-sandstone bg-ivory px-2.5 text-xs text-charcoal placeholder:text-charcoal-light focus:border-maroon focus:outline-none"
          />
          <input
            type="number"
            min={0}
            max={1000000}
            inputMode="numeric"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder="Max"
            aria-label="Maximum price"
            className="h-9 w-full rounded-lg border border-sandstone bg-ivory px-2.5 text-xs text-charcoal placeholder:text-charcoal-light focus:border-maroon focus:outline-none"
          />
        </div>
      </div>

      {/* Condition */}
      <div className="border-t border-sandstone-light/70 pt-5">
        <p className="mb-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-charcoal-soft">
          Condition
        </p>
        <div className="space-y-2">
          {CONDITIONS.map((cond) => (
            <label
              key={cond}
              className="flex cursor-pointer items-center gap-2 text-xs text-charcoal-soft hover:text-maroon"
            >
              <input
                type="checkbox"
                checked={conditions.includes(cond)}
                onChange={() => toggleCondition(cond)}
                className="h-4 w-4 accent-maroon"
              />
              {cond}
            </label>
          ))}
        </div>
      </div>

      {/* Hostel */}
      <div className="border-t border-sandstone-light/70 pt-5">
        <label
          htmlFor="hostel-filter"
          className="mb-2 block font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-charcoal-soft"
        >
          Pickup hostel
        </label>
        <select
          id="hostel-filter"
          value={hostelId}
          onChange={(e) => setHostelId(e.target.value)}
          className="w-full rounded-xl border border-sandstone bg-ivory px-3 py-2 text-xs text-charcoal focus:border-maroon focus:outline-none"
        >
          <option value="all">All hostels</option>
          {hostels.map((h) => (
            <option key={h.id} value={h.id}>
              {h.name}
            </option>
          ))}
        </select>
      </div>

      {/* Show sold toggle */}
      <label className="flex cursor-pointer items-center justify-between border-t border-sandstone-light/70 pt-5 text-xs text-charcoal-soft">
        <span>Include sold items</span>
        <input
          type="checkbox"
          checked={showSold}
          onChange={(e) => setShowSold(e.target.checked)}
          className="h-4 w-4 accent-maroon"
        />
      </label>
    </div>
  );

  return (
    <AppLayout title="Browse Items">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Top Header + Search */}
        <div className="flex flex-col gap-4 border-b border-sandstone-light pb-6 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="font-mono text-[10.5px] uppercase tracking-[0.22em] text-brass-dark">
              Unified Campus Feed • IIT (BHU), Varanasi
            </div>
            <h1 className="mt-2 font-editorial text-4xl sm:text-5xl font-semibold text-maroon-deep">
              Browse campus listings
            </h1>
            <p className="mt-1 text-sm text-charcoal-muted">
              {loading ? "Loading items..." : `${listings.length} items found`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              role="group"
              aria-label="View mode"
              className="hidden sm:inline-flex items-center rounded-full border border-sandstone bg-ivory-pure p-1"
            >
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                aria-label="Grid view"
                aria-pressed={viewMode === "grid"}
                className={cn(
                  "flex h-8 w-8 items-center justify-center rounded-full transition-colors",
                  viewMode === "grid"
                    ? "bg-maroon text-ivory"
                    : "text-charcoal-muted hover:text-maroon"
                )}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                aria-label="List view"
                aria-pressed={viewMode === "list"}
                className={cn(
                  "flex h-8 w-8 items-center justify-center rounded-full transition-colors",
                  viewMode === "list"
                    ? "bg-maroon text-ivory"
                    : "text-charcoal-muted hover:text-maroon"
                )}
              >
                <List className="h-3.5 w-3.5" />
              </button>
            </div>

            <select
              value={sort}
              onChange={(e) =>
                setSort(e.target.value as "newest" | "price_asc" | "price_desc")
              }
              aria-label="Sort listings"
              className="h-10 rounded-full border border-sandstone bg-ivory-pure px-4 text-xs font-medium text-charcoal focus:border-maroon focus:outline-none"
            >
              <option value="newest">Newest</option>
              <option value="price_asc">Price: low to high</option>
              <option value="price_desc">Price: high to low</option>
            </select>

            <Button
              variant="ghost"
              size="sm"
              className="lg:hidden h-10 rounded-full"
              onClick={() => setMobileFiltersOpen(true)}
            >
              <SlidersHorizontal className="h-4 w-4" />
              Filters
            </Button>
          </div>
        </div>

        {/* Category Chips */}
        <div className="mt-6 flex gap-2 overflow-x-auto pb-2">
          {["All", ...CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={cn(
                "shrink-0 rounded-full border px-4 py-2.5 sm:px-3.5 sm:py-1.5 text-xs font-medium transition-colors",
                category === cat
                  ? "border-maroon bg-maroon text-ivory"
                  : "border-sandstone-light bg-ivory-pure text-charcoal-soft hover:border-maroon/50 hover:text-maroon"
              )}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Main Layout: Sidebar + Grid */}
        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <aside className="hidden lg:block lg:col-span-3 min-w-0">
            <div className="sticky top-24 rounded-2xl border border-sandstone-light bg-ivory-pure p-5 shadow-card">
              {filtersPanel}
            </div>
          </aside>

          <div className="min-w-0 lg:col-span-9">
            {loading ? (
              <ListingGridSkeleton count={6} />
            ) : error ? (
              <ErrorState message={error} onRetry={loadData} />
            ) : listings.length === 0 ? (
              <EmptyState
                title="No matching items right now"
                description="Try clearing a filter or post a request so sellers get notified the moment one is listed."
                actionLabel="Post a request for this item"
                onAction={() => {
                  window.location.href = "/requests";
                }}
              />
            ) : (
              <>
                <div
                  className={cn(
                    viewMode === "grid"
                      ? "grid gap-5 sm:grid-cols-2 xl:grid-cols-3"
                      : "flex flex-col gap-4"
                  )}
                >
                  {listings.slice(0, visibleCount).map((item, idx) => {
                    const isSaved = savedIds.includes(item.id);
                    const isSold = item.status === "sold";
                    const conditionDot =
                      item.condition === "New" || item.condition === "Like New"
                        ? "bg-river"
                        : item.condition === "Good"
                        ? "bg-brass"
                        : "bg-sandstone-deep";

                    if (viewMode === "list") {
                      return (
                        <motion.article
                          key={item.id}
                          initial={false}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: 0.22,
                            delay: Math.min(idx * 0.025, 0.16),
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          className={cn(
                            "group relative flex flex-col sm:flex-row overflow-hidden rounded-xl border border-sandstone-light bg-ivory-pure shadow-card transition-all duration-300 hover:border-brass/70 hover:shadow-card-hover",
                            isSold && "opacity-65"
                          )}
                        >
                          <Link
                            to={`/listing/${item.id}`}
                            className="relative block h-44 sm:h-auto sm:w-52 shrink-0 overflow-hidden bg-ivory-warm"
                          >
                            <CategoryIllustration
                              category={item.category}
                              imageUrl={item.thumbImages[0]}
                              alt={item.title}
                              size="md"
                            />
                            <div className="absolute top-3 left-3">
                              <StatusBadge status={item.status} />
                            </div>
                          </Link>

                          <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
                            <div>
                              <div className="flex items-center justify-between gap-2 text-[10.5px] uppercase tracking-[0.14em] text-charcoal-muted">
                                <span className="truncate font-medium text-brass-dark">
                                  {item.category}
                                </span>
                                <span className="inline-flex shrink-0 items-center gap-1.5 font-medium text-charcoal-soft">
                                  <span className={cn("h-1.5 w-1.5 rounded-full", conditionDot)} />
                                  {item.condition}
                                </span>
                              </div>
                              <Link to={`/listing/${item.id}`}>
                                <h3 className="mt-1.5 font-editorial text-2xl font-semibold leading-snug text-charcoal group-hover:text-maroon transition-colors">
                                  {item.title}
                                </h3>
                              </Link>
                              <div className="mt-2 flex flex-wrap items-baseline gap-2.5">
                                <span className="font-mono text-lg font-semibold tabular-nums text-maroon-deep">
                                  ₹{item.price}
                                </span>
                                {item.originalPrice && (
                                  <span className="font-mono text-xs tabular-nums text-charcoal-light line-through">
                                    ₹{item.originalPrice}
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-sandstone-light/70 pt-3">
                              <div className="flex flex-wrap items-center gap-3 text-xs text-charcoal-muted">
                                <span className="inline-flex items-center gap-1">
                                  <MapPin className="h-3.5 w-3.5 text-brass-dark" />
                                  {item.pickupPoint}
                                </span>
                                {item.sellerRatingCount > 0 && (
                                  <span className="inline-flex items-center gap-0.5 text-brass-dark">
                                    <Star className="h-3 w-3 fill-brass text-brass" />
                                    {item.sellerRatingAvg?.toFixed(1)}
                                  </span>
                                )}
                                <span className="font-mono text-[10.5px]">{item.postedLabel}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => toggleSaved(item.id)}
                                  aria-label={isSaved ? "Remove from saved" : "Save item"}
                                  className={cn(
                                    "flex h-8 w-8 items-center justify-center rounded-full border transition-colors",
                                    isSaved
                                      ? "border-maroon bg-maroon text-brass-pale"
                                      : "border-sandstone-light bg-ivory text-charcoal-soft hover:border-maroon hover:text-maroon"
                                  )}
                                >
                                  <Heart className={cn("h-3.5 w-3.5", isSaved && "fill-current")} />
                                </button>
                                <Link
                                  to={`/listing/${item.id}`}
                                  className="inline-flex items-center gap-1.5 rounded-lg bg-maroon px-4 py-2 text-xs font-semibold text-ivory hover:bg-maroon-deep transition-colors"
                                >
                                  <span>Details</span>
                                  <ArrowRight className="h-3.5 w-3.5" />
                                </Link>
                                {canModerate && user?.id !== item.sellerId && (
                                  <Suspense fallback={null}>
                                    <LazyAdminRemoveButton
                                      onClick={() =>
                                        setRemoveTarget({ type: "listing", id: item.id, title: item.title })
                                      }
                                    />
                                  </Suspense>
                                )}
                              </div>
                            </div>
                          </div>
                        </motion.article>
                      );
                    }

                    return (
                      <TiltCard key={item.id} maxTilt={3.5} className="rounded-xl">
                        <motion.article
                          initial={false}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: 0.25,
                            delay: Math.min(idx * 0.03, 0.2),
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          className={cn(
                            "group relative flex h-full flex-col overflow-hidden rounded-xl border border-sandstone-light bg-ivory-pure shadow-card transition-all duration-300 hover:border-brass/70 hover:shadow-card-hover",
                            isSold && "opacity-65"
                          )}
                        >
                          <Link
                            to={`/listing/${item.id}`}
                            className="relative block h-44 overflow-hidden bg-ivory-warm"
                          >
                            <CategoryIllustration
                              category={item.category}
                              imageUrl={item.thumbImages[0]}
                              alt={item.title}
                              size="md"
                            />
                            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-charcoal/40 via-transparent to-transparent" />
                            <div className="absolute top-3 left-3">
                              <StatusBadge status={item.status} />
                            </div>
                          </Link>

                          <button
                            type="button"
                            onClick={() => toggleSaved(item.id)}
                            aria-label={isSaved ? "Remove from saved" : "Save item"}
                            className={cn(
                              "absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-md transition-colors",
                              isSaved
                                ? "bg-maroon text-brass-pale shadow-sm"
                                : "bg-ivory-pure/90 text-charcoal-soft hover:bg-ivory-pure hover:text-maroon"
                            )}
                          >
                            <Heart
                              className={cn(
                                "h-4 w-4 transition-colors",
                                isSaved && "fill-current"
                              )}
                            />
                          </button>

                          <div className="flex flex-1 flex-col p-4">
                            <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-[0.14em] text-charcoal-muted">
                              <span className="truncate font-medium text-brass-dark">
                                {item.category}
                              </span>
                              <span className="inline-flex shrink-0 items-center gap-1 font-medium text-charcoal-soft">
                                <span className={cn("h-1.5 w-1.5 rounded-full", conditionDot)} />
                                {item.condition}
                              </span>
                            </div>

                            <Link to={`/listing/${item.id}`}>
                              <h3 className="mt-1.5 font-editorial text-[21px] font-semibold leading-[1.2] text-charcoal line-clamp-2 min-h-[2.6rem] group-hover:text-maroon transition-colors">
                                {item.title}
                              </h3>
                            </Link>
                            <div className="mt-2.5 flex items-baseline gap-2">
                              <span className="font-mono text-lg font-semibold tabular-nums text-maroon-deep">
                                ₹{item.price}
                              </span>
                              {item.originalPrice && (
                                <span className="font-mono text-xs tabular-nums text-charcoal-light line-through">
                                  ₹{item.originalPrice}
                                </span>
                              )}
                            </div>
                            <div className="mt-3 pt-3 flex items-center justify-between text-[11px] text-charcoal-muted border-t border-sandstone-light/70">
                              <span className="inline-flex items-center gap-1 truncate">
                                <MapPin className="h-3 w-3 shrink-0 text-brass-dark" />
                                {item.pickupPoint}
                              </span>
                              <span className="shrink-0 inline-flex items-center gap-2">
                                {item.sellerRatingCount > 0 && (
                                  <span className="inline-flex items-center gap-0.5 text-brass-dark">
                                    <Star className="h-3 w-3 fill-brass text-brass" />
                                    {item.sellerRatingAvg?.toFixed(1)}
                                  </span>
                                )}
                                <span className="font-mono text-[10px]">{item.postedLabel}</span>
                              </span>
                            </div>
                            {canModerate && user?.id !== item.sellerId && (
                              <div className="mt-3 pt-2 border-t border-sandstone-light/60">
                                <Suspense fallback={null}>
                                  <LazyAdminRemoveButton
                                    className="w-full"
                                    onClick={(e) => {
                                      e.preventDefault();
                                      setRemoveTarget({ type: "listing", id: item.id, title: item.title });
                                    }}
                                  />
                                </Suspense>
                              </div>
                            )}
                          </div>
                        </motion.article>
                      </TiltCard>
                    );
                  })}
                </div>

                {visibleCount < listings.length && (
                  <div className="mt-8 text-center">
                    <Button
                      variant="ghost"
                      className="rounded-full"
                      onClick={() => setVisibleCount((c) => c + 6)}
                    >
                      Load more items
                    </Button>
                  </div>
                )}
              </>
            )}

            {/* Requested by students strip */}
            {requests.length > 0 && (
              <div className="mt-12 rounded-2xl border border-sandstone-light bg-ivory-pure p-5 shadow-card">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-editorial text-2xl font-semibold text-maroon-deep">
                    Requested by students
                  </h2>
                  <Link
                    to="/requests"
                    className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.14em] text-maroon hover:underline"
                  >
                    View all
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
                <div className="flex gap-3 overflow-x-auto pb-1">
                  {requests.map((req) => (
                    <Link
                      key={req.id}
                      to="/requests"
                      className="min-w-[230px] shrink-0 rounded-xl border border-sandstone-light bg-ivory p-3.5 hover:border-brass transition-colors"
                    >
                      <p className="text-xs font-semibold text-maroon-deep truncate">
                        {req.title}
                      </p>
                      <p className="mt-1 font-mono text-[11px] text-charcoal-muted">
                        Budget ₹{req.budget} · {req.hostelName}
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filters Sheet */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-maroon-darker/70 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileFiltersOpen(false)}
        >
          <div
            className="w-full max-h-[85dvh] overflow-y-auto rounded-t-3xl border-t border-sandstone bg-ivory-pure p-6 shadow-heritage"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b border-sandstone-light pb-3">
              <span className="font-editorial text-2xl font-semibold text-maroon-deep">
                Filters
              </span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="rounded-full p-1.5 text-charcoal-muted hover:bg-ivory-warm hover:text-maroon"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {filtersPanel}
            <Button
              variant="gradient"
              className="mt-6 w-full rounded-full"
              onClick={() => setMobileFiltersOpen(false)}
            >
              Show results
            </Button>
          </div>
        </div>
      )}
      {canModerate && (
        <Suspense fallback={null}>
          <LazyAdminRemoveDialog
            target={removeTarget}
            onClose={() => setRemoveTarget(null)}
            onRemoved={({ target }) => {
              const found = listings.find((l) => l.id === target.id);
              if (found) {
                setRemovedSnapshot((prev) => new Map(prev).set(target.id, found));
              }
              setListings((prev) => prev.filter((l) => l.id !== target.id));
              setUndoTarget(target);
            }}
          />
          <LazyAdminUndoToast
            target={undoTarget}
            onDismiss={() => setUndoTarget(null)}
            onUndone={(target) => {
              const snap = removedSnapshot.get(target.id);
              if (snap) {
                setListings((prev) => [snap, ...prev]);
              } else {
                void loadData();
              }
              setUndoTarget(null);
            }}
          />
        </Suspense>
      )}
    </AppLayout>
  );
}
