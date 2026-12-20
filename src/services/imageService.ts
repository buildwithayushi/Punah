// ---------------------------------------------------------------------------
// Listing image pipeline.
//
//   1. compress each picked photo in the browser into two WebP blobs:
//        - thumbnail, longest edge ~400px  (shown in feeds)
//        - full,      longest edge ~1200px (shown on the detail page)
//      both aiming for <= ~300 KB
//   2. upload both to the public "listing-images" bucket under <auth.uid()>/
//      (the Storage policy only allows uploads into the caller's own folder)
//   3. hand back the two storage paths, which are stored in listing_images
// ---------------------------------------------------------------------------
import { supabase } from "@/lib/supabase";

const BUCKET = "listing-images";
const THUMB_MAX_EDGE = 400;
const FULL_MAX_EDGE = 1200;
const TARGET_BYTES = 300 * 1024;
const MIN_QUALITY = 0.4;

export interface UploadedImage {
  thumbPath: string;
  fullPath: string;
}

/** Public URL for a stored object (the bucket is public-read). */
export function publicImageUrl(path: string): string {
  if (!supabase || !path) return "";
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

/** Maps an array of stored paths to their public URLs. */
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

/** Draws the bitmap scaled to fit maxEdge and encodes it as WebP, shrinking the
 *  quality until the blob fits under the target size. */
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

function randomName(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Compresses one file to a thumbnail + full image, then uploads both. */
export async function uploadListingImage(
  file: File,
  userId: string
): Promise<UploadedImage> {
  if (!supabase) throw new Error("Supabase is not configured.");

  const bitmap = await createImageBitmap(file);
  let thumb: Blob;
  let full: Blob;
  try {
    thumb = await encodeWebp(bitmap, THUMB_MAX_EDGE);
    full = await encodeWebp(bitmap, FULL_MAX_EDGE);
  } finally {
    bitmap.close?.();
  }

  const base = `${userId}/${randomName()}`;
  const thumbPath = `${base}-thumb.webp`;
  const fullPath = `${base}-full.webp`;

  const [thumbRes, fullRes] = await Promise.all([
    supabase.storage.from(BUCKET).upload(thumbPath, thumb, {
      contentType: "image/webp",
      upsert: false,
    }),
    supabase.storage.from(BUCKET).upload(fullPath, full, {
      contentType: "image/webp",
      upsert: false,
    }),
  ]);
  if (thumbRes.error) throw thumbRes.error;
  if (fullRes.error) throw fullRes.error;

  return { thumbPath, fullPath };
}

/** Uploads a batch of files (sequentially to keep memory use low). */
export async function uploadListingImages(
  files: File[],
  userId: string
): Promise<UploadedImage[]> {
  const out: UploadedImage[] = [];
  for (const file of files) {
    out.push(await uploadListingImage(file, userId));
  }
  return out;
}

/** Removes uploaded objects (used when a listing is deleted). Best-effort. */
export async function removeListingImages(paths: string[]): Promise<void> {
  if (!supabase || paths.length === 0) return;
  await supabase.storage.from(BUCKET).remove(paths).catch(() => {});
}
