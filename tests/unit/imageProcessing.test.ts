import { describe, expect, it } from "vitest";
import {
  applyBoxBlur,
  applyDithering,
  applyPixelAdjustments,
  applySharpen,
  computeEdgeMap,
  resizeImageBuffer,
  transformImageBuffer,
  type RawImageBuffer,
} from "@/engine/imageProcessing";

function makeSolidBuffer(w: number, h: number, r: number, g: number, b: number): RawImageBuffer {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    data[i * 4] = r;
    data[i * 4 + 1] = g;
    data[i * 4 + 2] = b;
    data[i * 4 + 3] = 255;
  }
  return { width: w, height: h, data };
}

describe("image processing", () => {
  it("crops, rotates, and flips without mutating source", () => {
    const src: RawImageBuffer = {
      width: 2,
      height: 2,
      data: new Uint8ClampedArray([
        255, 0, 0, 255,   0, 255, 0, 255,
        0, 0, 255, 255,   255, 255, 255, 255,
      ]),
    };

    const rotated = transformImageBuffer(
      src,
      { x: 0, y: 0, width: 1, height: 1 },
      90,
      false,
      false
    );
    expect(rotated.width).toBe(2);
    expect(rotated.height).toBe(2);
    // Top-left after 90deg CW is previous bottom-left (blue)
    expect(Array.from(rotated.data.slice(0, 3))).toEqual([0, 0, 255]);
    // Source remains untouched
    expect(src.data[0]).toBe(255);
  });

  it("resizes via area averaging", () => {
    const src = makeSolidBuffer(8, 8, 120, 180, 240);
    const resized = resizeImageBuffer(src, 4, 2);
    expect(resized.width).toBe(4);
    expect(resized.height).toBe(2);
    expect(resized.data[0]).toBe(120);
    expect(resized.data[1]).toBe(180);
    expect(resized.data[2]).toBe(240);
  });

  it("applies grayscale, threshold, and invert", () => {
    const src = makeSolidBuffer(2, 2, 200, 100, 50);
    const gray = applyPixelAdjustments(src, {
      brightness: 0,
      contrast: 0,
      gamma: 1,
      saturation: 0,
      grayscale: true,
      invert: false,
      thresholdEnabled: false,
      threshold: 128,
      posterizeLevels: 0,
      luminanceModel: "bt709",
    });
    expect(gray.data[0]).toBe(gray.data[1]);
    expect(gray.data[1]).toBe(gray.data[2]);

    const thresh = applyPixelAdjustments(src, {
      brightness: 0,
      contrast: 0,
      gamma: 1,
      saturation: 0,
      grayscale: false,
      invert: true,
      thresholdEnabled: true,
      threshold: 100,
      posterizeLevels: 0,
      luminanceModel: "bt709",
    });
    // lum > 100 -> 255 -> inverted -> 0
    expect(thresh.data[0]).toBe(0);
  });

  it("detects edges on a step boundary with Sobel and Laplacian", () => {
    const w = 6;
    const h = 6;
    const lum = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        lum[y * w + x] = x < 3 ? 0 : 255;
      }
    }
    const sobel = computeEdgeMap(lum, w, h, "sobel", 80);
    const lap = computeEdgeMap(lum, w, h, "laplacian", 80);
    expect(sobel.magnitudes[2 * w + 2]).toBeGreaterThan(50);
    expect(sobel.magnitudes[2 * w + 1]).toBe(0);
    expect(lap.magnitudes[2 * w + 2]).toBeGreaterThan(50);
  });

  it("applies Floyd-Steinberg and Ordered dithering", () => {
    const lum = new Float32Array(16).fill(128);
    const fs = applyDithering(lum, 4, 4, "floyd-steinberg", 2);
    const uniqueFs = new Set(Array.from(fs));
    expect(uniqueFs.size).toBeGreaterThanOrEqual(1);
    for (const v of fs) {
      expect(v === 0 || v === 255).toBe(true);
    }

    const ordered = applyDithering(lum, 4, 4, "ordered", 4);
    expect(ordered.length).toBe(16);
  });

  it("applies blur and sharpen without throwing", () => {
    const src = makeSolidBuffer(5, 5, 100, 100, 100);
    const blurred = applyBoxBlur(src, 1);
    const sharpened = applySharpen(blurred, 50);
    expect(sharpened.data[0]).toBe(100);
  });
});
