import React, { useState } from "react";
import {
  Download,
  FlipHorizontal2,
  FlipVertical2,
  Palette,
  RotateCw,
  Sliders,
  Sparkles,
  Type,
  Upload,
} from "lucide-react";
import {
  SelectControl,
  SliderControl,
  ToggleControl,
} from "@/components/ui/StudioControls";
import { BUILTIN_RAMPS } from "@/engine/ramps";
import type {
  ColorMode,
  DitheringMode,
  EdgeDetection,
  EditorSettings,
  FontFamily,
  LuminanceModel,
  PresetDefinition,
  RampId,
} from "@/types/settings";
import { cn } from "@/utils/cn";

type ControlTab =
  | "presets"
  | "adjust"
  | "ascii"
  | "color"
  | "type"
  | "export";

interface ControlPanelProps {
  settings: EditorSettings;
  onUpdate: (patch: Partial<EditorSettings>, groupKey?: string) => void;
  presets: PresetDefinition[];
  activePresetId: string;
  onApplyPreset: (preset: PresetDefinition) => void;
  onUploadClick: () => void;
  onExportFormat: (format: "txt" | "png" | "svg" | "html" | "copy") => void;
  hasOutput: boolean;
}

const TABS: { id: ControlTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "presets", label: "Presets", icon: Sparkles },
  { id: "adjust", label: "Adjust", icon: Sliders },
  { id: "ascii", label: "ASCII", icon: Type },
  { id: "color", label: "Color & FX", icon: Palette },
  { id: "type", label: "Font", icon: Type },
  { id: "export", label: "Export", icon: Download },
];

