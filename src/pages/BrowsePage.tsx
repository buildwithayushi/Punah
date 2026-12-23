import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Heart,
  MapPin,
  SlidersHorizontal,
  Star,
  X,
} from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { CategoryIllustration } from "@/components/ui/CategoryIllustration";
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
import { cn } from "@/lib/utils";

const CONDITIONS: ItemCondition[] = ["New", "Like New", "Good", "Fair"];

export function BrowsePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { savedIds, toggleSaved } = useAuth();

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
        <h2 className="font-display text-base font-bold text-[#FAFAFA]">
          Filters
        </h2>
        <button
          type="button"
          onClick={clearFilters}
          className="text-xs font-medium text-[#A1A1AA] hover:underline"
        >
          Clear all
        </button>
      </div>

      {/* Price range (blank = no limit) */}
      <div>
        <p className="mb-2 text-xs font-semibold text-[#A1A1AA]">Price range (₹)</p>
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
            className="h-9 w-full rounded-lg border border-white/[0.08] bg-[#09090B] px-2.5 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#10B981] focus:outline-none"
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
            className="h-9 w-full rounded-lg border border-white/[0.08] bg-[#09090B] px-2.5 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#10B981] focus:outline-none"
          />
        </div>
      </div>

      {/* Condition */}
      <div>
        <p className="mb-2 text-xs font-semibold text-[#A1A1AA]">Condition</p>
        <div className="space-y-2">
          {CONDITIONS.map((cond) => (
            <label
              key={cond}
              className="flex cursor-pointer items-center gap-2 text-xs text-[#A1A1AA] hover:text-[#FAFAFA]"
            >
              <input
                type="checkbox"
                checked={conditions.includes(cond)}
                onChange={() => toggleCondition(cond)}
                className="accent-[#10B981]"
              />
              {cond}
            </label>
          ))}
        </div>
      </div>

      {/* Hostel */}
      <div>
        <label
          htmlFor="hostel-filter"
          className="mb-2 block text-xs font-semibold text-[#A1A1AA]"
        >
          Pickup hostel
        </label>
        <select
          id="hostel-filter"
          value={hostelId}
          onChange={(e) => setHostelId(e.target.value)}
          className="w-full rounded-xl border border-white/[0.08] bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#10B981] focus:outline-none"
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
      <label className="flex cursor-pointer items-center justify-between text-xs text-[#A1A1AA]">
        <span>Include sold items</span>
        <input
          type="checkbox"
          checked={showSold}
          onChange={(e) => setShowSold(e.target.checked)}
          className="accent-[#10B981]"
        />
      </label>
    </div>
  );

  return (
    <AppLayout title="Browse Items">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Top Header + Search */}
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#FAFAFA]">
              Browse campus listings
            </h1>
            <p className="mt-1 text-sm text-[#a1a1aa]">
              {loading ? "Loading items..." : `${listings.length} items found`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={sort}
              onChange={(e) =>
                setSort(e.target.value as "newest" | "price_asc" | "price_desc")
              }
              aria-label="Sort listings"
              className="h-10 rounded-xl border border-white/[0.08] bg-[#121215] px-3 text-sm text-[#FAFAFA] focus:border-[#10B981] focus:outline-none"
            >
              <option value="newest">Newest</option>
              <option value="price_asc">Price: low to high</option>
              <option value="price_desc">Price: high to low</option>
            </select>

            <Button
              variant="ghost"
              size="sm"
              className="lg:hidden h-10"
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
                "shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                category === cat
                  ? "border-[#10B981] bg-[#10B981]/30 text-[#FAFAFA]"
                  : "border-white/[0.08] bg-[#121215]/80 text-[#A1A1AA] hover:text-[#FAFAFA]"
              )}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Main Layout: Sidebar + Grid */}
        <div className="mt-6 grid gap-8 lg:grid-cols-12">
          <aside className="hidden lg:block lg:col-span-3">
            <div className="sticky top-24 rounded-2xl border border-white/[0.08] bg-[#121215]/82 p-5 backdrop-blur-xl">
              {filtersPanel}
            </div>
          </aside>

          <div className="lg:col-span-9">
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
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {listings.slice(0, visibleCount).map((item, idx) => {
                    const isSaved = savedIds.includes(item.id);
                    const isSold = item.status === "sold";
                    return (
                      <motion.article
                        key={item.id}
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: 0.32,
                          delay: Math.min(idx * 0.045, 0.35),
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className={cn(
                          "group relative flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#121215]/82 backdrop-blur-md transition-all duration-250 hover:-translate-y-1 hover:border-[#10B981]/65 hover:shadow-[0_14px_36px_-10px_rgba(16,185,129,0.18)]",
                          isSold && "opacity-60"
                        )}
                      >
                        <Link
                          to={`/listing/${item.id}`}
                          className="relative block h-40 overflow-hidden"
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

                        <button
                          type="button"
                          onClick={() => toggleSaved(item.id)}
                          aria-label={isSaved ? "Remove from saved" : "Save item"}
                          className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-[#09090B]/75 text-[#A1A1AA] backdrop-blur-md hover:text-[#FAFAFA]"
                        >
                          <Heart
                            className={cn(
                              "h-4 w-4 transition-colors",
                              isSaved && "fill-[#10B981] text-[#10B981]"
                            )}
                          />
                        </button>

                        <div className="flex flex-1 flex-col p-4">
                          <Link to={`/listing/${item.id}`}>
                            <h3 className="font-display text-base font-bold text-[#FAFAFA] line-clamp-2 min-h-[2.75rem] group-hover:text-white transition-colors">
                              {item.title}
                            </h3>
                          </Link>
                          <div className="mt-2 flex items-baseline gap-2">
                            <span className="font-display text-xl font-bold text-[#FAFAFA]">
                              ₹{item.price}
                            </span>
                            {item.originalPrice && (
                              <span className="text-xs text-[#71717A] line-through">
                                ₹{item.originalPrice}
                              </span>
                            )}
                            <span className="ml-auto rounded-full border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 text-[10px] text-[#A1A1AA]">
                              {item.condition}
                            </span>
                          </div>
                          <div className="mt-auto pt-3 flex items-center justify-between text-[11px] text-[#A1A1AA] border-t border-white/[0.06] mt-3">
                            <span className="inline-flex items-center gap-1 truncate">
                              <MapPin className="h-3 w-3 shrink-0 text-[#A1A1AA]" />
                              {item.pickupPoint}
                            </span>
                            <span className="shrink-0 inline-flex items-center gap-2">
                              {item.sellerRatingCount > 0 && (
                                <span className="inline-flex items-center gap-0.5 text-[#ffb020]">
                                  <Star className="h-3 w-3 fill-[#ffb020]" />
                                  {item.sellerRatingAvg?.toFixed(1)}
                                </span>
                              )}
                              <span>{item.postedLabel}</span>
                            </span>
                          </div>
                        </div>
                      </motion.article>
                    );
                  })}
                </div>

                {visibleCount < listings.length && (
                  <div className="mt-8 text-center">
                    <Button
                      variant="ghost"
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
              <div className="mt-12 rounded-2xl border border-white/[0.08] bg-[#121215]/78 p-5 backdrop-blur-md">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-display text-lg font-bold text-[#FAFAFA]">
                    Requested by students
                  </h2>
                  <Link
                    to="/requests"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#A1A1AA] hover:underline"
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
                      className="min-w-[230px] shrink-0 rounded-xl border border-white/[0.08] bg-[#09090B]/75 p-3.5 hover:border-[#10B981]/65 transition-colors"
                    >
                      <p className="text-xs font-semibold text-[#FAFAFA] truncate">
                        {req.title}
                      </p>
                      <p className="mt-1 text-[11px] text-[#A1A1AA]">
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
        <div className="fixed inset-0 z-50 flex items-end bg-black/70 lg:hidden">
          <div className="w-full rounded-t-3xl border-t border-white/[0.08] bg-[#121215] p-6">
            <div className="mb-4 flex justify-end">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="rounded-lg p-1.5 text-[#a1a1aa] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {filtersPanel}
            <Button
              variant="gradient"
              className="mt-6 w-full"
              onClick={() => setMobileFiltersOpen(false)}
            >
              Show results
            </Button>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
