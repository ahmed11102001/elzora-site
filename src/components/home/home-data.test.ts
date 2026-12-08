import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { FEATURED_TRIPS_LIMIT, featuredTrips } from "./home-data";

const t = (id: string, featured: boolean) => ({ id, featured });
const ids = (list: { id: string }[]) => list.map((x) => x.id);

describe("featuredTrips", () => {
  it("shows the featured trips first, in list order", () => {
    const list = [t("a", false), t("b", true), t("c", false), t("d", true)];
    assert.deepEqual(ids(featuredTrips(list)), ["b", "d", "a"]);
  });

  it("fills empty slots with the next trips of the list", () => {
    assert.deepEqual(
      ids(featuredTrips([t("a", false), t("b", false), t("c", false), t("d", false)])),
      ["a", "b", "c"],
    );
  });

  it("never shows more than the slots", () => {
    const list = ["a", "b", "c", "d", "e"].map((id) => t(id, true));
    assert.equal(featuredTrips(list).length, FEATURED_TRIPS_LIMIT);
    assert.deepEqual(ids(featuredTrips(list)), ["a", "b", "c"]);
  });

  it("copes with fewer trips than slots", () => {
    assert.deepEqual(ids(featuredTrips([t("a", true)])), ["a"]);
    assert.deepEqual(featuredTrips([]), []);
  });
});
