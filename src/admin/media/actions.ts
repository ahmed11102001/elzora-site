"use server";

import { z } from "zod";
import { recordAudit } from "../audit";
import { requireSession } from "../auth/session";
import type { PhotoOption } from "../trips/taxonomy";
import {
  UPLOAD_LIMITS,
  checkUploadCandidate,
  extensionFor,
  isUploadedPhotoId,
  newUploadedPhotoId,
} from "@/lib/media/uploaded";
import { adminDatabaseConfigured } from "../db/sql";
import { refreshPublicSite } from "../publishing/revalidate";
import {
  deleteUploadedPhoto,
  getLibraryPhoto,
  insertUploadedPhoto,
  swapPhotoUsage,
  updatePhotoMeta,
  type PhotoUse,
} from "./library";
import { checkCrop, type CropRect } from "@/lib/media/crop";
import {
  UploadRejected,
  cropPhoto,
  createUploadTarget,
  mediaConfig,
  processUpload,
  removePhotoFiles,
} from "./storage";

// Server Actions for photo uploads. Both start with requireSession("trips.manage") and validate their input
// again: the browser is never trusted. Step 1 hands out a one-time upload address, step 2 processes the file.

const NOT_READY =
  "Photo uploads are not set up yet. Add SUPABASE_SERVICE_ROLE_KEY and a database connection to the dashboard, then run `npm run media:setup`.";

export type PrepareResult =
  | { ok: true; id: string; extension: string; path: string; token: string; bucket: string }
  | { ok: false; error: string };

const PrepareInput = z.object({
  type: z.string().max(100),
  size: z.number().int().nonnegative(),
});

export async function prepareUpload(input: unknown): Promise<PrepareResult> {
  await requireSession("trips.manage");
  const config = mediaConfig();
  if (!config || !adminDatabaseConfigured()) return { ok: false, error: NOT_READY };

  const parsed = PrepareInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: "The file could not be read." };
  const problem = checkUploadCandidate(parsed.data);
  if (problem) return { ok: false, error: problem };
  const extension = extensionFor(parsed.data.type);
  if (!extension) return { ok: false, error: "Use a JPEG, PNG, WebP or AVIF image." };

  const id = newUploadedPhotoId();
  try {
    const target = await createUploadTarget(config, id, extension);
    return { ok: true, id, extension, bucket: config.bucket, ...target };
  } catch (error) {
    console.error("prepareUpload failed", error);
    return {
      ok: false,
      error: "Could not prepare the upload. Check the Storage setup and try again.",
    };
  }
}

const text = (max: number) => z.string().trim().max(max);

const FinishInput = z.object({
  id: z.string().refine(isUploadedPhotoId, "bad id"),
  extension: z.enum(["jpg", "png", "webp", "avif"]),
  originalName: text(200),
  mimeType: z.enum(UPLOAD_LIMITS.mimeTypes),
  altEn: text(300).min(1, "Write the English alt text."),
  altDe: text(300).min(1, "Write the German alt text."),
  credit: text(200).min(1, "Write who took the photo or where it comes from."),
  source: text(300),
  rights: z.literal(true, "Confirm that you may use this photo on the website."),
  /** Replacing: every trip that shows this photo switches to the new one. */
  replaces: z.string().refine(isUploadedPhotoId, "bad id").optional(),
});

export type FinishResult =
  { ok: true; photo: PhotoOption; updatedTrips: number } | { ok: false; error: string };

/** Refreshes the public pages of the trips whose photo changed. */
function refreshTrips(trips: PhotoUse[]): void {
  for (const tripId of new Set(trips.map((t) => t.tripId))) refreshPublicSite(tripId);
}

export async function finishUpload(input: unknown): Promise<FinishResult> {
  const { user } = await requireSession("trips.manage");
  const config = mediaConfig();
  if (!config || !adminDatabaseConfigured()) return { ok: false, error: NOT_READY };

  const parsed = FinishInput.safeParse(input);
  if (!parsed.success)
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };
  const data = parsed.data;
  const id = data.id as ReturnType<typeof newUploadedPhotoId>;

  try {
    const processed = await processUpload(config, id, data.extension);
    const photo = await insertUploadedPhoto({
      id,
      originalName: data.originalName,
      mimeType: data.mimeType,
      width: processed.width,
      height: processed.height,
      bytes: processed.bytes,
      alt: { en: data.altEn, de: data.altDe },
      credit: data.credit,
      source: data.source,
      userId: user.id,
    });
    if (!photo) {
      await removePhotoFiles(config, id);
      return { ok: false, error: "This upload was already used. Choose the file again." };
    }
    let updatedTrips = 0;
    if (data.replaces) {
      const trips = await swapPhotoUsage(data.replaces, id);
      refreshTrips(trips);
      updatedTrips = new Set(trips.map((t) => t.tripId)).size;
      recordAudit({
        action: "media.replace",
        userId: user.id,
        detail: { from: data.replaces, to: id, trips: updatedTrips },
      });
    } else {
      recordAudit({
        action: "media.upload",
        userId: user.id,
        detail: { photo: id, width: processed.width, height: processed.height },
      });
    }
    return { ok: true, photo, updatedTrips };
  } catch (error) {
    if (error instanceof UploadRejected) return { ok: false, error: error.message };
    console.error("finishUpload failed", error);
    await removePhotoFiles(config, id);
    return { ok: false, error: "The photo could not be processed. Try again." };
  }
}

