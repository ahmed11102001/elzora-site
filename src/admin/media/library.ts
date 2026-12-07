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

// ------------------------------------------------------------------------------------ library (7.9)

export type PhotoUse = { tripId: string; title: string };

export type LibraryPhoto = {
  id: UploadedPhotoId;
  alt: { en: string; de: string };
  credit: string;
  source: string;
  width: number | null;
  height: number | null;
  bytes: number | null;
  originalName: string;
  createdAt: string;
  usedIn: PhotoUse[];
};

type LibraryRow = {
  photo_id: string;
  alt_en: string | null;
  alt_de: string | null;
  credit: string | null;
  source: string | null;
  width: number | null;
  height: number | null;
  size_bytes: number | null;
  original_filename: string | null;
  created_at: Date | string;
};

/** The trips that show each photo (main image, gallery or Open Graph image), one entry per trip. */
async function usageMap(photoIds?: string[]): Promise<Map<string, PhotoUse[]>> {
  const sql = adminSql();
  const filter = photoIds ? sql`m.photo_id IN ${sql(photoIds)}` : sql`m.photo_id LIKE 'up-%'`;
  const rows = await sql<{ photo_id: string; trip_id: string; title: string | null }[]>`
    SELECT u.photo_id, u.trip_id, COALESCE(tt.title, t.seed_key, u.trip_id::text) AS title
    FROM (
      SELECT m.photo_id, t.id AS trip_id FROM media_assets m JOIN trips t ON t.main_media_id = m.id WHERE ${filter}
      UNION
      SELECT m.photo_id, x.trip_id FROM media_assets m JOIN trip_media x ON x.media_id = m.id WHERE ${filter}
      UNION
      SELECT m.photo_id, o.trip_id FROM media_assets m JOIN trip_translations o ON o.og_image_id = m.id WHERE ${filter}
    ) u
    JOIN trips t ON t.id = u.trip_id
    LEFT JOIN trip_translations tt ON tt.trip_id = t.id AND tt.locale = 'en'`;
  const map = new Map<string, PhotoUse[]>();
  for (const row of rows) {
    const list = map.get(row.photo_id) ?? [];
    list.push({ tripId: row.trip_id, title: row.title ?? row.trip_id });
    map.set(row.photo_id, list);
  }
  return map;
}

const toLibrary = (row: LibraryRow, uses: PhotoUse[]): LibraryPhoto => ({
  id: row.photo_id as UploadedPhotoId,
  alt: { en: row.alt_en ?? "", de: row.alt_de ?? "" },
  credit: row.credit ?? "",
  source: row.source ?? "",
  width: row.width,
  height: row.height,
  bytes: row.size_bytes,
  originalName: row.original_filename ?? "",
  createdAt: new Date(row.created_at).toISOString(),
  usedIn: uses,
});

/** Every uploaded photo with the trips that use it, newest first. */
export async function listLibrary(): Promise<LibraryPhoto[]> {
  if (!adminDatabaseConfigured()) return [];
  const sql = adminSql();
  const [rows, uses] = await Promise.all([
    sql<
      LibraryRow[]
    >`SELECT photo_id, alt_en, alt_de, credit, source, width, height, size_bytes, original_filename, created_at
                      FROM media_assets WHERE photo_id LIKE 'up-%'
                      ORDER BY created_at DESC LIMIT 500`,
    usageMap(),
  ]);
  return rows
    .filter((r) => UPLOADED_ID_RE.test(r.photo_id))
    .map((r) => toLibrary(r, uses.get(r.photo_id) ?? []));
}

export async function getLibraryPhoto(id: string): Promise<LibraryPhoto | null> {
  if (!adminDatabaseConfigured() || !UPLOADED_ID_RE.test(id)) return null;
  const sql = adminSql();
  const [row] = await sql<
    LibraryRow[]
  >`SELECT photo_id, alt_en, alt_de, credit, source, width, height, size_bytes, original_filename, created_at
                                       FROM media_assets WHERE photo_id = ${id}`;
  if (!row) return null;
  const uses = await usageMap([id]);
  return toLibrary(row, uses.get(id) ?? []);
}

export type PhotoMeta = { altEn: string; altDe: string; credit: string; source: string };

/** Updates the texts of a photo. Returns the trips that show it (their public pages must be refreshed). */
export async function updatePhotoMeta(id: string, meta: PhotoMeta): Promise<PhotoUse[] | null> {
  const sql = adminSql();
  const rows = await sql`
    UPDATE media_assets
    SET alt_en = ${meta.altEn || null}, alt_de = ${meta.altDe || null},
        credit = ${meta.credit || null}, source = ${meta.source || null}
    WHERE photo_id = ${id}
    RETURNING id`;
  if (rows.length === 0) return null;
  return (await usageMap([id])).get(id) ?? [];
}

/**
 * Deletes a photo row. Refused (returns the trips) while any trip still shows it. The database also refuses
 * (trip_media is ON DELETE RESTRICT), so a race between two admins cannot orphan a gallery.
 */
export async function deleteUploadedPhoto(
  id: string,
): Promise<
  | { ok: true }
  | { ok: false; reason: "missing" }
  | { ok: false; reason: "in_use"; trips: PhotoUse[] }
> {
  const sql = adminSql();
  const trips = (await usageMap([id])).get(id) ?? [];
  if (trips.length > 0) return { ok: false, reason: "in_use", trips };
  try {
    const rows = await sql`DELETE FROM media_assets WHERE photo_id = ${id} RETURNING id`;
    return rows.length > 0 ? { ok: true } : { ok: false, reason: "missing" };
  } catch (error) {
    if ((error as { code?: string }).code === "23503")
      return { ok: false, reason: "in_use", trips: [] };
    throw error;
  }
}

/**
 * Points every trip that shows `oldId` at `newId` instead (main image, gallery and Open Graph image) in one
 * transaction. Returns the trips that changed, whose public pages must be refreshed. The old photo stays in
 * the library until it is deleted.
 */
export async function swapPhotoUsage(oldId: string, newId: string): Promise<PhotoUse[]> {
  const sql = adminSql();
  // The dashboard pool has one connection (see db/sql.ts): read the usage BEFORE the transaction takes it.
  const uses = (await usageMap([oldId])).get(oldId) ?? [];
  return sql.begin(async (tx) => {
    const ids = await tx<{ photo_id: string; id: string }[]>`
      SELECT photo_id, id FROM media_assets WHERE photo_id IN ${tx([oldId, newId])}`;
    const oldRow = ids.find((r) => r.photo_id === oldId);
    const newRow = ids.find((r) => r.photo_id === newId);
    if (!oldRow || !newRow) throw new Error("photo not found");
    await tx`UPDATE trips SET main_media_id = ${newRow.id} WHERE main_media_id = ${oldRow.id}`;
    await tx`UPDATE trip_media SET media_id = ${newRow.id} WHERE media_id = ${oldRow.id}`;
    await tx`UPDATE trip_translations SET og_image_id = ${newRow.id} WHERE og_image_id = ${oldRow.id}`;
    return uses;
  });
}
