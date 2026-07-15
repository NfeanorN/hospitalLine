"use client";

import { LanguageSwitcher } from "./LanguageSwitcher";
import { Logo } from "./Logo";

type Props = {
  badge?: string;
  badgeColor?: string;
  title: string;
  subtitle?: string;
  dark?: boolean;
  right?: React.ReactNode;
};

export function PageHeader({
  badge,
  badgeColor = "var(--primary)",
  title,
  subtitle,
  dark = false,
  right,
}: Props) {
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
      </div>
    </header>
  );
}
