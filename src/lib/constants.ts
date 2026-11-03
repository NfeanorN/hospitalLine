import type { Branch } from "./types";

export const DEFAULT_BRANCH_ID = "1";

export const REG_CATEGORY_ID = "a";
export const LAB_CATEGORY_ID = "b";
export const SCREENING_CATEGORY_ID = "c";
export const FLG_CATEGORY_ID = "d";
export const PAID_CATEGORY_ID = "e";

export const DEFAULT_BRANCH: Branch = {
  id: DEFAULT_BRANCH_ID,
  name: "№7 қалалық емхана — Бұқар Жырау, 14",
  name_kk: "№7 қалалық емхана — Бұқар Жырау, 14",
  name_ru: "Городская поликлиника №7 — Бухар Жырау, 14",
  address: "г. Алматы, бульвар Бухар Жырау, 14",
  categories: [
    { id: REG_CATEGORY_ID, label: "Регистратура", color: "#0284c7" },
    { id: LAB_CATEGORY_ID, label: "Лаборатория", color: "#ea580c" },
    { id: SCREENING_CATEGORY_ID, label: "Доврачебный / Скрининг", color: "#0d9488" },
    { id: FLG_CATEGORY_ID, label: "Флюорография", color: "#7c3aed" },
    { id: PAID_CATEGORY_ID, label: "Платное отделение", color: "#d97706" },
  ],
};