// ------------------------------------------------------------------------------------ library (7.9)

export type SimpleResult = { ok: true; message: string } | { ok: false; error: string };

const MetaInput = z.object({
  id: z.string().refine(isUploadedPhotoId, "bad id"),
  altEn: text(300).min(1, "Write the English alt text."),
  altDe: text(300).min(1, "Write the German alt text."),
  credit: text(200).min(1, "Write who took the photo or where it comes from."),
  source: text(300),
});

/** Changes the texts of a photo. Every trip that shows it is refreshed, so the new alt text goes live. */
export async function updatePhotoDetails(input: unknown): Promise<SimpleResult> {
  const { user } = await requireSession("trips.manage");
  if (!adminDatabaseConfigured()) return { ok: false, error: NOT_READY };
  const parsed = MetaInput.safeParse(input);
  if (!parsed.success)
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };
  const { id, ...meta } = parsed.data;
  try {
    const trips = await updatePhotoMeta(id, meta);
    if (!trips) return { ok: false, error: "This photo no longer exists." };
    refreshTrips(trips);
    recordAudit({ action: "media.update", userId: user.id, detail: { photo: id } });
    return { ok: true, message: "Saved." };
  } catch (error) {
    console.error("updatePhotoDetails failed", error);
    return { ok: false, error: "Could not save. Try again." };
  }
}

/** Deletes a photo that no trip uses: the database row first, then its files. */
export async function deletePhoto(input: unknown): Promise<SimpleResult> {
  const { user } = await requireSession("trips.manage");
  const config = mediaConfig();
  if (!config || !adminDatabaseConfigured()) return { ok: false, error: NOT_READY };
  const id = z.string().refine(isUploadedPhotoId).safeParse(input);
  if (!id.success) return { ok: false, error: "This is not an uploaded photo." };
  try {
    const result = await deleteUploadedPhoto(id.data);
    if (!result.ok) {
      if (result.reason === "missing") return { ok: false, error: "This photo no longer exists." };
      const names = result.trips.map((t) => t.title).join(", ");
      return {
        ok: false,
        error: names
          ? `It is still used by: ${names}. Replace it in those trips first.`
          : "It is still used by a trip. Replace it there first.",
      };
    }
    await removePhotoFiles(config, id.data as Parameters<typeof removePhotoFiles>[1]);
    recordAudit({ action: "media.delete", userId: user.id, detail: { photo: id.data } });
    return { ok: true, message: "Photo deleted." };
  } catch (error) {
    console.error("deletePhoto failed", error);
    return { ok: false, error: "Could not delete the photo. Try again." };
  }
}

const CropInput = z.object({
  id: z.string().refine(isUploadedPhotoId, "bad id"),
  rect: z.object({
    left: z.number(),
    top: z.number(),
    width: z.number(),
    height: z.number(),
  }),
  /** True: every trip that shows the photo switches to the cut-out. False: only add it to the library. */
  useEverywhere: z.boolean(),
});

export type CropResult =
  { ok: true; newId: string; updatedTrips: number } | { ok: false; error: string };

/**
 * Cuts a part out of a photo and saves it as a NEW photo (same texts and credit). The original stays, so a
 * crop can always be undone by switching back. With useEverywhere the trips are switched to the new one.
 */
export async function cropPhotoAction(input: unknown): Promise<CropResult> {
  const { user } = await requireSession("trips.manage");
  const config = mediaConfig();
  if (!config || !adminDatabaseConfigured()) return { ok: false, error: NOT_READY };
  const parsed = CropInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: "The crop is not valid." };
  const { id, rect, useEverywhere } = parsed.data;
  const early = checkCrop(rect as CropRect, 1920, 1080);
  if (early && /not valid|outside/.test(early)) return { ok: false, error: early };

  const source = await getLibraryPhoto(id);
  if (!source) return { ok: false, error: "This photo no longer exists." };
  const newId = newUploadedPhotoId();
  try {
    const processed = await cropPhoto(config, id as typeof newId, newId, rect as CropRect);
    const photo = await insertUploadedPhoto({
      id: newId,
      originalName: `crop of ${source.originalName || id}`,
      mimeType: "image/webp",
      width: processed.width,
      height: processed.height,
      bytes: processed.bytes,
      alt: source.alt,
      credit: source.credit || "Uploaded",
      source: source.source,
      userId: user.id,
    });
    if (!photo) {
      await removePhotoFiles(config, newId);
      return { ok: false, error: "Could not save the cut-out. Try again." };
    }
    let updatedTrips = 0;
    if (useEverywhere) {
      const trips = await swapPhotoUsage(id, newId);
      refreshTrips(trips);
      updatedTrips = new Set(trips.map((t) => t.tripId)).size;
    }
    recordAudit({
      action: "media.crop",
      userId: user.id,
      detail: { from: id, to: newId, trips: updatedTrips },
    });
    return { ok: true, newId, updatedTrips };
  } catch (error) {
    if (error instanceof UploadRejected) return { ok: false, error: error.message };
    console.error("cropPhotoAction failed", error);
    await removePhotoFiles(config, newId);
    return { ok: false, error: "The photo could not be cropped. Try again." };
  }
}
