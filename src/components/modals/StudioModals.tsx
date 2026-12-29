import React, { useRef, useState } from "react";
import {
  Copy,
  Download,
  FileCode2,
  FileImage,
  FileText,
  FolderOpen,
  Plus,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import { SelectControl, StudioModal } from "@/components/ui/StudioControls";
import type { AsciiGrid } from "@/types/ascii";
import type {
  PresetDefinition,
  StoredProject,
  UserPreferences,
} from "@/types/settings";

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  grid: AsciiGrid | null;
  pixelRatio: number;
  onPixelRatioChange: (ratio: number) => void;
  onExport: (format: "txt" | "png" | "svg" | "html" | "copy") => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  open,
  onClose,
  grid,
  pixelRatio,
  onPixelRatioChange,
  onExport,
}) => {
  return (
    <StudioModal open={open} title="Export Artwork" onClose={onClose}>
      <div className="space-y-4">
        {grid && (
          <div className="rounded-lg border border-[#252932] bg-[#101215] px-3.5 py-2.5 text-xs text-[#9ca3af] flex items-center justify-between">
            <span>
              Grid: <strong className="text-[#eceef2]">{grid.columns}×{grid.rows}</strong>
            </span>
            <span>
              Mode: <strong className="text-[#eceef2]">{grid.metadata.colorMode}</strong>
            </span>
          </div>
        )}

        <div className="flex items-center justify-between rounded-lg border border-[#252932] bg-[#121418] px-3.5 py-2.5">
          <span className="text-xs font-medium text-[#c5cad3]">
            PNG Export Scale
          </span>
          <div className="flex items-center gap-1">
            {[1, 2, 3].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => onPixelRatioChange(r)}
                className={`rounded px-2.5 py-1 text-xs font-mono ${
                  pixelRatio === r
                    ? "bg-amber-500 text-[#0e0f11] font-semibold"
                    : "bg-[#1c1f24] text-[#9ca3af] hover:text-white"
                }`}
              >
                {r}x
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onExport("txt")}
            className="flex items-center gap-3 rounded-lg border border-[#252932] bg-[#121418] p-3 text-left hover:border-amber-500/60"
          >
            <FileText className="h-5 w-5 text-amber-400 shrink-0" />
            <div>
              <div className="text-xs font-semibold text-[#eceef2]">TXT File</div>
              <div className="text-[11px] text-[#6b7280]">Plain ASCII characters</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onExport("png")}
            className="flex items-center gap-3 rounded-lg border border-[#252932] bg-[#121418] p-3 text-left hover:border-amber-500/60"
          >
            <FileImage className="h-5 w-5 text-amber-400 shrink-0" />
            <div>
              <div className="text-xs font-semibold text-[#eceef2]">PNG Image</div>
              <div className="text-[11px] text-[#6b7280]">High-res Canvas render</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onExport("svg")}
            className="flex items-center gap-3 rounded-lg border border-[#252932] bg-[#121418] p-3 text-left hover:border-amber-500/60"
          >
            <FileCode2 className="h-5 w-5 text-amber-400 shrink-0" />
            <div>
              <div className="text-xs font-semibold text-[#eceef2]">SVG Vector</div>
              <div className="text-[11px] text-[#6b7280]">Scalable vector text</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onExport("html")}
            className="flex items-center gap-3 rounded-lg border border-[#252932] bg-[#121418] p-3 text-left hover:border-amber-500/60"
          >
            <Download className="h-5 w-5 text-amber-400 shrink-0" />
            <div>
              <div className="text-xs font-semibold text-[#eceef2]">HTML Document</div>
              <div className="text-[11px] text-[#6b7280]">Self-contained artwork</div>
            </div>
          </button>
        </div>

        <button
          type="button"
          onClick={() => onExport("copy")}
          className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#232730] px-4 py-2 text-xs font-semibold text-[#eceef2] hover:bg-[#2c313b]"
        >
          <Copy className="h-3.5 w-3.5" />
          Copy Raw ASCII to Clipboard
        </button>
      </div>
    </StudioModal>
  );
};

interface ProjectsModalProps {
  open: boolean;
  onClose: () => void;
  projects: StoredProject[];
  currentProjectId: string;
  onSaveCurrent: () => void;
  onOpenProject: (id: string) => void;
  onRenameProject: (id: string, name: string) => void;
  onDuplicateProject: (id: string) => void;
  onDeleteProject: (id: string) => void;
  onExportJson: () => void;
  onImportJson: (json: string) => void;
}

