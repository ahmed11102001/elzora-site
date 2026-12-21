import type { Locale } from "@/i18n/config";
import { localize, type TripStyle } from "./schema";

// Trip chips. A trip's `styleIds` holds either the id of a built-in style (which has English and German
// names) or the chip text the dashboard typed, shown as it is in both languages. No fixed list: any
// value is valid and none can break the site.

export type Chip = { id: string; name: string };

export function chipName(value: string, styles: TripStyle[], lang: Locale): string {
  const style = styles.find((s) => s.id === value);
  return style ? localize(style.title, lang) : value;
}

/** The chips that at least one of these trips has: built-in styles in their order, then typed ones A–Z. */
export function usedChips(
  trips: { styleIds: string[] }[],
  styles: TripStyle[],
  lang: Locale,
): Chip[] {
  const used = new Set(trips.flatMap((trip) => trip.styleIds));
  const builtIn = styles.filter((s) => used.has(s.id)).map((s) => s.id);
  const typed = [...used]
    .filter((value) => !styles.some((s) => s.id === value))
    .sort((a, b) => a.localeCompare(b, lang));
  return [...builtIn, ...typed].map((id) => ({ id, name: chipName(id, styles, lang) }));
}
