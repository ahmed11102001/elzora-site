import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { switchPath, type TripSlugMap } from "./switch-path";

const slugs: TripSlugMap = {
  en: { "nile-cruise": { en: "nile-cruise", de: "nilkreuzfahrt" }, "en-only": { en: "en-only" } },
  es: {},
  de: { nilkreuzfahrt: { en: "nile-cruise", de: "nilkreuzfahrt" } },
};

describe("switchPath", () => {
  it("maps a trip to its translated slug", () => {
    assert.equal(switchPath("/en/trips/nile-cruise", "de", slugs), "/de/reisen/nilkreuzfahrt");
    assert.equal(switchPath("/de/reisen/nilkreuzfahrt", "en", slugs), "/en/trips/nile-cruise");
  });
  it("goes to the list when the other language has no such trip", () => {
    assert.equal(switchPath("/en/trips/en-only", "de", slugs), "/de/reisen");
    assert.equal(switchPath("/en/trips/unknown", "de", slugs), "/de/reisen");
  });
  it("maps the explore page to its localized path", () => {
    assert.equal(switchPath("/en/explore", "de", slugs), "/de/entdecken");
    assert.equal(switchPath("/de/entdecken", "en", slugs), "/en/explore");
  });
  it("keeps other pages working", () => {
    assert.equal(switchPath("/en/privacy", "de", slugs), "/de/datenschutz");
    assert.equal(switchPath("/en/trips", "de", slugs), "/de/reisen");
    assert.equal(switchPath("/en", "de", slugs), "/de");
  });
});
