import { DEFAULT_BRANCH_ID } from "./constants";
import type { BranchSettings, CabinetItem } from "./types";

export const DEFAULT_SETTINGS: BranchSettings = {
  branch_name_kk: "1-филиал — Орталық",
  branch_name_ru: "Филиал №1 — Центральный",
  cat_reg_kk: "Тіркеу",
  cat_reg_ru: "Регистратура",
  cat_lab_kk: "Зертхана",
  cat_lab_ru: "Лаборатория",
  print_branch_name_kk: "25 қалалық емхана",
  print_branch_name_ru: "25 городская поликлиника",
  print_welcome_kk: "Қош келдіңіз",
  print_welcome_ru: "Добро пожаловать",
  print_footer_kk: "Күту залындағы экранда шақыруды күтіңіз",
  print_footer_ru: "Ожидайте вызова на экране в зале ожидания",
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
    branch_name_kk:
      input.branch_name_kk?.trim() || DEFAULT_SETTINGS.branch_name_kk,
    branch_name_ru:
      input.branch_name_ru?.trim() || DEFAULT_SETTINGS.branch_name_ru,
    cat_reg_kk: input.cat_reg_kk?.trim() || DEFAULT_SETTINGS.cat_reg_kk,
    cat_reg_ru: input.cat_reg_ru?.trim() || DEFAULT_SETTINGS.cat_reg_ru,
    cat_lab_kk: input.cat_lab_kk?.trim() || DEFAULT_SETTINGS.cat_lab_kk,
    cat_lab_ru: input.cat_lab_ru?.trim() || DEFAULT_SETTINGS.cat_lab_ru,
    print_branch_name_kk:
      input.print_branch_name_kk?.trim() || DEFAULT_SETTINGS.print_branch_name_kk,
    print_branch_name_ru:
      input.print_branch_name_ru?.trim() || DEFAULT_SETTINGS.print_branch_name_ru,
    print_welcome_kk:
      input.print_welcome_kk?.trim() || DEFAULT_SETTINGS.print_welcome_kk,
    print_welcome_ru:
      input.print_welcome_ru?.trim() || DEFAULT_SETTINGS.print_welcome_ru,
    print_footer_kk:
      input.print_footer_kk?.trim() || DEFAULT_SETTINGS.print_footer_kk,
    print_footer_ru:
      input.print_footer_ru?.trim() || DEFAULT_SETTINGS.print_footer_ru,
    reg_windows: reg_windows.length ? reg_windows : DEFAULT_SETTINGS.reg_windows,
    lab_rooms: lab_rooms.length ? lab_rooms : DEFAULT_SETTINGS.lab_rooms,
  };
}

export function branchDisplayName(
  settings: BranchSettings,
  locale: "kk" | "ru",
): string {
  return locale === "kk" ? settings.branch_name_kk : settings.branch_name_ru;
}

export function categoryDisplayName(
  settings: BranchSettings,
  locale: "kk" | "ru",
  categoryId: string,
): string {
  if (categoryId === "a") {
    return locale === "kk" ? settings.cat_reg_kk : settings.cat_reg_ru;
  }
  if (categoryId === "b") {
    return locale === "kk" ? settings.cat_lab_kk : settings.cat_lab_ru;
  }
  return categoryId.toUpperCase();
}

export function ticketDisplayLabel(
  settings: BranchSettings,
  locale: "kk" | "ru",
  categoryId: string,
  room?: string,
  roomLabelText = "Бөлме",
): string {
  const name = categoryDisplayName(settings, locale, categoryId);
  const trimmed = room?.trim();
  return trimmed ? `${name} — ${roomLabelText} ${trimmed}` : name;
}

export function printBranchName(
  settings: BranchSettings,
  locale: "kk" | "ru",
): string {
  return locale === "kk"
    ? settings.print_branch_name_kk
    : settings.print_branch_name_ru;
}

export function printWelcome(
  settings: BranchSettings,
  locale: "kk" | "ru",
): string {
  return locale === "kk" ? settings.print_welcome_kk : settings.print_welcome_ru;
}

export function printFooter(
  settings: BranchSettings,
  locale: "kk" | "ru",
): string {
  return locale === "kk" ? settings.print_footer_kk : settings.print_footer_ru;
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
