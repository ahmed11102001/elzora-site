// Code-managed taxonomies the editor offers (plan section 6.5: no dashboard CRUD for these).
// Read straight from the seed files so the dashboard sees every option, whatever its status.
import manifest from "@/content/images.generated.json";
import { photoFileUrl } from "@/lib/media/uploaded";
import { destinations } from "@/content/seed/destinations";
import { tripStyles } from "@/content/seed/trip-styles";

export type Option = { id: string; label: string };

export const STYLE_OPTIONS: Option[] = tripStyles.map((s) => ({ id: s.id, label: s.title.en }));
export const DESTINATION_OPTIONS: Option[] = destinations.map((d) => ({
  id: d.id,
  label: d.name.en,
}));

export type PhotoOption = {
  id: string;
  credit: string;
  licensed: boolean;
  /** Alt text saved with an uploaded photo, offered as the starting point on a trip. */
  alt?: { en: string; de: string };
};

/** Photos of the image pipeline. Photos uploaded from the dashboard are added by the page (media/library). */
export const PHOTO_OPTIONS: PhotoOption[] = Object.entries(manifest).map(([id, entry]) => ({
  id,
  credit: entry.credit,
  licensed: entry.status === "ok",
}));

export const photoLicensed = (id: string): "ok" | "unconfirmed" | "unknown" => {
  const entry = (manifest as Record<string, { status: string }>)[id];
  if (!entry) return "unknown";
  return entry.status === "ok" ? "ok" : "unconfirmed";
};

/** Small preview used in the editor: a local file for pipeline photos, a Storage address for uploads. */
export const photoThumb = (id: string) => photoFileUrl(id, 640, "webp") ?? "";
