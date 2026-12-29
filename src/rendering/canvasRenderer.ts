import type { AsciiGrid } from "@/types/ascii";

export interface CanvasRenderOptions {
  pixelRatio?: number;
  padding?: number;
}

export interface CanvasMetrics {
  charWidth: number;
  rowHeight: number;
  width: number;
  height: number;
  padding: number;
}

export function measureGridCanvasMetrics(
  grid: AsciiGrid,
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  padding = 16
): CanvasMetrics {
  const { fontFamily, fontSize, fontWeight, lineHeight, letterSpacing } =
    grid.metadata;
  ctx.font = `${fontWeight} ${fontSize}px "${fontFamily}", monospace`;
  const measured = ctx.measureText("M");
  const charWidth = Math.max(1, measured.width + letterSpacing);
  const rowHeight = Math.max(1, fontSize * lineHeight);
  const width = Math.ceil(grid.columns * charWidth + padding * 2);
  const height = Math.ceil(grid.rows * rowHeight + padding * 2);
  return { charWidth, rowHeight, width, height, padding };
}

export function renderGridToCanvas(
  grid: AsciiGrid,
  canvas: HTMLCanvasElement | OffscreenCanvas,
  options: CanvasRenderOptions = {}
): CanvasMetrics {
  const pixelRatio = Math.max(1, Math.min(3, options.pixelRatio ?? 2));
  const padding = options.padding ?? 16;

  const ctx = canvas.getContext("2d") as
    | CanvasRenderingContext2D
    | OffscreenCanvasRenderingContext2D
    | null;
  if (!ctx) {
    throw new Error("Could not acquire 2D rendering context.");
  }

  const metrics = measureGridCanvasMetrics(grid, ctx, padding);

  canvas.width = Math.max(1, Math.round(metrics.width * pixelRatio));
  canvas.height = Math.max(1, Math.round(metrics.height * pixelRatio));

  if ("style" in canvas && canvas.style) {
    canvas.style.width = `${metrics.width}px`;
    canvas.style.height = `${metrics.height}px`;
  }

  ctx.save();
  ctx.scale(pixelRatio, pixelRatio);

  // Fill background
  ctx.fillStyle = grid.metadata.backgroundColor;
  ctx.fillRect(0, 0, metrics.width, metrics.height);

  // Configure typography
  const { fontFamily, fontSize, fontWeight, colorMode, foregroundColor } =
    grid.metadata;
  ctx.font = `${fontWeight} ${fontSize}px "${fontFamily}", monospace`;
  ctx.textBaseline = "top";
  ctx.textAlign = "left";

  const isUniformColor = colorMode === "monochrome";
  if (isUniformColor) {
    ctx.fillStyle = foregroundColor;
  }

  let lastColor = "";

  for (let y = 0; y < grid.rows; y++) {
    const py = padding + y * metrics.rowHeight;
    for (let x = 0; x < grid.columns; x++) {
      const cell = grid.cells[y * grid.columns + x];
      if (cell.char === " ") continue;

      if (!isUniformColor) {
        const color = `rgb(${cell.r},${cell.g},${cell.b})`;
        if (color !== lastColor) {
          ctx.fillStyle = color;
          lastColor = color;
        }
      }

      const px = padding + x * metrics.charWidth;
      ctx.fillText(cell.char, px, py);
    }
  }

  ctx.restore();
  return metrics;
}

export async function renderGridToPngBlob(
  grid: AsciiGrid,
  pixelRatio = 2
): Promise<Blob> {
  if (typeof OffscreenCanvas !== "undefined") {
    const offscreen = new OffscreenCanvas(1, 1);
    renderGridToCanvas(grid, offscreen, { pixelRatio });
    return offscreen.convertToBlob({ type: "image/png" });
  }

  const canvas = document.createElement("canvas");
  renderGridToCanvas(grid, canvas, { pixelRatio });
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Failed to encode PNG blob from canvas."));
    }, "image/png");
  });
}
