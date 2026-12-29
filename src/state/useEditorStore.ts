import { useCallback, useEffect, useRef, useState } from "react";
import type { RawImageBuffer } from "@/engine/imageProcessing";
import { runConversionPipeline } from "@/engine/pipeline";
import type {
  WorkerConvertRequest,
  WorkerMessageOut,
} from "@/engine/worker";
import {
  ImageIngestionError,
  loadImageFromDataUrl,
  loadImageFromFile,
} from "@/ingestion/imageLoader";
import {
  deleteProject,
  deserializeProjectConfig,
  duplicateProject,
  getProject,
  listProjects,
  renameProject,
  saveProject,
  serializeProjectConfig,
} from "@/persistence/db";
import { loadPreferences, savePreferences } from "@/persistence/preferences";
import { applyPresetToSettings, BUILTIN_PRESETS } from "@/presets/presets";
import {
  createHistory,
  pushHistory,
  redoHistory,
  undoHistory,
  type HistoryState,
} from "@/state/history";
import type { AsciiGrid, ConversionProgress } from "@/types/ascii";
import {
  DEFAULT_SETTINGS,
  type EditorSettings,
  type ImageMetadata,
  type PresetDefinition,
  type StoredProject,
  type UserPreferences,
} from "@/types/settings";

function makeId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export interface StudioNotice {
  id: string;
  type: "info" | "success" | "error";
  message: string;
}

