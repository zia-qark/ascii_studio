import React from "react";
import {
  Download,
  Maximize2,
  Minimize2,
  Redo2,
  RotateCcw,
  Save,
  Scan,
  Undo2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { cn } from "@/utils/cn";

interface TopToolbarProps {
  projectName: string;
  onProjectNameChange: (name: string) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onReset: () => void;
  onSave: () => void;
  viewMode: "split" | "ascii" | "original";
  onViewModeChange: (mode: "split" | "ascii" | "original") => void;
  rendererMode: "canvas" | "text";
  onRendererModeChange: (mode: "canvas" | "text") => void;
  zoom: number;
  onZoomChange: (zoom: number) => void;
  onFitToScreen: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onOpenExport: () => void;
  hasOutput: boolean;
}

export const TopToolbar: React.FC<TopToolbarProps> = ({
  projectName,
  onProjectNameChange,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onReset,
  onSave,
  viewMode,
  onViewModeChange,
  rendererMode,
  onRendererModeChange,
  zoom,
  onZoomChange,
  onFitToScreen,
  isFullscreen,
  onToggleFullscreen,
  onOpenExport,
  hasOutput,
}) => {
  return (
    <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[#232730] bg-[#15171b] px-3 py-2 shrink-0">
      {/* Left: Brand & Project Name */}
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="text-xs font-semibold tracking-wider uppercase text-amber-400 hidden sm:inline">
          ASCII Studio
        </span>
        <span className="text-[#373d48] hidden sm:inline">/</span>
        <input
          type="text"
          aria-label="Project name"
          value={projectName}
          onChange={(e) => onProjectNameChange(e.target.value)}
          className="w-36 sm:w-48 rounded-md border border-transparent bg-transparent px-2 py-1 text-xs font-medium text-[#eceef2] hover:border-[#2c313b] focus:border-amber-500 focus:bg-[#0e0f11] focus:outline-none truncate"
        />
        <button
          type="button"
          onClick={onSave}
          title="Save Project (Ctrl/Cmd+S)"
          aria-label="Save project"
          className="inline-flex items-center gap-1.5 rounded-md border border-[#2c313b] bg-[#1c1f24] px-2.5 py-1 text-xs font-medium text-[#d1d5db] hover:bg-[#252932] hover:text-white transition-colors"
        >
          <Save className="h-3.5 w-3.5" />
          <span className="hidden lg:inline">Save</span>
        </button>
      </div>

      {/* Center: History + View + Renderer */}
      <div className="flex flex-wrap items-center gap-1.5">
        <div className="flex items-center rounded-md border border-[#272b33] bg-[#101215] p-0.5">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo (Ctrl/Cmd+Z)"
            aria-label="Undo"
            className="rounded p-1.5 text-[#c5cad3] hover:bg-[#1f232b] disabled:opacity-30 disabled:pointer-events-none"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            title="Redo (Ctrl/Cmd+Shift+Z)"
            aria-label="Redo"
            className="rounded p-1.5 text-[#c5cad3] hover:bg-[#1f232b] disabled:opacity-30 disabled:pointer-events-none"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onReset}
            title="Reset settings"
            aria-label="Reset settings"
            className="rounded p-1.5 text-[#c5cad3] hover:bg-[#1f232b]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* View Mode */}
        <div
          role="group"
          aria-label="Preview layout"
          className="flex items-center rounded-md border border-[#272b33] bg-[#101215] p-0.5 text-[11px]"
        >
          {(["split", "ascii", "original"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => onViewModeChange(mode)}
              className={cn(
                "rounded px-2 py-1 font-medium capitalize transition-colors",
                viewMode === mode
                  ? "bg-[#232730] text-amber-400"
                  : "text-[#8b929e] hover:text-[#eceef2]"
              )}
            >
              {mode}
            </button>
          ))}
        </div>

        {/* Renderer Toggle */}
        <div
          role="group"
          aria-label="ASCII renderer mode"
          className="flex items-center rounded-md border border-[#272b33] bg-[#101215] p-0.5 text-[11px]"
        >
          {(["canvas", "text"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => onRendererModeChange(mode)}
              className={cn(
                "rounded px-2 py-1 font-medium capitalize transition-colors",
                rendererMode === mode
                  ? "bg-[#232730] text-amber-400"
                  : "text-[#8b929e] hover:text-[#eceef2]"
              )}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {/* Right: Zoom, Fullscreen, Export */}
      <div className="flex items-center gap-1.5">
        <div className="hidden md:flex items-center rounded-md border border-[#272b33] bg-[#101215] p-0.5">
          <button
            type="button"
            onClick={() => onZoomChange(Math.max(0.25, +(zoom - 0.15).toFixed(2)))}
            aria-label="Zoom out"
            title="Zoom out"
            className="rounded p-1.5 text-[#c5cad3] hover:bg-[#1f232b]"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="px-1.5 font-mono text-[11px] text-[#9ca3af] tabular-nums min-w-[42px] text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => onZoomChange(Math.min(3, +(zoom + 0.15).toFixed(2)))}
            aria-label="Zoom in"
            title="Zoom in"
            className="rounded p-1.5 text-[#c5cad3] hover:bg-[#1f232b]"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onFitToScreen}
            aria-label="Fit to screen"
            title="Fit to screen"
            className="rounded p-1.5 text-[#c5cad3] hover:bg-[#1f232b]"
          >
            <Scan className="h-3.5 w-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleFullscreen}
          aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
          title="Fullscreen"
          className="rounded-md border border-[#272b33] bg-[#1c1f24] p-1.5 text-[#c5cad3] hover:bg-[#252932] hover:text-white"
        >
          {isFullscreen ? (
            <Minimize2 className="h-3.5 w-3.5" />
          ) : (
            <Maximize2 className="h-3.5 w-3.5" />
          )}
        </button>

        <button
          type="button"
          onClick={onOpenExport}
          disabled={!hasOutput}
          title="Export Artwork (Ctrl/Cmd+E)"
          className="inline-flex items-center gap-1.5 rounded-md bg-amber-500 px-3 py-1.5 text-xs font-semibold text-[#0e0f11] hover:bg-amber-400 disabled:opacity-40 disabled:pointer-events-none transition-colors"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Export</span>
        </button>
      </div>
    </header>
  );
};
