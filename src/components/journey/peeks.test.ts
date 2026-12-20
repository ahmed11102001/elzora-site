import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildPeeks } from "./peeks";

describe("buildPeeks", () => {
  const trips = [
    { destinationIds: ["giza", "luxor"], priceFromEUR: 1500 },
    { destinationIds: ["luxor", "aswan"], priceFromEUR: 900 },
    { destinationIds: ["giza"], priceFromEUR: null },
  ];

  it("counts the trips through each station and takes the lowest price", () => {
    const peeks = buildPeeks(trips);
    assert.deepEqual(peeks.giza, { count: 2, fromEUR: 1500 });
    assert.deepEqual(peeks.luxor, { count: 2, fromEUR: 900 });
    assert.deepEqual(peeks.aswan, { count: 1, fromEUR: 900 });
  });

  it("leaves out stations no trip passes through and keeps a missing price as null", () => {
    const peeks = buildPeeks([{ destinationIds: ["giza"], priceFromEUR: null }]);
    assert.deepEqual(Object.keys(peeks), ["giza"]);
    assert.equal(peeks.giza?.fromEUR, null);
  });

  it("maps the journey's abuSimbel station to the abu-simbel destination", () => {
    assert.deepEqual(
      buildPeeks([{ destinationIds: ["abu-simbel"], priceFromEUR: 700 }]).abuSimbel,
      {
        count: 1,
        fromEUR: 700,
      },
    );
  });
});
