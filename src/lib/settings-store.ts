import { create } from "zustand";

export type StorageMode = "cloud" | "gdrive";

interface StorageConfig {
  mode: StorageMode;
  gdriveClientId: string;
  gdriveFolderId: string;
}

interface SettingsState {
  storage: StorageConfig;
  setStorageMode: (mode: StorageMode) => void;
  setGdriveClientId: (id: string) => void;
  setGdriveFolderId: (id: string) => void;
}

const STORAGE_KEY = "qr-app-settings";

function loadSettings(): StorageConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { mode: "cloud", gdriveClientId: "", gdriveFolderId: "" };
}

function saveSettings(config: StorageConfig) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
}

export const useSettings = create<SettingsState>((set, get) => ({
  storage: loadSettings(),
  setStorageMode: (mode) => {
    const next = { ...get().storage, mode };
    saveSettings(next);
    set({ storage: next });
  },
  setGdriveClientId: (gdriveClientId) => {
    const next = { ...get().storage, gdriveClientId };
    saveSettings(next);
    set({ storage: next });
  },
  setGdriveFolderId: (gdriveFolderId) => {
    const next = { ...get().storage, gdriveFolderId };
    saveSettings(next);
    set({ storage: next });
  },
}));
