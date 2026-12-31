import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Check,
  Flag,
  Heart,
  Loader2,
  MapPin,
  MessageSquare,
  Pause,
  Pencil,
  Play,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { CategoryIllustration } from "@/components/ui/CategoryIllustration";
import { ReservationPanel } from "@/components/reservations/ReservationPanel";
import { ReserveSheet } from "@/components/reservations/ReserveSheet";
import { StatusBadge } from "@/components/live-availability/StatusBadge";
import { ErrorState, ListingGridSkeleton } from "@/components/states/StateViews";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { CATEGORIES, type ItemCondition, type Listing } from "@/data/listings";
import { buildPickupPoints } from "@/data/pickupPoints";
import {
  deleteListing,
  getListingById,
  getListings,
  setListingPaused,
  updateListing,
} from "@/services/listingsService";
import {
  answerAvailabilityCheck,
  createReview,
  getListingStats,
  markListingSold,
  reportListing,
  reportUser,
  reserveListing,
  type ListingStats,
} from "@/services/listingActionsService";
import {
  getActiveReservationForListing,
  type ReservationRecord,
} from "@/services/reservationService";
import { hasPendingAvailabilityCheck } from "@/services/notificationsService";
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
const REPORT_REASONS = ["Spam", "Misleading", "Prohibited item", "Other"];

