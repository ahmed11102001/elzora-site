import assert from "node:assert/strict";
import { test } from "node:test";
import { emptyDay, emptyTranslation } from "./constants";
import {
  dayGap,
  duplicateDay,
  fromPhotoList,
  matchDays,
  moveItem,
  parseProgram,
  photoList,
  slugify,
  startFromEnglish,
} from "./editor-helpers";

test("slugify folds accents and symbols", () => {
  assert.equal(slugify("Cairo & Luxor: 8 Days!"), "cairo-luxor-8-days");
  assert.equal(slugify("Ägypten für Entdecker"), "agypten-fur-entdecker");
  assert.equal(slugify("Straße"), "strasse");
  assert.equal(slugify("  --  "), "");
  assert.ok(slugify("a ".repeat(100)).length <= 80);
});

test("moveItem moves within bounds only", () => {
  assert.deepEqual(moveItem([1, 2, 3], 0, 2), [2, 3, 1]);
  assert.deepEqual(moveItem([1, 2, 3], 2, 0), [3, 1, 2]);
  const same = [1, 2];
  assert.equal(moveItem(same, 0, 5), same);
});

test("duplicateDay inserts a copy after the day", () => {
  const days = [
    { ...emptyDay(1), title: "A", highlights: ["x"] },
    { ...emptyDay(2), title: "B" },
  ];
  const next = duplicateDay(days, 0);
  assert.deepEqual(
    next.map((d) => d.title),
    ["A", "A", "B"],
  );
  next[1].highlights.push("y");
  assert.deepEqual(next[0].highlights, ["x"]);
});

test("matchDays adds empty days and only trims empty ones", () => {
  const written = [{ ...emptyDay(1), title: "A", description: "a" }];
  assert.equal(dayGap(written, 3), 2);
  assert.deepEqual(
    matchDays(written, 3).map((d) => d.dayNumber),
    [1, 2, 3],
  );
  const trailing = [...written, emptyDay(2), emptyDay(3)];
  assert.equal(matchDays(trailing, 1).length, 1);
  const allWritten = [written[0], { ...emptyDay(2), title: "B" }];
  assert.equal(matchDays(allWritten, 1).length, 2);
});

test("startFromEnglish fills only empty German fields and never the slug or SEO", () => {
  const en = {
    ...emptyTranslation(),
    slug: "en-slug",
    title: "Title",
    summary: "Sum",
    metaTitle: "Meta",
    highlights: ["h"],
    itinerary: [{ ...emptyDay(1), title: "Day" }],
  };
  const de = { ...emptyTranslation(), title: "Titel" };
  const out = startFromEnglish(en, de);
  assert.equal(out.title, "Titel");
  assert.equal(out.summary, "Sum");
  assert.equal(out.slug, "");
  assert.equal(out.metaTitle, "");
  assert.deepEqual(out.highlights, ["h"]);
  assert.equal(out.itinerary.length, 1);
});

test("photoList and fromPhotoList keep the first photo as the main image", () => {
  const ref = (id: string) => ({ photoId: id as never, alt: { en: "", de: "" } });
  const list = [ref("a"), ref("b"), ref("c")];
  const stored = fromPhotoList(list);
  assert.equal(stored.mainImage?.photoId, "a");
  assert.deepEqual(
    stored.gallery.map((g) => g.photoId),
    ["b", "c"],
  );
  assert.deepEqual(photoList(stored), list);
  assert.deepEqual(fromPhotoList([]), { mainImage: null, gallery: [] });
  assert.deepEqual(photoList({ mainImage: null, gallery: [ref("x")] }), [ref("x")]);
});

test("parseProgram splits on Day N lines", () => {
  const days = parseProgram(
    [
      "Intro line that is ignored",
      "Day 1: Arrival in Cairo",
      "Transfer to the hotel.",
      "- Dinner at the Nile",
      "Day 2 - Giza",
      "Pyramids and Sphinx.",
      "Day 3",
      "Fly to Luxor",
      "Karnak in the evening.",
    ].join("\n"),
  );
  assert.equal(days.length, 3);
  assert.deepEqual(
    days.map((d) => d.dayNumber),
    [1, 2, 3],
  );
  assert.equal(days[0].title, "Arrival in Cairo");
  assert.equal(days[0].description, "Transfer to the hotel.\nDinner at the Nile");
  assert.equal(days[1].title, "Giza");
  assert.equal(days[2].title, "Fly to Luxor");
  assert.equal(days[2].description, "Karnak in the evening.");
});

test("parseProgram understands German, Arabic and numbered lines", () => {
  assert.equal(parseProgram("Tag 1: Kairo\nText").length, 1);
  assert.equal(parseProgram("اليوم 1: القاهرة\nنص\nاليوم 2: الأقصر\nنص").length, 2);
  const numbered = parseProgram("1. Cairo\nA\n2) Luxor\nB");
  assert.deepEqual(
    numbered.map((d) => d.title),
    ["Cairo", "Luxor"],
  );
});

test("parseProgram falls back to blank-line blocks and caps the length", () => {
  const days = parseProgram("Cairo\nPyramids\n\nLuxor\nKarnak");
  assert.equal(days.length, 2);
  assert.equal(days[1].title, "Luxor");
  assert.equal(days[1].description, "Karnak");
  assert.equal(parseProgram("").length, 0);
  assert.equal(
    parseProgram(Array.from({ length: 80 }, (_, i) => `Day ${i + 1}: x`).join("\n")).length,
    60,
  );
});
