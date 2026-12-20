import type { TripView } from "@/content/trips-public";
import { stationDestination } from "@/components/trips/route";
import { stations, type StationId } from "./stations";

/** What the home page tells the journey about a station: the trips that pass through it. */
export type StationPeek = { count: number; fromEUR: number | null };
export type Peeks = Partial<Record<StationId, StationPeek>>;

/** For each station: how many trips pass through its destination and the lowest starting price. */
export function buildPeeks(trips: Pick<TripView, "destinationIds" | "priceFromEUR">[]): Peeks {
  const peeks: Peeks = {};
  for (const station of stations) {
    const through = trips.filter((trip) =>
      trip.destinationIds.includes(stationDestination[station.id]),
    );
    if (through.length === 0) continue;
    const prices = through.flatMap((trip) => (trip.priceFromEUR ? [trip.priceFromEUR] : []));
    peeks[station.id] = {
      count: through.length,
      fromEUR: prices.length > 0 ? Math.min(...prices) : null,
    };
  }
  return peeks;
}
