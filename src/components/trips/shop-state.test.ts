import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  facetCounts,
  filterEntries,
  parseSort,
  sortEntries,
  toQuery,
  type ShopEntry,
} from "./shop-state";

const entry = (
  id: string,
  days: number,
  price: number | null,
  destinationIds: string[],
  styleIds: string[] = ["classic"],
  budgetCategory = "1000-1500",
): ShopEntry => ({
  id,
  meta: { styleIds, destinationIds, durationDays: days, budgetCategory, priceFromEUR: price },
});

const entries = [
  entry("a", 8, 1500, ["giza", "luxor"]),
  entry("b", 4, null, ["giza"], ["red-sea"]),
  entry("c", 12, 900, ["luxor", "aswan"]),
  entry("d", 4, 900, ["aswan"], ["nile-cruise"]),
];

describe("shop filtering", () => {
  it("combines every filter", () => {
    assert.deepEqual(
      filterEntries(entries, { destination: "giza" }).map((e) => e.id),
      ["a", "b"],
    );
    assert.deepEqual(
      filterEntries(entries, { destination: "giza", duration: "short" }).map((e) => e.id),
      ["b"],
    );
    assert.equal(filterEntries(entries, { style: "nile-cruise", destination: "giza" }).length, 0);
  });

  it("counts a facet with the other filters applied but not its own", () => {
    const counts = facetCounts(entries, { destination: "giza", duration: "short" }, "destination", [
      "giza",
      "luxor",
      "aswan",
    ]);
    // Short trips only: b (giza) and d (aswan).
    assert.deepEqual(counts, { giza: 1, luxor: 0, aswan: 1 });
  });
});

describe("shop sorting", () => {
  it("keeps the editor's order for featured", () => {
    assert.deepEqual(
      sortEntries(entries, "featured").map((e) => e.id),
      ["a", "b", "c", "d"],
    );
  });

  it("sorts by price with unpriced trips last and ties in the editor's order", () => {
    assert.deepEqual(
      sortEntries(entries, "price").map((e) => e.id),
      ["c", "d", "a", "b"],
    );
  });

  it("sorts by duration, shortest first, ties in the editor's order", () => {
    assert.deepEqual(
      sortEntries(entries, "duration").map((e) => e.id),
      ["b", "d", "a", "c"],
    );
  });

  it("does not change the input array", () => {
    const copy = [...entries];
    sortEntries(entries, "price");
    assert.deepEqual(entries, copy);
  });

  it("ignores unknown sort values", () => {
    assert.equal(parseSort("evil"), "featured");
    assert.equal(parseSort("price"), "price");
    assert.equal(parseSort(undefined), "featured");
  });
});

describe("shop query string", () => {
  it("writes only what is set", () => {
    assert.equal(toQuery({}, "featured"), "");
    assert.equal(
      toQuery({ destination: "luxor", duration: "medium" }, "price"),
      "destination=luxor&duration=medium&sort=price",
    );
  });
});
