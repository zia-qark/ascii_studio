import type {
  CropRect,
  DitheringMode,
  EdgeDetection,
  LuminanceModel,
} from "@/types/settings";
import { clampByte, computeLuminance } from "./luminance";

export interface RawImageBuffer {
  width: number;
  height: number;
  /** RGBA byte array of length width * height * 4 */
  data: Uint8ClampedArray;
}

/**
 * Step 1: Non-destructive geometric transform (crop -> rotate -> flip).
 */
export function transformImageBuffer(
  source: RawImageBuffer,
  crop: CropRect,
  rotation: 0 | 90 | 180 | 270,
  flipHorizontal: boolean,
  flipVertical: boolean
): RawImageBuffer {
  const sx = Math.max(0, Math.min(source.width - 1, Math.floor(crop.x * source.width)));
  const sy = Math.max(0, Math.min(source.height - 1, Math.floor(crop.y * source.height)));
  const sw = Math.max(1, Math.min(source.width - sx, Math.round(crop.width * source.width)));
  const sh = Math.max(1, Math.min(source.height - sy, Math.round(crop.height * source.height)));

  const outW = rotation === 90 || rotation === 270 ? sh : sw;
  const outH = rotation === 90 || rotation === 270 ? sw : sh;
  const out = new Uint8ClampedArray(outW * outH * 4);

  for (let y = 0; y < outH; y++) {
    for (let x = 0; x < outW; x++) {
      // Map output (x, y) back to cropped source coordinates (cx, cy)
      let cx: number;
      let cy: number;
      switch (rotation) {
        case 0:
          cx = x;
          cy = y;
          break;
        case 90:
          cx = y;
          cy = sh - 1 - x;
          break;
        case 180:
          cx = sw - 1 - x;
          cy = sh - 1 - y;
          break;
        case 270:
          cx = sw - 1 - y;
          cy = x;
          break;
      }

      if (flipHorizontal) cx = sw - 1 - cx;
      if (flipVertical) cy = sh - 1 - cy;

      const srcIdx = ((sy + cy) * source.width + (sx + cx)) * 4;
      const dstIdx = (y * outW + x) * 4;

      out[dstIdx] = source.data[srcIdx];
      out[dstIdx + 1] = source.data[srcIdx + 1];
      out[dstIdx + 2] = source.data[srcIdx + 2];
      out[dstIdx + 3] = source.data[srcIdx + 3];
    }
  }

  return { width: outW, height: outH, data: out };
}

/**
 * Step 2: Area-averaging / bilinear resample to target grid dimensions.
 * Area averaging prevents aliasing when downscaling high-res photos to ASCII grids.
 */
export function resizeImageBuffer(
  source: RawImageBuffer,
  targetWidth: number,
  targetHeight: number
): RawImageBuffer {
  const w = Math.max(1, Math.round(targetWidth));
  const h = Math.max(1, Math.round(targetHeight));
  const out = new Uint8ClampedArray(w * h * 4);

  const scaleX = source.width / w;
  const scaleY = source.height / h;

  for (let y = 0; y < h; y++) {
    const y0 = y * scaleY;
    const y1 = Math.min(source.height, (y + 1) * scaleY);
    const iy0 = Math.floor(y0);
    const iy1 = Math.min(source.height - 1, Math.floor(y1));

    for (let x = 0; x < w; x++) {
      const x0 = x * scaleX;
      const x1 = Math.min(source.width, (x + 1) * scaleX);
      const ix0 = Math.floor(x0);
      const ix1 = Math.min(source.width - 1, Math.floor(x1));

      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      let aSum = 0;
      let count = 0;

      for (let sy = iy0; sy <= iy1; sy++) {
        for (let sx = ix0; sx <= ix1; sx++) {
          const idx = (sy * source.width + sx) * 4;
          rSum += source.data[idx];
          gSum += source.data[idx + 1];
          bSum += source.data[idx + 2];
          aSum += source.data[idx + 3];
          count++;
        }
      }

      const dstIdx = (y * w + x) * 4;
      out[dstIdx] = Math.round(rSum / count);
      out[dstIdx + 1] = Math.round(gSum / count);
      out[dstIdx + 2] = Math.round(bSum / count);
      out[dstIdx + 3] = Math.round(aSum / count);
    }
  }

  return { width: w, height: h, data: out };
}

export interface AdjustmentParams {
  brightness: number;
  contrast: number;
  gamma: number;
  saturation: number;
  grayscale: boolean;
  invert: boolean;
  thresholdEnabled: boolean;
  threshold: number;
  posterizeLevels: number;
  luminanceModel: LuminanceModel;
}

