import type { ColorMode, FontFamily } from "./settings";

export interface AsciiCell {
  char: string;
  r: number;
  g: number;
  b: number;
  luminance: number;
}

export interface RenderMetadata {
  columns: number;
  rows: number;
  sourceWidth: number;
  sourceHeight: number;
  durationMs: number;
  colorMode: ColorMode;
  backgroundColor: string;
  foregroundColor: string;
  fontFamily: FontFamily;
  fontSize: number;
  fontWeight: "400" | "500" | "700";
  lineHeight: number;
  letterSpacing: number;
}

export interface AsciiGrid {
  columns: number;
  rows: number;
  /** Row-major flat array of cells of length columns * rows */
  cells: AsciiCell[];
  /** Pre-joined lines for fast TXT / text rendering */
  lines: string[];
  /** Full plain-text representation */
  text: string;
  metadata: RenderMetadata;
}

export interface ConversionProgress {
  requestId: number;
  stage: "processing" | "mapping" | "complete";
  percent: number;
}
