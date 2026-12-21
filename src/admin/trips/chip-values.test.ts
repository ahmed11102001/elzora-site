import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { canonicalChips } from "./chip-values";

const KNOWN = [
  { id: "nile-cruise", label: "Nile Cruise", alsoKnownAs: ["Nilkreuzfahrt"] },
  { id: "Honeymoon", label: "Honeymoon" },
];

describe("canonicalChips", () => {
  it("maps any spelling of a known chip to one value", () => {
    assert.deepEqual(canonicalChips(["  nile   CRUISE ", "Nilkreuzfahrt", "honeymoon"], KNOWN), [
      "nile-cruise",
      "Honeymoon",
    ]);
  });
  it("keeps a new chip as typed, without repeats or empty entries", () => {
    assert.deepEqual(canonicalChips(["Golf & Spa", "golf & spa", "   "], KNOWN), ["Golf & Spa"]);
  });
});
