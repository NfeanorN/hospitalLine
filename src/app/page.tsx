"use client";

import Link from "next/link";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { Logo } from "@/components/Logo";
import { Card } from "@/components/ui/Card";
import { useI18n } from "@/lib/i18n/context";

export default function HomePage() {
  const { t } = useI18n();

  const modules = [
    {
      href: "/kiosk",
      title: t.moduleKiosk,
      desc: t.moduleKioskDesc,
      icon: "🎫",
      accent: "#0b7a75",
      bg: "linear-gradient(135deg, #e6f6f5 0%, #d4f0ef 100%)",
    },
    {
      href: "/staff",
      title: t.moduleStaff,
      desc: t.moduleStaffDesc,
      icon: "👨‍⚕️",
      accent: "#1d6fd8",
      bg: "linear-gradient(135deg, #e8f1fd 0%, #d6e6fa 100%)",
    },
    {
      href: "/display",
      title: t.moduleDisplay,
      desc: t.moduleDisplayDesc,
      icon: "📺",
      accent: "#7c3aed",
      bg: "linear-gradient(135deg, #f0ebff 0%, #e4dbfc 100%)",
    },
    {
      href: "/status",
      title: t.moduleStatus,
      desc: t.moduleStatusDesc,
      icon: "📱",
      accent: "#d97706",
      bg: "linear-gradient(135deg, #fef6e8 0%, #fdecd0 100%)",
    },
  ];

  const steps = [
    { num: "01", text: t.step1 },
    { num: "02", text: t.step2 },
    { num: "03", text: t.step3 },
    { num: "04", text: t.step4 },
  ];

  return (
    <div className="app-bg min-h-screen">
      <main className="mx-auto max-w-6xl px-6 py-10 sm:py-14">
        <div className="mb-6 flex justify-end">
          <LanguageSwitcher />
        </div>

        <header className="mb-14 text-center">
          <div className="mb-8 flex justify-center">
            <Logo size="lg" />
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight text-[var(--fg)] sm:text-5xl lg:text-6xl">
            {t.homeTitle1}
            <span className="block bg-gradient-to-r from-[var(--primary)] to-[var(--accent)] bg-clip-text text-transparent">
              {t.homeTitle2}
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-[var(--fg-muted)]">
            {t.homeSubtitle}
          </p>
        </header>

        <div className="grid gap-5 sm:grid-cols-2">
          {modules.map((item, i) => (
            <Link
              key={item.href}
              href={item.href}
              className="group animate-fade-up rounded-[var(--radius-xl)] border border-white/80 p-6 shadow-md transition hover:-translate-y-1 hover:shadow-xl"
              style={{
                background: item.bg,
                animationDelay: `${i * 80}ms`,
              }}
            >
              <div className="flex items-start justify-between">
                <span className="text-4xl">{item.icon}</span>
                <span
                  className="rounded-full px-3 py-1 text-xs font-bold text-white"
                  style={{ backgroundColor: item.accent }}
                >
                  {t.open}
                </span>
              </div>
              <h2 className="mt-5 text-2xl font-extrabold text-[var(--fg)]">
                {item.title}
              </h2>
              <p className="mt-2 text-[var(--fg-muted)]">{item.desc}</p>
            </Link>
          ))}
        </div>

        <Card className="mt-10" padding="lg">
          <h3 className="text-lg font-extrabold text-[var(--fg)]">{t.howItWorks}</h3>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step) => (
              <div
                key={step.num}
                className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-5"
              >
                <span className="ticket-number text-2xl font-extrabold text-[var(--primary)]">
                  {step.num}
                </span>
                <p className="mt-3 text-sm leading-relaxed text-[var(--fg-muted)]">
                  {step.text}
                </p>
              </div>
            ))}
          </div>
        </Card>

        <footer className="mt-10 text-center text-sm text-[var(--fg-subtle)]">
          {t.footer}
        </footer>
      </main>
    </div>
  );
}
