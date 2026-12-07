// Photos uploaded from the dashboard. Pure and framework-free (no zod, no server-only imports): the public
// <Photo>, the dashboard editor (a client component), the SEO helpers and the tests all import it.
//
// Two kinds of photo id exist side by side:
//   - pipeline photos: ids from assets/images.json (`giza-pyramids`), files in /public/images
//   - uploaded photos: `up-<16 hex>`, files in the public Supabase Storage bucket, at a FIXED address
//     built from the id alone (so a page never needs a database lookup to show one):
//       <SUPABASE_URL>/storage/v1/object/public/<bucket>/<id>/<width>.<avif|webp>

export const UPLOADED_PREFIX = "up-";
export const UPLOADED_ID_RE = /^up-[0-9a-f]{16}$/;

export type UploadedPhotoId = `up-${string}`;

/** Widths generated for every upload, same as the pipeline photos. */
export const UPLOAD_WIDTHS = [640, 1280, 1920] as const;
export type UploadWidth = (typeof UPLOAD_WIDTHS)[number];

export const TRIP_MEDIA_BUCKET = "trip-media";

/** What the dashboard accepts. The minimum width keeps every generated size honest (no upscaling). */
export const UPLOAD_LIMITS = {
  maxBytes: 20 * 1024 * 1024,
  minWidth: 1920,
  maxWidth: 12000,
  maxHeight: 12000,
  mimeTypes: ["image/jpeg", "image/png", "image/webp", "image/avif"],
} as const;

export const isUploadedPhotoId = (id: string): id is UploadedPhotoId => UPLOADED_ID_RE.test(id);

/** A new random id. Uses the Web Crypto API, available in Node 20+ and in browsers. */
export function newUploadedPhotoId(): UploadedPhotoId {
  const bytes = new Uint8Array(8);
  globalThis.crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${UPLOADED_PREFIX}${hex}`;
}

/** Where the original file waits between the browser upload and the server-side processing. */
export const originalPath = (id: UploadedPhotoId, extension: string) =>
  `originals/${id}.${extension}`;

/** Storage path of one generated file (relative to the bucket). */
export const variantPath = (id: UploadedPhotoId, width: number, ext: "avif" | "webp") =>
  `${id}/${width}.${ext}`;

const trimSlash = (value: string) => value.replace(/\/+$/, "");

/**
 * Address of one file of a photo. Uploaded photos live in Storage (an absolute URL, or null when the
 * Supabase address is not configured); pipeline photos live under /images.
 */
export function photoFileUrl(
  id: string,
  width: number,
  ext: "avif" | "webp",
  options: { supabaseUrl?: string; bucket?: string } = {},
): string | null {
  if (!isUploadedPhotoId(id)) return `/images/${id}-${width}.${ext}`;
  const base = options.supabaseUrl ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) return null;
  const bucket = options.bucket ?? TRIP_MEDIA_BUCKET;
  return `${trimSlash(base)}/storage/v1/object/public/${bucket}/${variantPath(id, width, ext)}`;
}

/** Same as photoFileUrl, but always absolute (for JSON-LD and Open Graph). */
export function absolutePhotoUrl(
  id: string,
  width: number,
  siteUrl: string,
  ext: "avif" | "webp" = "webp",
): string | null {
  const url = photoFileUrl(id, width, ext);
  if (!url) return null;
  return url.startsWith("/") ? `${trimSlash(siteUrl)}${url}` : url;
}

/** File extension for an accepted upload type, or null when the type is not accepted. */
export function extensionFor(mime: string): string | null {
  switch (mime) {
    case "image/jpeg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    case "image/avif":
      return "avif";
    default:
      return null;
  }
}

/** The first problem with an upload, judged from what the browser knows before sending any bytes. */
export function checkUploadCandidate(file: { type: string; size: number }): string | null {
  if (!(UPLOAD_LIMITS.mimeTypes as readonly string[]).includes(file.type))
    return "Use a JPEG, PNG, WebP or AVIF image.";
  if (file.size <= 0) return "The file is empty.";
  if (file.size > UPLOAD_LIMITS.maxBytes)
    return `The file is larger than ${UPLOAD_LIMITS.maxBytes / 1024 / 1024} MB.`;
  return null;
}

/** The first problem with the decoded image (width and height in pixels), or null. */
export function checkImageSize(width: number, height: number): string | null {
  if (!(width > 0 && height > 0)) return "The image has no readable size.";
  if (width < UPLOAD_LIMITS.minWidth)
    return `The image is ${width} px wide. Use one that is at least ${UPLOAD_LIMITS.minWidth} px wide.`;
  if (width > UPLOAD_LIMITS.maxWidth || height > UPLOAD_LIMITS.maxHeight)
    return `The image is larger than ${UPLOAD_LIMITS.maxWidth} × ${UPLOAD_LIMITS.maxHeight} px.`;
  return null;
}