/**
 * Step 3: Per-pixel color & tonal adjustments.
 */
export function applyPixelAdjustments(
  buffer: RawImageBuffer,
  params: AdjustmentParams
): RawImageBuffer {
  const out = new Uint8ClampedArray(buffer.data.length);
  const {
    brightness,
    contrast,
    gamma,
    saturation,
    grayscale,
    invert,
    thresholdEnabled,
    threshold,
    posterizeLevels,
    luminanceModel,
  } = params;

  const brightnessOffset = (brightness / 100) * 255;
  // Standard contrast factor formula
  const cVal = (contrast / 100) * 255;
  const contrastFactor = (259 * (cVal + 255)) / (255 * (259 - cVal));
  const invGamma = gamma !== 1.0 ? 1 / Math.max(0.05, gamma) : 1;
  const satFactor = 1 + saturation / 100;

  for (let i = 0; i < buffer.data.length; i += 4) {
    let r = buffer.data[i];
    let g = buffer.data[i + 1];
    let b = buffer.data[i + 2];
    const a = buffer.data[i + 3];

    // Brightness
    if (brightness !== 0) {
      r += brightnessOffset;
      g += brightnessOffset;
      b += brightnessOffset;
    }

    // Contrast
    if (contrast !== 0) {
      r = contrastFactor * (r - 128) + 128;
      g = contrastFactor * (g - 128) + 128;
      b = contrastFactor * (b - 128) + 128;
    }

    r = clampByte(r);
    g = clampByte(g);
    b = clampByte(b);

    // Gamma
    if (gamma !== 1.0) {
      r = Math.round(255 * Math.pow(r / 255, invGamma));
      g = Math.round(255 * Math.pow(g / 255, invGamma));
      b = Math.round(255 * Math.pow(b / 255, invGamma));
    }

    // Saturation
    if (saturation !== 0 && !grayscale) {
      const lum = computeLuminance(r, g, b, luminanceModel);
      r = clampByte(lum + (r - lum) * satFactor);
      g = clampByte(lum + (g - lum) * satFactor);
      b = clampByte(lum + (b - lum) * satFactor);
    }

    // Grayscale
    if (grayscale) {
      const lum = clampByte(computeLuminance(r, g, b, luminanceModel));
      r = lum;
      g = lum;
      b = lum;
    }

    // Posterize
    if (posterizeLevels >= 2) {
      const step = 255 / (posterizeLevels - 1);
      r = Math.round(Math.round(r / step) * step);
      g = Math.round(Math.round(g / step) * step);
      b = Math.round(Math.round(b / step) * step);
    }

    // Threshold
    if (thresholdEnabled) {
      const lum = computeLuminance(r, g, b, luminanceModel);
      const v = lum >= threshold ? 255 : 0;
      r = v;
      g = v;
      b = v;
    }

    // Invert
    if (invert) {
      r = 255 - r;
      g = 255 - g;
      b = 255 - b;
    }

    out[i] = r;
    out[i + 1] = g;
    out[i + 2] = b;
    out[i + 3] = a;
  }

  return { width: buffer.width, height: buffer.height, data: out };
}

/**
 * Step 4a: Box blur (separable 1D passes for speed).
 */
export function applyBoxBlur(
  buffer: RawImageBuffer,
  radius: number
): RawImageBuffer {
  const r = Math.round(radius);
  if (r <= 0) return buffer;

  const { width, height, data } = buffer;
  const temp = new Uint8ClampedArray(data.length);
  const out = new Uint8ClampedArray(data.length);

  // Horizontal pass
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      let aSum = 0;
      let count = 0;
      const xStart = Math.max(0, x - r);
      const xEnd = Math.min(width - 1, x + r);
      for (let kx = xStart; kx <= xEnd; kx++) {
        const idx = (y * width + kx) * 4;
        rSum += data[idx];
        gSum += data[idx + 1];
        bSum += data[idx + 2];
        aSum += data[idx + 3];
        count++;
      }
      const dst = (y * width + x) * 4;
      temp[dst] = Math.round(rSum / count);
      temp[dst + 1] = Math.round(gSum / count);
      temp[dst + 2] = Math.round(bSum / count);
      temp[dst + 3] = Math.round(aSum / count);
    }
  }

  // Vertical pass
  for (let y = 0; y < height; y++) {
    const yStart = Math.max(0, y - r);
    const yEnd = Math.min(height - 1, y + r);
    for (let x = 0; x < width; x++) {
      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      let aSum = 0;
      let count = 0;
      for (let ky = yStart; ky <= yEnd; ky++) {
        const idx = (ky * width + x) * 4;
        rSum += temp[idx];
        gSum += temp[idx + 1];
        bSum += temp[idx + 2];
        aSum += temp[idx + 3];
        count++;
      }
      const dst = (y * width + x) * 4;
      out[dst] = Math.round(rSum / count);
      out[dst + 1] = Math.round(gSum / count);
      out[dst + 2] = Math.round(bSum / count);
      out[dst + 3] = Math.round(aSum / count);
    }
  }

  return { width, height, data: out };
}

