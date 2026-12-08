import assert from "node:assert/strict";
import { test } from "node:test";
import { groupIssues, nextStep, parseStep, previousStep, stepForIssue } from "./wizard";

test("a title problem belongs to the step of its language", () => {
  assert.equal(stepForIssue({ field: "title", locale: "en" }), "basics");
  assert.equal(stepForIssue({ field: "title", locale: "de" }), "german");
  assert.equal(stepForIssue({ field: "itinerary", locale: "en" }), "program");
  assert.equal(stepForIssue({ field: "itinerary", locale: "de" }), "german");
});

test("shared and SEO fields map to their steps; unknown fields go to review", () => {
  assert.equal(stepForIssue({ field: "mainImage" }), "photos");
  assert.equal(stepForIssue({ field: "styleIds" }), "basics");
  assert.equal(stepForIssue({ field: "slug", locale: "de" }), "seo");
  assert.equal(stepForIssue({ field: "metaDescription", locale: "en" }), "seo");
  assert.equal(stepForIssue({ field: "something-new" }), "review");
});

test("groupIssues sorts blockers and warnings into steps and drops duplicates", () => {
  const shared = { code: "image.missing", field: "mainImage", message: "Main image." };
  const grouped = groupIssues({
    en: {
      blockers: [
        { ...shared, locale: "en" },
        { code: "t", field: "title", locale: "en", message: "English: title." },
      ],
      warnings: [],
    },
    de: {
      blockers: [
        { ...shared, locale: "de" },
        { code: "s", field: "slug", locale: "de", message: "German: slug." },
      ],
      warnings: [{ code: "n", field: "noindex", locale: "de", message: "German: noindex." }],
    },
  });
  assert.equal(grouped.photos.blockers.length, 1);
  assert.equal(grouped.basics.blockers.length, 1);
  assert.equal(grouped.seo.blockers.length, 1);
  assert.equal(grouped.seo.warnings.length, 1);
  assert.equal(grouped.program.blockers.length, 0);
});

test("step navigation stays inside the list and parses safely", () => {
  assert.equal(nextStep("basics"), "photos");
  assert.equal(nextStep("review"), "review");
  assert.equal(previousStep("basics"), "basics");
  assert.equal(previousStep("seo"), "german");
  assert.equal(parseStep("seo"), "seo");
  assert.equal(parseStep("nope"), null);
  assert.equal(parseStep(undefined), null);
});
