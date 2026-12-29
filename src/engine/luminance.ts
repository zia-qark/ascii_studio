import type { LuminanceModel } from "@/types/settings";

export function clampByte(value: number): number {
  if (value <= 0) return 0;
  if (value >= 255) return 255;
  return Math.round(value);
}

/**
 * Computes normalized luminance in [0, 255] from RGB channels.
 * Default BT.709: Y = 0.2126R + 0.7152G + 0.0722B
 */
export function computeLuminance(
  r: number,
  g: number,
  b: number,
  model: LuminanceModel = "bt709"
): number {
  switch (model) {
    case "bt709":
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    case "bt601":
      return 0.299 * r + 0.587 * g + 0.114 * b;
    case "average":
      return (r + g + b) / 3;
    case "max":
      return Math.max(r, g, b);
  }
}
