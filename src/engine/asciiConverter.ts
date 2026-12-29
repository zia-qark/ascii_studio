import type { AsciiCell, AsciiGrid } from "@/types/ascii";
import type { EditorSettings } from "@/types/settings";
import { createColorResolverContext, resolveCellColor } from "./colorProcessing";
import {
  applyDithering,
  computeEdgeMap,
  type RawImageBuffer,
} from "./imageProcessing";
import { clampByte, computeLuminance } from "./luminance";
import { mapLuminanceToChar, resolveRamp } from "./ramps";

export const MAX_OUTPUT_COLUMNS = 320;
export const MAX_OUTPUT_ROWS = 480;

export function computeOutputDimensions(
  sourceWidth: number,
  sourceHeight: number,
  requestedColumns: number,
  aspectRatio: number
): { columns: number; rows: number } {
  const safeW = Math.max(1, sourceWidth);
  const safeH = Math.max(1, sourceHeight);
  const columns = Math.max(16, Math.min(MAX_OUTPUT_COLUMNS, Math.round(requestedColumns)));
  const rawRows = Math.round(columns * (safeH / safeW) * aspectRatio);
  const rows = Math.max(1, Math.min(MAX_OUTPUT_ROWS, rawRows));
  return { columns, rows };
}

function angleToDirectionalChar(angleRad: number): string {
  // Normalize angle to [0, PI)
  let deg = (angleRad * 180) / Math.PI;
  if (deg < 0) deg += 180;
  // Edge tangent is perpendicular to gradient vector
  const tangent = (deg + 90) % 180;
  if (tangent < 22.5 || tangent >= 157.5) return "-";
  if (tangent < 67.5) return "/";
  if (tangent < 112.5) return "|";
  return "\\";
}

export function convertBufferToAscii(
  resizedBuffer: RawImageBuffer,
  settings: EditorSettings,
  sourceWidth: number,
  sourceHeight: number,
  startTimeMs = performance.now()
): AsciiGrid {
  const { width: columns, height: rows, data } = resizedBuffer;
  const pixelCount = columns * rows;

  const ramp = resolveRamp({
    rampId: settings.rampId,
    customRamp: settings.customRamp,
    reverseRamp: settings.reverseRamp,
    deduplicateRamp: settings.deduplicateRamp,
    preserveWhitespace: settings.preserveWhitespace,
    autoCalibrateDensity: settings.autoCalibrateDensity,
    fontFamily: settings.fontFamily,
  });

  // 1. Compute base luminance buffer
  const baseLuminance = new Float32Array(pixelCount);
  for (let i = 0; i < pixelCount; i++) {
    const p = i * 4;
    baseLuminance[i] = computeLuminance(
      data[p],
      data[p + 1],
      data[p + 2],
      settings.luminanceModel
    );
  }

  // 2. Edge detection / gradient mapping
  const needsEdges =
    settings.edgeDetection !== "none" || settings.gradientMapping;
  const edgeMap = needsEdges
    ? computeEdgeMap(
        baseLuminance,
        columns,
        rows,
        settings.edgeDetection === "none" ? "sobel" : settings.edgeDetection,
        settings.edgeStrength
      )
    : null;

  const mappingLuminance =
    settings.edgeDetection !== "none" && edgeMap
      ? edgeMap.magnitudes
      : baseLuminance;

  // 3. Dithering
  const ditheredLuminance = applyDithering(
    mappingLuminance,
    columns,
    rows,
    settings.dithering,
    ramp.length
  );

  // 4. Color context
  const colorCtx = createColorResolverContext(
    settings.colorMode,
    settings.foregroundColor,
    settings.customPalette,
    settings.quantizeColors
  );

  // 5. Generate grid
  const cells: AsciiCell[] = new Array(pixelCount);
  const lines: string[] = new Array(rows);

  for (let y = 0; y < rows; y++) {
    let rowStr = "";
    for (let x = 0; x < columns; x++) {
      const idx = y * columns + x;
      const p = idx * 4;
      const lum = clampByte(ditheredLuminance[idx]);

      let char: string;
      if (
        settings.gradientMapping &&
        edgeMap &&
        edgeMap.magnitudes[idx] > 42
      ) {
        char = angleToDirectionalChar(edgeMap.angles[idx]);
      } else {
        char = mapLuminanceToChar(lum, ramp);
      }

      const rgb = resolveCellColor(
        data[p],
        data[p + 1],
        data[p + 2],
        baseLuminance[idx],
        colorCtx
      );

      cells[idx] = {
        char,
        r: rgb.r,
        g: rgb.g,
        b: rgb.b,
        luminance: lum,
      };
      rowStr += char;
    }
    lines[y] = rowStr;
  }

  const durationMs = Math.max(0, performance.now() - startTimeMs);

  return {
    columns,
    rows,
    cells,
    lines,
    text: lines.join("\n"),
    metadata: {
      columns,
      rows,
      sourceWidth,
      sourceHeight,
      durationMs,
      colorMode: settings.colorMode,
      backgroundColor: settings.backgroundColor,
      foregroundColor: settings.foregroundColor,
      fontFamily: settings.fontFamily,
      fontSize: settings.fontSize,
      fontWeight: settings.fontWeight,
      lineHeight: settings.lineHeight,
      letterSpacing: settings.letterSpacing,
    },
  };
}
