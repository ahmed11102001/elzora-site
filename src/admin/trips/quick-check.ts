// "What is still missing" in plain words, computed live from the draft in the editor (the server checks the
// saved trip again with readiness.ts before anything goes live; quick-check.test.ts keeps the two in step).
// Pure and client-safe.
import { SLUG_RE } from "./constants";
import { autofillDraft } from "./autofill";
import type { Locale, TripDraft } from "./model";

export type Missing = { id: string; text: string; anchor: string };

const NAME: Record<Locale, string> = { en: "English", de: "German" };

export function missingToPublish(input: TripDraft, locale: Locale): Missing[] {
  // The same fill-in the save does, so a field the save fills for you is never listed as missing.
  const draft = autofillDraft(input);
  const t = draft.translations[locale];
  const out: Missing[] = [];
  const add = (id: string, text: string, anchor: string) => out.push({ id, text, anchor });
  const suffix = locale === "de" ? ` (${NAME.de})` : "";
  if (!t) {
    add("translation", `Add the ${NAME[locale]} version`, `field-translation-${locale}`);
    return out;
  }

  if (!t.title.trim()) add("title", `Add a title${suffix}`, `field-title-${locale}`);
  if (!t.summary.trim())
    add("summary", `Add a short description${suffix}`, `field-summary-${locale}`);
  if (!t.slug) add("slug", `Add a web address${suffix}`, `field-slug-${locale}`);
  else if (!SLUG_RE.test(t.slug))
    add(
      "slug",
      `The web address needs lowercase letters, digits and hyphens${suffix}`,
      `field-slug-${locale}`,
    );

  if (!(draft.priceFromEUR !== null && draft.priceFromEUR > 0))
    add("price", "Add the “from” price", "field-price");
  if (!(draft.durationDays > 0)) add("duration", "Set the number of days", "field-days");
  if (draft.destinationIds.length === 0) add("places", "Pick at least one place", "field-places");
  if (!draft.mainImage) add("photo", "Add at least one photo", "field-photos");

  t.itinerary.forEach((day, i) => {
    if (!day.title.trim() || !day.description.trim())
      add(`day-${i}`, `Day ${i + 1} needs a title and a text${suffix}`, `field-program-${locale}`);
  });
  return out;
}

/** Nice-to-have items: never block, shown quietly. */
export function suggestions(draft: TripDraft): string[] {
  const out: string[] = [];
  if (draft.translations.en.itinerary.length === 0) out.push("No day-by-day program yet");
  if (draft.styleIds.length === 0)
    out.push("No chips yet (they power the filters on the trips page)");
  if (draft.translations.en.description.trim() === "") out.push("No long description");
  return out;
}
