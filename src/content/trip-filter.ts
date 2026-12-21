// The trip list filters that the browser needs too. Kept free of imports so the client-side shop can
// use them without pulling the content layer (zod, the database mapping) into its bundle.

export const DURATION_FILTERS = ["short", "medium", "long"] as const;
export type DurationFilter = (typeof DURATION_FILTERS)[number];
export const durationBucket = (days: number): DurationFilter =>
  days <= 5 ? "short" : days <= 9 ? "medium" : "long";

export type TripFilter = {
  style?: string;
  duration?: DurationFilter;
  budget?: string;
  destination?: string;
};

export const SORTS = [
  "recommended",
  "priceAsc",
  "priceDesc",
  "durationAsc",
  "durationDesc",
] as const;
export type Sort = (typeof SORTS)[number];
