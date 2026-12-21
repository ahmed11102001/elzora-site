import type { PhotoIdSchema } from "../schema";
import type { z } from "zod";

type PhotoId = z.infer<typeof PhotoIdSchema>;

// TEMPORARY, like ./trips.ts: extra photos per trip (by trip id) so the trip page can be reviewed with a
// full gallery. In the database a trip's gallery is its own table, filled from the dashboard, so this
// file is only the seed.
export const tripGalleries: Record<string, PhotoId[]> = {
  "classic-egypt-8-days": ["sphinx", "karnak-columns", "aswan-nile", "luxor-balloons"],
  "nile-cruise-5-days": ["luxor-temple-dusk", "karnak-obelisk", "abu-simbel", "luxor-balloons"],
  "alexandria-and-pyramids-4-days": ["library-hall", "giza-pyramids", "sphinx", "pyramid-closeup"],
  "giza-city-break-3-days": ["giza-pyramids", "pyramid-closeup", "anubis-mural", "library-hall"],
  "abu-simbel-aswan-4-days": ["aswan-nile", "anubis-mural"],
  "luxor-balloon-romance-5-days": [
    "luxor-temple-dusk",
    "karnak-columns",
    "karnak-obelisk",
    "aswan-nile",
  ],
  "luxor-aswan-6-days": ["karnak-obelisk", "luxor-temple-dusk", "aswan-nile", "abu-simbel"],
  "cairo-nile-cruise-8-days": ["giza-pyramids", "sphinx", "aswan-nile", "luxor-balloons"],
  "family-egypt-9-days": ["sphinx", "giza-pyramids", "aswan-nile", "karnak-columns"],
  "grand-egypt-12-days": ["giza-pyramids", "library-exterior", "karnak-columns", "abu-simbel"],
};
