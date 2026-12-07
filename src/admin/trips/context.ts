import "server-only";
import { uploadedLicenses } from "../media/library";
import { locales, type TripRecord } from "./model";
import { photoLicensed } from "./taxonomy";
import type { ReadinessContext } from "./readiness";
import type { TripStore } from "./store";

/** Collects the answers the pure readiness rules need (duplicate slugs, image licences, the launch switch). */
export async function readinessContext(
  store: TripStore,
  trip: TripRecord,
): Promise<ReadinessContext> {
  const taken = new Set<string>();
  for (const locale of locales) {
    const slug = trip.translations[locale]?.slug;
    if (slug && (await store.slugTaken(locale, slug, trip.id))) taken.add(`${locale}:${slug}`);
  }
  // Uploaded photos keep their licence in the database; pipeline photos in the manifest.
  const photoIds: string[] = [];
  const addPhoto = (id: string | null | undefined) => {
    if (id) photoIds.push(id);
  };
  addPhoto(trip.mainImage?.photoId);
  trip.gallery.forEach((g) => addPhoto(g.photoId));
  locales.forEach((l) => addPhoto(trip.translations[l]?.ogImage));
  const uploaded = await uploadedLicenses(photoIds);
  return {
    slugTaken: (locale, slug) => taken.has(`${locale}:${slug}`),
    imageLicense: (id) => {
      const status = uploaded.get(id);
      if (status === undefined) return photoLicensed(id);
      return status === "confirmed" ? "ok" : "unconfirmed";
    },
    enforceLicenses: process.env.ENFORCE_IMAGE_LICENSES === "true",
  };
}
