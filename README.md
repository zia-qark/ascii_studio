# ASCII Studio

A browser-based image-to-ASCII conversion and editing studio built with **React 19**, **TypeScript**, **Vite**, and **Tailwind CSS**. All image decoding, preprocessing, conversion, rendering, persistence, and exports run locally in your browser.

---

## Features

- **Image Ingestion**: File picker, drag-and-drop, and clipboard paste (`Ctrl/Cmd+V`) supporting `JPG`, `JPEG`, `PNG`, `WEBP`, and first-frame `GIF` import, with automatic downscaling for oversized images.
- **Non-Destructive Processing Pipeline**:
  - **Transforms**: Crop region, 90°/180°/270° rotation, horizontal & vertical flip.
  - **Adjustments**: Brightness, contrast, gamma, saturation, grayscale, invert, threshold, posterize, box blur, and 3×3 sharpen.
  - **Artistic Effects**: Sobel & Laplacian edge detection, Floyd-Steinberg & 4×4 Bayer ordered dithering, and directional gradient glyphs (`/ \ | -`).
- **ASCII Engine**:
  - Luminance models: BT.709 (`0.2126R + 0.7152G + 0.0722B`), BT.601, Average, and Max.
  - Character ramps: `Classic`, `Detailed`, `Minimal`, `Block`, `Binary`, `Numeric`, `Alphabet`, and validated `Custom` ramps with reverse mapping, deduplication, whitespace control, and Canvas-based glyph density calibration.
  - Adjustable resolution (`16`–`320` columns) and character aspect-ratio correction.
- **Color & Typography**: Original RGB, Grayscale, Monochrome, Sepia, Terminal Green, Amber Terminal, Blue Terminal, Custom Palette, and color quantization, with configurable monospace font family, size, weight, line height, and letter spacing.
- **Dual Renderers**: High-resolution 2D Canvas renderer (`1x`/`2x`/`3x` pixel ratio) and selectable DOM text renderer.
- **15 Built-in Presets + Custom Presets**: Create, rename, and delete your own presets.
- **Exports**: Download `TXT`, `PNG`, `SVG`, and self-contained `HTML` files, or copy raw ASCII text to the clipboard.
- **Persistence & History**: Local project management in **IndexedDB** (save, open, rename, duplicate, delete, JSON import/export), lightweight preferences in **LocalStorage**, and 50-step undo/redo with continuous slider grouping.
- **Web Worker Offloading**: Background conversion with debouncing and stale-request cancellation.

---

## Tech Stack

- **UI**: React 19, TypeScript, Tailwind CSS v4, Lucide Icons, Framer Motion
- **Validation**: Zod
- **Processing**: Canvas API, `ImageData` / `TypedArray`, Web Workers, `OffscreenCanvas`
- **Storage**: IndexedDB & LocalStorage
- **Testing**: Vitest (`jsdom`, `fake-indexeddb`) & Playwright

---

## Getting Started

### Prerequisites

- Node.js 20+
- pnpm 9+

### Install & Run

```powershell
pnpm install
pnpm dev
```

Open the local URL printed in the terminal (by default `http://localhost:5173/`).

### Available Scripts

| Command | Description |
|---|---|
| `pnpm dev` | Start the Vite development server |
| `pnpm build` | Type-check and build the production bundle (`dist/`) |
| `pnpm preview` | Preview the production build locally |
| `pnpm typecheck` | Run TypeScript type-checking (`tsc -b --noEmit`) |
| `pnpm test` | Run Vitest unit tests |
| `pnpm test:e2e` | Run Playwright browser end-to-end tests |

---

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl/Cmd + O` | Open image |
| `Ctrl/Cmd + V` | Paste image from clipboard |
| `Ctrl/Cmd + S` | Save project |
| `Ctrl/Cmd + E` | Open export dialog |
| `Ctrl/Cmd + Z` | Undo |
| `Ctrl/Cmd + Shift + Z` | Redo |
| `Escape` | Close modal or exit fullscreen |

---

## Project Structure

```text
src/
├── engine/          # Pure TS image processing, luminance, ramps, ASCII converter, Web Worker
├── ingestion/       # File validation, decoding, and image lifecycle
├── rendering/       # Canvas 2D and selectable DOM text renderers
├── export/          # TXT, PNG, SVG, HTML, and clipboard exporters
├── presets/         # 15 built-in presets + custom preset helpers
├── persistence/     # IndexedDB project storage & LocalStorage preferences
├── state/           # Undo/redo history and editor store hook
├── types/           # Zod schemas and TypeScript interfaces
└── components/      # Studio UI layout, panels, controls, and modals
tests/
├── unit/            # Vitest unit tests
└── e2e/             # Playwright end-to-end browser tests
```
