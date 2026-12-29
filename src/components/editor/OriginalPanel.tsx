import React, { useRef, useState } from "react";
import { ImagePlus, RefreshCw, Trash2, Upload } from "lucide-react";
import type { ImageMetadata } from "@/types/settings";
import { cn } from "@/utils/cn";

interface OriginalPanelProps {
  imageDataUrl: string | null;
  metadata: ImageMetadata | null;
  onFileSelected: (file: File) => void;
  onRemoveImage: () => void;
  zoom: number;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const OriginalPanel: React.FC<OriginalPanelProps> = ({
  imageDataUrl,
  metadata,
  onFileSelected,
  onRemoveImage,
  zoom,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFileSelected(file);
  };

  return (
    <section
      aria-label="Original image panel"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      className={cn(
        "relative flex flex-col rounded-lg border bg-[#121418] overflow-hidden min-h-[260px]",
        isDragging ? "border-amber-500 bg-amber-500/5" : "border-[#232730]"
      )}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        aria-label="Upload image file"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFileSelected(file);
          e.target.value = "";
        }}
      />

      {/* Panel Header */}
      <div className="flex items-center justify-between border-b border-[#20242c] bg-[#15171b] px-3 py-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-semibold text-[#d1d5db]">Original</span>
          {metadata && (
            <span className="font-mono text-[11px] text-[#6b7280] truncate">
              {metadata.width}×{metadata.height} · {formatBytes(metadata.fileSize)}
            </span>
          )}
        </div>
        {imageDataUrl && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              title="Replace image"
              aria-label="Replace image"
              className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] text-[#9ca3af] hover:bg-[#232730] hover:text-white transition-colors"
            >
              <RefreshCw className="h-3 w-3" />
              <span>Replace</span>
            </button>
            <button
              type="button"
              onClick={onRemoveImage}
              title="Remove image"
              aria-label="Remove image"
              className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] text-[#9ca3af] hover:bg-red-500/15 hover:text-red-400 transition-colors"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        )}
      </div>

      {/* Panel Body */}
      <div className="flex-1 overflow-auto flex items-center justify-center p-4">
        {imageDataUrl ? (
          <img
            src={imageDataUrl}
            alt={metadata?.name || "Uploaded source"}
            style={{ transform: `scale(${zoom})`, transformOrigin: "center" }}
            className="max-w-full max-h-full object-contain rounded shadow-lg transition-transform duration-100"
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-center max-w-xs py-8">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-[#2c313b] bg-[#1a1d23] text-amber-400">
              <ImagePlus className="h-6 w-6" />
            </div>
            <p className="text-sm font-medium text-[#eceef2]">
              Drop an image here
            </p>
            <p className="mt-1 text-xs text-[#6b7280]">
              Supports JPG, PNG, WEBP, or GIF. You can also paste from clipboard
              (Ctrl/Cmd+V).
            </p>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="mt-4 inline-flex items-center gap-2 rounded-md bg-amber-500 px-3.5 py-1.5 text-xs font-semibold text-[#0e0f11] hover:bg-amber-400 transition-colors"
            >
              <Upload className="h-3.5 w-3.5" />
              Choose Image
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
