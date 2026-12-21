import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { chipName, usedChips } from "./chips";
import type { TripStyle } from "./schema";

const STYLES: TripStyle[] = [
  {
    id: "family",
    title: { en: "Family Journeys", de: "Familienreisen" },
    summary: { en: "x" },
    status: "review",
  },
];

describe("trip chips", () => {
  it("names built-in styles by language and shows typed chips as they are", () => {
    assert.equal(chipName("family", STYLES, "de"), "Familienreisen");
    assert.equal(chipName("Golf & Spa", STYLES, "de"), "Golf & Spa");
  });
  it("lists only the chips that trips have", () => {
    const chips = usedChips([{ styleIds: ["Golf & Spa", "family"] }], STYLES, "en");
    assert.deepEqual(
      chips.map((c) => c.name),
      ["Family Journeys", "Golf & Spa"],
    );
    assert.deepEqual(usedChips([], STYLES, "en"), []);
  });
});
