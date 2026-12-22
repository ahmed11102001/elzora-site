// What the public pages need from a trip, per language (7.3). Pure: no framework, no database. The seed
// files and the database both produce `PublicTrip`; the pages only ever see `TripView`.
import { locales, type Locale, contentLocale } from "@/i18n/config";
import { toTripRecord } from "./db/mapping";
import { DURATION_FILTERS, durationBucket, type TripFilter } from "./trip-filter";
import type { z } from "zod";
import type { PhotoIdSchema, Status, Trip } from "./schema";

type PhotoId = z.infer<typeof PhotoIdSchema>;

export type PublicDay = {
  day: number;
  title: string;
  description: string;
  destinationId?: string;
  highlights: string[];
};

export type PublicTranslation = {
  slug: string;
  title: string;
  subtitle: string;
  summary: string;
  description: string;
  highlights: string[];
  itinerary: PublicDay[];
  inclusions: string[];
  exclusions: string[];
  priceNote: string;
  metaTitle: string;
  metaDescription: string;
  ogImage: PhotoId | null;
  canonicalOverride: string;
  noindex: boolean;
  status: Status;
  publishedAt: string | null;
};

export type PublicImage = { photoId: PhotoId; alt: { en: string; de: string } };

/** A trip with every language it has. Plain, serializable data (it crosses the "use cache" boundary). */
export type PublicTrip = {
  id: string;
  featured: boolean;
  sortOrder: number;
  durationDays: number;
  priceFromEUR: number | null;
  budgetCategory: string;
  styleIds: string[];
  destinationIds: string[];
  image: PublicImage | null;
  gallery: PublicImage[];
  updatedAt: string | null;
  translations: Partial<Record<Locale, PublicTranslation>>;
};

/** One trip in one language: what a card or a page renders. No English fallback in German. */
export type TripView = Omit<PublicTranslation, "ogImage"> & {
  id: string;
  lang: Locale;
  featured: boolean;
  durationDays: number;
  priceFromEUR: number | null;
  budgetCategory: string;
  styleIds: string[];
  destinationIds: string[];
  image: { photoId: PhotoId; alt: string } | null;
  gallery: { photoId: PhotoId; alt: string }[];
  ogImage: PhotoId | null;
  updatedAt: string | null;
  /** The slug of every language in which this trip is visible, for hreflang and the language switcher. */
  slugs: Partial<Record<Locale, string>>;
};

export function visibleTranslation(
  trip: PublicTrip,
  locale: Locale,
  allowed: readonly Status[],
): PublicTranslation | null {
  // Spanish pages show the English trip text until trips can be written in Spanish.
  const t =
    trip.translations[locale] ??
    (locale === "es" && trip.translations.en
      ? { ...trip.translations.en, noindex: true }
      : undefined);
  return t && t.slug !== "" && allowed.includes(t.status) ? t : null;
}

export function toView(
  trip: PublicTrip,
  locale: Locale,
  allowed: readonly Status[],
): TripView | null {
  const t = visibleTranslation(trip, locale, allowed);
  if (!t) return null;
  const slugs: Partial<Record<Locale, string>> = {};
  for (const l of locales) {
    const other = visibleTranslation(trip, l, allowed);
    if (other) slugs[l] = other.slug;
  }
  const withAlt = (img: PublicImage) => ({
    photoId: img.photoId,
    alt: img.alt[contentLocale(locale)],
  });
  return {
    ...t,
    id: trip.id,
    lang: locale,
    featured: trip.featured,
    durationDays: trip.durationDays,
    priceFromEUR: trip.priceFromEUR,
    budgetCategory: trip.budgetCategory,
    styleIds: trip.styleIds,
    destinationIds: trip.destinationIds,
    image: trip.image ? withAlt(trip.image) : null,
    gallery: trip.gallery.map(withAlt),
    updatedAt: trip.updatedAt,
    slugs,
  };
}

/** Visible trips of one language, in the editor's order (the dashboard's drag-and-drop order). */
export function viewsFor(
  trips: PublicTrip[],
  locale: Locale,
  allowed: readonly Status[],
): TripView[] {
  return trips.flatMap((trip) => toView(trip, locale, allowed) ?? []);
}

// ------------------------------------------------------------------------- filters (listing page)

export { DURATION_FILTERS, durationBucket } from "./trip-filter";
export type { DurationFilter, TripFilter } from "./trip-filter";

export function filterViews(views: TripView[], filter: TripFilter): TripView[] {
  return views.filter(
    (t) =>
      (!filter.style || t.styleIds.includes(filter.style)) &&
      (!filter.destination || t.destinationIds.includes(filter.destination)) &&
      (!filter.duration || durationBucket(t.durationDays) === filter.duration) &&
      (!filter.budget || t.budgetCategory === filter.budget),
  );
}

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

/** Reads and sanitizes the listing's query string: unknown values are dropped, never trusted. */
export function parseFilter(
  query: Record<string, string | string[] | undefined>,
  known: { styles: string[]; destinations: string[]; budgets: readonly string[] },
): TripFilter {
  const style = first(query.style);
  const destination = first(query.destination);
  const duration = first(query.duration);
  const budget = first(query.budget);
  return {
    style: style && known.styles.includes(style) ? style : undefined,
    destination: destination && known.destinations.includes(destination) ? destination : undefined,
    duration: DURATION_FILTERS.find((d) => d === duration),
    budget: budget && known.budgets.includes(budget) ? budget : undefined,
  };
}

// --------------------------------------------------------------------------------- seed -> PublicTrip

/** The site's seed trips in the same shape the database produces (used while CONTENT_SOURCE=seed). */
export function publicTripsFromSeed(
  trips: Trip[],
  galleries: Record<string, PhotoId[]> = {},
): PublicTrip[] {
  return trips.map((trip, index) => {
    const record = toTripRecord(trip, (index + 1) * 10);
    const translations: PublicTrip["translations"] = {};
    for (const t of record.translations) {
      translations[t.locale] = {
        slug: t.slug,
        title: t.title,
        subtitle: "",
        summary: t.summary,
        description: "",
        highlights: t.highlights,
        itinerary: t.itinerary.map((d) => ({ ...d, highlights: [] })),
        inclusions: t.inclusions,
        exclusions: t.exclusions,
        priceNote: "",
        metaTitle: "",
        metaDescription: "",
        ogImage: null,
        canonicalOverride: "",
        noindex: false,
        status: t.status,
        publishedAt: null,
      };
    }
    return {
      id: trip.id,
      featured: index === 0,
      sortOrder: record.sortOrder,
      durationDays: trip.durationDays,
      priceFromEUR: trip.priceFromEUR ?? null,
      budgetCategory: "",
      styleIds: trip.styleIds,
      destinationIds: trip.destinationIds,
      image: trip.image ? { photoId: trip.image, alt: { en: "", de: "" } } : null,
      gallery: (galleries[trip.id] ?? []).map((photoId) => ({ photoId, alt: { en: "", de: "" } })),
      updatedAt: null,
      translations,
    };
  });
}
