import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import sharp, { type Metadata } from "sharp";
import { checkCrop, toPixels, type CropRect } from "@/lib/media/crop";
import {
  TRIP_MEDIA_BUCKET,
  UPLOAD_LIMITS,
  UPLOAD_WIDTHS,
  checkImageSize,
  originalPath,
  variantPath,
  type UploadedPhotoId,
} from "@/lib/media/uploaded";

// Server side of dashboard photo uploads (7.8). The browser sends the original straight to Supabase
// Storage through a one-time signed address (so the file never passes through a serverless function and
// its size limit); this module then makes the AVIF and WebP sizes and removes the original.
//
// Needs SUPABASE_SERVICE_ROLE_KEY. That key can do everything in the project, so it exists on the
// DASHBOARD deployment only, is never prefixed with NEXT_PUBLIC_, and is used only in this file.

type Env = Record<string, string | undefined>;

export type MediaConfig = { url: string; serviceKey: string; bucket: string };

export function mediaConfig(env: Env = process.env): MediaConfig | null {
  const url = env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceKey) return null;
  return { url, serviceKey, bucket: env.TRIP_MEDIA_BUCKET?.trim() || TRIP_MEDIA_BUCKET };
}

let cached: { key: string; client: SupabaseClient } | null = null;

function client(config: MediaConfig): SupabaseClient {
  const key = `${config.url}|${config.serviceKey}`;
  if (cached?.key !== key) {
    cached = {
      key,
      client: createClient(config.url, config.serviceKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      }),
    };
  }
  return cached.client;
}

/** A one-time address the browser may upload ONE file to (the original, at its fixed path). */
export async function createUploadTarget(
  config: MediaConfig,
  id: UploadedPhotoId,
  extension: string,
): Promise<{ path: string; token: string }> {
  const path = originalPath(id, extension);
  const { data, error } = await client(config)
    .storage.from(config.bucket)
    .createSignedUploadUrl(path, { upsert: true });
  if (error || !data)
    throw new Error(`Could not prepare the upload: ${error?.message ?? "no data"}`);
  return { path: data.path, token: data.token };
}

export class UploadRejected extends Error {}

export type ProcessedPhoto = { width: number; height: number; bytes: number };

const FORMATS = new Set(["jpeg", "png", "webp", "heif"]); // sharp reports AVIF as "heif"
const MAX_PIXELS = UPLOAD_LIMITS.maxWidth * UPLOAD_LIMITS.maxHeight;

type Bucket = ReturnType<SupabaseClient["storage"]["from"]>;

/**
 * Writes the AVIF and WebP sizes of one photo (never enlarging). `written` collects the paths so the caller
 * can remove them when a later step fails.
 */
async function writeVariants(
  bucket: Bucket,
  id: UploadedPhotoId,
  base: ReturnType<typeof sharp>,
  written: string[],
): Promise<void> {
  for (const w of UPLOAD_WIDTHS) {
    const resized = base.clone().resize({ width: w, withoutEnlargement: true });
    const files = [
      {
        ext: "avif" as const,
        type: "image/avif",
        data: await resized.clone().avif({ quality: 55, effort: 3 }).toBuffer(),
      },
      {
        ext: "webp" as const,
        type: "image/webp",
        data: await resized.clone().webp({ quality: 74 }).toBuffer(),
      },
    ];
    for (const file of files) {
      const path = variantPath(id, w, file.ext);
      const { error } = await bucket.upload(path, file.data, {
        contentType: file.type,
        cacheControl: "31536000",
        upsert: true,
      });
      if (error) throw new Error(`Could not store ${path}: ${error.message}`);
      written.push(path);
    }
  }
}

/**
 * Reads the uploaded original, checks it really is an acceptable image, writes the AVIF and WebP sizes
 * and deletes the original. On any failure the files written so far are removed. Throws UploadRejected
 * with a message fit for the editor when the file itself is the problem.
 */
export async function processUpload(
  config: MediaConfig,
  id: UploadedPhotoId,
  extension: string,
): Promise<ProcessedPhoto> {
  const bucket = client(config).storage.from(config.bucket);
  const original = originalPath(id, extension);
  const written: string[] = [];

  try {
    const { data: blob, error } = await bucket.download(original);
    if (error || !blob) throw new UploadRejected("The uploaded file was not found. Try again.");
    if (blob.size > UPLOAD_LIMITS.maxBytes) throw new UploadRejected("The file is too large.");
    const input = Buffer.from(await blob.arrayBuffer());

    // limitInputPixels stops a small file that expands to a huge picture (decompression bomb).
    const source = sharp(input, { limitInputPixels: MAX_PIXELS });
    let meta: Metadata;
    try {
      meta = await source.metadata();
    } catch {
      throw new UploadRejected("This file is not an image the dashboard can read.");
    }
    if (!meta.format || !FORMATS.has(meta.format))
      throw new UploadRejected("Use a JPEG, PNG, WebP or AVIF image.");

    // EXIF orientation 5–8 means the stored width and height are the other way round.
    const turned = (meta.orientation ?? 1) >= 5;
    const width = (turned ? meta.height : meta.width) ?? 0;
    const height = (turned ? meta.width : meta.height) ?? 0;
    const problem = checkImageSize(width, height);
    if (problem) throw new UploadRejected(problem);

    // rotate() applies the orientation; sharp writes no metadata, so location data is dropped.
    await writeVariants(
      bucket,
      id,
      sharp(input, { limitInputPixels: MAX_PIXELS }).rotate(),
      written,
    );

    await bucket.remove([original]);
    return { width, height, bytes: input.length };
  } catch (error) {
    // Do not leave half a photo behind.
    await bucket.remove([...written, original]).catch(() => undefined);
    throw error;
  }
}

/**
 * Makes a NEW photo from a cut-out of an existing one. The cut-out is taken from the largest stored size
 * (1920 px wide), which is also the largest size the site ever shows. The new photo has its own id, so no
 * cached copy of the old one can show through.
 */
export async function cropPhoto(
  config: MediaConfig,
  sourceId: UploadedPhotoId,
  newId: UploadedPhotoId,
  rect: CropRect,
): Promise<ProcessedPhoto> {
  const bucket = client(config).storage.from(config.bucket);
  const written: string[] = [];
  try {
    const { data: blob, error } = await bucket.download(variantPath(sourceId, 1920, "webp"));
    if (error || !blob) throw new UploadRejected("The original photo files were not found.");
    const input = Buffer.from(await blob.arrayBuffer());
    const meta = await sharp(input, { limitInputPixels: MAX_PIXELS }).metadata();
    const W = meta.width ?? 0;
    const H = meta.height ?? 0;
    if (!(W > 0 && H > 0)) throw new UploadRejected("The photo could not be read.");

    const problem = checkCrop(rect, W, H);
    if (problem) throw new UploadRejected(problem);
    const area = toPixels(rect, W, H);

    await writeVariants(
      bucket,
      newId,
      sharp(input, { limitInputPixels: MAX_PIXELS }).extract(area),
      written,
    );
    return { width: area.width, height: area.height, bytes: input.length };
  } catch (error) {
    await bucket.remove(written).catch(() => undefined);
    throw error;
  }
}

/** Removes every file of a photo (when its row could not be saved, or when the photo is deleted). */
export async function removePhotoFiles(config: MediaConfig, id: UploadedPhotoId): Promise<void> {
  const paths = UPLOAD_WIDTHS.flatMap((w) => [
    variantPath(id, w, "avif"),
    variantPath(id, w, "webp"),
  ]);
  await client(config)
    .storage.from(config.bucket)
    .remove(paths)
    .catch(() => undefined);
}