export const ProjectsModal: React.FC<ProjectsModalProps> = ({
  open,
  onClose,
  projects,
  currentProjectId,
  onSaveCurrent,
  onOpenProject,
  onRenameProject,
  onDuplicateProject,
  onDeleteProject,
  onExportJson,
  onImportJson,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState("");

  return (
    <StudioModal
      open={open}
      title="Projects (IndexedDB)"
      onClose={onClose}
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onSaveCurrent}
            className="inline-flex items-center gap-1.5 rounded-md bg-amber-500 px-3 py-1.5 text-xs font-semibold text-[#0e0f11] hover:bg-amber-400"
          >
            <Save className="h-3.5 w-3.5" />
            Save Current Project
          </button>
          <button
            type="button"
            onClick={onExportJson}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#2c313b] bg-[#1c1f24] px-3 py-1.5 text-xs font-medium text-[#d1d5db] hover:bg-[#252932]"
          >
            <Download className="h-3.5 w-3.5" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#2c313b] bg-[#1c1f24] px-3 py-1.5 text-xs font-medium text-[#d1d5db] hover:bg-[#252932]"
          >
            <Upload className="h-3.5 w-3.5" />
            Import JSON
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (file) {
                const text = await file.text();
                onImportJson(text);
              }
              e.target.value = "";
            }}
          />
        </div>

        {projects.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#2b303a] p-8 text-center text-xs text-[#6b7280]">
            No saved projects yet. Click "Save Current Project" to store your
            artwork locally in IndexedDB.
          </div>
        ) : (
          <div className="space-y-2">
            {projects.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#252932] bg-[#121418] p-3"
              >
                <div className="min-w-0 flex-1">
                  {renamingId === p.id ? (
                    <form
                      className="flex items-center gap-1.5"
                      onSubmit={(e) => {
                        e.preventDefault();
                        onRenameProject(p.id, renameText);
                        setRenamingId(null);
                      }}
                    >
                      <input
                        type="text"
                        value={renameText}
                        onChange={(e) => setRenameText(e.target.value)}
                        className="rounded border border-amber-500 bg-[#0e0f11] px-2 py-1 text-xs text-white focus:outline-none"
                        autoFocus
                      />
                      <button
                        type="submit"
                        className="rounded bg-amber-500 px-2 py-1 text-[11px] font-semibold text-black"
                      >
                        Save
                      </button>
                    </form>
                  ) : (
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-[#eceef2] truncate">
                        {p.name}
                      </span>
                      {p.id === currentProjectId && (
                        <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-400">
                          Active
                        </span>
                      )}
                    </div>
                  )}
                  <div className="mt-0.5 text-[11px] text-[#6b7280]">
                    Updated {new Date(p.updatedAt).toLocaleString()}
                    {p.imageWidth ? ` · ${p.imageWidth}×${p.imageHeight}` : ""}
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      onOpenProject(p.id);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1 rounded bg-[#232730] px-2.5 py-1 text-[11px] text-[#eceef2] hover:bg-[#2d323d]"
                  >
                    <FolderOpen className="h-3 w-3" />
                    Open
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRenamingId(p.id);
                      setRenameText(p.name);
                    }}
                    className="rounded px-2 py-1 text-[11px] text-[#9ca3af] hover:bg-[#232730] hover:text-white"
                  >
                    Rename
                  </button>
                  <button
                    type="button"
                    onClick={() => onDuplicateProject(p.id)}
                    className="rounded px-2 py-1 text-[11px] text-[#9ca3af] hover:bg-[#232730] hover:text-white"
                  >
                    Duplicate
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${p.name}`}
                    onClick={() => onDeleteProject(p.id)}
                    className="rounded p-1 text-[#9ca3af] hover:bg-red-500/15 hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </StudioModal>
  );
};

interface PresetsModalProps {
  open: boolean;
  onClose: () => void;
  presets: PresetDefinition[];
  activePresetId: string;
  onApplyPreset: (preset: PresetDefinition) => void;
  onSaveCustomPreset: (name: string, description: string) => void;
  onRenameCustomPreset: (id: string, name: string) => void;
  onDeleteCustomPreset: (id: string) => void;
}

export const PresetsModal: React.FC<PresetsModalProps> = ({
  open,
  onClose,
  presets,
  activePresetId,
  onApplyPreset,
  onSaveCustomPreset,
  onRenameCustomPreset,
  onDeleteCustomPreset,
}) => {
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");

  return (
    <StudioModal
      open={open}
      title="Studio Presets"
      onClose={onClose}
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        <form
          className="flex flex-wrap items-end gap-2 rounded-lg border border-[#252932] bg-[#121418] p-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            onSaveCustomPreset(name, desc || "Custom user preset");
            setName("");
            setDesc("");
          }}
        >
          <div className="flex-1 min-w-[140px]">
            <label className="block text-[11px] text-[#9ca3af] mb-1">
              Save Current Settings as Preset
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Preset name..."
              className="w-full rounded border border-[#2c313b] bg-[#0e0f11] px-2.5 py-1.5 text-xs text-white focus:border-amber-500 focus:outline-none"
            />
          </div>
          <div className="flex-1 min-w-[160px]">
            <label className="block text-[11px] text-[#9ca3af] mb-1">
              Description (optional)
            </label>
            <input
              type="text"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Short note..."
              className="w-full rounded border border-[#2c313b] bg-[#0e0f11] px-2.5 py-1.5 text-xs text-white focus:border-amber-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded bg-amber-500 px-3 py-1.5 text-xs font-semibold text-[#0e0f11] hover:bg-amber-400"
          >
            <Plus className="h-3.5 w-3.5" />
            Save Preset
          </button>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {presets.map((preset) => (
            <div
              key={preset.id}
              className={`rounded-lg border p-3 transition-colors ${
                activePresetId === preset.id
                  ? "border-amber-500/60 bg-amber-500/10"
                  : "border-[#252932] bg-[#121418]"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-[#eceef2]">
                    {preset.name}
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#6b7280]">
                    {preset.description}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onApplyPreset(preset);
                    onClose();
                  }}
                  className="rounded bg-[#232730] px-2.5 py-1 text-[11px] font-medium text-[#eceef2] hover:bg-amber-500 hover:text-black shrink-0"
                >
                  Apply
                </button>
              </div>
              {!preset.isBuiltIn && (
                <div className="mt-2 flex items-center gap-2 border-t border-[#20242c] pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      const next = window.prompt("Rename preset", preset.name);
                      if (next) onRenameCustomPreset(preset.id, next);
                    }}
                    className="text-[11px] text-[#9ca3af] hover:text-white"
                  >
                    Rename
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteCustomPreset(preset.id)}
                    className="text-[11px] text-red-400 hover:text-red-300"
                  >
                    Delete
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </StudioModal>
  );
};

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  prefs: UserPreferences;
  onUpdatePrefs: (patch: Partial<UserPreferences>) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onClose,
  prefs,
  onUpdatePrefs,
}) => {
  return (
    <StudioModal open={open} title="Workspace Settings" onClose={onClose}>
      <div className="space-y-4">
        <SelectControl<"canvas" | "text">
          label="Default Output Renderer"
          value={prefs.rendererMode}
          options={[
            { value: "canvas", label: "High-Resolution Canvas" },
            { value: "text", label: "Selectable DOM Text" },
          ]}
          onChange={(rendererMode) => onUpdatePrefs({ rendererMode })}
        />
        <SelectControl<"split" | "ascii" | "original">
          label="Default Workspace Layout"
          value={prefs.viewMode}
          options={[
            { value: "split", label: "Split (Original + ASCII)" },
            { value: "ascii", label: "ASCII Output Only" },
            { value: "original", label: "Original Image Only" },
          ]}
          onChange={(viewMode) => onUpdatePrefs({ viewMode })}
        />
        <SelectControl<"1" | "2" | "3">
          label="Canvas / PNG Pixel Ratio"
          value={String(prefs.pixelRatio) as "1" | "2" | "3"}
          options={[
            { value: "1", label: "1x (Standard)" },
            { value: "2", label: "2x (Retina / High-DPI)" },
            { value: "3", label: "3x (Ultra Print)" },
          ]}
          onChange={(v) => onUpdatePrefs({ pixelRatio: Number(v) })}
        />
      </div>
    </StudioModal>
  );
};

