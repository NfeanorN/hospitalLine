"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { Locale } from "./types";
import { translations } from "./translations";

type I18nContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (typeof translations)[Locale];
  branchName: (id: string) => string;
  categoryName: (id: string) => string;
  ticketLabel: (categoryId: string, room?: string) => string;
  peopleLabel: (count: number) => string;
  localeTag: string;
};

const I18nContext = createContext<I18nContextValue | null>(null);

const STORAGE_KEY = "hospitalline-locale";
const DEFAULT_LOCALE: Locale = "kk";

export function I18nProvider({
  children,
  initialLocale = DEFAULT_LOCALE,
}: {
  children: React.ReactNode;
  initialLocale?: Locale;
}) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY) as Locale | null;
    const next = saved === "ru" || saved === "kk" ? saved : null;
    if (next && next !== locale) {
      setLocaleState(next);
      document.cookie = `${STORAGE_KEY}=${next}; path=/; max-age=31536000; SameSite=Lax`;
      document.documentElement.lang = next;
    }
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    localStorage.setItem(STORAGE_KEY, next);
    document.cookie = `${STORAGE_KEY}=${next}; path=/; max-age=31536000; SameSite=Lax`;
    document.documentElement.lang = next === "kk" ? "kk" : "ru";
  }, []);

  const t = translations[locale];

  const branchName = useCallback(
    (id: string) => {
      const map: Record<string, string> = {
        "1": t.branch1,
        "2": t.branch2,
        "3": t.branch3,
      };
      return map[id] ?? `${t.branch} ${id}`;
    },
    [t],
  );

  const categoryName = useCallback(
    (id: string) => {
      const map: Record<string, string> = {
        a: t.catA,
        b: t.catB,
        c: t.catC,
        d: t.catD,
        e: t.catE,
      };
      return map[id] ?? id.toUpperCase();
    },
    [t],
  );

  const ticketLabel = useCallback(
    (categoryId: string, room?: string) => {
      const name = categoryName(categoryId);
      const trimmed = room?.trim();
      return trimmed ? `${name} — ${t.room} ${trimmed}` : name;
    },
    [categoryName, t],
  );

  const peopleLabel = useCallback(
    (count: number) => {
      if (locale === "kk") return `${count} адам`;
      if (count === 1) return "1 человек";
      if (count >= 2 && count <= 4) return `${count} человека`;
      return `${count} человек`;
    },
    [locale],
  );

  const value = useMemo(
    () => ({
      locale,
      setLocale,
      t,
      branchName,
      categoryName,
      ticketLabel,
      peopleLabel,
      localeTag: locale === "kk" ? "kk-KZ" : "ru-RU",
    }),
    [locale, setLocale, t, branchName, categoryName, ticketLabel, peopleLabel],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
}