export function ListingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, isAdmin, adminModeActive, savedIds, toggleSaved } = useAuth();
  const canModerate = isAdmin && adminModeActive;
  const [removeTarget, setRemoveTarget] = useState<RemoveTarget | null>(null);
  const [undoTarget, setUndoTarget] = useState<RemoveTarget | null>(null);

  const [listing, setListing] = useState<Listing | null>(null);
  const [similar, setSimilar] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [activeImage, setActiveImage] = useState(0);
  const touchStartXRef = useRef<number | null>(null);

  // Owner-only: saved + enquiry counts.
  const [stats, setStats] = useState<ListingStats | null>(null);
  // The active reservation on this listing (buyer or seller view).
  const [reservation, setReservation] = useState<ReservationRecord | null>(null);
  const [reserveSheetOpen, setReserveSheetOpen] = useState(false);
  // Owner-only: an unanswered "Is this still available?" nudge.
  const [staleCheck, setStaleCheck] = useState(false);
  // Buyer-only panels.
  const [reportOpen, setReportOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [reviewBody, setReviewBody] = useState("");
  // Owner-only edit form.
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editCategory, setEditCategory] = useState("Books");
  const [editCondition, setEditCondition] = useState<ItemCondition>("Good");
  const [editPrice, setEditPrice] = useState("");
  const [editPickup, setEditPickup] = useState("");

  const loadListing = async () => {
    if (!id) return;
    const item = await getListingById(id);
    if (!item) {
      setError("This listing could not be found.");
      return null;
    }
    setListing(item);
    return item;
  };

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
          setActiveImage(0);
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

  const isOwner = Boolean(user && listing && user.id === listing.sellerId);

  // Load the owner's private stats (saved/enquiries) only when it is our listing.
  useEffect(() => {
    if (!isOwner || !listing) return;
    getListingStats(listing.id)
      .then(setStats)
      .catch(() => setStats(null));
  }, [isOwner, listing]);

  // The active reservation on this listing. RLS only returns rows where the
  // current user is the buyer or the seller, so a null here means "not a party".
  const loadReservation = useCallback(async () => {
    if (!id || !user) {
      setReservation(null);
      return;
    }
    try {
      setReservation(await getActiveReservationForListing(id));
    } catch {
      setReservation(null);
    }
  }, [id, user]);

  useEffect(() => {
    void loadReservation();
  }, [loadReservation, listing]);

  // Owner-only: was this listing nudged with "Is this still available?".
  useEffect(() => {
    if (!isOwner || !listing) {
      setStaleCheck(false);
      return;
    }
    let active = true;
    hasPendingAvailabilityCheck(listing.id)
      .then((v) => active && setStaleCheck(v))
      .catch(() => active && setStaleCheck(false));
    return () => {
      active = false;
    };
  }, [isOwner, listing]);

  const handleReserve = () => {
    if (!user) {
      navigate("/login");
      return;
    }
    setFeedback(null);
    setReserveSheetOpen(true);
  };

  const handleReserveSubmit = async (meetupPoint: string, meetupNote: string) => {
    if (!listing) return;
    setBusy(true);
    setFeedback(null);
    try {
      const result = await reserveListing(
        listing.id,
        meetupPoint,
        meetupNote.trim() || undefined
      );
      if (result.ok) {
        setReserveSheetOpen(false);
        await loadListing();
        await loadReservation();
        setFeedback(
          "Reserved for 24 hours. Reach out to the seller to confirm pickup."
        );
      } else {
        setFeedback(result.message ?? "This item could not be reserved right now.");
      }
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Could not reserve this item.");
    } finally {
      setBusy(false);
    }
  };

  const handleAvailabilityAnswer = async (stillAvailable: boolean) => {
    if (!listing) return;
    setBusy(true);
    try {
      const result = await answerAvailabilityCheck(listing.id, stillAvailable);
      if (!result.ok) {
        setFeedback(result.message ?? "Could not save your answer.");
      } else {
        setStaleCheck(false);
        setFeedback(
          stillAvailable
            ? "Thanks - your listing is confirmed and stays visible."
            : "Listing paused. You can resume it any time."
        );
        await loadListing();
      }
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Could not save your answer.");
    } finally {
      setBusy(false);
    }
  };

  const handleReport = async (reason: string) => {
    if (!listing) return;
    setReportOpen(false);
    try {
      await reportListing(listing.id, reason);
      setFeedback("Thanks - this listing was reported to the moderators.");
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Could not submit report.");
    }
  };

  const handleReview = async () => {
    if (!listing) return;
    setBusy(true);
    try {
      await createReview(listing.id, rating, reviewBody.trim());
      setReviewOpen(false);
      setReviewBody("");
      setFeedback("Thanks for leaving a review.");
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Could not submit review.");
    } finally {
      setBusy(false);
    }
  };

  const startEdit = () => {
    if (!listing) return;
    setEditTitle(listing.title);
    setEditDescription(listing.description);
    setEditCategory(listing.category || "Books");
    setEditCondition(listing.condition);
    setEditPrice(String(listing.price));
    setEditPickup(listing.pickupPoint || "Main Gate");
    setEditing(true);
    setFeedback(null);
  };

  const handleSaveEdit = async () => {
    if (!listing) return;
    setBusy(true);
    try {
      await updateListing(listing.id, {
        title: editTitle.trim(),
        description: editDescription.trim(),
        category: editCategory,
        condition: editCondition,
        price: Number(editPrice) || listing.price,
        pickupPoint: editPickup,
      });
      await loadListing();
      setEditing(false);
      setFeedback("Listing updated.");
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Could not save changes.");
    } finally {
      setBusy(false);
    }
  };

  const handleTogglePause = async () => {
    if (!listing) return;
    setBusy(true);
    try {
      await setListingPaused(listing.id, listing.status !== "paused");
      await loadListing();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Could not update status.");
    } finally {
      setBusy(false);
    }
  };

  const handleMarkSold = async () => {
    if (!listing) return;
    setBusy(true);
    try {
      await markListingSold(listing.id);
      await loadListing();
      setFeedback("Marked as sold.");
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Could not mark as sold.");
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!listing) return;
    setBusy(true);
    try {
      await deleteListing(listing.id);
      navigate("/dashboard");
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Could not delete listing.");
      setBusy(false);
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

  const images = listing.fullImages.length > 0 ? listing.fullImages : [];
  const activeImageUrl = images[activeImage];
  const pickupOptions = buildPickupPoints(listing.seller.hostelName);

  const handleGalleryTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleGalleryTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const startX = touchStartXRef.current;
    touchStartXRef.current = null;
    if (startX === null || images.length <= 1) return;
    const endX = e.changedTouches[0]?.clientX ?? startX;
    const delta = endX - startX;
    if (Math.abs(delta) < 40) return;
    setActiveImage((idx) =>
      delta < 0 ? (idx + 1) % images.length : (idx - 1 + images.length) % images.length
    );
  };

  const scrollToReservationPanel = () => {
    document.getElementById("reservation-panel")?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const showMobileActionBar =
    !isOwner &&
    !listing.removedAt &&
    (listing.effectiveStatus === "available" || Boolean(reservation));

  return (
    <AppLayout title={listing.title}>
      <div
        className={cn(
          "mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8",
          showMobileActionBar && "pb-28 md:pb-8"
        )}
      >
        <Link
          to="/browse"
          className="mb-5 inline-flex min-h-[44px] md:min-h-0 items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-charcoal-muted hover:text-maroon transition-colors"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" />
          Back to Browse
        </Link>

        <div className="grid grid-cols-1 gap-6 sm:gap-8 lg:grid-cols-12">
          {/* Left: Gallery & Description */}
          <div className="min-w-0 w-full space-y-5 sm:space-y-6 lg:col-span-7">
            <div className="min-w-0 w-full space-y-3">
              <div
                onTouchStart={handleGalleryTouchStart}
                onTouchEnd={handleGalleryTouchEnd}
                className="relative aspect-[4/3] w-full max-w-full overflow-hidden rounded-2xl border border-sandstone bg-ivory-warm shadow-card touch-pan-y sm:aspect-auto sm:h-96"
              >
                <CategoryIllustration
                  category={listing.category}
                  imageUrl={activeImageUrl}
                  alt={listing.title}
                  size="lg"
                />
                <div className="absolute top-3 left-3 sm:top-4 sm:left-4 max-w-[calc(100%-1.5rem)]">
                  <StatusBadge status={listing.status} size="lg" />
                </div>
                {images.length > 1 && (
                  <div className="absolute bottom-3 right-3 rounded-full bg-maroon-darker/75 px-2.5 py-0.5 font-mono text-[11px] text-ivory backdrop-blur-sm">
                    {activeImage + 1} / {images.length}
                  </div>
                )}
              </div>
              {images.length > 1 && (
                <div className="flex max-w-full gap-2 overflow-x-auto pb-1">
                  {images.map((url, idx) => (
                    <button
                      key={url}
                      type="button"
                      onClick={() => setActiveImage(idx)}
                      aria-label={`Show photo ${idx + 1}`}
                      className={cn(
                        "h-14 w-14 sm:h-16 sm:w-16 min-w-[56px] shrink-0 overflow-hidden rounded-xl border-2 transition-colors",
                        idx === activeImage
                          ? "border-maroon"
                          : "border-sandstone-light hover:border-brass"
                      )}
                    >
                      <img src={url} alt="" className="h-full w-full max-w-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="min-w-0 w-full rounded-2xl border border-sandstone-light bg-ivory-pure p-4 sm:p-6 shadow-card">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.14em] text-brass-dark">
                <span className="max-w-full rounded-full border border-sandstone-light bg-ivory-warm px-2.5 py-0.5 text-maroon-deep break-words">
                  {listing.category}
                </span>
                <span aria-hidden="true">•</span>
                <span className="text-charcoal-soft">{listing.condition}</span>
                <span aria-hidden="true">•</span>
                <span className="text-charcoal-muted">Posted {listing.postedLabel}</span>
              </div>

              <h1 className="mt-3 font-editorial text-2xl sm:text-4xl font-semibold leading-tight text-maroon-deep [overflow-wrap:anywhere]">
                {listing.title}
              </h1>

              <p className="mt-4 text-base leading-relaxed text-charcoal-soft [overflow-wrap:anywhere]">
                {listing.description}
              </p>

              <div className="mt-5 flex items-start gap-2 border-t border-sandstone-light pt-4 text-sm sm:text-base text-charcoal">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brass-dark" />
                <span className="min-w-0 [overflow-wrap:anywhere]">Pickup: {listing.pickupPoint}</span>
              </div>
            </div>
          </div>

          {/* Right: Price, Actions, Seller, Safety */}
          <div className="min-w-0 w-full space-y-5 lg:col-span-5">
            <div className="min-w-0 w-full rounded-2xl border border-sandstone-light bg-ivory-pure p-4 sm:p-6 shadow-card">
              {isOwner && (
                <div className="mb-4 rounded-xl border border-river/35 bg-river-tint px-3.5 py-2.5">
                  <p className="text-xs font-semibold text-river-deep">
                    This is your listing
                  </p>
                  {stats && (
                    <p className="mt-0.5 font-mono text-[11px] text-river-deep/80">
                      {stats.savedCount} saved · {stats.enquiriesCount} enquiries
                    </p>
                  )}
                </div>
              )}

              {listing.removedAt && (
                <div
                  role="alert"
                  className="mb-4 rounded-xl border border-red-300 bg-red-50 px-3.5 py-3 text-xs text-red-900 space-y-1 [overflow-wrap:anywhere]"
                >
                  <p className="font-semibold">This item was removed by a moderator.</p>
                  {listing.removalReason && (
                    <p>Reason: {listing.removalReason}</p>
                  )}
                  <Link to="/contact" className="inline-block font-semibold underline hover:text-maroon">
                    Contact admin
                  </Link>
                </div>
              )}

              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1.5">
                <span className="font-mono text-3xl sm:text-4xl font-semibold tabular-nums text-maroon-deep">
                  ₹{listing.price}
                </span>
                {listing.originalPrice && (
                  <span className="font-mono text-base tabular-nums text-charcoal-light line-through">
                    ₹{listing.originalPrice}
                  </span>
                )}
                {savings > 0 && (
                  <span className="shrink-0 rounded-full bg-river/15 px-2.5 py-0.5 font-mono text-xs font-semibold text-river-deep">
                    Save {savings}%
                  </span>
                )}
              </div>

              {feedback && (
                <p className="mt-3 rounded-xl border border-river/35 bg-river-tint px-3 py-2 text-xs text-river-deep [overflow-wrap:anywhere]">
                  {feedback}
                </p>
              )}

              {/* Active reservation: buyer and seller see the hold + actions. */}
              {reservation && user && (
                <div id="reservation-panel" className="mt-5 min-w-0">
                  <ReservationPanel
                    listing={listing}
                    reservation={reservation}
                    role={user.id === reservation.buyerId ? "buyer" : "seller"}
                    currentUserId={user.id}
                    onChanged={() => {
                      void loadListing();
                      void loadReservation();
                    }}
                  />
                </div>
              )}

              {/* Owner-only: stale listing nudge. */}
              {isOwner && staleCheck && !reservation && (
                <div className="mt-4 rounded-xl border border-brass/50 bg-ivory-warm p-3.5">
                  <p className="text-xs font-semibold text-maroon-deep">
                    Is this still available?
                  </p>
                  <p className="mt-0.5 text-[11px] text-charcoal-muted">
                    Buyers saw this listing a while ago. Confirm it is still on
                    offer, or pause it.
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="gradient"
                      disabled={busy}
                      onClick={() => handleAvailabilityAnswer(true)}
                    >
                      Yes, still available
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={busy}
                      onClick={() => handleAvailabilityAnswer(false)}
                    >
                      No, pause it
                    </Button>
                  </div>
                </div>
              )}

              {/* Owner actions */}
              {isOwner && (
                <div className="mt-5 space-y-2.5">
                  <Button
                    variant="gradient"
                    size="lg"
                    className="w-full rounded-xl"
                    onClick={startEdit}
                    disabled={busy}
                  >
                    <Pencil className="h-4 w-4" />
                    Edit listing
                  </Button>
                  <div className="grid grid-cols-2 gap-2.5">
                    {listing.status !== "sold" && (
                      <>
                        <Button
                          variant="ghost"
                          className="rounded-xl"
                          onClick={handleTogglePause}
                          disabled={busy}
                        >
                          {listing.status === "paused" ? (
                            <>
                              <Play className="h-4 w-4" />
                              Resume
                            </>
                          ) : (
                            <>
                              <Pause className="h-4 w-4" />
                              Pause
                            </>
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          className="rounded-xl"
                          onClick={handleMarkSold}
                          disabled={busy}
                        >
                          <Check className="h-4 w-4" />
                          Mark sold
                        </Button>
                      </>
                    )}
                  </div>
                  <Button
                    variant="outline"
                    className="w-full rounded-xl"
                    onClick={handleDelete}
                    disabled={busy}
                  >
                    <Trash2 className="h-4 w-4 text-maroon" />
                    Delete listing
                  </Button>
                </div>
              )}

              {/* Buyer actions. Use effectiveStatus (expired holds read as
                  available) rather than the raw status column. */}
              {!isOwner && !listing.removedAt && (
                <div className="mt-5 space-y-2.5">
                  {listing.effectiveStatus === "available" && !reservation && (
                    <Button
                      variant="gradient"
                      size="lg"
                      className="w-full rounded-xl"
                      onClick={handleReserve}
                      disabled={busy}
                    >
                      {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                      Reserve for 24h
                    </Button>
                  )}

                  {listing.effectiveStatus === "reserved" && !reservation && (
                    <div className="rounded-xl border border-brass/50 bg-ivory-warm p-3 text-xs text-maroon-deep">
                      Reserved right now. It may open back up if the hold expires.
                    </div>
                  )}

                  {listing.effectiveStatus === "sold" && (
                    <>
                      <Button
                        variant="outline"
                        size="lg"
                        disabled
                        className="w-full rounded-xl"
                      >
                        Item sold
                      </Button>
                      <Button
                        variant="ghost"
                        className="w-full rounded-xl"
                        onClick={() => setReviewOpen(true)}
                      >
                        <Star className="h-4 w-4" />
                        Rate this seller
                      </Button>
                      <Link to={`/browse?cat=${listing.category}`} className="block">
                        <Button variant="gradient" className="w-full rounded-xl">
                          Find similar
                        </Button>
                      </Link>
                    </>
                  )}
                </div>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-2 pt-4 border-t border-sandstone-light">
                <Button
                  variant="outline"
                  size="sm"
                  className="min-h-[44px] sm:min-h-0 flex-1 min-w-[96px]"
                  onClick={() => toggleSaved(listing.id)}
                >
                  <Heart
                    className={`h-3.5 w-3.5 shrink-0 ${
                      isSaved ? "fill-maroon text-maroon" : ""
                    }`}
                  />
                  {isSaved ? "Saved" : "Save"}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="min-h-[44px] sm:min-h-0 flex-1 min-w-[96px]"
                  onClick={() => {
                    navigator.clipboard
                      ?.writeText(window.location.href)
                      .then(() => setFeedback("Link copied."))
                      .catch(() => setFeedback("Copy the URL from your browser."));
                  }}
                >
                  <Share2 className="h-3.5 w-3.5 shrink-0" />
                  Share
                </Button>
                {!isOwner && (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0"
                      onClick={() => setReportOpen((v) => !v)}
                      aria-label="Report listing"
                    >
                      <Flag className="h-3.5 w-3.5 text-maroon" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="min-h-[44px] sm:min-h-0"
                      onClick={async () => {
                        try {
                          await reportUser(listing.sellerId, "Suspicious account behaviour");
                          setFeedback("Thanks - this user was reported to the moderators.");
                        } catch (err) {
                          setFeedback(
                            err instanceof Error ? err.message : "Could not report user."
                          );
                        }
                      }}
                      aria-label="Report seller"
                    >
                      Report user
                    </Button>
                    {canModerate && !listing.removedAt && (
                      <Suspense fallback={null}>
                        <LazyAdminRemoveButton
                          className="w-full sm:w-auto"
                          onClick={() =>
                            setRemoveTarget({ type: "listing", id: listing.id, title: listing.title })
                          }
                        />
                      </Suspense>
                    )}
                  </>
                )}
              </div>

              {/* Report panel */}
              {reportOpen && !isOwner && (
                <div className="mt-3 rounded-xl border border-sandstone bg-ivory p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-xs font-semibold text-maroon-deep">
                      Report this listing
                    </p>
                    <button
                      type="button"
                      onClick={() => setReportOpen(false)}
                      aria-label="Cancel report"
                      className="text-charcoal-muted hover:text-maroon"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {REPORT_REASONS.map((reason) => (
                      <button
                        key={reason}
                        type="button"
                        onClick={() => handleReport(reason)}
                        className="rounded-lg border border-sandstone-light bg-ivory-pure px-2.5 py-1 text-[11px] text-charcoal-soft hover:border-maroon hover:text-maroon"
                      >
                        {reason}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Review panel */}
              {reviewOpen && !isOwner && (
                <div className="mt-3 rounded-xl border border-sandstone bg-ivory p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-xs font-semibold text-maroon-deep">
                      Rate this seller
                    </p>
                    <button
                      type="button"
                      onClick={() => setReviewOpen(false)}
                      aria-label="Cancel review"
                      className="text-charcoal-muted hover:text-maroon"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="mb-2 flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setRating(n)}
                        aria-label={`Rate ${n} star`}
                      >
                        <Star
                          className={cn(
                            "h-5 w-5",
                            n <= rating
                              ? "fill-brass text-brass"
                              : "text-sandstone"
                          )}
                        />
                      </button>
                    ))}
                  </div>
                  <textarea
                    rows={2}
                    value={reviewBody}
                    onChange={(e) => setReviewBody(e.target.value)}
                    placeholder="How was the deal?"
                    className="w-full rounded-lg border border-sandstone bg-ivory-pure p-2.5 text-xs text-charcoal focus:border-maroon focus:outline-none"
                  />
                  <Button
                    variant="gradient"
                    size="sm"
                    className="mt-2 w-full rounded-full"
                    onClick={handleReview}
                    disabled={busy}
                  >
                    Submit review
                  </Button>
                </div>
              )}
            </div>

            {/* Owner edit form */}
            {isOwner && editing && (
              <div className="rounded-2xl border border-sandstone bg-ivory-pure p-5 space-y-3 shadow-card">
                <div className="flex items-center justify-between">
                  <p className="font-editorial text-xl font-semibold text-maroon-deep">
                    Edit listing
                  </p>
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    aria-label="Cancel edit"
                    className="text-charcoal-muted hover:text-maroon"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <input
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  aria-label="Title"
                  className="h-10 w-full rounded-xl border border-sandstone bg-ivory px-3 text-sm text-charcoal focus:border-maroon focus:outline-none"
                />
                <textarea
                  rows={3}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  aria-label="Description"
                  className="w-full rounded-xl border border-sandstone bg-ivory p-3 text-sm text-charcoal focus:border-maroon focus:outline-none"
                />
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    aria-label="Category"
                    className="h-10 w-full rounded-xl border border-sandstone bg-ivory px-2.5 text-xs text-charcoal focus:border-maroon focus:outline-none"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <select
                    value={editCondition}
                    onChange={(e) => setEditCondition(e.target.value as ItemCondition)}
                    aria-label="Condition"
                    className="h-10 w-full rounded-xl border border-sandstone bg-ivory px-2.5 text-xs text-charcoal focus:border-maroon focus:outline-none"
                  >
                    {CONDITIONS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="number"
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    aria-label="Price"
                    className="h-10 w-full rounded-xl border border-sandstone bg-ivory px-3 text-sm text-charcoal focus:border-maroon focus:outline-none"
                  />
                  <select
                    value={editPickup}
                    onChange={(e) => setEditPickup(e.target.value)}
                    aria-label="Pickup point"
                    className="h-10 w-full rounded-xl border border-sandstone bg-ivory px-2.5 text-xs text-charcoal focus:border-maroon focus:outline-none"
                  >
                    {pickupOptions.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <Button
                  variant="gradient"
                  size="sm"
                  className="w-full rounded-full"
                  onClick={handleSaveEdit}
                  disabled={busy}
                >
                  Save changes
                </Button>
              </div>
            )}

            {/* Seller Card */}
            <div className="min-w-0 w-full rounded-2xl border border-sandstone-light bg-ivory-pure p-4 sm:p-5 shadow-card">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-brass/50 bg-maroon font-editorial text-lg font-semibold text-brass-pale">
                  {listing.seller.avatarUrl ? (
                    <img
                      src={listing.seller.avatarUrl}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    listing.seller.initials
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="font-editorial text-xl font-semibold text-maroon-deep [overflow-wrap:anywhere]">
                      {listing.seller.name}
                      {isOwner ? " (you)" : ""}
                    </p>
                    <ShieldCheck className="h-4 w-4 shrink-0 text-river" />
                  </div>
                  <p className="text-xs text-charcoal-muted [overflow-wrap:anywhere]">
                    {[listing.seller.department, listing.seller.year, listing.seller.hostelName]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  {listing.sellerRatingCount > 0 && (
                    <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-charcoal-muted">
                      <Star className="h-3.5 w-3.5 fill-brass text-brass" />
                      <span className="font-semibold text-maroon-deep">
                        {listing.sellerRatingAvg?.toFixed(1)}
                      </span>
                      ({listing.sellerRatingCount} review
                      {listing.sellerRatingCount === 1 ? "" : "s"})
                    </p>
                  )}
                  {listing.sellerResponseRate != null && (
                    <p className="mt-0.5 text-xs text-charcoal-muted">
                      Response rate:{" "}
                      <span className="font-semibold text-river-deep">
                        {listing.sellerResponseRate}%
                      </span>
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Safety tips */}
            <div className="rounded-2xl border border-sandstone-light bg-ivory p-4 text-xs text-charcoal-soft flex items-start gap-2.5">
              <ShieldAlert className="h-4 w-4 shrink-0 text-brass-dark mt-0.5" />
              <p>
                Meet in public campus spots (Main Gate, Library, Canteen). Check
                the item before paying. Punah does not guarantee quality or
                payments.
              </p>
            </div>
          </div>
        </div>

        {/* Similar Items */}
        {similar.length > 0 && (
          <div className="mt-12 sm:mt-14">
            <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-maroon-deep mb-5">
              Similar items
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {similar.map((item) => (
                <Link
                  key={item.id}
                  to={`/listing/${item.id}`}
                  className="min-w-0 rounded-2xl border border-sandstone-light bg-ivory-pure p-4 shadow-card hover:border-brass transition-colors"
                >
                  <StatusBadge status={item.status} />
                  <h3 className="mt-3 font-editorial text-xl font-semibold text-maroon-deep [overflow-wrap:anywhere] line-clamp-2">
                    {item.title}
                  </h3>
                  <p className="mt-1 font-mono text-lg font-semibold text-charcoal">
                    ₹{item.price}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Sticky mobile bottom action bar (safe-area aware, never covers content thanks to pb-28) */}
      {showMobileActionBar && (
        <div
          className="fixed inset-x-0 bottom-0 z-30 border-t border-sandstone bg-ivory-pure/95 px-4 pt-3 shadow-[0_-8px_24px_rgba(32,28,26,0.12)] backdrop-blur-md md:hidden"
          style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
        >
          <div className="mx-auto flex max-w-md items-center gap-2.5">
            {reservation ? (
              <>
                <Button
                  variant="gradient"
                  className="min-h-[44px] flex-1 rounded-full"
                  onClick={scrollToReservationPanel}
                >
                  View hold
                </Button>
                <Button
                  variant="outline"
                  className="min-h-[44px] flex-1 rounded-full"
                  onClick={scrollToReservationPanel}
                >
                  <MessageSquare className="h-4 w-4 shrink-0" />
                  Message
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="gradient"
                  className="min-h-[44px] flex-1 rounded-full"
                  onClick={handleReserve}
                  disabled={busy}
                >
                  {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                  Reserve
                </Button>
                <Button
                  variant="outline"
                  className="min-h-[44px] flex-1 rounded-full"
                  onClick={handleReserve}
                  disabled={busy}
                >
                  <MessageSquare className="h-4 w-4 shrink-0" />
                  Message
                </Button>
              </>
            )}
          </div>
        </div>
      )}

      {reserveSheetOpen && !isOwner && (
        <ReserveSheet
          itemTitle={listing.title}
          pickupOptions={pickupOptions}
          defaultPickup={listing.pickupPoint}
          busy={busy}
          onClose={() => setReserveSheetOpen(false)}
          onSubmit={handleReserveSubmit}
        />
      )}

      {canModerate && (
        <Suspense fallback={null}>
          <LazyAdminRemoveDialog
            target={removeTarget}
            onClose={() => setRemoveTarget(null)}
            onRemoved={({ target, reason }) => {
              setListing((prev) =>
                prev ? { ...prev, removedAt: new Date().toISOString(), removalReason: reason } : prev
              );
              setUndoTarget(target);
            }}
          />
          <LazyAdminUndoToast
            target={undoTarget}
            onDismiss={() => setUndoTarget(null)}
            onUndone={() => {
              setListing((prev) => (prev ? { ...prev, removedAt: null, removalReason: null } : prev));
              setUndoTarget(null);
            }}
          />
        </Suspense>
      )}
    </AppLayout>
  );
}