export const HelpModal: React.FC<{ open: boolean; onClose: () => void }> = ({
  open,
  onClose,
}) => (
  <StudioModal open={open} title="ASCII Studio Help & Shortcuts" onClose={onClose}>
    <div className="space-y-4 text-xs text-[#c5cad3]">
      <div>
        <h3 className="font-semibold text-[#eceef2] mb-1.5">
          Keyboard Shortcuts
        </h3>
        <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-[#252932] bg-[#121418] p-3 font-mono text-[11px]">
          <span>Ctrl/Cmd + O</span>
          <span className="text-[#9ca3af]">Open image</span>
          <span>Ctrl/Cmd + S</span>
          <span className="text-[#9ca3af]">Save project</span>
          <span>Ctrl/Cmd + E</span>
          <span className="text-[#9ca3af]">Open export dialog</span>
          <span>Ctrl/Cmd + Z</span>
          <span className="text-[#9ca3af]">Undo</span>
          <span>Ctrl/Cmd + Shift + Z</span>
          <span className="text-[#9ca3af]">Redo</span>
          <span>Ctrl/Cmd + V</span>
          <span className="text-[#9ca3af]">Paste image from clipboard</span>
          <span>Escape</span>
          <span className="text-[#9ca3af]">Close modal / exit fullscreen</span>
        </div>
      </div>

      <div>
        <h3 className="font-semibold text-[#eceef2] mb-1">
          Non-Destructive Local Processing
        </h3>
        <p className="text-[#9ca3af] leading-relaxed">
          All image decoding, preprocessing, dithering, edge detection, and
          ASCII conversion run 100% locally in your browser using Canvas API,
          TypedArrays, and a background Web Worker. Projects are stored locally
          in IndexedDB.
        </p>
      </div>
    </div>
  </StudioModal>
);
