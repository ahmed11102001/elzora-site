import type { PipelinePhotoId } from "@/components/ui/Photo";

// Temporary hero background: tilted columns of photo cards that drift up and down. Every id comes
// from assets/images.json (verified photos only). Swap or reorder freely; later these cards can be
// fed from real published trips. Each column shows TILES_PER_COLUMN photos starting at a different
// place in the list, so neighbouring columns never match.
export const HERO_PHOTOS: readonly PipelinePhotoId[] = [
  "giza-pyramids",
  "aswan-nile",
  "luxor-balloons",
  "abu-simbel",
  "karnak-columns",
  "pyramid-closeup",
  "karnak-obelisk",
  "anubis-mural",
];

export const TILES_PER_COLUMN = 6;

// Seconds for one full loop of each column. Different speeds keep the motion from looking mechanical.
export const COLUMN_SECONDS = [80, 96, 70, 88, 102, 76, 92, 84] as const;

// Tailwind aspect classes, cycled per card so the columns have an uneven, natural rhythm.
export const TILE_ASPECTS = ["aspect-[4/5]", "aspect-square", "aspect-[3/4]"] as const;