export function useEditorStore() {
  const [prefs, setPrefs] = useState<UserPreferences>(() => loadPreferences());
  const [projectId, setProjectId] = useState<string>(() => makeId());
  const [projectName, setProjectName] = useState<string>("Untitled Artwork");
  const [history, setHistory] = useState<HistoryState<EditorSettings>>(() =>
    createHistory(DEFAULT_SETTINGS)
  );
  const [activePresetId, setActivePresetId] = useState<string>("classic-ascii");

  const [sourceBuffer, setSourceBuffer] = useState<RawImageBuffer | null>(null);
  const [sourceDataUrl, setSourceDataUrl] = useState<string | null>(null);
  const [imageMeta, setImageMeta] = useState<ImageMetadata | null>(null);

  const [asciiGrid, setAsciiGrid] = useState<AsciiGrid | null>(null);
  const [isConverting, setIsConverting] = useState<boolean>(false);
  const [progress, setProgress] = useState<ConversionProgress | null>(null);
  const [projects, setProjects] = useState<StoredProject[]>([]);
  const [notice, setNotice] = useState<StudioNotice | null>(null);

  const workerRef = useRef<Worker | null>(null);
  const requestIdRef = useRef<number>(0);
  const debounceTimerRef = useRef<number | null>(null);

  const settings = history.present;

  const showNotice = useCallback(
    (type: StudioNotice["type"], message: string) => {
      const id = makeId();
      setNotice({ id, type, message });
      window.setTimeout(() => {
        setNotice((curr) => (curr?.id === id ? null : curr));
      }, 4500);
    },
    []
  );

  // Persist lightweight preferences
  useEffect(() => {
    savePreferences(prefs);
  }, [prefs]);

  // Load recent projects list on mount
  const refreshProjects = useCallback(async () => {
    try {
      const items = await listProjects();
      setProjects(items);
    } catch {
      // IndexedDB may be unavailable in restricted contexts
    }
  }, []);

  useEffect(() => {
    void refreshProjects();
  }, [refreshProjects]);

  // Initialize Web Worker
  useEffect(() => {
    if (typeof Worker === "undefined") return;
    try {
      const worker = new Worker(
        new URL("../engine/worker.ts", import.meta.url),
        { type: "module" }
      );
      worker.onmessage = (event: MessageEvent<WorkerMessageOut>) => {
        const msg = event.data;
        if (msg.type === "progress") {
          if (msg.progress.requestId === requestIdRef.current) {
            setProgress(msg.progress);
          }
          return;
        }
        if (msg.type === "result") {
          if (msg.requestId === requestIdRef.current) {
            setAsciiGrid(msg.grid);
            setIsConverting(false);
            setProgress(null);
          }
          return;
        }
        if (msg.type === "error") {
          if (msg.requestId === requestIdRef.current) {
            setIsConverting(false);
            setProgress(null);
            showNotice("error", msg.message);
          }
        }
      };
      workerRef.current = worker;
      return () => {
        worker.terminate();
        workerRef.current = null;
      };
    } catch {
      workerRef.current = null;
    }
  }, [showNotice]);

  // Trigger conversion whenever sourceBuffer or settings change
  useEffect(() => {
    if (!sourceBuffer) {
      setAsciiGrid(null);
      setIsConverting(false);
      return;
    }

    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
    }

    const reqId = ++requestIdRef.current;
    setIsConverting(true);

    debounceTimerRef.current = window.setTimeout(() => {
      if (workerRef.current) {
        const copy = new Uint8ClampedArray(sourceBuffer.data);
        const payload: WorkerConvertRequest = {
          type: "convert",
          requestId: reqId,
          width: sourceBuffer.width,
          height: sourceBuffer.height,
          buffer: copy.buffer,
          settings,
        };
        workerRef.current.postMessage(payload, [copy.buffer]);
      } else {
        try {
          const grid = runConversionPipeline(sourceBuffer, settings);
          if (reqId === requestIdRef.current) {
            setAsciiGrid(grid);
            setIsConverting(false);
            setProgress(null);
          }
        } catch (err) {
          if (reqId === requestIdRef.current) {
            setIsConverting(false);
            showNotice(
              "error",
              err instanceof Error ? err.message : "Conversion failed."
            );
          }
        }
      }
    }, 35);

    return () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
    };
  }, [sourceBuffer, settings, showNotice]);

  const updateSettings = useCallback(
    (patch: Partial<EditorSettings>, groupKey?: string) => {
      setHistory((prev) =>
        pushHistory(prev, { ...prev.present, ...patch }, groupKey)
      );
    },
    []
  );

  const undo = useCallback(() => {
    setHistory((prev) => undoHistory(prev));
  }, []);

  const redo = useCallback(() => {
    setHistory((prev) => redoHistory(prev));
  }, []);

  const resetSettings = useCallback(() => {
    setHistory((prev) => pushHistory(prev, DEFAULT_SETTINGS));
    setActivePresetId("classic-ascii");
    showNotice("info", "Settings reset to defaults.");
  }, [showNotice]);

  const applyPreset = useCallback(
    (preset: PresetDefinition) => {
      setHistory((prev) =>
        pushHistory(prev, applyPresetToSettings(prev.present, preset))
      );
      setActivePresetId(preset.id);
      showNotice("info", `Applied preset: ${preset.name}`);
    },
    [showNotice]
  );

  const saveCustomPreset = useCallback(
    (name: string, description = "Custom user preset") => {
      const trimmed = name.trim();
      if (!trimmed) return;
      const newPreset: PresetDefinition = {
        id: `custom-${makeId()}`,
        name: trimmed,
        description,
        isBuiltIn: false,
        patch: { ...settings },
      };
      setPrefs((prev) => ({
        ...prev,
        customPresets: [
          ...prev.customPresets,
          {
            id: newPreset.id,
            name: newPreset.name,
            description: newPreset.description,
            isBuiltIn: false,
            patch: newPreset.patch,
          },
        ],
      }));
      setActivePresetId(newPreset.id);
      showNotice("success", `Saved custom preset "${trimmed}".`);
    },
    [settings, showNotice]
  );

  const renameCustomPreset = useCallback((id: string, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setPrefs((prev) => ({
      ...prev,
      customPresets: prev.customPresets.map((p) =>
        p.id === id ? { ...p, name: trimmed } : p
      ),
    }));
  }, []);

  const deleteCustomPreset = useCallback((id: string) => {
    setPrefs((prev) => ({
      ...prev,
      customPresets: prev.customPresets.filter((p) => p.id !== id),
    }));
  }, []);

  const ingestFile = useCallback(
    async (file: File) => {
      try {
        const loaded = await loadImageFromFile(file);
        setSourceBuffer(loaded.buffer);
        setSourceDataUrl(loaded.dataUrl);
        setImageMeta(loaded.metadata);
        if (projectName === "Untitled Artwork") {
          const baseName = file.name.replace(/\.[^.]+$/, "");
          if (baseName) setProjectName(baseName);
        }
        if (loaded.metadata.wasDownscaled) {
          showNotice(
            "info",
            `Large image (${loaded.metadata.originalWidth}×${loaded.metadata.originalHeight}) downscaled to ${loaded.metadata.width}×${loaded.metadata.height} for responsive editing.`
          );
        } else {
          showNotice("success", `Loaded ${file.name}`);
        }
      } catch (err) {
        const msg =
          err instanceof ImageIngestionError
            ? err.message
            : "Could not load image file.";
        showNotice("error", msg);
      }
    },
    [projectName, showNotice]
  );

  const removeImage = useCallback(() => {
    setSourceBuffer(null);
    setSourceDataUrl(null);
    setImageMeta(null);
    setAsciiGrid(null);
  }, []);

  const newProject = useCallback(() => {
    setProjectId(makeId());
    setProjectName("Untitled Artwork");
    setHistory(createHistory(DEFAULT_SETTINGS));
    setActivePresetId("classic-ascii");
    removeImage();
    showNotice("info", "Created new project.");
  }, [removeImage, showNotice]);

  const saveCurrentProject = useCallback(async () => {
    try {
      const now = Date.now();
      const existing = await getProject(projectId).catch(() => null);
      const record: StoredProject = {
        schemaVersion: 1,
        id: projectId,
        name: projectName.trim() || "Untitled Artwork",
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
        settings,
        imageName: imageMeta?.name,
        imageMimeType: imageMeta?.mimeType,
        imageDataUrl: sourceDataUrl ?? undefined,
        imageWidth: imageMeta?.width,
        imageHeight: imageMeta?.height,
      };
      await saveProject(record);
      await refreshProjects();
      showNotice("success", `Saved "${record.name}"`);
    } catch (err) {
      showNotice(
        "error",
        err instanceof Error ? err.message : "Failed to save project."
      );
    }
  }, [
    projectId,
    projectName,
    settings,
    imageMeta,
    sourceDataUrl,
    refreshProjects,
    showNotice,
  ]);

  const openStoredProject = useCallback(
    async (id: string) => {
      try {
        const proj = await getProject(id);
        if (!proj) {
          showNotice("error", "Project not found.");
          return;
        }
        setProjectId(proj.id);
        setProjectName(proj.name);
        setHistory(createHistory(proj.settings));

        if (proj.imageDataUrl) {
          const loaded = await loadImageFromDataUrl(
            proj.imageDataUrl,
            proj.imageName || proj.name,
            proj.imageMimeType || "image/png"
          );
          setSourceBuffer(loaded.buffer);
          setSourceDataUrl(loaded.dataUrl);
          setImageMeta(loaded.metadata);
        } else {
          removeImage();
        }
        showNotice("success", `Opened "${proj.name}"`);
      } catch (err) {
        showNotice(
          "error",
          err instanceof Error ? err.message : "Failed to open project."
        );
      }
    },
    [removeImage, showNotice]
  );

  const renameStoredProject = useCallback(
    async (id: string, newName: string) => {
      try {
        const updated = await renameProject(id, newName);
        if (id === projectId) setProjectName(updated.name);
        await refreshProjects();
      } catch (err) {
        showNotice(
          "error",
          err instanceof Error ? err.message : "Failed to rename project."
        );
      }
    },
    [projectId, refreshProjects, showNotice]
  );

  const duplicateStoredProject = useCallback(
    async (id: string) => {
      try {
        await duplicateProject(id);
        await refreshProjects();
        showNotice("success", "Project duplicated.");
      } catch (err) {
        showNotice(
          "error",
          err instanceof Error ? err.message : "Failed to duplicate project."
        );
      }
    },
    [refreshProjects, showNotice]
  );

  const deleteStoredProject = useCallback(
    async (id: string) => {
      try {
        await deleteProject(id);
        await refreshProjects();
        showNotice("info", "Project deleted.");
      } catch (err) {
        showNotice(
          "error",
          err instanceof Error ? err.message : "Failed to delete project."
        );
      }
    },
    [refreshProjects, showNotice]
  );

  const exportProjectJson = useCallback((): string => {
    const now = Date.now();
    const record: StoredProject = {
      schemaVersion: 1,
      id: projectId,
      name: projectName.trim() || "Untitled Artwork",
      createdAt: now,
      updatedAt: now,
      settings,
      imageName: imageMeta?.name,
      imageMimeType: imageMeta?.mimeType,
      imageDataUrl: sourceDataUrl ?? undefined,
      imageWidth: imageMeta?.width,
      imageHeight: imageMeta?.height,
    };
    return serializeProjectConfig(record);
  }, [projectId, projectName, settings, imageMeta, sourceDataUrl]);

  const importProjectJson = useCallback(
    async (json: string) => {
      try {
        const proj = deserializeProjectConfig(json);
        const imported: StoredProject = {
          ...proj,
          id: makeId(),
          updatedAt: Date.now(),
        };
        await saveProject(imported);
        await refreshProjects();
        await openStoredProject(imported.id);
      } catch (err) {
        showNotice(
          "error",
          err instanceof Error ? err.message : "Invalid project JSON."
        );
      }
    },
    [openStoredProject, refreshProjects, showNotice]
  );

  const allPresets: PresetDefinition[] = [
    ...BUILTIN_PRESETS,
    ...prefs.customPresets,
  ];

  return {
    prefs,
    setPrefs,
    projectId,
    projectName,
    setProjectName,
    settings,
    updateSettings,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    undo,
    redo,
    resetSettings,
    allPresets,
    activePresetId,
    applyPreset,
    saveCustomPreset,
    renameCustomPreset,
    deleteCustomPreset,
    sourceBuffer,
    sourceDataUrl,
    imageMeta,
    asciiGrid,
    isConverting,
    progress,
    ingestFile,
    removeImage,
    projects,
    newProject,
    saveCurrentProject,
    openStoredProject,
    renameStoredProject,
    duplicateStoredProject,
    deleteStoredProject,
    exportProjectJson,
    importProjectJson,
    notice,
    showNotice,
    dismissNotice: () => setNotice(null),
  };
}
