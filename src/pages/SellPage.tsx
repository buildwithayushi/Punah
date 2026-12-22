import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, CheckCircle2, Sparkles, Upload } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { CATEGORIES, type Category, type ItemCondition } from "@/data/listings";
import { createListing } from "@/services/listingsService";
import { buildPickupPoints } from "@/data/pickupPoints";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

const STEPS = ["Photos", "Details", "Price & Pickup", "Review"];
const CONDITIONS: ItemCondition[] = ["New", "Like New", "Good", "Fair"];
const MAX_IMAGES = 5;

export function SellPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [step, setStep] = useState(0);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // We keep the raw File objects (compressed + uploaded to R2 on publish)
  // and lightweight preview URLs purely for the form.
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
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

  const handleFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList) return;
    const valid = Array.from(fileList)
      .filter((f) => f.type.startsWith("image/") && f.size <= 10 * 1024 * 1024)
      .slice(0, MAX_IMAGES - files.length);
    e.target.value = "";
    if (valid.length === 0) return;
    setFiles((prev) => [...prev, ...valid].slice(0, MAX_IMAGES));
    setPreviews((prev) =>
      [...prev, ...valid.map((f) => URL.createObjectURL(f))].slice(0, MAX_IMAGES)
    );
  };

  const removeImage = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
    setPreviews((prev) => prev.filter((_, i) => i !== index));
  };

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
        files,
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

  return (
    <AppLayout title="Sell an Item">
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#f5f5f7]">
          Post a listing
        </h1>
        <p className="mt-1 text-sm text-[#a1a1aa]">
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
                    ? "bg-gradient-to-r from-[#7c3aed] to-[#ff7a18]"
                    : "bg-white/10"
                )}
              />
              <p
                className={cn(
                  "text-[11px] font-medium",
                  idx === step ? "text-[#f5f5f7]" : "text-[#71717a]"
                )}
              >
                {label}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-6 rounded-2xl border border-white/10 bg-[#12121a]/85 p-6 sm:p-8 backdrop-blur-xl">
          {error && (
            <p
              role="alert"
              className="mb-4 rounded-xl border border-[#ef4444]/35 bg-[#ef4444]/10 px-3.5 py-2.5 text-xs text-[#fca5a5]"
            >
              {error}
            </p>
          )}

          {step === 0 && (
            <div className="space-y-4">
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-white/20 bg-[#0a0a0f]/60 p-10 text-center hover:border-[#7c3aed]/60 transition-colors">
                <Upload className="h-7 w-7 text-[#c4b5fd]" />
                <p className="mt-3 text-sm font-medium text-[#f5f5f7]">
                  Upload up to {MAX_IMAGES} photos
                </p>
                <p className="mt-1 text-xs text-[#71717a]">
                  PNG or JPG. They are compressed and stored securely on publish.
                </p>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFiles}
                  className="hidden"
                />
              </label>

              {previews.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {previews.map((url, idx) => (
                    <div
                      key={url}
                      className="group relative h-20 overflow-hidden rounded-xl border border-white/15"
                    >
                      <img
                        src={url}
                        alt={`Upload preview ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => removeImage(idx)}
                        aria-label="Remove photo"
                        className="absolute right-1 top-1 rounded-full bg-black/70 px-1.5 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label htmlFor="sell-title" className="text-xs font-medium text-[#d4d4d8]">
                    Title
                  </label>
                  <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] text-[#71717a]">
                    <Sparkles className="h-3 w-3" />
                    AI suggestions coming soon
                  </span>
                </div>
                <input
                  id="sell-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Casio fx-991EX Scientific Calculator"
                  className="h-11 w-full rounded-xl border border-white/12 bg-[#0a0a0f] px-3.5 text-sm text-[#f5f5f7] focus:border-[#7c3aed] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="sell-cat" className="mb-1 block text-xs font-medium text-[#d4d4d8]">
                  Category
                </label>
                <select
                  id="sell-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as Category)}
                  className="h-11 w-full rounded-xl border border-white/12 bg-[#0a0a0f] px-3 text-sm text-[#f5f5f7] focus:border-[#7c3aed] focus:outline-none"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="sell-desc" className="mb-1 block text-xs font-medium text-[#d4d4d8]">
                  Description ({description.length}/400)
                </label>
                <textarea
                  id="sell-desc"
                  rows={4}
                  maxLength={400}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Mention edition, age, included accessories, or any minor marks."
                  className="w-full rounded-xl border border-white/12 bg-[#0a0a0f] p-3.5 text-sm text-[#f5f5f7] focus:border-[#7c3aed] focus:outline-none"
                />
              </div>

              <div>
                <p className="mb-2 text-xs font-medium text-[#d4d4d8]">Condition</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {CONDITIONS.map((cond) => (
                    <button
                      key={cond}
                      type="button"
                      onClick={() => setCondition(cond)}
                      className={cn(
                        "rounded-xl border px-3 py-2 text-xs font-semibold transition-colors",
                        condition === cond
                          ? "border-[#7c3aed] bg-[#7c3aed]/20 text-white"
                          : "border-white/10 bg-[#0a0a0f] text-[#a1a1aa]"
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
                  <label htmlFor="sell-price" className="mb-1 block text-xs font-medium text-[#d4d4d8]">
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
                    className="h-11 w-full rounded-xl border border-white/12 bg-[#0a0a0f] px-3.5 text-sm text-[#f5f5f7] focus:border-[#7c3aed] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="sell-orig" className="mb-1 block text-xs font-medium text-[#d4d4d8]">
                    Original price (optional)
                  </label>
                  <input
                    id="sell-orig"
                    type="number"
                    min={1}
                    value={originalPrice}
                    onChange={(e) => setOriginalPrice(e.target.value)}
                    placeholder="1450"
                    className="h-11 w-full rounded-xl border border-white/12 bg-[#0a0a0f] px-3.5 text-sm text-[#f5f5f7] focus:border-[#7c3aed] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="sell-pickup" className="mb-1 block text-xs font-medium text-[#d4d4d8]">
                  Safe pickup point
                </label>
                <select
                  id="sell-pickup"
                  value={pickupPoint}
                  onChange={(e) => setPickupPoint(e.target.value)}
                  className="h-11 w-full rounded-xl border border-white/12 bg-[#0a0a0f] px-3 text-sm text-[#f5f5f7] focus:border-[#7c3aed] focus:outline-none"
                >
                  {pickupOptions.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
                <p className="mt-1.5 text-[11px] text-[#71717a]">
                  We never show or ask for room numbers - meet in public spots.
                </p>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#4ade80]">
                <CheckCircle2 className="h-4 w-4" />
                Ready to publish
              </div>
              <div className="rounded-2xl border border-white/12 bg-[#0a0a0f]/80 p-5">
                <p className="text-xs text-[#a1a1aa]">
                  {category} · {condition}
                </p>
                <h3 className="mt-1 font-display text-xl font-bold text-[#f5f5f7]">
                  {title || "Untitled item"}
                </h3>
                <p className="mt-2 text-sm text-[#d4d4d8]">
                  {description || "No description provided."}
                </p>
                <div className="mt-4 flex items-baseline gap-2">
                  <span className="font-display text-2xl font-bold text-[#f5f5f7]">
                    ₹{price || 0}
                  </span>
                  {originalPrice && (
                    <span className="text-xs text-[#71717a] line-through">
                      ₹{originalPrice}
                    </span>
                  )}
                </div>
                <p className="mt-2 text-xs text-[#a1a1aa]">
                  Pickup: {pickupPoint}
                </p>
                <p className="mt-1 text-xs text-[#a1a1aa]">
                  {files.length} photo{files.length === 1 ? "" : "s"} attached
                </p>
              </div>
            </div>
          )}

          {/* Footer Navigation */}
          <div className="mt-8 flex items-center justify-between pt-4 border-t border-white/[0.08]">
            <Button
              variant="ghost"
              size="sm"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(s - 1, 0))}
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>

            {step < STEPS.length - 1 ? (
              <Button variant="gradient" size="sm" onClick={nextStep}>
                Next
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button
                variant="gradient"
                size="sm"
                disabled={publishing}
                onClick={handlePublish}
              >
                {publishing ? "Publishing..." : "Publish listing"}
              </Button>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
