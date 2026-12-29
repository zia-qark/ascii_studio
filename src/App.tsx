import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { AsciiOutputPanel } from "@/components/editor/AsciiOutputPanel";
import { ControlPanel } from "@/components/editor/ControlPanel";
import { OriginalPanel } from "@/components/editor/OriginalPanel";
import {
  SidebarNav,
  type NavDestination,
} from "@/components/layout/SidebarNav";
import { TopToolbar } from "@/components/layout/TopToolbar";
import {
  ExportModal,
  HelpModal,
  PresetsModal,
  ProjectsModal,
  SettingsModal,
} from "@/components/modals/StudioModals";
import {
  copyGridToClipboard,
  exportGridToHtml,
  exportGridToPng,
  exportGridToSvg,
  exportGridToTxt,
  triggerFileDownload,
} from "@/export/exporters";
import { useEditorStore } from "@/state/useEditorStore";

export function App() {
  const store = useEditorStore();
  const [activeNav, setActiveNav] = useState<NavDestination>("workspace");
  const [exportOpen, setExportOpen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const globalFileInputRef = useRef<HTMLInputElement | null>(null);

  const safeFileSlug =
    store.projectName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, "-")
      .replace(/^-|-$/g, "") || "ascii-artwork";

  const handleExport = useCallback(
    async (format: "txt" | "png" | "svg" | "html" | "copy") => {
      if (!store.asciiGrid) {
        store.showNotice("error", "Generate ASCII artwork before exporting.");
        return;
      }
      try {
        switch (format) {
          case "txt": {
            const txt = exportGridToTxt(store.asciiGrid);
            triggerFileDownload(txt, `${safeFileSlug}.txt`, "text/plain;charset=utf-8");
            store.showNotice("success", `Exported ${safeFileSlug}.txt`);
            break;
          }
          case "png": {
            const blob = await exportGridToPng(
              store.asciiGrid,
              store.prefs.pixelRatio
            );
            triggerFileDownload(blob, `${safeFileSlug}.png`, "image/png");
            store.showNotice("success", `Exported ${safeFileSlug}.png`);
            break;
          }
          case "svg": {
            const svg = exportGridToSvg(store.asciiGrid);
            triggerFileDownload(svg, `${safeFileSlug}.svg`, "image/svg+xml;charset=utf-8");
            store.showNotice("success", `Exported ${safeFileSlug}.svg`);
            break;
          }
          case "html": {
            const html = exportGridToHtml(store.asciiGrid, store.projectName);
            triggerFileDownload(html, `${safeFileSlug}.html`, "text/html;charset=utf-8");
            store.showNotice("success", `Exported ${safeFileSlug}.html`);
            break;
          }
          case "copy": {
            await copyGridToClipboard(store.asciiGrid);
            store.showNotice("success", "Copied ASCII text to clipboard.");
            break;
          }
        }
      } catch (err) {
        store.showNotice(
          "error",
          err instanceof Error ? err.message : "Export failed."
        );
      }
    },
    [store, safeFileSlug]
  );

  // Global keyboard shortcuts (ignored while typing in form controls)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditingText =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if (e.key === "Escape") {
        if (exportOpen) setExportOpen(false);
        else if (activeNav !== "workspace") setActiveNav("workspace");
        else if (document.fullscreenElement) {
          void document.exitFullscreen();
        }
        return;
      }

      if (isEditingText) return;

      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;

      const key = e.key.toLowerCase();
      if (key === "z" && !e.shiftKey) {
        e.preventDefault();
        store.undo();
      } else if ((key === "z" && e.shiftKey) || key === "y") {
        e.preventDefault();
        store.redo();
      } else if (key === "s") {
        e.preventDefault();
        void store.saveCurrentProject();
      } else if (key === "e") {
        e.preventDefault();
        if (store.asciiGrid) setExportOpen(true);
      } else if (key === "o") {
        e.preventDefault();
        globalFileInputRef.current?.click();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [store, exportOpen, activeNav]);

  // Clipboard image paste
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            void store.ingestFile(file);
            break;
          }
        }
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [store]);

  // Sync fullscreen state
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be blocked in embedded frames
    }
  };

  const handleNavSelect = (dest: NavDestination) => {
    if (dest === "new") {
      store.newProject();
      setActiveNav("workspace");
      return;
    }
    setActiveNav(dest);
  };

  return (
    <div className="flex h-screen w-screen flex-col md:flex-row overflow-hidden bg-[#0e0f11] text-[#eceef2]">
      <input
        ref={globalFileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void store.ingestFile(file);
          e.target.value = "";
        }}
      />

      <SidebarNav activeModal={activeNav} onSelect={handleNavSelect} />

      <div className="flex flex-1 flex-col min-w-0 min-h-0">
        <TopToolbar
          projectName={store.projectName}
          onProjectNameChange={store.setProjectName}
          canUndo={store.canUndo}
          canRedo={store.canRedo}
          onUndo={store.undo}
          onRedo={store.redo}
          onReset={store.resetSettings}
          onSave={() => void store.saveCurrentProject()}
          viewMode={store.prefs.viewMode}
          onViewModeChange={(viewMode) =>
            store.setPrefs((p) => ({ ...p, viewMode }))
          }
          rendererMode={store.prefs.rendererMode}
          onRendererModeChange={(rendererMode) =>
            store.setPrefs((p) => ({ ...p, rendererMode }))
          }
          zoom={zoom}
          onZoomChange={setZoom}
          onFitToScreen={() => setZoom(1)}
          isFullscreen={isFullscreen}
          onToggleFullscreen={() => void toggleFullscreen()}
          onOpenExport={() => setExportOpen(true)}
          hasOutput={Boolean(store.asciiGrid)}
        />

        {/* Workspace + Inspector */}
        <main className="flex flex-1 flex-col lg:flex-row min-h-0 overflow-hidden">
          <div className="flex-1 min-w-0 min-h-0 p-2.5 overflow-auto">
            <div
              className={
                store.prefs.viewMode === "split"
                  ? "grid grid-cols-1 md:grid-cols-2 gap-2.5 h-full min-h-[320px]"
                  : "grid grid-cols-1 gap-2.5 h-full min-h-[320px]"
              }
            >
              {(store.prefs.viewMode === "split" ||
                store.prefs.viewMode === "original") && (
                <OriginalPanel
                  imageDataUrl={store.sourceDataUrl}
                  metadata={store.imageMeta}
                  onFileSelected={(f) => void store.ingestFile(f)}
                  onRemoveImage={store.removeImage}
                  zoom={zoom}
                />
              )}

              {(store.prefs.viewMode === "split" ||
                store.prefs.viewMode === "ascii") && (
                <AsciiOutputPanel
                  grid={store.asciiGrid}
                  rendererMode={store.prefs.rendererMode}
                  pixelRatio={store.prefs.pixelRatio}
                  zoom={zoom}
                  isConverting={store.isConverting}
                  progress={store.progress}
                  onNotice={store.showNotice}
                />
              )}
            </div>
          </div>

          <ControlPanel
            settings={store.settings}
            onUpdate={store.updateSettings}
            presets={store.allPresets}
            activePresetId={store.activePresetId}
            onApplyPreset={store.applyPreset}
            onUploadClick={() => globalFileInputRef.current?.click()}
            onExportFormat={(fmt) => void handleExport(fmt)}
            hasOutput={Boolean(store.asciiGrid)}
          />
        </main>
      </div>

      {/* Notice Toast */}
      {store.notice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-4 z-50 flex items-center gap-2.5 rounded-lg border border-[#2c313b] bg-[#181b20] px-3.5 py-2.5 text-xs shadow-xl"
        >
          {store.notice.type === "error" ? (
            <AlertCircle className="h-4 w-4 text-red-400 shrink-0" />
          ) : store.notice.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          ) : (
            <Info className="h-4 w-4 text-amber-400 shrink-0" />
          )}
          <span className="text-[#eceef2]">{store.notice.message}</span>
          <button
            type="button"
            onClick={store.dismissNotice}
            aria-label="Dismiss notification"
            className="ml-1 text-[#6b7280] hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Modals */}
      <ExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        grid={store.asciiGrid}
        pixelRatio={store.prefs.pixelRatio}
        onPixelRatioChange={(pixelRatio) =>
          store.setPrefs((p) => ({ ...p, pixelRatio }))
        }
        onExport={(fmt) => void handleExport(fmt)}
      />

      <ProjectsModal
        open={activeNav === "projects"}
        onClose={() => setActiveNav("workspace")}
        projects={store.projects}
        currentProjectId={store.projectId}
        onSaveCurrent={() => void store.saveCurrentProject()}
        onOpenProject={(id) => void store.openStoredProject(id)}
        onRenameProject={(id, name) => void store.renameStoredProject(id, name)}
        onDuplicateProject={(id) => void store.duplicateStoredProject(id)}
        onDeleteProject={(id) => void store.deleteStoredProject(id)}
        onExportJson={() => {
          const json = store.exportProjectJson();
          triggerFileDownload(json, `${safeFileSlug}.ascii-project.json`, "application/json");
          store.showNotice("success", "Exported project JSON.");
        }}
        onImportJson={(json) => void store.importProjectJson(json)}
      />

      <PresetsModal
        open={activeNav === "presets"}
        onClose={() => setActiveNav("workspace")}
        presets={store.allPresets}
        activePresetId={store.activePresetId}
        onApplyPreset={store.applyPreset}
        onSaveCustomPreset={store.saveCustomPreset}
        onRenameCustomPreset={store.renameCustomPreset}
        onDeleteCustomPreset={store.deleteCustomPreset}
      />

      <SettingsModal
        open={activeNav === "settings"}
        onClose={() => setActiveNav("workspace")}
        prefs={store.prefs}
        onUpdatePrefs={(patch) => store.setPrefs((p) => ({ ...p, ...patch }))}
      />

      <HelpModal
        open={activeNav === "help"}
        onClose={() => setActiveNav("workspace")}
      />
    </div>
  );
}

export default App;
