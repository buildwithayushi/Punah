// ---------------------------------------------------------------------------
// Listing image pipeline backed by Cloudflare Workers KV via the Worker API.
//
//   1. Decode each picked photo with fallbacks (createImageBitmap with EXIF
//      orientation -> bare createImageBitmap -> ArrayBuffer Blob retry ->
//      HTMLImageElement fallback) so Android Chrome large/rotated photos work.
//   2. Compress into two blobs:
//        - thumbnail, longest edge <= 400px  (shown in feeds)
//        - full,      longest edge <= 1600px (shown on the detail page)
//      aiming for <= ~300 KB and strictly <= 1 MB (WebP q=0.82, JPEG fallback).
//   3. POST both as multipart/form-data to /api/listings/:id/images
// ---------------------------------------------------------------------------

const THUMB_MAX_EDGE = 400;
const FULL_MAX_EDGE = 1600;
const TARGET_BYTES = 300 * 1024;
const MAX_UPLOAD_BYTES = 1 * 1024 * 1024;
const INITIAL_QUALITY = 0.82;
const MIN_QUALITY = 0.25;

export interface UploadedImage {
  thumbPath: string;
  fullPath: string;
}

export interface PreparedListingImage {
  thumb: Blob;
  full: Blob;
  ext: "webp" | "jpg";
}

export class ImageDecodeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ImageDecodeError";
  }
}

/** True for HEIC/HEIF photos (including files with missing/wrong MIME type). */
export function isHeicFile(file: File): boolean {
  const mime = (file.type || "").toLowerCase();
  const name = (file.name || "").toLowerCase();
  return (
    mime === "image/heic" ||
    mime === "image/heif" ||
    mime === "image/heic-sequence" ||
    mime === "image/heif-sequence" ||
    name.endsWith(".heic") ||
    name.endsWith(".heif")
  );
}

/** Infer a safe image MIME type when Android/mobile file pickers leave file.type empty. */
function inferMimeType(file: File): string {
  const mime = (file.type || "").toLowerCase();
  if (mime.startsWith("image/")) return mime;
  const name = (file.name || "").toLowerCase();
  if (name.endsWith(".jpg") || name.endsWith(".jpeg")) return "image/jpeg";
  if (name.endsWith(".png")) return "image/png";
  if (name.endsWith(".webp")) return "image/webp";
  if (name.endsWith(".avif")) return "image/avif";
  if (name.endsWith(".gif")) return "image/gif";
  return "image/jpeg";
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

interface DecodedImage {
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
}

function loadViaImageElement(file: File): Promise<DecodedImage> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.decoding = "sync";

    const cleanup = () => {
      img.onload = null;
      img.onerror = null;
      URL.revokeObjectURL(objectUrl);
    };

    img.onload = async () => {
      try {
        if (typeof img.decode === "function") {
          await img.decode().catch(() => {});
        }
        const width = img.naturalWidth || img.width;
        const height = img.naturalHeight || img.height;
        if (!width || !height) {
          cleanup();
          reject(new ImageDecodeError("Could not read image dimensions."));
          return;
        }
        resolve({ source: img, width, height, cleanup });
      } catch {
        cleanup();
        reject(new ImageDecodeError("Could not decode image."));
      }
    };

    img.onerror = () => {
      cleanup();
      reject(new ImageDecodeError("Could not decode image."));
    };

    img.src = objectUrl;
  });
}

/**
 * Decodes a user-selected photo with multiple fallbacks for Android Chrome:
 *   1. createImageBitmap with EXIF orientation ("from-image")
 *   2. createImageBitmap without options (older engines)
 *   3. createImageBitmap from an ArrayBuffer Blob with inferred MIME (Android content:// quirk)
 *   4. HTMLImageElement + object URL fallback
 */
async function decodeImageWithFallback(file: File): Promise<DecodedImage> {
  if (isHeicFile(file)) {
    throw new ImageDecodeError(
      "HEIC/HEIF photos aren't supported in this browser. Please select a JPG, PNG, or WebP photo."
    );
  }

  if (typeof createImageBitmap === "function") {
    // Attempt 1: EXIF-aware decode
    try {
      const bitmap = await createImageBitmap(file, {
        imageOrientation: "from-image",
      });
      if (bitmap.width > 0 && bitmap.height > 0) {
        return {
          source: bitmap,
          width: bitmap.width,
          height: bitmap.height,
          cleanup: () => bitmap.close?.(),
        };
      }
      bitmap.close?.();
    } catch {
      // Fall through to next decoder
    }

    // Attempt 2: plain createImageBitmap
    try {
      const bitmap = await createImageBitmap(file);
      if (bitmap.width > 0 && bitmap.height > 0) {
        return {
          source: bitmap,
          width: bitmap.width,
          height: bitmap.height,
          cleanup: () => bitmap.close?.(),
        };
      }
      bitmap.close?.();
    } catch {
      // Fall through to next decoder
    }

    // Attempt 3: copy into a typed Blob (avoids flaky Android content:// File handles or empty MIME)
    try {
      const bytes = await file.arrayBuffer();
      const typedBlob = new Blob([bytes], { type: inferMimeType(file) });
      const bitmap = await createImageBitmap(typedBlob, {
        imageOrientation: "from-image",
      }).catch(() => createImageBitmap(typedBlob));
      if (bitmap.width > 0 && bitmap.height > 0) {
        return {
          source: bitmap,
          width: bitmap.width,
          height: bitmap.height,
          cleanup: () => bitmap.close?.(),
        };
      }
      bitmap.close?.();
    } catch {
      // Fall through to HTMLImageElement
    }
  }

  // Attempt 4: HTMLImageElement + object URL fallback
  try {
    return await loadViaImageElement(file);
  } catch {
    throw new ImageDecodeError(
      "Could not decode this photo. Please try a JPG or PNG image."
    );
  }
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: "image/webp" | "image/jpeg",
  quality: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob && blob.size > 0 ? resolve(blob) : reject(new Error("Could not encode image"))),
      type,
      quality
    );
  });
}

