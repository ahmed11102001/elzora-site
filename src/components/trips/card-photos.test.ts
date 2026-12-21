import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { MAX_CARD_PHOTOS, cardPhotos } from "./card-photos";

const shot = (id: string) => ({ photoId: id as never, alt: id });

describe("cardPhotos", () => {
  it("puts the main photo first and does not repeat it from the gallery", () => {
    const photos = cardPhotos({
      image: shot("sphinx"),
      gallery: [shot("giza-pyramids"), shot("sphinx"), shot("aswan-nile")],
    });
    assert.deepEqual(
      photos.map((p) => p.photoId),
      ["sphinx", "giza-pyramids", "aswan-nile"],
    );
  });

  it("works with a gallery only, a main photo only, or nothing", () => {
    assert.deepEqual(
      cardPhotos({ image: null, gallery: [shot("sphinx")] }).map((p) => p.photoId),
      ["sphinx"],
    );
    assert.equal(cardPhotos({ image: shot("sphinx") }).length, 1);
    assert.equal(cardPhotos({ image: null }).length, 0);
  });

  it("skips repeated gallery photos and stops at the limit", () => {
    const ids = ["a", "b", "b", "c", "d", "e", "f", "g"];
    const photos = cardPhotos({ image: null, gallery: ids.map(shot) });
    assert.equal(photos.length, MAX_CARD_PHOTOS);
    assert.deepEqual(
      photos.map((p) => p.photoId),
      ["a", "b", "c", "d", "e"],
    );
  });
});
