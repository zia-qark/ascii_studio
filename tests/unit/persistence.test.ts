import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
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
import { DEFAULT_SETTINGS, type StoredProject } from "@/types/settings";

function makeProject(id: string, name: string): StoredProject {
  const now = Date.now();
  return {
    schemaVersion: 1,
    id,
    name,
    createdAt: now,
    updatedAt: now,
    settings: DEFAULT_SETTINGS,
  };
}

describe("IndexedDB project persistence", () => {
  it("saves, lists, renames, duplicates, and deletes projects", async () => {
    const proj = makeProject("proj-1", "Portrait One");
    await saveProject(proj);

    const loaded = await getProject("proj-1");
    expect(loaded?.name).toBe("Portrait One");

    const renamed = await renameProject("proj-1", "Portrait Renamed");
    expect(renamed.name).toBe("Portrait Renamed");

    const copy = await duplicateProject("proj-1");
    expect(copy.name).toBe("Portrait Renamed (Copy)");
    expect(copy.id).not.toBe("proj-1");

    const all = await listProjects();
    expect(all.length).toBeGreaterThanOrEqual(2);

    await deleteProject("proj-1");
    await deleteProject(copy.id);
    expect(await getProject("proj-1")).toBeNull();
  });

  it("serializes and deserializes project config safely", () => {
    const proj = makeProject("proj-json", "JSON Test");
    const json = serializeProjectConfig(proj);
    const parsed = deserializeProjectConfig(json);
    expect(parsed.id).toBe("proj-json");
    expect(parsed.settings.columns).toBe(DEFAULT_SETTINGS.columns);
  });
});
