import type { AsciiGrid } from "@/types/ascii";
import type { EditorSettings } from "@/types/settings";
import { computeOutputDimensions, convertBufferToAscii } from "./asciiConverter";
import {
  applyBoxBlur,
  applyPixelAdjustments,
  applySharpen,
  resizeImageBuffer,
  transformImageBuffer,
  type RawImageBuffer,
} from "./imageProcessing";

/**
 * Deterministic, non-destructive image-to-ASCII conversion pipeline.
 * Processing order:
 * 1. Geometric transforms (crop -> rotate -> flip)
 * 2. Aspect-ratio-corrected resampling to target grid dimensions
 * 3. Spatial pre-filters (blur -> sharpen)
 * 4. Pixel tonal/color adjustments (brightness -> contrast -> gamma -> saturation -> grayscale -> posterize -> threshold -> invert)
 * 5. Luminance, edge detection, dithering, character ramp mapping, and color resolution
 */
export function runConversionPipeline(
  source: RawImageBuffer,
  settings: EditorSettings,
  onProgress?: (stage: "processing" | "mapping", percent: number) => void
): AsciiGrid {
  const startTime = performance.now();

  onProgress?.("processing", 15);
  const transformed = transformImageBuffer(
    source,
    settings.crop,
    settings.rotation,
    settings.flipHorizontal,
    settings.flipVertical
  );

  const { columns, rows } = computeOutputDimensions(
    transformed.width,
    transformed.height,
    settings.columns,
    settings.aspectRatio
  );

  onProgress?.("processing", 35);
  let working = resizeImageBuffer(transformed, columns, rows);

  if (settings.blur > 0) {
    working = applyBoxBlur(working, settings.blur);
  }
  if (settings.sharpen > 0) {
    working = applySharpen(working, settings.sharpen);
  }

  onProgress?.("processing", 60);
  working = applyPixelAdjustments(working, {
    brightness: settings.brightness,
    contrast: settings.contrast,
    gamma: settings.gamma,
    saturation: settings.saturation,
    grayscale: settings.grayscale,
    invert: settings.invert,
    thresholdEnabled: settings.thresholdEnabled,
    threshold: settings.threshold,
    posterizeLevels: settings.posterizeLevels,
    luminanceModel: settings.luminanceModel,
  });

  onProgress?.("mapping", 80);
  const grid = convertBufferToAscii(
    working,
    settings,
    transformed.width,
    transformed.height,
    startTime
  );

  onProgress?.("mapping", 100);
  return grid;
}
