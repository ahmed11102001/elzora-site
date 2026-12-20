import type { StationId } from "@/components/journey/stations";

// The route of the site: the five destinations from north to south. It is the order of the scroll
// journey, of the route strip on every trip card and of the route filter in the shop.
export const ROUTE_ORDER = ["alexandria", "giza", "luxor", "aswan", "abu-simbel"] as const;
export type RouteStop = (typeof ROUTE_ORDER)[number];

// The journey names its stations in camelCase; destinations use the content ids.
export const stationDestination: Record<StationId, RouteStop> = {
  alexandria: "alexandria",
  giza: "giza",
  luxor: "luxor",
  aswan: "aswan",
  abuSimbel: "abu-simbel",
};

/** The id of the shop section: links from the home page land on it. */
export const SHOP_ID = "shop";
