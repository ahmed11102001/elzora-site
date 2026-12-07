import "server-only";
import { z } from "zod";
import { adminDatabaseConfigured, adminSql } from "../db/sql";
import type { PhotoOption } from "../trips/taxonomy";
import { UPLOADED_ID_RE, type UploadedPhotoId } from "@/lib/media/uploaded";

// Database side of dashboard photo uploads: the media_assets rows of uploaded photos. The row's
// photo_id is the `up-<hex>` id and storage_path is the same value (the files sit under it in Storage).

const Row = z.object({
  photo_id: z.string().regex(UPLOADED_ID_RE),
  credit: z.string().nullable(),
  license_status: z.string(),
  alt_en: z.string().nullable(),
  alt_de: z.string().nullable(),
});

const toOption = (row: z.infer<typeof Row>): PhotoOption => ({
  id: row.photo_id,
  credit: row.credit ?? "Uploaded",
  licensed: row.license_status === "confirmed",
  alt: { en: row.alt_en ?? "", de: row.alt_de ?? "" },
});

/** Every uploaded photo, newest first. Empty when no database is configured. */
export async function listUploadedPhotos(): Promise<PhotoOption[]> {
  if (!adminDatabaseConfigured()) return [];
  const sql = adminSql();
  const rows = await sql`
    SELECT photo_id, credit, license_status, alt_en, alt_de
    FROM media_assets
    WHERE photo_id LIKE 'up-%'
    ORDER BY created_at DESC
    LIMIT 500`;
  return rows.flatMap((row) => {
    const parsed = Row.safeParse(row);
    return parsed.success ? [toOption(parsed.data)] : [];
  });
}

export type NewPhoto = {
  id: UploadedPhotoId;
  originalName: string;
  mimeType: string;
  width: number;
  height: number;
  bytes: number;
  alt: { en: string; de: string };
  credit: string;
  source: string;
  userId: string;
};

/**
 * Records an uploaded photo. The ticked "I may use this photo" box is the confirmation, so the photo
 * counts as licensed (the trip checklist's licence rule). Returns false when the id is already taken.
 */
export async function insertUploadedPhoto(photo: NewPhoto): Promise<PhotoOption | null> {
  const sql = adminSql();
  const rows = await sql`
    INSERT INTO media_assets (
      photo_id, storage_path, original_filename, alt_en, alt_de, width, height, mime_type, size_bytes,
      source, credit, license_status, created_by)
    VALUES (
      ${photo.id}, ${photo.id}, ${photo.originalName.slice(0, 200)}, ${photo.alt.en || null},
      ${photo.alt.de || null}, ${photo.width}, ${photo.height}, ${photo.mimeType}, ${photo.bytes},
      ${photo.source || null}, ${photo.credit}, 'confirmed', ${photo.userId})
    ON CONFLICT (photo_id) DO NOTHING
    RETURNING photo_id, credit, license_status, alt_en, alt_de`;
  const parsed = Row.safeParse(rows[0]);
  return parsed.success ? toOption(parsed.data) : null;
}

/** Licence status of photos by id, for the publish checklist. Unknown ids are left out. */
export async function uploadedLicenses(ids: string[]): Promise<Map<string, string>> {
  const wanted = ids.filter((id) => UPLOADED_ID_RE.test(id));
  const result = new Map<string, string>();
  if (wanted.length === 0 || !adminDatabaseConfigured()) return result;
  const rows = await adminSql()<{ photo_id: string; license_status: string }[]>`
    SELECT photo_id, license_status FROM media_assets WHERE photo_id IN ${adminSql()(wanted)}`;
  for (const row of rows) result.set(row.photo_id, row.license_status);
  return result;
}
