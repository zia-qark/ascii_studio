import { renderGridToPngBlob } from "@/rendering/canvasRenderer";
import { buildColoredRowRuns } from "@/rendering/textRenderer";
import type { AsciiGrid } from "@/types/ascii";

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function exportGridToTxt(grid: AsciiGrid): string {
  return grid.text;
}

export async function exportGridToPng(
  grid: AsciiGrid,
  pixelRatio = 2
): Promise<Blob> {
  return renderGridToPngBlob(grid, pixelRatio);
}

export function exportGridToSvg(grid: AsciiGrid, padding = 16): string {
  const {
    fontFamily,
    fontSize,
    fontWeight,
    lineHeight,
    letterSpacing,
    backgroundColor,
    colorMode,
    foregroundColor,
  } = grid.metadata;

  const charAdvance = Math.max(1, fontSize * 0.6 + letterSpacing);
  const rowAdvance = Math.max(1, fontSize * lineHeight);
  const width = Math.ceil(grid.columns * charAdvance + padding * 2);
  const height = Math.ceil(grid.rows * rowAdvance + padding * 2);

  const lines: string[] = [];
  lines.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`
  );
  lines.push(
    `  <rect width="100%" height="100%" fill="${escapeXml(backgroundColor)}" />`
  );
  lines.push(
    `  <g font-family="${escapeXml(fontFamily)}, monospace" font-size="${fontSize}" font-weight="${fontWeight}" xml:space="preserve">`
  );

  if (colorMode === "monochrome") {
    for (let y = 0; y < grid.rows; y++) {
      const py = (padding + y * rowAdvance + fontSize).toFixed(2);
      lines.push(
        `    <text x="${padding}" y="${py}" fill="${escapeXml(foregroundColor)}">${escapeXml(grid.lines[y])}</text>`
      );
    }
  } else {
    const rowRuns = buildColoredRowRuns(grid);
    for (let y = 0; y < rowRuns.length; y++) {
      const py = (padding + y * rowAdvance + fontSize).toFixed(2);
      const tspans = rowRuns[y]
        .map(
          (run) =>
            `<tspan fill="${escapeXml(run.color)}">${escapeXml(run.text)}</tspan>`
        )
        .join("");
      lines.push(`    <text x="${padding}" y="${py}">${tspans}</text>`);
    }
  }

  lines.push("  </g>");
  lines.push("</svg>");
  return lines.join("\n");
}

export function exportGridToHtml(grid: AsciiGrid, title = "ASCII Studio Artwork"): string {
  const {
    fontFamily,
    fontSize,
    fontWeight,
    lineHeight,
    letterSpacing,
    backgroundColor,
    foregroundColor,
    colorMode,
  } = grid.metadata;

  let bodyContent: string;
  if (colorMode === "monochrome") {
    bodyContent = escapeHtml(grid.text);
  } else {
    const rowRuns = buildColoredRowRuns(grid);
    bodyContent = rowRuns
      .map((runs) =>
        runs
          .map(
            (run) =>
              `<span style="color:${run.color}">${escapeHtml(run.text)}</span>`
          )
          .join("")
      )
      .join("\n");
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px;
      background: ${backgroundColor};
      color: ${foregroundColor};
      display: flex;
      justify-content: center;
      align-items: flex-start;
      min-height: 100vh;
    }
    pre.ascii-art {
      margin: 0;
      font-family: "${fontFamily}", "Courier New", monospace;
      font-size: ${fontSize}px;
      font-weight: ${fontWeight};
      line-height: ${lineHeight};
      letter-spacing: ${letterSpacing}px;
      white-space: pre;
    }
  </style>
</head>
<body>
  <pre class="ascii-art">${bodyContent}</pre>
</body>
</html>`;
}

export async function copyGridToClipboard(grid: AsciiGrid): Promise<void> {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
    await navigator.clipboard.writeText(grid.text);
    return;
  }

  // Fallback for non-HTTPS or restricted contexts
  const textarea = document.createElement("textarea");
  textarea.value = grid.text;
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  const ok = document.execCommand("copy");
  document.body.removeChild(textarea);
  if (!ok) {
    throw new Error("Clipboard copy failed.");
  }
}

export function triggerFileDownload(
  content: Blob | string,
  filename: string,
  mimeType = "text/plain;charset=utf-8"
): void {
  const blob =
    content instanceof Blob ? content : new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
