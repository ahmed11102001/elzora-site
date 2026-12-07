// Crop maths for uploaded photos. Pure (no sharp, no DOM), so the browser preview and the server use the
// same numbers and the tests can check them.
//
// A crop is a rectangle in FRACTIONS of the image (0 to 1), so it does not depend on which size of the photo
// is shown. The editor describes it with three simple controls: a shape (aspect), a zoom and a position.

export type CropRect = { left: number; top: number; width: number; height: number };

/** Shapes the editor offers. `original` keeps the photo's own shape (zoom only). */
export const CROP_SHAPES = [
  { id: "original", label: "Original shape", ratio: null },
  { id: "16:9", label: "Wide 16:9", ratio: 16 / 9 },
  { id: "4:3", label: "Card 4:3", ratio: 4 / 3 },
  { id: "1:1", label: "Square 1:1", ratio: 1 },
  { id: "3:4", label: "Portrait 3:4", ratio: 3 / 4 },
] as const;
export type CropShapeId = (typeof CROP_SHAPES)[number]["id"];

export const MIN_ZOOM = 1;
export const MAX_ZOOM = 3;
/** The cut-out must still be at least this wide in pixels (the smallest site size), so nothing is enlarged. */
export const MIN_CROP_WIDTH_PX = 640;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * The rectangle for a shape, zoom (1 = the largest rectangle of that shape) and position
 * (px, py from 0 to 1: where the rectangle sits inside the room that is left).
 */
export function cropRect(options: {
  imageWidth: number;
  imageHeight: number;
  ratio: number | null;
  zoom: number;
  px: number;
  py: number;
}): CropRect {
  const { imageWidth: W, imageHeight: H } = options;
  const ratio = options.ratio ?? W / H;
  // The largest rectangle of this ratio inside the image, as fractions.
  let width = 1;
  let height = 1;
  if (W / H > ratio) width = (ratio * H) / W;
  else height = W / (ratio * H);
  const zoom = clamp(options.zoom, MIN_ZOOM, MAX_ZOOM);
  width /= zoom;
  height /= zoom;
  return {
    left: clamp(options.px, 0, 1) * (1 - width),
    top: clamp(options.py, 0, 1) * (1 - height),
    width,
    height,
  };
}

export type PixelRect = { left: number; top: number; width: number; height: number };

/** The rectangle in whole pixels of an image W × H, always inside the image. */
export function toPixels(rect: CropRect, W: number, H: number): PixelRect {
  const left = clamp(Math.round(rect.left * W), 0, W - 1);
  const top = clamp(Math.round(rect.top * H), 0, H - 1);
  const width = clamp(Math.round(rect.width * W), 1, W - left);
  const height = clamp(Math.round(rect.height * H), 1, H - top);
  return { left, top, width, height };
}

/** The first problem with a rectangle that came from the browser, or null. */
export function checkCrop(rect: CropRect, W: number, H: number): string | null {
  const values = [rect.left, rect.top, rect.width, rect.height];
  if (!values.every(Number.isFinite)) return "The crop is not valid.";
  if (rect.left < 0 || rect.top < 0 || rect.width <= 0 || rect.height <= 0)
    return "The crop is not valid.";
  const eps = 1e-6;
  if (rect.left + rect.width > 1 + eps || rect.top + rect.height > 1 + eps)
    return "The crop goes outside the photo.";
  const pixels = toPixels(rect, W, H);
  if (pixels.width < Math.min(MIN_CROP_WIDTH_PX, W))
    return `The cut-out would be only ${pixels.width} px wide. Zoom out so it stays at least ${MIN_CROP_WIDTH_PX} px.`;
  return null;
}

/** The biggest zoom that keeps the cut-out at least MIN_CROP_WIDTH_PX wide, for the slider. */
export function maxZoomFor(options: {
  imageWidth: number;
  imageHeight: number;
  ratio: number | null;
}): number {
  const base = cropRect({ ...options, zoom: 1, px: 0, py: 0 });
  const widest = base.width * options.imageWidth;
  const room = widest / MIN_CROP_WIDTH_PX;
  return clamp(Math.floor(room * 10) / 10, MIN_ZOOM, MAX_ZOOM);
}
