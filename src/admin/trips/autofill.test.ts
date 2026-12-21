import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { autofillDraft, clip } from "./autofill";
import { emptyDraft } from "./model";

describe("clip", () => {
  it("keeps short text and cuts long text at a word", () => {
    assert.equal(clip("  Short   text ", 60), "Short text");
    const out = clip("Classic Egypt in eight days: pyramids, Nile cruise and temples", 40);
    assert.ok(out.length <= 40 && out.endsWith("…"));
    assert.ok(!out.includes("  "));
  });
});

describe("autofillDraft", () => {
  const base = () => {
    const d = emptyDraft();
    d.translations.en.title = "Classic Egypt";
    d.translations.en.summary = "Pyramids, Nile and temples.";
    return d;
  };

  it("fills the empty slug, SEO fields and alt texts from the title and summary", () => {
    const d = base();
    d.mainImage = { photoId: "giza-pyramids", alt: { en: "", de: "" } };
    d.gallery = [{ photoId: "sphinx", alt: { en: "The Sphinx", de: "" } }];
    const out = autofillDraft(d);
    assert.equal(out.translations.en.slug, "classic-egypt");
    assert.equal(out.translations.en.metaTitle, "Classic Egypt");
    assert.equal(out.translations.en.metaDescription, "Pyramids, Nile and temples.");
    assert.deepEqual(out.mainImage?.alt, { en: "Classic Egypt", de: "Classic Egypt" });
    assert.deepEqual(out.gallery[0].alt, { en: "The Sphinx", de: "Classic Egypt" });
  });

  it("uses the German title for German alt text when there is one, and never overwrites", () => {
    const d = base();
    d.translations.de = { ...d.translations.en, title: "Klassisches Ägypten", slug: "mein-slug" };
    d.translations.de.metaTitle = "Mein Titel";
    d.mainImage = { photoId: "giza-pyramids", alt: { en: "", de: "" } };
    const out = autofillDraft(d);
    assert.equal(out.mainImage?.alt.de, "Klassisches Ägypten");
    assert.equal(out.translations.de?.slug, "mein-slug");
    assert.equal(out.translations.de?.metaTitle, "Mein Titel");
  });

  it("leaves everything empty when there is nothing to copy from", () => {
    const out = autofillDraft(emptyDraft());
    assert.equal(out.translations.en.slug, "");
    assert.equal(out.translations.en.metaTitle, "");
  });
});
