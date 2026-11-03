import { DEFAULT_BRANCH_ID } from "./constants";
import type { BranchSettings, CabinetItem } from "./types";

export const DEFAULT_SETTINGS: BranchSettings = {
  branch_name_kk: "№7 қалалық клиникалық аурухана",
  branch_name_ru: "Городская клиническая больница №7",
  cat_reg_kk: "Тіркеу",
  cat_reg_ru: "Регистратура",
  cat_lab_kk: "Зертхана",
  cat_lab_ru: "Лаборатория",
  cat_screening_kk: "Дәрігерге дейінгі / Скрининг",
  cat_screening_ru: "Доврачебный / Скрининг",
  cat_flg_kk: "Флюорография",
  cat_flg_ru: "Флюорография",
  cat_paid_kk: "Ақылы қызметтер",
  cat_paid_ru: "Платное отделение",
  print_branch_name_kk: "№7 қалалық клиникалық аурухана",
  print_branch_name_ru: "Городская клиническая больница №7",
  print_welcome_kk: "Қош келдіңіз!",
  print_welcome_ru: "Добро пожаловать!",
  print_footer_kk: "Алматы қ., «Қалқаман» ықшамауданы, 20 · Call-орталық: +7 (727) 341-06-66",
  print_footer_ru: "г. Алматы, мкр. Калкаман, 20 · Call-центр: +7 (727) 341-06-66",
  reg_windows: [
    { id: "1", name: "1" },
    { id: "2", name: "2" },
    { id: "3", name: "3" },
    { id: "4", name: "4" },
  ],
  lab_rooms: [
    { id: "105", name: "105" },
    { id: "106", name: "106" },
  ],
  screening_rooms: [
    { id: "101", name: "101" },
    { id: "102", name: "102" },
  ],
  flg_rooms: [
    { id: "108", name: "108" },
  ],
  paid_windows: [
    { id: "110", name: "110" },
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
    if (!raw || raw.includes("филиал") || raw.includes("Филиал") || !raw.includes("№7")) {
      if (raw) localStorage.removeItem(storageKey(branchId));
      return DEFAULT_SETTINGS;
    }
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

  const screening_rooms = (input.screening_rooms ?? DEFAULT_SETTINGS.screening_rooms ?? [])
    .filter((r) => r.id.trim() && r.name.trim())
    .map((r) => ({ id: r.id.trim(), name: r.name.trim() }));

  const flg_rooms = (input.flg_rooms ?? DEFAULT_SETTINGS.flg_rooms ?? [])
    .filter((r) => r.id.trim() && r.name.trim())
    .map((r) => ({ id: r.id.trim(), name: r.name.trim() }));

  const paid_windows = (input.paid_windows ?? DEFAULT_SETTINGS.paid_windows ?? [])
    .filter((w) => w.id.trim() && w.name.trim())
    .map((w) => ({ id: w.id.trim(), name: w.name.trim() }));

  return {
    branch_name_kk:
      input.branch_name_kk?.trim() || DEFAULT_SETTINGS.branch_name_kk,
    branch_name_ru:
      input.branch_name_ru?.trim() || DEFAULT_SETTINGS.branch_name_ru,
    cat_reg_kk: input.cat_reg_kk?.trim() || DEFAULT_SETTINGS.cat_reg_kk,
    cat_reg_ru: input.cat_reg_ru?.trim() || DEFAULT_SETTINGS.cat_reg_ru,
    cat_lab_kk: input.cat_lab_kk?.trim() || DEFAULT_SETTINGS.cat_lab_kk,
    cat_lab_ru: input.cat_lab_ru?.trim() || DEFAULT_SETTINGS.cat_lab_ru,
    cat_screening_kk:
      input.cat_screening_kk?.trim() || DEFAULT_SETTINGS.cat_screening_kk,
    cat_screening_ru:
      input.cat_screening_ru?.trim() || DEFAULT_SETTINGS.cat_screening_ru,
    cat_flg_kk: input.cat_flg_kk?.trim() || DEFAULT_SETTINGS.cat_flg_kk,
    cat_flg_ru: input.cat_flg_ru?.trim() || DEFAULT_SETTINGS.cat_flg_ru,
    cat_paid_kk: input.cat_paid_kk?.trim() || DEFAULT_SETTINGS.cat_paid_kk,
    cat_paid_ru: input.cat_paid_ru?.trim() || DEFAULT_SETTINGS.cat_paid_ru,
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
    screening_rooms: screening_rooms.length ? screening_rooms : DEFAULT_SETTINGS.screening_rooms,
    flg_rooms: flg_rooms.length ? flg_rooms : DEFAULT_SETTINGS.flg_rooms,
    paid_windows: paid_windows.length ? paid_windows : DEFAULT_SETTINGS.paid_windows,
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
  if (categoryId === "c") {
    return locale === "kk"
      ? (settings.cat_screening_kk ?? "Скрининг")
      : (settings.cat_screening_ru ?? "Доврачебный / Скрининг");
  }
  if (categoryId === "d") {
    return locale === "kk"
      ? (settings.cat_flg_kk ?? "Флюорография")
      : (settings.cat_flg_ru ?? "Флюорография");
  }
  if (categoryId === "e") {
    return locale === "kk"
      ? (settings.cat_paid_kk ?? "Ақылы қызметтер")
      : (settings.cat_paid_ru ?? "Платное отделение");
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
  const next = nums.length ? Math.max(...nums) + 1 : 105;
  return String(next);
}