async function encodeScaled(
  decoded: DecodedImage,
  maxEdge: number
): Promise<{ blob: Blob; ext: "webp" | "jpg" }> {
  let edge = maxEdge;
  let lastBlob: Blob | null = null;
  let lastExt: "webp" | "jpg" = "webp";

  for (let attempt = 0; attempt < 4; attempt++) {
    const scale = Math.min(1, edge / Math.max(decoded.width, decoded.height));
    const width = Math.max(1, Math.round(decoded.width * scale));
    const height = Math.max(1, Math.round(decoded.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D is not supported in this browser.");
    ctx.drawImage(decoded.source, 0, 0, width, height);

    // Prefer WebP; fall back to JPEG if WebP encoding is unavailable or fails
    let format: "image/webp" | "image/jpeg" = "image/webp";
    let ext: "webp" | "jpg" = "webp";
    let quality = INITIAL_QUALITY;
    let blob: Blob;

    try {
      blob = await canvasToBlob(canvas, format, quality);
      if (blob.type !== "image/webp") {
        // Some older browsers silently fall back to PNG; re-encode as JPEG
        format = "image/jpeg";
        ext = "jpg";
        blob = await canvasToBlob(canvas, format, quality);
      }
    } catch {
      format = "image/jpeg";
      ext = "jpg";
      blob = await canvasToBlob(canvas, format, quality);
    }

    while (blob.size > TARGET_BYTES && quality > MIN_QUALITY) {
      quality = Math.max(MIN_QUALITY, quality - 0.14);
      blob = await canvasToBlob(canvas, format, quality);
    }

    lastBlob = blob;
    lastExt = ext;
    if (blob.size <= MAX_UPLOAD_BYTES) {
      // Release canvas backing memory aggressively on mobile
      canvas.width = 0;
      canvas.height = 0;
      return { blob, ext };
    }

    canvas.width = 0;
    canvas.height = 0;
    edge = Math.max(400, Math.round(edge * 0.75));
  }

  if (!lastBlob || lastBlob.size > MAX_UPLOAD_BYTES) {
    throw new ImageDecodeError(
      "Could not compress image under 1 MB. Please choose a smaller JPG or PNG photo."
    );
  }
  return { blob: lastBlob, ext: lastExt };
}

/**
 * Decodes, downscales (max 1600px full / 400px thumb), and compresses one file
 * in the browser without uploading it. Used for immediate validation on pick.
 */
export async function prepareListingImage(file: File): Promise<PreparedListingImage> {
  const decoded = await decodeImageWithFallback(file);
  try {
    const thumbRes = await encodeScaled(decoded, THUMB_MAX_EDGE);
    const fullRes = await encodeScaled(decoded, FULL_MAX_EDGE);
    return { thumb: thumbRes.blob, full: fullRes.blob, ext: fullRes.ext };
  } finally {
    decoded.cleanup();
  }
}

/** Compresses one file and uploads thumb + full blobs to Workers KV for a listing. */
export async function uploadListingImageForListing(
  file: File,
  listingId: string,
  position: number
): Promise<UploadedImage> {
  let prepared: PreparedListingImage;
  try {
    prepared = await prepareListingImage(file);
  } catch (err) {
    const detail =
      err instanceof Error ? err.message : "Could not decode this photo. Please try a JPG or PNG.";
    throw new Error(`Photo ${position + 1} (${file.name || "image"}): ${detail}`);
  }

  const form = new FormData();
  form.append("thumb", prepared.thumb, `thumb.${prepared.ext}`);
  form.append("full", prepared.full, `full.${prepared.ext}`);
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
    throw new Error(
      `Photo ${position + 1} (${file.name || "image"}): ${
        payload?.error?.message ?? "Could not upload listing image."
      }`
    );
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

/** Kept as a no-op helper for callers; listing deletion cleans up KV server-side. */
export async function removeListingImages(_paths: string[]): Promise<void> {
  // Handled atomically by DELETE /api/listings/:id on the Worker.
}
