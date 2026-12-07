import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  UPLOAD_LIMITS,
  absolutePhotoUrl,
  checkImageSize,
  checkUploadCandidate,
  extensionFor,
  isUploadedPhotoId,
  newUploadedPhotoId,
  originalPath,
  photoFileUrl,
  variantPath,
} from "./uploaded";

const SUPABASE = "https://abc.supabase.co/";

describe("uploaded photo ids", () => {
  it("generates ids that pass the check", () => {
    for (let i = 0; i < 20; i += 1) assert.ok(isUploadedPhotoId(newUploadedPhotoId()));
  });

  it("generates different ids", () => {
    assert.notEqual(newUploadedPhotoId(), newUploadedPhotoId());
  });

  it("accepts only the exact format", () => {
    assert.ok(isUploadedPhotoId("up-0123456789abcdef"));
    assert.equal(isUploadedPhotoId("giza-pyramids"), false);
    assert.equal(isUploadedPhotoId("up-0123456789ABCDEF"), false);
    assert.equal(isUploadedPhotoId("up-0123"), false);
    assert.equal(isUploadedPhotoId("up-0123456789abcdef/../x"), false);
    assert.equal(isUploadedPhotoId(""), false);
  });
});

describe("photo addresses", () => {
  it("keeps pipeline photos under /images", () => {
    assert.equal(photoFileUrl("giza-pyramids", 640, "webp"), "/images/giza-pyramids-640.webp");
  });

  it("builds the public Storage address of an upload", () => {
    assert.equal(
      photoFileUrl("up-0123456789abcdef", 1280, "avif", { supabaseUrl: SUPABASE }),
      "https://abc.supabase.co/storage/v1/object/public/trip-media/up-0123456789abcdef/1280.avif",
    );
  });

  it("answers null for an upload when Supabase is not configured", () => {
    const saved = process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    try {
      assert.equal(photoFileUrl("up-0123456789abcdef", 640, "webp"), null);
    } finally {
      if (saved !== undefined) process.env.NEXT_PUBLIC_SUPABASE_URL = saved;
    }
  });

  it("makes pipeline addresses absolute with the site address", () => {
    const saved = process.env.NEXT_PUBLIC_SUPABASE_URL;
    process.env.NEXT_PUBLIC_SUPABASE_URL = SUPABASE;
    try {
      assert.equal(
        absolutePhotoUrl("giza-pyramids", 1280, "https://example.com/"),
        "https://example.com/images/giza-pyramids-1280.webp",
      );
      assert.equal(
        absolutePhotoUrl("up-0123456789abcdef", 1280, "https://example.com"),
        "https://abc.supabase.co/storage/v1/object/public/trip-media/up-0123456789abcdef/1280.webp",
      );
    } finally {
      if (saved === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
      else process.env.NEXT_PUBLIC_SUPABASE_URL = saved;
    }
  });

  it("uses fixed storage paths", () => {
    assert.equal(variantPath("up-0123456789abcdef", 640, "webp"), "up-0123456789abcdef/640.webp");
    assert.equal(originalPath("up-0123456789abcdef", "jpg"), "originals/up-0123456789abcdef.jpg");
  });
});

describe("upload checks", () => {
  it("maps accepted types to extensions", () => {
    assert.equal(extensionFor("image/jpeg"), "jpg");
    assert.equal(extensionFor("image/png"), "png");
    assert.equal(extensionFor("image/webp"), "webp");
    assert.equal(extensionFor("image/avif"), "avif");
    assert.equal(extensionFor("image/gif"), null);
    assert.equal(extensionFor("application/pdf"), null);
  });

  it("rejects a wrong type, an empty file and a huge file", () => {
    assert.match(checkUploadCandidate({ type: "image/gif", size: 10 }) ?? "", /JPEG/);
    assert.match(checkUploadCandidate({ type: "image/jpeg", size: 0 }) ?? "", /empty/);
    assert.match(
      checkUploadCandidate({ type: "image/jpeg", size: UPLOAD_LIMITS.maxBytes + 1 }) ?? "",
      /larger than/,
    );
    assert.equal(checkUploadCandidate({ type: "image/png", size: 1024 }), null);
  });

  it("requires the minimum width and caps the maximum size", () => {
    assert.match(checkImageSize(1200, 800) ?? "", /at least 1920/);
    assert.equal(checkImageSize(1920, 1080), null);
    assert.match(checkImageSize(13000, 4000) ?? "", /larger than/);
    assert.match(checkImageSize(0, 0) ?? "", /no readable size/);
  });
});
