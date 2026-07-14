"use client";

import Link from "next/link";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { Logo } from "./Logo";
import { useI18n } from "@/lib/i18n/context";

type Props = {
  badge?: string;
  badgeColor?: string;
  title: string;
  subtitle?: string;
  backHref?: string;
  showBack?: boolean;
  dark?: boolean;
  right?: React.ReactNode;
};

export function PageHeader({
  badge,
  badgeColor = "var(--primary)",
  title,
  subtitle,
  backHref = "/",
  showBack = true,
  dark = false,
  right,
}: Props) {
  const { t } = useI18n();

  return (
    <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
      <div className="space-y-4">
        <Logo size="sm" variant={dark ? "dark" : "light"} />
        <div>
          {badge && (
            <span
              className="mb-2 inline-block rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-white"
              style={{ backgroundColor: badgeColor }}
            >
              {badge}
            </span>
          )}
          <h1
            className={`text-3xl font-extrabold tracking-tight sm:text-4xl ${
              dark ? "text-white" : "text-[var(--fg)]"
            }`}
          >
            {title}
          </h1>
          {subtitle && (
            <p
              className={`mt-2 max-w-xl text-base ${
                dark ? "text-white/60" : "text-[var(--fg-muted)]"
              }`}
            >
              {subtitle}
            </p>
          )}
        </div>
      </div>
      <div className="flex items-center gap-3">
        {right}
        <LanguageSwitcher dark={dark} />
        {showBack && (
          <Link
            href={backHref}
            className={`rounded-full border px-4 py-2 text-sm font-semibold transition hover:scale-[1.02] ${
              dark
                ? "border-white/15 bg-white/5 text-white/80 hover:bg-white/10 hover:text-white"
                : "border-[var(--border)] bg-white text-[var(--fg-muted)] hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
            }`}
          >
            ← {t.backHome}
          </Link>
        )}
      </div>
    </header>
  );
}
