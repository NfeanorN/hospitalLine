"use client";

import Link from "next/link";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { Logo } from "@/components/Logo";
import { Card } from "@/components/ui/Card";
import { useSettings } from "@/hooks/useSettings";
import { useI18n } from "@/lib/i18n/context";
import { categoryDisplayName } from "@/lib/settings";
import {
  REG_CATEGORY_ID,
  LAB_CATEGORY_ID,
  SCREENING_CATEGORY_ID,
  FLG_CATEGORY_ID,
  PAID_CATEGORY_ID,
} from "@/lib/constants";

export default function StaffMenuPage() {
  const { t, locale } = useI18n();
  const { settings } = useSettings();

  const roles = [
    {
      href: "/staff/reg",
      title: categoryDisplayName(settings, locale, REG_CATEGORY_ID),
      desc: t.staffRegDesc,
      icon: "📋",
      accent: "#0284c7",
    },
    {
      href: "/staff/lab",
      title: categoryDisplayName(settings, locale, LAB_CATEGORY_ID),
      desc: t.staffLabDesc,
      icon: "🧪",
      accent: "#ea580c",
    },
    {
      href: "/staff/screening",
      title: categoryDisplayName(settings, locale, SCREENING_CATEGORY_ID),
      desc: t.staffScreeningDesc,
      icon: "🩺",
      accent: "#0d9488",
    },
    {
      href: "/staff/flg",
      title: categoryDisplayName(settings, locale, FLG_CATEGORY_ID),
      desc: t.staffFlgDesc,
      icon: "🩻",
      accent: "#7c3aed",
    },
    {
      href: "/staff/paid",
      title: categoryDisplayName(settings, locale, PAID_CATEGORY_ID),
      desc: t.staffPaidDesc,
      icon: "💳",
      accent: "#d97706",
    },
  ];

  return (
    <div className="app-bg min-h-screen">
      <main className="mx-auto max-w-xl px-6 py-10">
        <div className="mb-8 flex items-center justify-between">
          <Logo size="sm" />
          <LanguageSwitcher />
        </div>

        <div className="mb-2">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--primary)]">
            №7 қалалық емхана · Бухар Жырау, 14
          </p>
          <h1 className="mt-1 text-3xl font-extrabold text-[var(--fg)]">{t.staffTitle}</h1>
          <p className="mt-1 text-sm text-[var(--fg-muted)]">{t.staffChooseRole}</p>
        </div>

        <div className="mt-6 grid gap-3">
          {roles.map((role) => (
            <Link key={role.href} href={role.href}>
              <Card className="flex items-center gap-4 p-4 transition hover:-translate-y-0.5 hover:shadow-lg">
                <span
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-2xl shadow-sm"
                  style={{ backgroundColor: `${role.accent}18` }}
                >
                  {role.icon}
                </span>
                <div className="flex-1">
                  <p className="text-lg font-extrabold text-[var(--fg)]">{role.title}</p>
                  <p className="text-xs font-medium text-[var(--fg-muted)]">{role.desc}</p>
                </div>
                <span
                  className="rounded-full px-2.5 py-1 text-sm font-bold"
                  style={{ color: role.accent }}
                >
                  →
                </span>
              </Card>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}
