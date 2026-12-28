import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Trip } from "../schema";

// The dashboard lets a trip be published with no chips. The public site must accept it.
describe("a published trip with no chips", () => {
  it("passes the site's trip schema", () => {
    const parsed = Trip.safeParse({
      id: "my-trip",
      title: { en: "My trip" },
      summary: { en: "Short." },
      styleIds: [],
      destinationIds: ["luxor"],
      durationDays: 3,
      priceFromEUR: 100,
      status: "published",
    });
    assert.ok(parsed.success);
  });
});
