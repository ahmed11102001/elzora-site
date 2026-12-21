// Small pure helpers of the trip editor (7.12): slug from a title, list moves, day tools and "start the
// German text from the English one". Client-safe: no zod, no content imports.
import { LIMITS, emptyDay } from "./constants";
import type { DayDraft, MediaRef, TranslationDraft, TripDraft } from "./model";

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

// ---------------------------------------------------------------- photos: one ordered list

/** The trip's photos as one list: the first is the main image, the rest are the gallery. */
export function photoList(draft: Pick<TripDraft, "mainImage" | "gallery">): MediaRef[] {
  return draft.mainImage ? [draft.mainImage, ...draft.gallery] : [...draft.gallery];
}

/** Back to the stored shape: first photo = main image, others = gallery (at most LIMITS.gallery). */
export function fromPhotoList(list: MediaRef[]): Pick<TripDraft, "mainImage" | "gallery"> {
  const [main, ...rest] = list.slice(0, LIMITS.gallery + 1);
  return { mainImage: main ?? null, gallery: rest };
}

// ---------------------------------------------------------------- program: paste it whole

// "Day 3: Luxor", "Tag 3 - Luxor", "اليوم 3: الأقصر". A bare "3. Luxor" also starts a day.
const DAY_MARK = /^\s*(?:day|tag|يوم|اليوم)\s*(\d{1,2})\s*[:.\-–—)]*\s*(.*)$/iu;
const NUMBERED = /^\s*(\d{1,2})\s*[.)]\s+(.+)$/u;
const bullet = (line: string) => line.replace(/^\s*[-•*–]\s+/u, "").trim();

/**
 * Splits a pasted program into days. A line that starts with "Day N" (or "Tag N", "N.") begins a new day; its
 * rest is the title and the lines below are the description. Without any such line, each block separated by a
 * blank line is one day (first line = title). Text before the first "Day" line is ignored.
 */
export function parseProgram(text: string): DayDraft[] {
  const lines = text.replace(/\r/g, "").split("\n");
  type Raw = { title: string; body: string[] };
  const marks = lines.filter((l) => DAY_MARK.test(l) || NUMBERED.test(l)).length;
  const raw: Raw[] = [];

  if (marks > 0) {
    for (const line of lines) {
      const m = DAY_MARK.exec(line) ?? NUMBERED.exec(line);
      if (m) raw.push({ title: (m[2] ?? "").trim(), body: [] });
      else if (raw.length > 0 && line.trim()) raw[raw.length - 1].body.push(bullet(line));
    }
  } else {
    for (const block of text.replace(/\r/g, "").split(/\n\s*\n/)) {
      const rows = block
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);
      if (rows.length > 0) raw.push({ title: bullet(rows[0]), body: rows.slice(1).map(bullet) });
    }
  }

  return raw.slice(0, LIMITS.days).map((day, index) => {
    // "Day 2" with no title: the first description line becomes the title.
    const [first, ...rest] = day.title ? [day.title, ...day.body] : day.body;
    return {
      ...emptyDay(index + 1),
      title: (first ?? "").slice(0, LIMITS.dayTitle),
      description: rest.join("\n").slice(0, LIMITS.dayDescription),
    };
  });
}
