import type { ColorMode } from "@/types/settings";
import { clampByte } from "./luminance";

export interface RGB {
  r: number;
  g: number;
  b: number;
}

export function hexToRgb(hex: string): RGB {
  const clean = hex.replace("#", "");
  const num = parseInt(clean, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => clampByte(n).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function quantizeChannel(value: number, levels: number): number {
  if (levels < 2) return value;
  const step = 255 / (levels - 1);
  return clampByte(Math.round(value / step) * step);
}

function findNearestPaletteColor(r: number, g: number, b: number, palette: RGB[]): RGB {
  let best = palette[0];
  let bestDist = Infinity;
  for (let i = 0; i < palette.length; i++) {
    const p = palette[i];
    const dr = r - p.r;
    const dg = g - p.g;
    const db = b - p.b;
    const dist = dr * dr + dg * dg + db * db;
    if (dist < bestDist) {
      bestDist = dist;
      best = p;
    }
  }
  return best;
}

export interface ColorResolverContext {
  colorMode: ColorMode;
  foregroundRgb: RGB;
  parsedPalette: RGB[];
  quantizeColors: number;
}

export function createColorResolverContext(
  colorMode: ColorMode,
  foregroundColor: string,
  customPalette: string[],
  quantizeColors: number
): ColorResolverContext {
  return {
    colorMode,
    foregroundRgb: hexToRgb(foregroundColor),
    parsedPalette: customPalette.map(hexToRgb),
    quantizeColors,
  };
}

/**
 * Resolves the final RGB color for an ASCII cell given its source RGB, luminance, and color settings.
 */
export function resolveCellColor(
  r: number,
  g: number,
  b: number,
  luminance: number,
  ctx: ColorResolverContext
): RGB {
  let outR = r;
  let outG = g;
  let outB = b;

  if (ctx.quantizeColors >= 2) {
    const perChannel = Math.max(2, Math.round(Math.cbrt(ctx.quantizeColors)));
    outR = quantizeChannel(outR, perChannel);
    outG = quantizeChannel(outG, perChannel);
    outB = quantizeChannel(outB, perChannel);
  }

  switch (ctx.colorMode) {
    case "rgb":
      return { r: outR, g: outG, b: outB };
    case "grayscale": {
      const lum = clampByte(luminance);
      return { r: lum, g: lum, b: lum };
    }
    case "monochrome":
      return ctx.foregroundRgb;
    case "sepia": {
      const lum = luminance / 255;
      return {
        r: clampByte(lum * 235 + 20),
        g: clampByte(lum * 190 + 14),
        b: clampByte(lum * 135 + 6),
      };
    }
    case "terminal-green": {
      const lum = Math.max(0.18, luminance / 255);
      return {
        r: clampByte(24 * lum),
        g: clampByte(255 * lum),
        b: clampByte(95 * lum),
      };
    }
    case "amber-terminal": {
      const lum = Math.max(0.18, luminance / 255);
      return {
        r: clampByte(255 * lum),
        g: clampByte(176 * lum),
        b: clampByte(24 * lum),
      };
    }
    case "blue-terminal": {
      const lum = Math.max(0.18, luminance / 255);
      return {
        r: clampByte(70 * lum),
        g: clampByte(195 * lum),
        b: clampByte(255 * lum),
      };
    }
    case "custom-palette": {
      if (ctx.parsedPalette.length === 0) return { r: outR, g: outG, b: outB };
      return findNearestPaletteColor(outR, outG, outB, ctx.parsedPalette);
    }
  }
}
