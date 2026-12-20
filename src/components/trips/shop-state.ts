import { DURATION_FILTERS, durationBucket, type TripFilter } from "@/content/trip-filter";

// Pure helpers of the trip shop (filtering, sorting, query string). The server renders the first state
// from the URL and the browser keeps it in sync, so both must use exactly this code.

export const SORTS = ["featured", "price", "duration"] as const;
export type Sort = (typeof SORTS)[number];

export type ShopMeta = {
  styleIds: string[];
  destinationIds: string[];
  durationDays: number;
  budgetCategory: string;
  priceFromEUR: number | null;
};

export type ShopEntry = { id: string; meta: ShopMeta };

export const parseSort = (value: string | undefined | null): Sort =>
  SORTS.find((sort) => sort === value) ?? "featured";

export const isFiltering = (filter: TripFilter) => Object.values(filter).some(Boolean);

export function matches(meta: ShopMeta, filter: TripFilter): boolean {
  return (
    (!filter.style || meta.styleIds.includes(filter.style)) &&
    (!filter.destination || meta.destinationIds.includes(filter.destination)) &&
    (!filter.duration || durationBucket(meta.durationDays) === filter.duration) &&
    (!filter.budget || meta.budgetCategory === filter.budget)
  );
}

export const filterEntries = <T extends ShopEntry>(entries: T[], filter: TripFilter): T[] =>
  entries.filter((entry) => matches(entry.meta, filter));

/**
 * "featured" keeps the editor's order. "price" puts the cheapest first and trips without a price last.
 * "duration" puts the shortest first. Ties keep the editor's order (the sort is stable).
 */
export function sortEntries<T extends ShopEntry>(entries: T[], sort: Sort): T[] {
  if (sort === "featured") return entries;
  const key = (entry: T) =>
    sort === "price"
      ? (entry.meta.priceFromEUR ?? Number.POSITIVE_INFINITY)
      : entry.meta.durationDays;
  return entries
    .map((entry, index) => ({ entry, index }))
    .sort((a, b) => key(a.entry) - key(b.entry) || a.index - b.index)
    .map(({ entry }) => entry);
}

/** How many trips each value of one filter would show, with every other filter still applied. */
export function facetCounts<T extends ShopEntry>(
  entries: T[],
  filter: TripFilter,
  field: "destination" | "style",
  values: string[],
): Record<string, number> {
  const others = { ...filter, [field]: undefined };
  const rest = filterEntries(entries, others);
  const result: Record<string, number> = {};
  for (const value of values) {
    result[value] = rest.filter((entry) =>
      (field === "destination" ? entry.meta.destinationIds : entry.meta.styleIds).includes(value),
    ).length;
  }
  return result;
}

const FILTER_KEYS = ["destination", "style", "duration", "budget"] as const;
export const SHOP_QUERY_KEYS = [...FILTER_KEYS, "sort"] as const;

/** The query string of a shop state ("" when nothing is set), without the leading "?". */
export function toQuery(filter: TripFilter, sort: Sort): string {
  const params = new URLSearchParams();
  for (const key of FILTER_KEYS) {
    const value = filter[key];
    if (value) params.set(key, value);
  }
  if (sort !== "featured") params.set("sort", sort);
  return params.toString();
}

export { DURATION_FILTERS };
