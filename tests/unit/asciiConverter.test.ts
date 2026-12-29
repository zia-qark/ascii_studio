import { describe, expect, it } from "vitest";
import { computeOutputDimensions } from "@/engine/asciiConverter";
import type { RawImageBuffer } from "@/engine/imageProcessing";
import { runConversionPipeline } from "@/engine/pipeline";
import { DEFAULT_SETTINGS } from "@/types/settings";

function makeGradientImage(w: number, h: number): RawImageBuffer {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const val = Math.round((x / (w - 1)) * 255);
      data[idx] = val;
      data[idx + 1] = Math.round((y / (h - 1)) * 255);
      data[idx + 2] = 128;
      data[idx + 3] = 255;
    }
  }
  return { width: w, height: h, data };
}

describe("ASCII converter and pipeline", () => {
  it("computes aspect-ratio-corrected dimensions within bounds", () => {
    const dims = computeOutputDimensions(1000, 500, 100, 0.5);
    expect(dims.columns).toBe(100);
    expect(dims.rows).toBe(25);

    const clamped = computeOutputDimensions(1000, 1000, 999, 0.5);
    expect(clamped.columns).toBe(320);
  });

  it("produces deterministic ASCII output for identical inputs", () => {
    const img = makeGradientImage(64, 64);
    const settings = { ...DEFAULT_SETTINGS, columns: 32 };
    const a = runConversionPipeline(img, settings);
    const b = runConversionPipeline(img, settings);
    expect(a.text).toBe(b.text);
    expect(a.columns).toBe(32);
    expect(a.lines.length).toBe(a.rows);
  });

  it("maps dark pixels to sparse chars and bright pixels to dense chars", () => {
    const img = makeGradientImage(40, 20);
    const grid = runConversionPipeline(img, {
      ...DEFAULT_SETTINGS,
      columns: 20,
      rampId: "classic",
      colorMode: "rgb",
    });
    const firstRow = grid.lines[0];
    // Left side is dark, right side is brighter
    expect(firstRow[0]).not.toBe(firstRow[firstRow.length - 1]);
    // RGB mode preserves distinct cell colors across gradient
    const leftCell = grid.cells[0];
    const rightCell = grid.cells[grid.columns - 1];
    expect(rightCell.r).toBeGreaterThan(leftCell.r);
  });

  it("supports custom palette and color quantization", () => {
    const img = makeGradientImage(32, 32);
    const grid = runConversionPipeline(img, {
      ...DEFAULT_SETTINGS,
      columns: 16,
      colorMode: "custom-palette",
      customPalette: ["#000000", "#ffffff"],
      quantizeColors: 8,
    });
    for (const cell of grid.cells) {
      const isBlack = cell.r === 0 && cell.g === 0 && cell.b === 0;
      const isWhite = cell.r === 255 && cell.g === 255 && cell.b === 255;
      expect(isBlack || isWhite).toBe(true);
    }
  });
});
