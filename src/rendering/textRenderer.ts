import type { AsciiGrid } from "@/types/ascii";

export interface ColoredSpanRun {
  text: string;
  color: string;
}

/**
 * Groups consecutive cells with identical RGB colors on each row into spans
 * so selectable DOM text rendering stays fast and lightweight.
 */
export function buildColoredRowRuns(grid: AsciiGrid): ColoredSpanRun[][] {
  const rows: ColoredSpanRun[][] = new Array(grid.rows);

  for (let y = 0; y < grid.rows; y++) {
    const runs: ColoredSpanRun[] = [];
    let currentColor = "";
    let currentText = "";

    for (let x = 0; x < grid.columns; x++) {
      const cell = grid.cells[y * grid.columns + x];
      const color = `rgb(${cell.r},${cell.g},${cell.b})`;
      if (color === currentColor) {
        currentText += cell.char;
      } else {
        if (currentText.length > 0) {
          runs.push({ text: currentText, color: currentColor });
        }
        currentColor = color;
        currentText = cell.char;
      }
    }

    if (currentText.length > 0) {
      runs.push({ text: currentText, color: currentColor });
    }

    rows[y] = runs;
  }

  return rows;
}
