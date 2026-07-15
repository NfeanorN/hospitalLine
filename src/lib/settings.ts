import { DEFAULT_BRANCH_ID } from "./constants";
import type { BranchSettings, CabinetItem } from "./types";

export const DEFAULT_SETTINGS: BranchSettings = {
  reg_windows: [
    { id: "1", name: "1" },
    { id: "2", name: "2" },
    { id: "3", name: "3" },
  ],
  lab_rooms: [
    { id: "205", name: "205" },
    { id: "206", name: "206" },
  ],
};

const STORAGE_KEY = "hospitalline-settings";

function storageKey(branchId: string) {
  return `${STORAGE_KEY}:${branchId}`;
}

export function loadSettings(branchId = DEFAULT_BRANCH_ID): BranchSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = localStorage.getItem(storageKey(branchId));
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as BranchSettings;
    return normalizeSettings(parsed);
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettingsLocal(
  settings: BranchSettings,
  branchId = DEFAULT_BRANCH_ID,
): BranchSettings {
  const normalized = normalizeSettings(settings);
  if (typeof window !== "undefined") {
    localStorage.setItem(storageKey(branchId), JSON.stringify(normalized));
    window.dispatchEvent(new Event("hospitalline-settings-update"));
  }
  return normalized;
}

export function normalizeSettings(input: BranchSettings): BranchSettings {
  const reg_windows = (input.reg_windows ?? [])
    .filter((w) => w.id.trim() && w.name.trim())
    .map((w) => ({ id: w.id.trim(), name: w.name.trim() }));

  const lab_rooms = (input.lab_rooms ?? [])
    .filter((r) => r.id.trim() && r.name.trim())
    .map((r) => ({ id: r.id.trim(), name: r.name.trim() }));

  return {
    reg_windows: reg_windows.length ? reg_windows : DEFAULT_SETTINGS.reg_windows,
    lab_rooms: lab_rooms.length ? lab_rooms : DEFAULT_SETTINGS.lab_rooms,
  };
}

export function windowLabel(settings: BranchSettings, id: string): string {
  return settings.reg_windows.find((w) => w.id === id)?.name ?? id;
}

export function roomLabel(settings: BranchSettings, roomId: string): string {
  return settings.lab_rooms.find((r) => r.id === roomId)?.name ?? roomId;
}

export function nextRegWindowId(windows: CabinetItem[]): string {
  const nums = windows
    .map((w) => parseInt(w.id, 10))
    .filter((n) => !Number.isNaN(n));
  const next = nums.length ? Math.max(...nums) + 1 : 1;
  return String(next);
}

export function nextLabRoomId(rooms: CabinetItem[]): string {
  const nums = rooms
    .map((r) => parseInt(r.id, 10))
    .filter((n) => !Number.isNaN(n));
  const next = nums.length ? Math.max(...nums) + 1 : 205;
  return String(next);
}
