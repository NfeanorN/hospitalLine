"use client";

import Link from "next/link";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { Logo } from "@/components/Logo";
import { Card } from "@/components/ui/Card";
import { useSettings } from "@/hooks/useSettings";
import { useI18n } from "@/lib/i18n/context";
import { categoryDisplayName } from "@/lib/settings";
import { REG_CATEGORY_ID, LAB_CATEGORY_ID } from "@/lib/constants";

export default function StaffMenuPage() {
  const { t, locale } = useI18n();
  const { settings } = useSettings();

  const roles = [
    {
      href: "/staff/reg",
      title: categoryDisplayName(settings, locale, REG_CATEGORY_ID),
      desc: t.staffRegDesc,
      icon: "📋",
      accent: "#2563eb",
    },
    {
      href: "/staff/lab",
      title: categoryDisplayName(settings, locale, LAB_CATEGORY_ID),
      desc: t.staffLabDesc,
      icon: "🧪",
      accent: "#ea580c",
    },
  ];

  return (
    <div className="app-bg min-h-screen">
      <main className="mx-auto max-w-lg px-6 py-10">
        <div className="mb-8 flex items-center justify-between">
          <Logo size="sm" />
          <LanguageSwitcher />
        </div>

        <h1 className="text-3xl font-extrabold text-[var(--fg)]">{t.staffTitle}</h1>
        <p className="mt-2 text-[var(--fg-muted)]">{t.staffChooseRole}</p>

        <div className="mt-8 grid gap-4">
          {roles.map((role) => (
            <Link key={role.href} href={role.href}>
              <Card className="flex items-center gap-5 transition hover:-translate-y-0.5 hover:shadow-lg">
                <span className="text-4xl">{role.icon}</span>
                <div>
                  <p className="text-xl font-extrabold text-[var(--fg)]">{role.title}</p>
                  <p className="mt-1 text-sm text-[var(--fg-muted)]">{role.desc}</p>
                </div>
                <span className="ml-auto text-2xl text-[var(--fg-subtle)]">→</span>
              </Card>
            </Link>
          ))}
        </div>

      </main>
    </div>
  );
}
