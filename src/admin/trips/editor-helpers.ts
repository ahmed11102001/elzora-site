// Small pure helpers of the trip editor (7.12): slug from a title, list moves, day tools and "start the
// German text from the English one". Client-safe: no zod, no content imports.
import { LIMITS, emptyDay } from "./constants";
import type { DayDraft, TranslationDraft } from "./model";

/** URL slug from a title: lower case, accents folded (ü → u), words joined by "-". */
export const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/ß/g, "ss")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, LIMITS.slug)
    .replace(/-+$/g, "");

export function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/** Inserts a copy of day `index` right after it. Numbering is done by the caller. */
export function duplicateDay(days: DayDraft[], index: number): DayDraft[] {
  const day = days[index];
  if (!day || days.length >= LIMITS.days) return days;
  const copy: DayDraft = { ...day, highlights: [...day.highlights] };
  return [...days.slice(0, index + 1), copy, ...days.slice(index + 1)];
}

/** How many empty days to add (positive) or remove from the end (negative) to match the duration. */
export function dayGap(days: DayDraft[], durationDays: number): number {
  if (!(durationDays > 0)) return 0;
  return Math.min(durationDays, LIMITS.days) - days.length;
}

/** Brings the day list to `durationDays` days. Only empty days are removed from the end. */
export function matchDays(days: DayDraft[], durationDays: number): DayDraft[] {
  const gap = dayGap(days, durationDays);
  if (gap > 0)
    return [...days, ...Array.from({ length: gap }, (_, i) => emptyDay(days.length + i + 1))];
  const kept = [...days];
  while (kept.length > Math.min(durationDays, LIMITS.days)) {
    const last = kept[kept.length - 1];
    if (last.title || last.description) break; // never throw away written days
    kept.pop();
  }
  return kept;
}

/**
 * Starting point for a translation: copies the English text into the fields that are still empty. Slug and
 * the search fields are never copied (they are per language). Written German text is never overwritten.
 */
export function startFromEnglish(en: TranslationDraft, de: TranslationDraft): TranslationDraft {
  const text = (mine: string, theirs: string) => (mine.trim() ? mine : theirs);
  const list = (mine: string[], theirs: string[]) =>
    mine.some((s) => s.trim()) ? mine : [...theirs];
  return {
    ...de,
    title: text(de.title, en.title),
    subtitle: text(de.subtitle, en.subtitle),
    summary: text(de.summary, en.summary),
    description: text(de.description, en.description),
    priceNote: text(de.priceNote, en.priceNote),
    highlights: list(de.highlights, en.highlights),
    inclusions: list(de.inclusions, en.inclusions),
    exclusions: list(de.exclusions, en.exclusions),
    itinerary:
      de.itinerary.length > 0
        ? de.itinerary
        : en.itinerary.map((d) => ({ ...d, highlights: [...d.highlights] })),
  };
}
