import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Bell,
  Flag,
  Heart,
  MapPin,
  MessageSquare,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Star,
} from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { CategoryIllustration } from "@/components/ui/CategoryIllustration";
import { StatusBadge } from "@/components/live-availability/StatusBadge";
import { ErrorState, ListingGridSkeleton } from "@/components/states/StateViews";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import type { Listing } from "@/data/listings";
import {
  getListingById,
  getListings,
  updateListingStatus,
} from "@/services/listingsService";

export function ListingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { savedIds, toggleSaved } = useAuth();

  const [listing, setListing] = useState<Listing | null>(null);
  const [similar, setSimilar] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setError(null);
    Promise.all([getListingById(id), getListings({ showSold: false })])
      .then(([item, all]) => {
        if (!item) {
          setError("This listing could not be found.");
        } else {
          setListing(item);
          setSimilar(
            all
              .filter((x) => x.id !== item.id && x.category === item.category)
              .slice(0, 3)
          );
        }
      })
      .catch(() => setError("Failed to load listing details."))
      .finally(() => setLoading(false));
  }, [id]);

  const handleReserve = async () => {
    if (!listing) return;
    const updated = await updateListingStatus(listing.id, "reserved");
    if (updated) {
      setListing(updated);
      setFeedback("Reserved for 24 hours. Message the seller to confirm pickup.");
    }
  };

  if (loading) {
    return (
      <AppLayout title="Loading listing">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <ListingGridSkeleton count={3} />
        </div>
      </AppLayout>
    );
  }

  if (error || !listing) {
    return (
      <AppLayout title="Listing not found">
        <div className="mx-auto max-w-2xl px-4 py-16">
          <ErrorState message={error ?? "Listing not found."} />
        </div>
      </AppLayout>
    );
  }

  const isSaved = savedIds.includes(listing.id);
  const savings = listing.originalPrice
    ? Math.round(((listing.originalPrice - listing.price) / listing.originalPrice) * 100)
    : 0;

  return (
    <AppLayout title={listing.title}>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <Link
          to="/browse"
          className="mb-6 inline-flex items-center gap-1.5 text-sm text-[#a1a1aa] hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Browse
        </Link>

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left: Gallery & Description */}
          <div className="lg:col-span-7 space-y-6">
            <div className="relative h-72 sm:h-96 overflow-hidden rounded-3xl border border-white/10">
              <CategoryIllustration
                category={listing.category}
                imageUrl={listing.images[0]}
                alt={listing.title}
                size="lg"
              />
              <div className="absolute top-4 left-4">
                <StatusBadge status={listing.status} size="lg" />
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#12121a]/80 p-6">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#a1a1aa]">
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5">
                  {listing.category}
                </span>
                <span>•</span>
                <span>{listing.condition}</span>
                <span>•</span>
                <span>Posted {listing.postedLabel}</span>
              </div>

              <h1 className="mt-3 font-display text-2xl sm:text-3xl font-bold text-[#f5f5f7]">
                {listing.title}
              </h1>

              <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#d4d4d8]">
                {listing.description}
              </p>

              <div className="mt-5 flex items-center gap-2 text-sm text-[#e4e4e7] border-t border-white/[0.08] pt-4">
                <MapPin className="h-4 w-4 text-[#ff7a18]" />
                <span>Pickup: {listing.pickupPoint}</span>
              </div>
            </div>
          </div>

          {/* Right: Price, Actions, Seller, Safety */}
          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-2xl border border-white/12 bg-[#12121a]/90 p-6 backdrop-blur-xl">
              <div className="flex items-baseline gap-3">
                <span className="font-display text-4xl font-bold text-[#f5f5f7]">
                  ₹{listing.price}
                </span>
                {listing.originalPrice && (
                  <span className="text-base text-[#71717a] line-through">
                    ₹{listing.originalPrice}
                  </span>
                )}
                {savings > 0 && (
                  <span className="rounded-full bg-[#22c55e]/15 px-2.5 py-0.5 text-xs font-semibold text-[#4ade80]">
                    Save {savings}%
                  </span>
                )}
              </div>

              {feedback && (
                <p className="mt-3 rounded-xl border border-[#22c55e]/35 bg-[#22c55e]/10 px-3 py-2 text-xs text-[#bbf7d0]">
                  {feedback}
                </p>
              )}

              <div className="mt-5 space-y-2.5">
                {listing.status === "available" && (
                  <>
                    <Button
                      variant="gradient"
                      size="lg"
                      className="w-full rounded-xl"
                      onClick={() =>
                        setFeedback("Demo chat preview — messaging connects in backend phase.")
                      }
                    >
                      <MessageSquare className="h-4 w-4" />
                      Message seller
                    </Button>
                    <Button
                      variant="ghost"
                      size="lg"
                      className="w-full rounded-xl"
                      onClick={handleReserve}
                    >
                      Reserve for 24h
                    </Button>
                  </>
                )}

                {listing.status === "reserved" && (
                  <>
                    <div className="rounded-xl border border-[#f59e0b]/35 bg-[#f59e0b]/10 p-3 text-xs text-[#fde68a]">
                      Reserved until tomorrow. You can get pinged if it becomes
                      available again.
                    </div>
                    <Button
                      variant="ghost"
                      size="lg"
                      className="w-full rounded-xl"
                      onClick={() =>
                        setFeedback("You will be notified if this item opens back up.")
                      }
                    >
                      <Bell className="h-4 w-4" />
                      Notify me if available again
                    </Button>
                  </>
                )}

                {listing.status === "sold" && (
                  <>
                    <Button
                      variant="outline"
                      size="lg"
                      disabled
                      className="w-full rounded-xl"
                    >
                      Item sold
                    </Button>
                    <Link to={`/browse?cat=${listing.category}`} className="block">
                      <Button variant="gradient" className="w-full rounded-xl">
                        Find similar
                      </Button>
                    </Link>
                  </>
                )}
              </div>

              <div className="mt-4 flex items-center gap-2 pt-4 border-t border-white/[0.08]">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={() => toggleSaved(listing.id)}
                >
                  <Heart
                    className={`h-3.5 w-3.5 ${
                      isSaved ? "fill-[#ff7a18] text-[#ff7a18]" : ""
                    }`}
                  />
                  {isSaved ? "Saved" : "Save"}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={() => setFeedback("Link copied (demo).")}
                >
                  <Share2 className="h-3.5 w-3.5" />
                  Share
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setFeedback("Report submitted for moderator review (demo).")
                  }
                  aria-label="Report listing"
                >
                  <Flag className="h-3.5 w-3.5 text-[#f87171]" />
                </Button>
              </div>
            </div>

            {/* Seller Card */}
            <div className="rounded-2xl border border-white/10 bg-[#12121a]/80 p-5">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-[#7c3aed] to-[#ff7a18] font-display text-sm font-bold text-white">
                  {listing.seller.initials}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate font-display text-base font-bold text-[#f5f5f7]">
                      {listing.seller.name}
                    </p>
                    {listing.seller.verified && (
                      <ShieldCheck className="h-4 w-4 text-[#4ade80]" />
                    )}
                  </div>
                  <p className="text-xs text-[#a1a1aa]">
                    {listing.seller.department}, {listing.seller.year} ·{" "}
                    {listing.seller.hostelName}
                  </p>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between text-xs text-[#d4d4d8] border-t border-white/[0.06] pt-3">
                <span className="inline-flex items-center gap-1">
                  <Star className="h-3.5 w-3.5 fill-[#ffb020] text-[#ffb020]" />
                  {listing.seller.rating} rating
                </span>
                <span>{listing.seller.itemsSold} items sold</span>
              </div>
            </div>

            {/* Safety tips */}
            <div className="rounded-2xl border border-white/[0.08] bg-[#12121a]/60 p-4 text-xs text-[#a1a1aa] flex items-start gap-2.5">
              <ShieldAlert className="h-4 w-4 shrink-0 text-[#ff7a18] mt-0.5" />
              <p>
                Meet in public campus spots (Main Gate, Library, Canteen). Check
                the item before paying. SpotDeal does not guarantee quality or
                payments.
              </p>
            </div>
          </div>
        </div>

        {/* Similar Items */}
        {similar.length > 0 && (
          <div className="mt-14">
            <h2 className="font-display text-xl font-bold text-[#f5f5f7] mb-5">
              Similar items
            </h2>
            <div className="grid gap-4 sm:grid-cols-3">
              {similar.map((item) => (
                <Link
                  key={item.id}
                  to={`/listing/${item.id}`}
                  className="rounded-2xl border border-white/10 bg-[#12121a]/80 p-4 hover:border-white/25 transition-colors"
                >
                  <StatusBadge status={item.status} />
                  <h3 className="mt-3 font-display text-base font-bold text-[#f5f5f7] truncate">
                    {item.title}
                  </h3>
                  <p className="mt-1 font-display text-lg font-bold text-[#f5f5f7]">
                    ₹{item.price}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
