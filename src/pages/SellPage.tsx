import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { CATEGORIES, type Category, type ItemCondition } from "@/data/listings";
import { createListing } from "@/services/listingsService";
import { prepareListingImage } from "@/services/imageService";
import { buildPickupPoints } from "@/data/pickupPoints";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

const STEPS = ["Photos", "Details", "Price & Pickup", "Review"];
const CONDITIONS: ItemCondition[] = ["New", "Like New", "Good", "Fair"];
const MAX_IMAGES = 5;
const MAX_RAW_FILE_BYTES = 25 * 1024 * 1024; // Accept large camera photos; browser compresses to <= 1 MB

interface PhotoItem {
  id: string;
  file: File;
  previewUrl: string;
  status: "processing" | "ready" | "error";
  error?: string;
}

let photoSeq = 0;
const nextPhotoId = () => `photo-${++photoSeq}-${Date.now()}`;

function isAllowedCandidate(file: File): boolean {
  const mime = (file.type || "").toLowerCase();
  const name = (file.name || "").toLowerCase();
  return (
    mime.startsWith("image/") ||
    /\.(jpe?g|png|webp|avif|gif|heic|heif)$/i.test(name)
  );
}

export function SellPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [step, setStep] = useState(0);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const replaceIndexRef = useRef<number | null>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const previewUrlsRef = useRef<Set<string>>(new Set());

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<Category>("Books");
  const [description, setDescription] = useState("");
  const [condition, setCondition] = useState<ItemCondition>("Good");
  const [price, setPrice] = useState("");
  const [originalPrice, setOriginalPrice] = useState("");

  // Pickup spots: the seller's own hostel gate / common area first, then the
  // neutral public campus spots. We never ask for a room number.
  const pickupOptions = buildPickupPoints(user?.hostelName);
  const [pickupPoint, setPickupPoint] = useState(pickupOptions[0] ?? "Main Gate");

  // Revoke any remaining preview object URLs when leaving the page
  useEffect(() => {
    const urls = previewUrlsRef.current;
    return () => {
      for (const u of urls) URL.revokeObjectURL(u);
      urls.clear();
    };
  }, []);

  const createPreview = (file: File) => {
    const url = URL.createObjectURL(file);
    previewUrlsRef.current.add(url);
    return url;
  };

  const revokePreview = (url?: string) => {
    if (!url) return;
    URL.revokeObjectURL(url);
    previewUrlsRef.current.delete(url);
  };

  const validateOnePhoto = async (id: string, file: File) => {
    if (file.size > MAX_RAW_FILE_BYTES) {
      setPhotos((prev) =>
        prev.map((p) =>
          p.id === id
            ? {
                ...p,
                status: "error",
                error: "File is over 25 MB. Please choose a smaller JPG or PNG.",
              }
            : p
        )
      );
      return;
    }

    try {
      await prepareListingImage(file);
      setPhotos((prev) =>
        prev.map((p) =>
          p.id === id ? { ...p, status: "ready", error: undefined } : p
        )
      );
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Could not decode this photo. Please try a JPG or PNG.";
      setPhotos((prev) =>
        prev.map((p) =>
          p.id === id ? { ...p, status: "error", error: msg } : p
        )
      );
    }
  };

  const handleFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList) return;
    const picked = Array.from(fileList)
      .filter(isAllowedCandidate)
      .slice(0, Math.max(0, MAX_IMAGES - photos.length));
    e.target.value = "";
    if (picked.length === 0) return;

    setError(null);
    const items: PhotoItem[] = picked.map((file) => ({
      id: nextPhotoId(),
      file,
      previewUrl: createPreview(file),
      status: "processing",
    }));

    setPhotos((prev) => [...prev, ...items].slice(0, MAX_IMAGES));
    for (const item of items) {
      void validateOnePhoto(item.id, item.file);
    }
  };

  const triggerReplace = (index: number) => {
    replaceIndexRef.current = index;
    replaceInputRef.current?.click();
  };

  const handleReplaceFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const idx = replaceIndexRef.current;
    e.target.value = "";
    replaceIndexRef.current = null;
    if (!file || idx === null || !isAllowedCandidate(file)) return;

    setError(null);
    const newId = nextPhotoId();
    const newPreview = createPreview(file);
    setPhotos((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        revokePreview(item.previewUrl);
        return {
          id: newId,
          file,
          previewUrl: newPreview,
          status: "processing",
          error: undefined,
        };
      })
    );
    void validateOnePhoto(newId, file);
  };

  const removeImage = (index: number) => {
    setPhotos((prev) => {
      const target = prev[index];
      if (target) revokePreview(target.previewUrl);
      return prev.filter((_, i) => i !== index);
    });
    setError(null);
  };

  const failedPhotos = photos.filter((p) => p.status === "error");
  const processingPhotos = photos.filter((p) => p.status === "processing");
  const readyPhotos = photos.filter((p) => p.status === "ready");

  const nextStep = () => {
    setError(null);
    if (step === 1 && title.trim().length < 3) {
      setError("Please enter a clear item title (at least 3 characters).");
      return;
    }
    if (step === 2) {
      const p = Number(price);
      if (!price || !Number.isFinite(p) || p < 1 || p > 1000000) {
        setError("Please enter a valid price between ₹1 and ₹10,00,000.");
        return;
      }
    }
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };

  const handlePublish = async () => {
    if (processingPhotos.length > 0) {
      setError("Please wait a moment while your photos finish optimizing.");
      return;
    }
    setPublishing(true);
    setError(null);
    try {
      const created = await createListing({
        title: title.trim(),
        category,
        description: description.trim() || "Good condition campus item.",
        condition,
        price: Number(price),
        originalPrice: originalPrice ? Number(originalPrice) : undefined,
        pickupPoint: pickupPoint.trim() || "Main Gate",
        files: readyPhotos.map((p) => p.file),
      });
      navigate(`/listing/${created.id}`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not publish listing. Please try again."
      );
      setPublishing(false);
    }
  };

  const renderPhotoCard = (item: PhotoItem, idx: number) => (
    <div
      key={item.id}
      className={cn(
        "relative overflow-hidden rounded-xl border bg-ivory",
        item.status === "error" ? "border-maroon" : "border-sandstone"
      )}
    >
      <div className="relative h-24 w-full bg-ivory-warm">
        <img
          src={item.previewUrl}
          alt={`Photo ${idx + 1}: ${item.file.name}`}
          className={cn(
            "h-full w-full object-cover",
            item.status === "error" && "opacity-35"
          )}
        />
        {item.status === "processing" && (
          <div className="absolute inset-0 flex items-center justify-center bg-maroon-darker/40 text-ivory">
            <Loader2 className="h-5 w-5 animate-spin" aria-label="Optimizing photo" />
          </div>
        )}
        {item.status === "error" && (
          <div className="absolute inset-0 flex items-center justify-center bg-maroon-darker/55 text-ivory">
            <AlertCircle className="h-6 w-6 text-brass-pale" aria-hidden="true" />
          </div>
        )}
      </div>
      <div className="flex items-center justify-between gap-1 px-2 py-1.5">
        <span className="truncate font-mono text-[10px] text-charcoal-muted">
          #{idx + 1}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => triggerReplace(idx)}
            aria-label={`Replace photo ${idx + 1}`}
            title="Replace photo"
            className="flex h-7 w-7 items-center justify-center rounded-full border border-sandstone-light bg-ivory-pure text-charcoal-soft hover:border-maroon hover:text-maroon"
          >
            <RefreshCw className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() => removeImage(idx)}
            aria-label={`Remove photo ${idx + 1}`}
            title="Remove photo"
            className="flex h-7 w-7 items-center justify-center rounded-full border border-sandstone-light bg-ivory-pure text-maroon hover:bg-maroon hover:text-ivory"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      </div>
      {item.status === "error" && item.error && (
        <p className="border-t border-maroon/25 bg-maroon/10 px-2 py-1.5 text-[10px] leading-snug text-maroon-deep">
          {item.error}
        </p>
      )}
    </div>
  );

  return (
    <AppLayout title="Sell an Item">
      {/* Hidden input used by Replace buttons on both Photos and Review steps */}
      <input
        ref={replaceInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif,image/*"
        onChange={handleReplaceFile}
        className="hidden"
      />

      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <div className="font-mono text-[10.5px] uppercase tracking-[0.22em] text-brass-dark">
          Pass It On • IIT (BHU), Varanasi
        </div>
        <h1 className="mt-2 font-editorial text-4xl sm:text-5xl font-semibold text-maroon-deep">
          Post a listing
        </h1>
        <p className="mt-1 text-sm text-charcoal-muted">
          List in under 30 seconds and get found by verified students.
        </p>

        {/* Progress Bar */}
        <div className="mt-8 grid grid-cols-4 gap-2">
          {STEPS.map((label, idx) => (
            <div key={label} className="space-y-1.5">
              <div
                className={cn(
                  "h-1.5 rounded-full transition-colors",
                  idx <= step
                    ? "bg-gradient-to-r from-maroon to-brass"
                    : "bg-sandstone-light"
                )}
              />
              <p
                className={cn(
                  "font-mono text-[10px] uppercase tracking-[0.12em]",
                  idx === step ? "font-semibold text-maroon-deep" : "text-charcoal-muted"
                )}
              >
                {label}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-6 min-w-0 rounded-2xl border border-sandstone bg-ivory-pure p-4 sm:p-8 shadow-card">
          {error && (
            <p
              role="alert"
              className="mb-4 rounded-xl border border-maroon/40 bg-maroon/10 px-3.5 py-2.5 text-xs text-maroon-deep"
            >
              {error}
            </p>
          )}

          {step === 0 && (
            <div className="space-y-4">
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-sandstone bg-ivory p-8 sm:p-10 text-center hover:border-maroon transition-colors">
                <Upload className="h-7 w-7 text-brass-dark" />
                <p className="mt-3 text-sm font-semibold text-maroon-deep">
                  Upload up to {MAX_IMAGES} photos
                </p>
                <p className="mt-1 text-xs text-charcoal-muted">
                  JPG, PNG, or WebP. Large phone photos are resized and compressed automatically before upload.
                </p>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/heic,image/heif,image/*"
                  multiple
                  onChange={handleFiles}
                  className="hidden"
                />
              </label>

              {photos.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {photos.map((item, idx) => renderPhotoCard(item, idx))}
                </div>
              )}

              {failedPhotos.length > 0 && (
                <p
                  role="alert"
                  className="rounded-xl border border-maroon/35 bg-maroon/10 px-3.5 py-2.5 text-xs text-maroon-deep"
                >
                  {failedPhotos.length} photo{failedPhotos.length === 1 ? "" : "s"} couldn&apos;t be
                  decoded. Replace or remove {failedPhotos.length === 1 ? "it" : "them"} above —
                  your other {readyPhotos.length} photo{readyPhotos.length === 1 ? "" : "s"} will
                  still upload normally.
                </p>
              )}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label htmlFor="sell-title" className="text-xs font-semibold text-charcoal-soft">
                    Title
                  </label>
                  <span className="inline-flex items-center gap-1 rounded-full border border-sandstone-light bg-ivory-warm px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.08em] text-charcoal-muted">
                    <Sparkles className="h-3 w-3 text-brass-dark" />
                    AI suggestions coming soon
                  </span>
                </div>
                <input
                  id="sell-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Casio fx-991EX Scientific Calculator"
                  className="h-11 w-full rounded-xl border border-sandstone bg-ivory px-3.5 text-sm text-charcoal placeholder:text-charcoal-light focus:border-maroon focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="sell-cat" className="mb-1 block text-xs font-semibold text-charcoal-soft">
                  Category
                </label>
                <select
                  id="sell-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as Category)}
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
                <label htmlFor="sell-desc" className="mb-1 block text-xs font-semibold text-charcoal-soft">
                  Description ({description.length}/400)
                </label>
                <textarea
                  id="sell-desc"
                  rows={4}
                  maxLength={400}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Mention edition, age, included accessories, or any minor marks."
                  className="w-full rounded-xl border border-sandstone bg-ivory p-3.5 text-sm text-charcoal placeholder:text-charcoal-light focus:border-maroon focus:outline-none"
                />
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold text-charcoal-soft">Condition</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {CONDITIONS.map((cond) => (
                    <button
                      key={cond}
                      type="button"
                      onClick={() => setCondition(cond)}
                      className={cn(
                        "rounded-full border px-3 py-2 text-xs font-semibold transition-colors",
                        condition === cond
                          ? "border-maroon bg-maroon text-ivory"
                          : "border-sandstone-light bg-ivory text-charcoal-soft hover:border-brass"
                      )}
                    >
                      {cond}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="sell-price" className="mb-1 block text-xs font-semibold text-charcoal-soft">
                    Selling price (₹)
                  </label>
                  <input
                    id="sell-price"
                    type="number"
                    min={1}
                    max={1000000}
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="600"
                    className="h-11 w-full rounded-xl border border-sandstone bg-ivory px-3.5 text-sm font-mono text-charcoal placeholder:text-charcoal-light focus:border-maroon focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="sell-orig" className="mb-1 block text-xs font-semibold text-charcoal-soft">
                    Original price (optional)
                  </label>
                  <input
                    id="sell-orig"
                    type="number"
                    min={1}
                    value={originalPrice}
                    onChange={(e) => setOriginalPrice(e.target.value)}
                    placeholder="1450"
                    className="h-11 w-full rounded-xl border border-sandstone bg-ivory px-3.5 text-sm font-mono text-charcoal placeholder:text-charcoal-light focus:border-maroon focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="sell-pickup" className="mb-1 block text-xs font-semibold text-charcoal-soft">
                  Safe pickup point
                </label>
                <select
                  id="sell-pickup"
                  value={pickupPoint}
                  onChange={(e) => setPickupPoint(e.target.value)}
                  className="h-11 w-full rounded-xl border border-sandstone bg-ivory px-3 text-sm text-charcoal focus:border-maroon focus:outline-none"
                >
                  {pickupOptions.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
                <p className="mt-1.5 text-[11px] text-charcoal-muted">
                  We never show or ask for room numbers - meet in public spots.
                </p>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-river-deep">
                <CheckCircle2 className="h-4 w-4 text-river" />
                Ready to publish
              </div>
              <div className="rounded-2xl border border-sandstone-light bg-ivory p-5">
                <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-brass-dark">
                  {category} · {condition}
                </p>
                <h3 className="mt-1 font-editorial text-2xl font-semibold text-maroon-deep">
                  {title || "Untitled item"}
                </h3>
                <p className="mt-2 text-sm text-charcoal-soft">
                  {description || "No description provided."}
                </p>
                <div className="mt-4 flex items-baseline gap-2">
                  <span className="font-mono text-2xl font-semibold text-maroon-deep">
                    ₹{price || 0}
                  </span>
                  {originalPrice && (
                    <span className="font-mono text-xs text-charcoal-light line-through">
                      ₹{originalPrice}
                    </span>
                  )}
                </div>
                <p className="mt-2 text-xs text-charcoal-muted">
                  Pickup: {pickupPoint}
                </p>
                <p className="mt-1 text-xs text-charcoal-muted">
                  {readyPhotos.length} photo{readyPhotos.length === 1 ? "" : "s"} ready to upload
                  {failedPhotos.length > 0 && ` · ${failedPhotos.length} skipped (replace or remove below)`}
                </p>

                {photos.length > 0 && (
                  <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {photos.map((item, idx) => renderPhotoCard(item, idx))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Footer Navigation */}
          <div className="mt-8 flex items-center justify-between pt-4 border-t border-sandstone-light">
            <Button
              variant="ghost"
              size="sm"
              className="rounded-full"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(s - 1, 0))}
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>

            {step < STEPS.length - 1 ? (
              <Button variant="gradient" size="sm" className="rounded-full" onClick={nextStep}>
                Next
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button
                variant="gradient"
                size="sm"
                className="rounded-full"
                disabled={publishing || processingPhotos.length > 0}
                onClick={handlePublish}
              >
                {publishing
                  ? "Publishing..."
                  : processingPhotos.length > 0
                  ? "Optimizing photos..."
                  : "Publish listing"}
              </Button>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
