import type { RampId } from "@/types/settings";

/**
 * Built-in character ramps.
 * Canonical strings are stored in their standard display order;
 * `sparseToDense` indicates whether index 0 is the lightest/sparsest glyph
 * (suited for dark backgrounds where luminance 0 -> space, 255 -> dense).
 */
export const BUILTIN_RAMPS: Record<
  Exclude<RampId, "custom">,
  { label: string; chars: string; sparseToDense: boolean }
> = {
  classic: {
    label: "Classic",
    chars: "@%#*+=-:. ",
    sparseToDense: false,
  },
  detailed: {
    label: "Detailed",
    chars: "$@B%8&WM#*oahkbdpqwmZO0QLCJUYXzcvunxrjft/\\|()1{}[]?-_+~<>i!lI;:,\"^`'. ",
    sparseToDense: false,
  },
  minimal: {
    label: "Minimal",
    chars: " .:-=+*#%@",
    sparseToDense: true,
  },
  block: {
    label: "Block",
    chars: " ░▒▓█",
    sparseToDense: true,
  },
  binary: {
    label: "Binary",
    chars: "01",
    sparseToDense: true,
  },
  numeric: {
    label: "Numeric",
    chars: "0123456789",
    sparseToDense: true,
  },
  alphabet: {
    label: "Alphabet",
    chars: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
    sparseToDense: true,
  },
};

export interface RampOptions {
  rampId: RampId;
  customRamp: string;
  reverseRamp: boolean;
  deduplicateRamp: boolean;
  preserveWhitespace: boolean;
  autoCalibrateDensity: boolean;
  fontFamily?: string;
}

const densityCache = new Map<string, number>();

/**
 * Fallback deterministic ink density table for environments without 2D Canvas (e.g. Node unit tests).
 */
function fallbackGlyphDensity(ch: string): number {
  if (ch === " " || ch === "\t") return 0;
  const known =
    " .'`^\",:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$░▒▓█";
  const idx = known.indexOf(ch);
  if (idx !== -1) {
    return idx / (known.length - 1);
  }
  // Deterministic heuristic based on code point for other characters
  return 0.35 + ((ch.charCodeAt(0) % 32) / 64);
}

/**
 * Measures visual ink coverage [0..1] of a single character by rendering it to a small canvas.
 */
export function measureGlyphDensity(
  ch: string,
  fontFamily = "JetBrains Mono"
): number {
  if (ch === " ") return 0;
  const cacheKey = `${fontFamily}::${ch}`;
  const cached = densityCache.get(cacheKey);
  if (cached !== undefined) return cached;

  let density: number | null = null;

  try {
    let canvas: HTMLCanvasElement | OffscreenCanvas | null = null;
    if (typeof OffscreenCanvas !== "undefined") {
      canvas = new OffscreenCanvas(32, 32);
    } else if (typeof document !== "undefined") {
      const el = document.createElement("canvas");
      el.width = 32;
      el.height = 32;
      canvas = el;
    }

    if (canvas) {
      const ctx = canvas.getContext("2d") as
        | CanvasRenderingContext2D
        | OffscreenCanvasRenderingContext2D
        | null;
      if (ctx) {
        ctx.clearRect(0, 0, 32, 32);
        ctx.fillStyle = "#ffffff";
        ctx.font = `24px "${fontFamily}", monospace`;
        ctx.textBaseline = "middle";
        ctx.textAlign = "center";
        ctx.fillText(ch, 16, 16);
        const data = ctx.getImageData(0, 0, 32, 32).data;
        let sum = 0;
        for (let i = 3; i < data.length; i += 4) {
          sum += data[i];
        }
        density = sum / (32 * 32 * 255);
      }
    }
  } catch {
    density = null;
  }

  const finalDensity = density ?? fallbackGlyphDensity(ch);
  densityCache.set(cacheKey, finalDensity);
  return finalDensity;
}

/**
 * Validates and resolves the active character ramp into an ordered array of glyphs
 * from luminance=0 (index 0) to luminance=255 (last index).
 */
export function resolveRamp(options: RampOptions): string[] {
  let raw =
    options.rampId === "custom"
      ? options.customRamp
      : BUILTIN_RAMPS[options.rampId].chars;

  let sparseToDense =
    options.rampId === "custom"
      ? false
      : BUILTIN_RAMPS[options.rampId].sparseToDense;

  // Handle empty custom ramp safely
  if (!raw || raw.length === 0) {
    raw = " .:+*#%@";
    sparseToDense = true;
  }

  // Spread using Array.from to handle Unicode block characters cleanly
  let chars = Array.from(raw);

  if (!options.preserveWhitespace) {
    chars = chars.filter((c) => !/\s/.test(c));
  }

  if (options.deduplicateRamp) {
    const seen = new Set<string>();
    chars = chars.filter((c) => {
      if (seen.has(c)) return false;
      seen.add(c);
      return true;
    });
  }

  if (chars.length === 0) {
    chars = [" ", "@"];
    sparseToDense = true;
  }

  if (options.autoCalibrateDensity) {
    chars = [...chars].sort(
      (a, b) =>
        measureGlyphDensity(a, options.fontFamily) -
        measureGlyphDensity(b, options.fontFamily)
    );
    sparseToDense = true;
  }

  // Normalize to sparse-to-dense (index 0 = lum 0, last = lum 255)
  let ordered = sparseToDense ? chars : [...chars].reverse();

  if (options.reverseRamp) {
    ordered = [...ordered].reverse();
  }

  return ordered;
}

/**
 * Maps a luminance value [0, 255] to a character in the ordered ramp.
 */
export function mapLuminanceToChar(luminance: number, ramp: string[]): string {
  if (ramp.length === 0) return " ";
  if (ramp.length === 1) return ramp[0];
  const clamped = luminance <= 0 ? 0 : luminance >= 255 ? 255 : luminance;
  const idx = Math.round((clamped / 255) * (ramp.length - 1));
  return ramp[idx];
}
