import type { TripView } from "@/content/trips-public";

type Shot = NonNullable<TripView["image"]>;

/** How many photos a card can flip through. More makes the card heavy and the dots meaningless. */
export const MAX_CARD_PHOTOS = 5;

/**
 * The photos a card flips through: the main photo first, then the gallery in the dashboard's order,
 * without repeating the main photo (or any other photo twice).
 */
export function cardPhotos(trip: {
  image: TripView["image"];
  gallery?: TripView["gallery"];
}): Shot[] {
  const seen = new Set<string>();
  const result: Shot[] = [];
  for (const photo of [trip.image, ...(trip.gallery ?? [])]) {
    if (!photo || seen.has(photo.photoId)) continue;
    seen.add(photo.photoId);
    result.push(photo);
    if (result.length === MAX_CARD_PHOTOS) break;
  }
  return result;
}
