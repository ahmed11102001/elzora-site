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
import { insertUploadedPhoto } from "./library";
import {
  UploadRejected,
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
    return { ok: false, error: "Could not prepare the upload. Check the Storage setup and try again." };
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
});

export type FinishResult = { ok: true; photo: PhotoOption } | { ok: false; error: string };

export async function finishUpload(input: unknown): Promise<FinishResult> {
  const { user } = await requireSession("trips.manage");
  const config = mediaConfig();
  if (!config || !adminDatabaseConfigured()) return { ok: false, error: NOT_READY };

  const parsed = FinishInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };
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
    recordAudit({
      action: "media.upload",
      userId: user.id,
      detail: { photo: id, width: processed.width, height: processed.height },
    });
    return { ok: true, photo };
  } catch (error) {
    if (error instanceof UploadRejected) return { ok: false, error: error.message };
    console.error("finishUpload failed", error);
    await removePhotoFiles(config, id);
    return { ok: false, error: "The photo could not be processed. Try again." };
  }
}
