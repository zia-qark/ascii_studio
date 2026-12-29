import { describe, expect, it } from "vitest";
import { runConversionPipeline } from "@/engine/pipeline";
import {
  exportGridToHtml,
  exportGridToSvg,
  exportGridToTxt,
} from "@/export/exporters";
import { DEFAULT_SETTINGS } from "@/types/settings";

function makeSampleGrid() {
  const data = new Uint8ClampedArray(16 * 16 * 4);
  for (let i = 0; i < 16 * 16; i++) {
    data[i * 4] = (i * 17) % 255;
    data[i * 4 + 1] = (i * 31) % 255;
    data[i * 4 + 2] = 200;
    data[i * 4 + 3] = 255;
  }
  return runConversionPipeline(
    { width: 16, height: 16, data },
    { ...DEFAULT_SETTINGS, columns: 16, colorMode: "rgb" }
  );
}

describe("exporters", () => {
  it("exports raw TXT matching grid lines", () => {
    const grid = makeSampleGrid();
    const txt = exportGridToTxt(grid);
    expect(txt.split("\n").length).toBe(grid.rows);
    expect(txt).toBe(grid.text);
  });

  it("exports valid SVG with background and colored tspans", () => {
    const grid = makeSampleGrid();
    const svg = exportGridToSvg(grid);
    expect(svg).toContain("<svg xmlns=\"http://www.w3.org/2000/svg\"");
    expect(svg).toContain("<rect width=\"100%\" height=\"100%\"");
    expect(svg).toContain("<tspan fill=\"rgb(");
    expect(svg).toContain("</svg>");
  });

  it("exports self-contained HTML with styled pre block", () => {
    const grid = makeSampleGrid();
    const html = exportGridToHtml(grid, "Test Piece");
    expect(html).toContain("<!DOCTYPE html>");
    expect(html).toContain("<title>Test Piece</title>");
    expect(html).toContain("<pre class=\"ascii-art\">");
    expect(html).toContain("<span style=\"color:rgb(");
  });
});
