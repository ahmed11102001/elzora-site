// Fills what the admin should not have to write by hand (patch 2 of the dashboard redesign): the search title and
// description, the URL slug and the photo alt texts all start from the title and the summary. Only EMPTY fields
// are filled, so anything written by hand is kept. Pure and client-safe (types only from the model).
import { SEO_GUIDE } from "./constants";
import type { MediaRef, TripDraft } from "./model";
import { slugify } from "./editor-helpers";

/** Cuts text to `max` characters at a word boundary, adding "…" when something was removed. */
export function clip(value: string, max: number): string {
  const text = value.trim().replace(/\s+/g, " ");
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,.;:–—-]+$/u, "")}…`;
}

export function autofillDraft(draft: TripDraft): TripDraft {
  const en = draft.translations.en;
  const de = draft.translations.de;
  const titleEn = en.title.trim();
  const titleDe = de?.title.trim() || titleEn;

  const fill = <T extends TripDraft["translations"]["en"]>(t: T): T => ({
    ...t,
    slug: t.slug || slugify(t.title),
    metaTitle: t.metaTitle || clip(t.title, SEO_GUIDE.title.max),
    metaDescription: t.metaDescription || clip(t.summary, SEO_GUIDE.description.max),
  });

  const alt = (ref: MediaRef): MediaRef => ({
    ...ref,
    alt: { en: ref.alt.en.trim() || titleEn, de: ref.alt.de.trim() || titleDe },
  });

  return {
    ...draft,
    mainImage: draft.mainImage ? alt(draft.mainImage) : null,
    gallery: draft.gallery.map(alt),
    translations: { en: fill(en), de: de ? fill(de) : null },
  };
}
