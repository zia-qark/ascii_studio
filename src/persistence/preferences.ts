import {
  UserPreferencesSchema,
  type UserPreferences,
} from "@/types/settings";

const PREFS_KEY = "ascii-studio:preferences:v1";

const DEFAULT_PREFERENCES: UserPreferences = {
  rendererMode: "canvas",
  viewMode: "split",
  pixelRatio: 2,
  customPresets: [],
};

export function loadPreferences(): UserPreferences {
  try {
    if (typeof localStorage === "undefined") return DEFAULT_PREFERENCES;
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = UserPreferencesSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : DEFAULT_PREFERENCES;
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferences(prefs: UserPreferences): void {
  try {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors for lightweight preferences
  }
}
