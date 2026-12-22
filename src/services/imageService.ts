// ---------------------------------------------------------------------------
// Listing image pipeline backed by Cloudflare R2 via the Worker API.
//
//   1. compress each picked photo in the browser into two WebP blobs:
//        - thumbnail, longest edge ~400px  (shown in feeds)
//        - full,      longest edge ~1200px (shown on the detail page)
//      both aiming for <= ~300 KB
//   2. POST both as multipart/form-data to /api/listings/:id/images
// ---------------------------------------------------------------------------

const THUMB_MAX_EDGE = 400;
const FULL_MAX_EDGE = 1200;
const TARGET_BYTES = 300 * 1024;
const MIN_QUALITY = 0.4;

export interface UploadedImage {
  thumbPath: string;
  fullPath: string;
}

/** Resolves a stored object key or already-qualified URL. */
export function publicImageUrl(path: string): string {
  if (!path) return "";
  if (/^https?:\/\//i.test(path) || path.startsWith("/")) return path;
  return `/api/images/${path}`;
}

/** Maps an array of stored paths/URLs to usable URLs. */
export function publicImageUrls(paths: string[] | null | undefined): string[] {
  if (!paths || paths.length === 0) return [];
  return paths.map(publicImageUrl).filter(Boolean);
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Could not encode image"))),
      type,
      quality
    );
  });
}

async function encodeWebp(source: ImageBitmap, maxEdge: number): Promise<Blob> {
  const scale = Math.min(1, maxEdge / Math.max(source.width, source.height));
  const width = Math.max(1, Math.round(source.width * scale));
  const height = Math.max(1, Math.round(source.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D is not supported in this browser");
  ctx.drawImage(source, 0, 0, width, height);

  let quality = 0.82;
  let blob = await canvasToBlob(canvas, "image/webp", quality);
  while (blob.size > TARGET_BYTES && quality > MIN_QUALITY) {
    quality -= 0.15;
    blob = await canvasToBlob(canvas, "image/webp", quality);
  }
  return blob;
}

/** Compresses one file and uploads thumb + full blobs to R2 for a listing. */
export async function uploadListingImageForListing(
  file: File,
  listingId: string,
  position: number
): Promise<UploadedImage> {
  const bitmap = await createImageBitmap(file);
  let thumb: Blob;
  let full: Blob;
  try {
    thumb = await encodeWebp(bitmap, THUMB_MAX_EDGE);
    full = await encodeWebp(bitmap, FULL_MAX_EDGE);
  } finally {
    bitmap.close?.();
  }

  const form = new FormData();
  form.append("thumb", thumb, "thumb.webp");
  form.append("full", full, "full.webp");
  form.append("position", String(position));

  const res = await fetch(`/api/listings/${encodeURIComponent(listingId)}/images`, {
    method: "POST",
    credentials: "include",
    body: form,
  });

  if (!res.ok) {
    const payload = (await res.json().catch(() => null)) as {
      error?: { message?: string };
    } | null;
    throw new Error(payload?.error?.message ?? "Could not upload listing image.");
  }

  const data = (await res.json()) as { thumbKey: string; fullKey: string };
  return { thumbPath: data.thumbKey, fullPath: data.fullKey };
}

/** Uploads a batch of files for a listing sequentially to keep memory low. */
export async function uploadListingImagesForListing(
  files: File[],
  listingId: string
): Promise<UploadedImage[]> {
  const out: UploadedImage[] = [];
  for (let i = 0; i < files.length; i++) {
    out.push(await uploadListingImageForListing(files[i], listingId, i));
  }
  return out;
}

/** Kept as a no-op helper for callers; listing deletion cleans up R2 server-side. */
export async function removeListingImages(_paths: string[]): Promise<void> {
  // Handled atomically by DELETE /api/listings/:id on the Worker.
}
