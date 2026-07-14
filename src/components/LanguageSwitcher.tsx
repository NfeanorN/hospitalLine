"use client";

import { useI18n } from "@/lib/i18n/context";
import type { Locale } from "@/lib/i18n/types";

type Props = {
  dark?: boolean;
  className?: string;
};

export function LanguageSwitcher({ dark = false, className = "" }: Props) {
  const { locale, setLocale } = useI18n();

  const langs: { id: Locale; label: string }[] = [
    { id: "kk", label: "ҚАЗ" },
    { id: "ru", label: "РУС" },
  ];

  return (
    <div
      className={`inline-flex rounded-full border p-1 ${
        dark
          ? "border-white/12 bg-white/6"
          : "border-[var(--border)] bg-white shadow-sm"
      } ${className}`}
    >
      {langs.map((lang) => (
        <button
          key={lang.id}
          type="button"
          onClick={() => setLocale(lang.id)}
          className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold tracking-wide transition ${
            locale === lang.id
              ? dark
                ? "bg-white text-[var(--fg)] shadow"
                : "bg-[var(--primary)] text-white shadow-sm"
              : dark
                ? "text-white/50 hover:text-white/80"
                : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
          }`}
        >
          {lang.label}
        </button>
      ))}
    </div>
  );
}
