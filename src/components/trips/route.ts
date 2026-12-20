import type { StationId } from "@/components/journey/stations";

// The journey names its stations in camelCase; destinations use the content ids.
export const stationDestination: Record<StationId, string> = {
  alexandria: "alexandria",
  giza: "giza",
  luxor: "luxor",
  aswan: "aswan",
  abuSimbel: "abu-simbel",
};
