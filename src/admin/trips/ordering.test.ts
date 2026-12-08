import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  applyUpdates,
  homeSlots,
  planHomeSlots,
  planReorder,
  type OrderingUpdate,
} from "./ordering";

type T = {
  id: string;
  sortOrder: number;
  featured: boolean;
  archivedAt: string | null;
  createdAt: string;
};

const trip = (id: string, sortOrder: number, featured = false, archived = false): T => ({
  id,
  sortOrder,
  featured,
  archivedAt: archived ? "2026-01-01T00:00:00Z" : null,
  createdAt: `2026-01-0${(id.charCodeAt(0) % 9) + 1}T00:00:00Z`,
});

const ids = (list: (T | null)[]) => list.map((t) => t?.id ?? null);
const orderOf = (records: T[]) =>
  [...records]
    .filter((r) => !r.archivedAt)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((r) => r.id);

function must(plan: ReturnType<typeof planReorder>): OrderingUpdate[] {
  assert.ok(plan.ok, plan.ok ? "" : plan.error);
  return plan.updates;
}

describe("homeSlots", () => {
  it("takes the first three featured active trips in order", () => {
    const records = [
      trip("a", 10),
      trip("b", 20, true),
      trip("c", 30, true),
      trip("d", 40, true),
      trip("e", 50, true),
    ];
    assert.deepEqual(ids(homeSlots(records)), ["b", "c", "d"]);
  });

  it("skips archived trips and pads with empty slots", () => {
    const records = [trip("a", 10, true, true), trip("b", 20, true)];
    assert.deepEqual(ids(homeSlots(records)), ["b", null, null]);
  });
});

describe("planReorder", () => {
  const records = [trip("a", 10), trip("b", 20), trip("c", 30), trip("x", 5, false, true)];

  it("numbers the active trips 10, 20, 30 and returns only the changes", () => {
    const updates = must(planReorder(records, ["c", "a", "b"]));
    const result = applyUpdates(records, updates);
    assert.deepEqual(orderOf(result), ["c", "a", "b"]);
    assert.deepEqual(updates.map((u) => u.id).sort(), ["a", "b", "c"]);
  });

  it("returns nothing when the order did not change", () => {
    assert.deepEqual(must(planReorder(records, ["a", "b", "c"])), []);
  });

  it("refuses a stale list (a trip is missing, extra or repeated)", () => {
    assert.equal(planReorder(records, ["a", "b"]).ok, false);
    assert.equal(planReorder(records, ["a", "b", "c", "d"]).ok, false);
    assert.equal(planReorder(records, ["a", "a", "b"]).ok, false);
    assert.equal(planReorder(records, ["a", "b", "x"]).ok, false);
  });
});

describe("planHomeSlots", () => {
  const records = [
    trip("a", 10, true),
    trip("b", 20),
    trip("c", 30, true),
    trip("d", 40),
    trip("e", 50),
  ];

  it("features exactly the chosen trips and un-features the others", () => {
    const updates = must(planHomeSlots(records, ["d", "a", null]));
    const result = applyUpdates(records, updates);
    assert.deepEqual(ids(homeSlots(result)), ["d", "a", null]);
    assert.equal(result.find((r) => r.id === "c")?.featured, false);
  });

  it("keeps every other trip where it was", () => {
    const updates = must(planHomeSlots(records, ["e", "b", "a"]));
    const result = applyUpdates(records, updates);
    assert.deepEqual(ids(homeSlots(result)), ["e", "b", "a"]);
    // c and d keep their numbers; the chosen trips only trade the numbers they already held
    assert.equal(result.find((r) => r.id === "c")?.sortOrder, 30);
    assert.equal(result.find((r) => r.id === "d")?.sortOrder, 40);
    const held = result
      .filter((r) => ["e", "b", "a"].includes(r.id))
      .map((r) => r.sortOrder)
      .sort((x, y) => x - y);
    assert.deepEqual(held, [10, 20, 50]);
  });

  it("keeps slot order even when two trips share a number", () => {
    const tied = [trip("a", 10), trip("b", 10), trip("c", 10)];
    const result = applyUpdates(tied, must(planHomeSlots(tied, ["c", "b", "a"])));
    assert.deepEqual(ids(homeSlots(result)), ["c", "b", "a"]);
  });

  it("closes gaps: an empty middle slot moves the next one up", () => {
    const result = applyUpdates(records, must(planHomeSlots(records, ["a", null, "d"])));
    assert.deepEqual(ids(homeSlots(result)), ["a", "d", null]);
  });

  it("clears the home page when no trip is chosen", () => {
    const result = applyUpdates(records, must(planHomeSlots(records, [null, null, null])));
    assert.deepEqual(ids(homeSlots(result)), [null, null, null]);
  });

  it("refuses duplicates, unknown, archived and too many", () => {
    assert.equal(planHomeSlots(records, ["a", "a", null]).ok, false);
    assert.equal(planHomeSlots(records, ["zzz", null, null]).ok, false);
    assert.equal(
      planHomeSlots([...records, trip("f", 60, false, true)], ["f", null, null]).ok,
      false,
    );
    assert.equal(planHomeSlots(records, ["a", "b", "c", "d"]).ok, false);
  });
});
