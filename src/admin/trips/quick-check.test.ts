import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { autofillDraft } from "./autofill";
import {
  emptyDay,
  emptyDraft,
  freshState,
  type Locale,
  type TripDraft,
  type TripRecord,
} from "./model";
import { checkTranslation } from "./readiness";
import { missingToPublish, suggestions } from "./quick-check";

const asRecord = (draft: TripDraft): TripRecord => {
  const d = autofillDraft(draft);
  return {
    ...d,
    id: "t",
    archivedAt: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    createdBy: null,
    updatedAt: "2026-01-01T00:00:00.000Z",
    updatedBy: null,
    translations: {
      en: { ...d.translations.en, ...freshState() },
      de: d.translations.de ? { ...d.translations.de, ...freshState() } : null,
    },
  };
};

const complete = (): TripDraft => {
  const d = emptyDraft();
  d.translations.en.title = "Classic Egypt";
  d.translations.en.summary = "Pyramids and temples.";
  d.priceFromEUR = 1500;
  d.durationDays = 8;
  d.destinationIds = ["giza"];
  d.mainImage = { photoId: "giza-pyramids", alt: { en: "", de: "" } };
  return d;
};

const serverBlockers = (draft: TripDraft, locale: Locale) =>
  checkTranslation(asRecord(draft), locale, "publish", { slugTaken: () => false }).blockers;

describe("missingToPublish", () => {
  it("is empty for a trip with photo, title, summary, price, days and a place", () => {
    assert.deepEqual(missingToPublish(complete(), "en"), []);
  });

  it("lists plain-language items with an anchor for each", () => {
    const items = missingToPublish(emptyDraft(), "en");
    const text = items.map((i) => i.text);
    assert.ok(text.includes("Add a title"));
    assert.ok(text.includes("Add at least one photo"));
    assert.ok(text.includes("Add the “from” price"));
    assert.ok(text.includes("Pick at least one place"));
    assert.ok(items.every((i) => i.anchor.startsWith("field-")));
  });

  it("does not ask for a program, German or chips", () => {
    const d = complete();
    assert.deepEqual(missingToPublish(d, "en"), []);
    assert.ok(suggestions(d).includes("No day-by-day program yet"));
  });

  it("asks for a title and a text on a day that was started", () => {
    const d = complete();
    d.translations.en.itinerary = [{ ...emptyDay(1), title: "Cairo" }];
    assert.equal(missingToPublish(d, "en")[0].text, "Day 1 needs a title and a text");
  });

  it("agrees with the server check on what blocks publishing", () => {
    const cases: TripDraft[] = [];
    cases.push(complete());
    for (const change of [
      (d: TripDraft) => (d.priceFromEUR = null),
      (d: TripDraft) => (d.destinationIds = []),
      (d: TripDraft) => (d.mainImage = null),
      (d: TripDraft) => (d.translations.en.title = ""),
      (d: TripDraft) => (d.translations.en.summary = ""),
      (d: TripDraft) => (d.durationDays = 0),
      (d: TripDraft) => (d.translations.en.itinerary = [{ ...emptyDay(1), title: "x" }]),
    ]) {
      const d = complete();
      change(d);
      cases.push(d);
    }
    for (const draft of cases)
      assert.equal(
        missingToPublish(draft, "en").length === 0,
        serverBlockers(draft, "en").length === 0,
        JSON.stringify(draft.translations.en.title) +
          serverBlockers(draft, "en").map((b) => b.code),
      );
  });
});