/**
 * Step 4b: 3x3 Sharpen filter.
 */
export function applySharpen(
  buffer: RawImageBuffer,
  amount: number
): RawImageBuffer {
  if (amount <= 0) return buffer;
  const strength = (amount / 100) * 1.5;
  const { width, height, data } = buffer;
  const out = new Uint8ClampedArray(data);

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = (y * width + x) * 4;
      for (let c = 0; c < 3; c++) {
        const center = data[idx + c];
        const neighbors =
          data[((y - 1) * width + x) * 4 + c] +
          data[((y + 1) * width + x) * 4 + c] +
          data[(y * width + (x - 1)) * 4 + c] +
          data[(y * width + (x + 1)) * 4 + c];
        const lap = center * 4 - neighbors;
        out[idx + c] = clampByte(center + lap * strength);
      }
    }
  }

  return { width, height, data: out };
}

export interface EdgeResult {
  magnitudes: Float32Array;
  angles: Float32Array;
}

/**
 * Step 4c: Sobel or Laplacian edge detection on a luminance array.
 */
export function computeEdgeMap(
  luminance: Float32Array,
  width: number,
  height: number,
  mode: EdgeDetection,
  strength: number
): EdgeResult {
  const magnitudes = new Float32Array(width * height);
  const angles = new Float32Array(width * height);
  if (mode === "none" || width < 3 || height < 3) {
    return { magnitudes, angles };
  }

  const gain = 0.5 + (strength / 100) * 2.0;

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = y * width + x;
      const tl = luminance[(y - 1) * width + (x - 1)];
      const tc = luminance[(y - 1) * width + x];
      const tr = luminance[(y - 1) * width + (x + 1)];
      const ml = luminance[y * width + (x - 1)];
      const mc = luminance[idx];
      const mr = luminance[y * width + (x + 1)];
      const bl = luminance[(y + 1) * width + (x - 1)];
      const bc = luminance[(y + 1) * width + x];
      const br = luminance[(y + 1) * width + (x + 1)];

      const gx = -tl + tr - 2 * ml + 2 * mr - bl + br;
      const gy = -tl - 2 * tc - tr + bl + 2 * bc + br;
      angles[idx] = Math.atan2(gy, gx);

      if (mode === "sobel") {
        magnitudes[idx] = Math.min(255, Math.sqrt(gx * gx + gy * gy) * gain * 0.35);
      } else {
        // Laplacian 8-neighbor kernel
        const lap = Math.abs(8 * mc - (tl + tc + tr + ml + mr + bl + bc + br));
        magnitudes[idx] = Math.min(255, lap * gain * 0.45);
      }
    }
  }

  return { magnitudes, angles };
}

const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

/**
 * Step 5: Dithering on luminance values prior to ramp quantization.
 */
export function applyDithering(
  luminance: Float32Array,
  width: number,
  height: number,
  mode: DitheringMode,
  levels: number
): Float32Array {
  if (mode === "none" || levels < 2) return luminance;
  const out = new Float32Array(luminance);
  const step = 255 / (levels - 1);

  if (mode === "ordered") {
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = y * width + x;
        const threshold = (BAYER_4X4[y % 4][x % 4] / 16 - 0.5) * step;
        out[idx] = clampByte(out[idx] + threshold);
      }
    }
    return out;
  }

  // Floyd-Steinberg error diffusion
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      const oldVal = out[idx];
      const newVal = Math.round(oldVal / step) * step;
      out[idx] = clampByte(newVal);
      const err = oldVal - newVal;

      if (x + 1 < width) out[idx + 1] += (err * 7) / 16;
      if (y + 1 < height) {
        if (x - 1 >= 0) out[(y + 1) * width + (x - 1)] += (err * 3) / 16;
        out[(y + 1) * width + x] += (err * 5) / 16;
        if (x + 1 < width) out[(y + 1) * width + (x + 1)] += (err * 1) / 16;
      }
    }
  }

  return out;
}
