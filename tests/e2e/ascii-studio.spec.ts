import fs from "fs";
import path from "path";
import zlib from "zlib";
import { expect, test } from "@playwright/test";

function createTestPngBuffer(width: number, height: number): Buffer {
  // Build raw RGBA scanlines with filter byte 0 per row
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (width * 4 + 1);
    raw[rowStart] = 0; // filter type None
    for (let x = 0; x < width; x++) {
      const p = rowStart + 1 + x * 4;
      // Draw a high-contrast circle / face-like gradient
      const dx = x - width / 2;
      const dy = y - height / 2;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const inside = dist < width * 0.35;
      raw[p] = inside ? Math.round((x / width) * 255) : 20;
      raw[p + 1] = inside ? Math.round((y / height) * 255) : 25;
      raw[p + 2] = inside ? 210 : 35;
      raw[p + 3] = 255;
    }
  }

  function crc32(buf: Buffer): number {
    let crc = 0xffffffff;
    for (let i = 0; i < buf.length; i++) {
      crc ^= buf[i];
      for (let j = 0; j < 8; j++) {
        crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
      }
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  function chunk(type: string, data: Buffer): Buffer {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const typeBuf = Buffer.from(type, "ascii");
    const crcBuf = Buffer.alloc(4);
    crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
    return Buffer.concat([len, typeBuf, data, crcBuf]);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const idat = zlib.deflateSync(raw);
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  return Buffer.concat([
    signature,
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const FIXTURE_DIR = path.resolve(process.cwd(), "tests/e2e/fixtures");
const PNG_PATH = path.join(FIXTURE_DIR, "sample-portrait.png");
const BAD_FILE_PATH = path.join(FIXTURE_DIR, "invalid.txt");

test.beforeAll(() => {
  fs.mkdirSync(FIXTURE_DIR, { recursive: true });
  fs.writeFileSync(PNG_PATH, createTestPngBuffer(96, 96));
  fs.writeFileSync(BAD_FILE_PATH, "not an image");
});

test.describe("ASCII Studio E2E", () => {
  test("full workflow: upload, edit, presets, undo/redo, persist, and export", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(page.getByLabel("Project name")).toBeVisible();

    // 1. Upload real PNG image
    const fileInput = page.locator('input[type="file"][accept*="image/png"]').first();
    await fileInput.setInputFiles(PNG_PATH);

    // Wait for ASCII output canvas to appear with grid metadata
    await expect(page.getByLabel("Rendered ASCII artwork canvas")).toBeVisible({
      timeout: 10000,
    });
    await expect(page.getByText(/100×\d+ ·/)).toBeVisible();

    // 2. Switch to Text renderer and verify real ASCII characters are rendered
    await page.getByRole("button", { name: "text", exact: true }).click();
    const pre = page.getByLabel("Selectable ASCII artwork text");
    await expect(pre).toBeVisible();
    const initialText = await pre.textContent();
    expect(initialText?.trim().length).toBeGreaterThan(20);

    // 3. Adjust resolution (Columns) and verify grid updates
    const colsSlider = page.getByLabel("Columns (Width)");
    await colsSlider.fill("60");
    await colsSlider.dispatchEvent("change");
    await expect(page.getByText(/60×\d+ ·/)).toBeVisible();

    // 4. Undo & Redo
    await page.getByLabel("Undo").click();
    await expect(page.getByText(/100×\d+ ·/)).toBeVisible();
    await page.getByLabel("Redo").click();
    await expect(page.getByText(/60×\d+ ·/)).toBeVisible();

    // 5. Apply a preset (Matrix Terminal)
    await page.getByRole("tab", { name: "Presets" }).click();
    await page.getByRole("button", { name: /Matrix Terminal/i }).click();
    await expect(page.getByText(/110×\d+ ·/)).toBeVisible();

    // 6. Save project to IndexedDB, reload, and reopen
    await page.getByLabel("Project name").fill("E2E Portrait");
    await page.getByLabel("Save project").click();
    await expect(page.getByText('Saved "E2E Portrait"')).toBeVisible();

    await page.reload();
    await page.getByLabel("Recent Projects").click();
    await expect(page.getByText("E2E Portrait")).toBeVisible();
    await page.getByRole("button", { name: "Open" }).first().click();
    await expect(page.getByLabel("Selectable ASCII artwork text")).toBeVisible();
    await page.getByRole("button", { name: "canvas", exact: true }).click();
    await expect(page.getByLabel("Rendered ASCII artwork canvas")).toBeVisible();

    // 7. Export TXT, PNG, SVG, HTML
    await page.getByRole("button", { name: "Export", exact: true }).click();

    const [txtDownload] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: /TXT File/i }).click(),
    ]);
    expect(txtDownload.suggestedFilename()).toBe("e2e-portrait.txt");

    const [pngDownload] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: /PNG Image/i }).click(),
    ]);
    expect(pngDownload.suggestedFilename()).toBe("e2e-portrait.png");

    const [svgDownload] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: /SVG Vector/i }).click(),
    ]);
    expect(svgDownload.suggestedFilename()).toBe("e2e-portrait.svg");

    const [htmlDownload] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: /HTML Document/i }).click(),
    ]);
    expect(htmlDownload.suggestedFilename()).toBe("e2e-portrait.html");
  });

  test("handles invalid file upload gracefully", async ({ page }) => {
    await page.goto("/");
    const fileInput = page.locator('input[type="file"][accept*="image/png"]').first();
    await fileInput.setInputFiles(BAD_FILE_PATH);
    await expect(page.getByText(/Unsupported file format/i)).toBeVisible();
  });
});
