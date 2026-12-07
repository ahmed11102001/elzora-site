import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { checkCrop, cropRect, maxZoomFor, toPixels } from "./crop";

const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9, `${a} vs ${b}`);

describe("cropRect", () => {
  it("keeps the whole photo for its own shape at zoom 1", () => {
    const r = cropRect({
      imageWidth: 1920,
      imageHeight: 1280,
      ratio: null,
      zoom: 1,
      px: 0.5,
      py: 0.5,
    });
    assert.deepEqual(r, { left: 0, top: 0, width: 1, height: 1 });
  });

  it("makes a 16:9 rectangle inside a 3:2 photo", () => {
    const r = cropRect({
      imageWidth: 1920,
      imageHeight: 1280,
      ratio: 16 / 9,
      zoom: 1,
      px: 0,
      py: 0.5,
    });
    near(r.width, 1);
    near((r.height * 1280) / (r.width * 1920), 9 / 16);
    near(r.top, (1 - r.height) / 2);
  });

  it("makes a square inside a wide photo", () => {
    const r = cropRect({ imageWidth: 3000, imageHeight: 1500, ratio: 1, zoom: 1, px: 1, py: 0 });
    near(r.height, 1);
    near(r.width * 3000, 1500);
    near(r.left + r.width, 1);
  });

  it("zooms in and moves inside the room that is left", () => {
    const r = cropRect({ imageWidth: 2000, imageHeight: 1000, ratio: null, zoom: 2, px: 1, py: 1 });
    near(r.width, 0.5);
    near(r.left, 0.5);
    near(r.top, 0.5);
  });

  it("clamps zoom and position", () => {
    const r = cropRect({
      imageWidth: 2000,
      imageHeight: 1000,
      ratio: null,
      zoom: 99,
      px: 5,
      py: -3,
    });
    near(r.width, 1 / 3);
    near(r.left, 1 - 1 / 3);
    assert.equal(r.top, 0);
  });
});

describe("toPixels and checkCrop", () => {
  it("rounds to whole pixels inside the image", () => {
    const p = toPixels({ left: 0.5, top: 0.25, width: 0.5, height: 0.75 }, 1920, 1000);
    assert.deepEqual(p, { left: 960, top: 250, width: 960, height: 750 });
  });

  it("never leaves the image", () => {
    const p = toPixels({ left: 0.99999, top: 0.99999, width: 1, height: 1 }, 1920, 1080);
    assert.ok(p.left + p.width <= 1920 && p.top + p.height <= 1080);
    assert.ok(p.width >= 1 && p.height >= 1);
  });

  it("accepts a good crop", () => {
    assert.equal(checkCrop({ left: 0.1, top: 0.1, width: 0.5, height: 0.5 }, 1920, 1080), null);
  });

  it("rejects bad numbers, outside crops and tiny cut-outs", () => {
    assert.match(
      checkCrop({ left: NaN, top: 0, width: 1, height: 1 }, 1920, 1080) ?? "",
      /not valid/,
    );
    assert.match(
      checkCrop({ left: 0, top: 0, width: 0, height: 1 }, 1920, 1080) ?? "",
      /not valid/,
    );
    assert.match(
      checkCrop({ left: 0.6, top: 0, width: 0.6, height: 1 }, 1920, 1080) ?? "",
      /outside/,
    );
    assert.match(
      checkCrop({ left: 0, top: 0, width: 0.2, height: 0.2 }, 1920, 1080) ?? "",
      /640 px/,
    );
  });
});

describe("maxZoomFor", () => {
  it("allows up to 3x on a big photo and less on a small one", () => {
    assert.equal(maxZoomFor({ imageWidth: 1920, imageHeight: 1080, ratio: null }), 3);
    assert.equal(maxZoomFor({ imageWidth: 1000, imageHeight: 800, ratio: null }), 1.5);
    assert.equal(maxZoomFor({ imageWidth: 500, imageHeight: 500, ratio: null }), 1);
  });
});