export const ControlPanel: React.FC<ControlPanelProps> = ({
  settings,
  onUpdate,
  presets,
  activePresetId,
  onApplyPreset,
  onUploadClick,
  onExportFormat,
  hasOutput,
}) => {
  const [tab, setTab] = useState<ControlTab>("ascii");

  const rotate90 = () => {
    const next = (((settings.rotation + 90) % 360) as 0 | 90 | 180 | 270);
    onUpdate({ rotation: next });
  };

  return (
    <aside
      aria-label="Configuration panel"
      className="flex flex-col w-full lg:w-80 xl:w-84 shrink-0 border-t lg:border-t-0 lg:border-l border-[#232730] bg-[#15171b] overflow-hidden"
    >
      {/* Quick Upload + Tab Bar */}
      <div className="border-b border-[#232730] p-2 space-y-2">
        <button
          type="button"
          onClick={onUploadClick}
          className="w-full inline-flex items-center justify-center gap-2 rounded-md border border-[#2c313b] bg-[#1c1f24] px-3 py-1.5 text-xs font-medium text-[#eceef2] hover:bg-[#252932] transition-colors"
        >
          <Upload className="h-3.5 w-3.5 text-amber-400" />
          Upload / Replace Image
        </button>

        <div
          role="tablist"
          aria-label="Inspector tabs"
          className="grid grid-cols-3 gap-1 rounded-md bg-[#101215] p-1"
        >
          {TABS.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setTab(t.id)}
                className={cn(
                  "rounded px-2 py-1.5 text-[11px] font-medium transition-colors truncate",
                  active
                    ? "bg-[#232730] text-amber-400"
                    : "text-[#8b929e] hover:text-[#eceef2]"
                )}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Inspector Body */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
        {tab === "presets" && (
          <div className="space-y-2">
            <p className="text-[11px] text-[#9ca3af]">
              Select a studio preset to configure processing, character ramp, and
              color styling.
            </p>
            <div className="grid grid-cols-1 gap-1.5">
              {presets.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onApplyPreset(preset)}
                  className={cn(
                    "text-left rounded-lg border px-3 py-2 transition-colors",
                    activePresetId === preset.id
                      ? "border-amber-500/60 bg-amber-500/10"
                      : "border-[#252932] bg-[#121418] hover:border-[#373d48]"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#eceef2]">
                      {preset.name}
                    </span>
                    {!preset.isBuiltIn && (
                      <span className="rounded bg-[#232730] px-1.5 py-0.5 text-[10px] text-amber-300">
                        Custom
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#6b7280] line-clamp-2">
                    {preset.description}
                  </p>
                </button>
              ))}
            </div>
          </div>
        )}

        {tab === "adjust" && (
          <div className="space-y-4">
            {/* Transform actions */}
            <div className="space-y-2">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#6b7280]">
                Transform
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={rotate90}
                  className="inline-flex items-center justify-center gap-1 rounded border border-[#2c313b] bg-[#121418] px-2 py-1.5 text-xs text-[#d1d5db] hover:bg-[#1e222a]"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  {settings.rotation}°
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdate({ flipHorizontal: !settings.flipHorizontal })
                  }
                  className={cn(
                    "inline-flex items-center justify-center gap-1 rounded border px-2 py-1.5 text-xs",
                    settings.flipHorizontal
                      ? "border-amber-500/60 bg-amber-500/15 text-amber-300"
                      : "border-[#2c313b] bg-[#121418] text-[#d1d5db]"
                  )}
                >
                  <FlipHorizontal2 className="h-3.5 w-3.5" />
                  Flip H
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdate({ flipVertical: !settings.flipVertical })
                  }
                  className={cn(
                    "inline-flex items-center justify-center gap-1 rounded border px-2 py-1.5 text-xs",
                    settings.flipVertical
                      ? "border-amber-500/60 bg-amber-500/15 text-amber-300"
                      : "border-[#2c313b] bg-[#121418] text-[#d1d5db]"
                  )}
                >
                  <FlipVertical2 className="h-3.5 w-3.5" />
                  Flip V
                </button>
              </div>
            </div>

            {/* Crop */}
            <div className="space-y-2.5 border-t border-[#232730] pt-3">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#6b7280]">
                Crop Region
              </span>
              <SliderControl
                label="Crop X"
                value={settings.crop.x}
                min={0}
                max={0.8}
                step={0.02}
                onChange={(x) =>
                  onUpdate(
                    {
                      crop: {
                        ...settings.crop,
                        x,
                        width: Math.min(settings.crop.width, 1 - x),
                      },
                    },
                    "crop-x"
                  )
                }
              />
              <SliderControl
                label="Crop Y"
                value={settings.crop.y}
                min={0}
                max={0.8}
                step={0.02}
                onChange={(y) =>
                  onUpdate(
                    {
                      crop: {
                        ...settings.crop,
                        y,
                        height: Math.min(settings.crop.height, 1 - y),
                      },
                    },
                    "crop-y"
                  )
                }
              />
              <SliderControl
                label="Crop Width"
                value={settings.crop.width}
                min={0.1}
                max={1 - settings.crop.x}
                step={0.02}
                onChange={(width) =>
                  onUpdate(
                    { crop: { ...settings.crop, width } },
                    "crop-w"
                  )
                }
              />
              <SliderControl
                label="Crop Height"
                value={settings.crop.height}
                min={0.1}
                max={1 - settings.crop.y}
                step={0.02}
                onChange={(height) =>
                  onUpdate(
                    { crop: { ...settings.crop, height } },
                    "crop-h"
                  )
                }
              />
            </div>

            {/* Tonal */}
            <div className="space-y-3 border-t border-[#232730] pt-3">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#6b7280]">
                Tone & Exposure
              </span>
              <SliderControl
                label="Brightness"
                value={settings.brightness}
                min={-100}
                max={100}
                onChange={(v) => onUpdate({ brightness: v }, "brightness")}
              />
              <SliderControl
                label="Contrast"
                value={settings.contrast}
                min={-100}
                max={100}
                onChange={(v) => onUpdate({ contrast: v }, "contrast")}
              />
              <SliderControl
                label="Gamma"
                value={settings.gamma}
                min={0.2}
                max={3.0}
                step={0.05}
                onChange={(v) => onUpdate({ gamma: v }, "gamma")}
              />
              <SliderControl
                label="Saturation"
                value={settings.saturation}
                min={-100}
                max={100}
                onChange={(v) => onUpdate({ saturation: v }, "saturation")}
              />
              <SliderControl
                label="Sharpen"
                value={settings.sharpen}
                min={0}
                max={100}
                onChange={(v) => onUpdate({ sharpen: v }, "sharpen")}
              />
              <SliderControl
                label="Blur"
                value={settings.blur}
                min={0}
                max={6}
                step={1}
                onChange={(v) => onUpdate({ blur: v }, "blur")}
              />
              <SliderControl
                label="Posterize (0 = Off)"
                value={settings.posterizeLevels}
                min={0}
                max={16}
                step={1}
                onChange={(v) => onUpdate({ posterizeLevels: v }, "posterize")}
              />
              <ToggleControl
                label="Grayscale"
                checked={settings.grayscale}
                onChange={(v) => onUpdate({ grayscale: v })}
              />
              <ToggleControl
                label="Invert"
                checked={settings.invert}
                onChange={(v) => onUpdate({ invert: v })}
              />
              <ToggleControl
                label="Threshold"
                checked={settings.thresholdEnabled}
                onChange={(v) => onUpdate({ thresholdEnabled: v })}
              />
              {settings.thresholdEnabled && (
                <SliderControl
                  label="Threshold Cutoff"
                  value={settings.threshold}
                  min={0}
                  max={255}
                  onChange={(v) => onUpdate({ threshold: v }, "threshold")}
                />
              )}
            </div>
          </div>
        )}

        {tab === "ascii" && (
          <div className="space-y-4">
            <div className="space-y-3">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#6b7280]">
                Resolution & Geometry
              </span>
              <SliderControl
                label="Columns (Width)"
                value={settings.columns}
                min={16}
                max={320}
                step={2}
                unit=" ch"
                onChange={(v) => onUpdate({ columns: v }, "columns")}
              />
              <SliderControl
                label="Character Aspect Ratio"
                value={settings.aspectRatio}
                min={0.3}
                max={1.2}
                step={0.02}
                onChange={(v) => onUpdate({ aspectRatio: v }, "aspectRatio")}
              />
              <SelectControl<LuminanceModel>
                label="Luminance Model"
                value={settings.luminanceModel}
                options={[
                  { value: "bt709", label: "BT.709 (Standard)" },
                  { value: "bt601", label: "BT.601 (Perceptual)" },
                  { value: "average", label: "Average (R+G+B)/3" },
                  { value: "max", label: "Max Channel" },
                ]}
                onChange={(v) => onUpdate({ luminanceModel: v })}
              />
            </div>

            <div className="space-y-3 border-t border-[#232730] pt-3">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#6b7280]">
                Character Ramp
              </span>
              <SelectControl<RampId>
                label="Character Set"
                value={settings.rampId}
                options={[
                  ...Object.entries(BUILTIN_RAMPS).map(([id, info]) => ({
                    value: id as RampId,
                    label: info.label,
                  })),
                  { value: "custom", label: "Custom" },
                ]}
                onChange={(v) => onUpdate({ rampId: v })}
              />

              {settings.rampId === "custom" && (
                <div className="space-y-1">
                  <label
                    htmlFor="custom-ramp-input"
                    className="block text-xs font-medium text-[#c5cad3]"
                  >
                    Custom Characters
                  </label>
                  <input
                    id="custom-ramp-input"
                    type="text"
                    value={settings.customRamp}
                    onChange={(e) => onUpdate({ customRamp: e.target.value })}
                    placeholder="@%#*+=-:. "
                    className="w-full rounded-md border border-[#2c313b] bg-[#121417] px-2.5 py-1.5 font-mono text-xs text-[#eceef2] focus:border-amber-500 focus:outline-none"
                  />
                </div>
              )}

              <ToggleControl
                label="Reverse Mapping"
                description="Invert dark-to-light glyph order"
                checked={settings.reverseRamp}
                onChange={(v) => onUpdate({ reverseRamp: v })}
              />
              <ToggleControl
                label="Auto-Calibrate Density"
                description="Measure glyph ink coverage via Canvas"
                checked={settings.autoCalibrateDensity}
                onChange={(v) => onUpdate({ autoCalibrateDensity: v })}
              />
              <ToggleControl
                label="Deduplicate Characters"
                checked={settings.deduplicateRamp}
                onChange={(v) => onUpdate({ deduplicateRamp: v })}
              />
              <ToggleControl
                label="Preserve Whitespace"
                checked={settings.preserveWhitespace}
                onChange={(v) => onUpdate({ preserveWhitespace: v })}
              />
              <ToggleControl
                label="Gradient Edge Glyphs"
                description="Map strong contours to / \\ | -"
                checked={settings.gradientMapping}
                onChange={(v) => onUpdate({ gradientMapping: v })}
              />
            </div>
          </div>
        )}

        {tab === "color" && (
          <div className="space-y-4">
            <div className="space-y-3">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#6b7280]">
                Color Mode
              </span>
              <SelectControl<ColorMode>
                label="Palette & Color"
                value={settings.colorMode}
                options={[
                  { value: "monochrome", label: "Monochrome" },
                  { value: "rgb", label: "Original RGB" },
                  { value: "grayscale", label: "Grayscale" },
                  { value: "sepia", label: "Sepia" },
                  { value: "terminal-green", label: "Terminal Green" },
                  { value: "amber-terminal", label: "Amber Terminal" },
                  { value: "blue-terminal", label: "Blue Terminal" },
                  { value: "custom-palette", label: "Custom Palette" },
                ]}
                onChange={(v) => onUpdate({ colorMode: v })}
              />

              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1 text-xs text-[#c5cad3]">
                  <span>Foreground</span>
                  <div className="flex items-center gap-2 rounded border border-[#2c313b] bg-[#121417] px-2 py-1">
                    <input
                      type="color"
                      value={settings.foregroundColor}
                      onChange={(e) =>
                        onUpdate({ foregroundColor: e.target.value })
                      }
                      className="h-5 w-6 cursor-pointer bg-transparent border-0 p-0"
                    />
                    <span className="font-mono text-[11px] text-[#9ca3af]">
                      {settings.foregroundColor}
                    </span>
                  </div>
                </label>

                <label className="space-y-1 text-xs text-[#c5cad3]">
                  <span>Background</span>
                  <div className="flex items-center gap-2 rounded border border-[#2c313b] bg-[#121417] px-2 py-1">
                    <input
                      type="color"
                      value={settings.backgroundColor}
                      onChange={(e) =>
                        onUpdate({ backgroundColor: e.target.value })
                      }
                      className="h-5 w-6 cursor-pointer bg-transparent border-0 p-0"
                    />
                    <span className="font-mono text-[11px] text-[#9ca3af]">
                      {settings.backgroundColor}
                    </span>
                  </div>
                </label>
              </div>

              {settings.colorMode === "custom-palette" && (
                <div className="space-y-1.5">
                  <span className="block text-xs font-medium text-[#c5cad3]">
                    Palette Swatches
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {settings.customPalette.map((hex, idx) => (
                      <input
                        key={idx}
                        type="color"
                        aria-label={`Palette color ${idx + 1}`}
                        value={hex}
                        onChange={(e) => {
                          const next = [...settings.customPalette];
                          next[idx] = e.target.value;
                          onUpdate({ customPalette: next });
                        }}
                        className="h-7 w-7 cursor-pointer rounded border border-[#2c313b] bg-transparent p-0"
                      />
                    ))}
                  </div>
                </div>
              )}

              <SliderControl
                label="Color Quantization (0 = Off)"
                value={settings.quantizeColors}
                min={0}
                max={64}
                step={1}
                onChange={(v) => onUpdate({ quantizeColors: v }, "quantize")}
              />
            </div>

            <div className="space-y-3 border-t border-[#232730] pt-3">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#6b7280]">
                Artistic Effects
              </span>
              <SelectControl<EdgeDetection>
                label="Edge Detection"
                value={settings.edgeDetection}
                options={[
                  { value: "none", label: "None" },
                  { value: "sobel", label: "Sobel" },
                  { value: "laplacian", label: "Laplacian" },
                ]}
                onChange={(v) => onUpdate({ edgeDetection: v })}
              />
              {settings.edgeDetection !== "none" && (
                <SliderControl
                  label="Edge Strength"
                  value={settings.edgeStrength}
                  min={0}
                  max={100}
                  onChange={(v) => onUpdate({ edgeStrength: v }, "edgeStrength")}
                />
              )}
              <SelectControl<DitheringMode>
                label="Dithering"
                value={settings.dithering}
                options={[
                  { value: "none", label: "None" },
                  { value: "floyd-steinberg", label: "Floyd-Steinberg" },
                  { value: "ordered", label: "Ordered (Bayer 4×4)" },
                ]}
                onChange={(v) => onUpdate({ dithering: v })}
              />
            </div>
          </div>
        )}

        {tab === "type" && (
          <div className="space-y-4">
            <SelectControl<FontFamily>
              label="Font Family"
              value={settings.fontFamily}
              options={[
                { value: "JetBrains Mono", label: "JetBrains Mono" },
                { value: "Fira Code", label: "Fira Code" },
                { value: "IBM Plex Mono", label: "IBM Plex Mono" },
                { value: "monospace", label: "System Monospace" },
              ]}
              onChange={(v) => onUpdate({ fontFamily: v })}
            />
            <SelectControl<"400" | "500" | "700">
              label="Font Weight"
              value={settings.fontWeight}
              options={[
                { value: "400", label: "Regular (400)" },
                { value: "500", label: "Medium (500)" },
                { value: "700", label: "Bold (700)" },
              ]}
              onChange={(v) => onUpdate({ fontWeight: v })}
            />
            <SliderControl
              label="Font Size"
              value={settings.fontSize}
              min={6}
              max={28}
              step={1}
              unit="px"
              onChange={(v) => onUpdate({ fontSize: v }, "fontSize")}
            />
            <SliderControl
              label="Line Height"
              value={settings.lineHeight}
              min={0.8}
              max={1.6}
              step={0.05}
              onChange={(v) => onUpdate({ lineHeight: v }, "lineHeight")}
            />
            <SliderControl
              label="Letter Spacing"
              value={settings.letterSpacing}
              min={-2}
              max={6}
              step={0.5}
              unit="px"
              onChange={(v) => onUpdate({ letterSpacing: v }, "letterSpacing")}
            />
          </div>
        )}

        {tab === "export" && (
          <div className="space-y-2.5">
            <p className="text-[11px] text-[#9ca3af]">
              Export your generated artwork using current typography, color, and
              resolution settings.
            </p>
            {(
              [
                { id: "txt", label: "Download TXT", desc: "Raw ASCII plain text" },
                { id: "png", label: "Download PNG", desc: "High-resolution Canvas render" },
                { id: "svg", label: "Download SVG", desc: "Vector text with colors" },
                { id: "html", label: "Download HTML", desc: "Self-contained web page" },
                { id: "copy", label: "Copy to Clipboard", desc: "Copy raw ASCII text" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                disabled={!hasOutput}
                onClick={() => onExportFormat(item.id)}
                className="w-full flex items-center justify-between rounded-lg border border-[#252932] bg-[#121418] px-3 py-2.5 text-left hover:border-amber-500/50 hover:bg-[#1a1d24] disabled:opacity-40 disabled:pointer-events-none transition-colors"
              >
                <div>
                  <div className="text-xs font-semibold text-[#eceef2]">
                    {item.label}
                  </div>
                  <div className="text-[11px] text-[#6b7280]">{item.desc}</div>
                </div>
                <Download className="h-3.5 w-3.5 text-amber-400" />
              </button>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
};
