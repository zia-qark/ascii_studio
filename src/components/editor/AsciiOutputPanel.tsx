import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, Copy, Loader2 } from "lucide-react";
import { copyGridToClipboard } from "@/export/exporters";
import { renderGridToCanvas } from "@/rendering/canvasRenderer";
import { buildColoredRowRuns } from "@/rendering/textRenderer";
import type { AsciiGrid, ConversionProgress } from "@/types/ascii";

interface AsciiOutputPanelProps {
  grid: AsciiGrid | null;
  rendererMode: "canvas" | "text";
  pixelRatio: number;
  zoom: number;
  isConverting: boolean;
  progress: ConversionProgress | null;
  onNotice: (type: "info" | "success" | "error", msg: string) => void;
}

export const AsciiOutputPanel: React.FC<AsciiOutputPanelProps> = ({
  grid,
  rendererMode,
  pixelRatio,
  zoom,
  isConverting,
  progress,
  onNotice,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [copied, setCopied] = useState(false);

  // Render to Canvas when in canvas mode
  useEffect(() => {
    if (rendererMode !== "canvas" || !grid || !canvasRef.current) return;
    try {
      renderGridToCanvas(grid, canvasRef.current, { pixelRatio, padding: 16 });
    } catch (err) {
      onNotice(
        "error",
        err instanceof Error ? err.message : "Canvas rendering failed."
      );
    }
  }, [grid, rendererMode, pixelRatio, onNotice]);

  // Precompute colored spans only when in text mode
  const rowRuns = useMemo(() => {
    if (rendererMode !== "text" || !grid) return null;
    if (grid.metadata.colorMode === "monochrome") return null;
    return buildColoredRowRuns(grid);
  }, [grid, rendererMode]);

  const handleCopy = async () => {
    if (!grid) return;
    try {
      await copyGridToClipboard(grid);
      setCopied(true);
      onNotice("success", "Copied ASCII artwork to clipboard.");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotice("error", "Clipboard copy failed.");
    }
  };

  return (
    <section
      aria-label="ASCII output panel"
      className="relative flex flex-col rounded-lg border border-[#232730] bg-[#0d0e10] overflow-hidden min-h-[260px]"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#20242c] bg-[#15171b] px-3 py-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-[#d1d5db]">ASCII Output</span>
          {grid && (
            <span className="font-mono text-[11px] text-[#6b7280]">
              {grid.columns}×{grid.rows} · {grid.metadata.durationMs.toFixed(1)} ms
            </span>
          )}
          {isConverting && (
            <span className="inline-flex items-center gap-1 text-[11px] text-amber-400">
              <Loader2 className="h-3 w-3 animate-spin" />
              {progress ? `${progress.percent}%` : "Processing…"}
            </span>
          )}
        </div>

        {grid && (
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] text-[#c5cad3] hover:bg-[#232730] hover:text-white transition-colors"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-emerald-400" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" />
                <span>Copy Text</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Viewport */}
      <div
        className="flex-1 overflow-auto p-4 flex items-start justify-center"
        style={{ backgroundColor: grid?.metadata.backgroundColor ?? "#0d0e10" }}
      >
        {!grid ? (
          <div className="m-auto text-center text-xs text-[#6b7280]">
            Upload an image to generate ASCII artwork.
          </div>
        ) : rendererMode === "canvas" ? (
          <div
            style={{
              transform: `scale(${zoom})`,
              transformOrigin: "top center",
            }}
            className="transition-transform duration-100"
          >
            <canvas
              ref={canvasRef}
              aria-label="Rendered ASCII artwork canvas"
              className="block rounded"
            />
          </div>
        ) : (
          <pre
            aria-label="Selectable ASCII artwork text"
            style={{
              transform: `scale(${zoom})`,
              transformOrigin: "top center",
              fontFamily: `"${grid.metadata.fontFamily}", monospace`,
              fontSize: `${grid.metadata.fontSize}px`,
              fontWeight: grid.metadata.fontWeight,
              lineHeight: grid.metadata.lineHeight,
              letterSpacing: `${grid.metadata.letterSpacing}px`,
              color: grid.metadata.foregroundColor,
              backgroundColor: grid.metadata.backgroundColor,
            }}
            className="m-0 p-4 select-text whitespace-pre rounded transition-transform duration-100"
          >
            {rowRuns
              ? rowRuns.map((runs, y) => (
                  <React.Fragment key={y}>
                    {runs.map((run, i) => (
                      <span key={i} style={{ color: run.color }}>
                        {run.text}
                      </span>
                    ))}
                    {y < rowRuns.length - 1 ? "\n" : null}
                  </React.Fragment>
                ))
              : grid.text}
          </pre>
        )}
      </div>
    </section>
  );
};
