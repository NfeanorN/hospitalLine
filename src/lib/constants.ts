import type { Branch } from "./types";

export const DEFAULT_BRANCH_ID = "1";

export const REG_CATEGORY_ID = "a";
export const LAB_CATEGORY_ID = "b";

export const LAB_ROOM_PRESETS = ["205", "206"];

export const DEFAULT_BRANCH: Branch = {
  id: DEFAULT_BRANCH_ID,
  name: "Филиал №1 — Центральный",
  categories: [
    { id: REG_CATEGORY_ID, label: "Регистратура", color: "#2563eb" },
    { id: LAB_CATEGORY_ID, label: "Лаборатория", color: "#ea580c" },
  ],
};
