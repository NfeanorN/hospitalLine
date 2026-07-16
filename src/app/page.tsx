"use client";

import Image from "next/image";
import Link from "next/link";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { Logo } from "@/components/Logo";
import { useI18n } from "@/lib/i18n/context";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export default function HomePage() {
  const { t } = useI18n();

  const modules = [
    {
      href: "/kiosk",
      title: t.moduleKiosk,
      desc: t.moduleKioskDesc,
      accent: "#0b7a75",
    },
    {
      href: "/staff",
      title: t.moduleStaff,
      desc: t.moduleStaffDesc,
      accent: "#1d6fd8",
    },
    {
      href: "/display",
      title: t.moduleDisplay,
      desc: t.moduleDisplayDesc,
      accent: "#0f766e",
    },
  ];

  const heroSrc = `${basePath}/brand/hero-doctor.jpg`;

  return (
    <div className="home-shell min-h-screen lg:grid lg:min-h-screen lg:grid-cols-[minmax(320px,0.9fr)_minmax(0,1fr)]">
      <div
        className="home-hero-photo relative order-first h-52 w-full sm:h-64 lg:order-none lg:col-start-1 lg:row-start-1 lg:h-auto lg:min-h-screen"
        aria-hidden
      >
        <Image
          src={heroSrc}
          alt=""
          fill
          priority
          sizes="(max-width: 1023px) 100vw, 50vw"
          className="object-cover"
          style={{ objectPosition: "78% center" }}
        />
        <div className="home-hero-photo-fade home-hero-photo-fade-right hidden lg:block" />
      </div>

      <main className="relative z-10 flex min-h-screen flex-col bg-[#f3f7f8] px-6 py-8 sm:px-10 sm:py-10 lg:col-start-2 lg:row-start-1 lg:px-14">
        <div className="mb-10 flex items-center justify-between gap-4">
          <Logo size="lg" mark="apple" />
          <LanguageSwitcher />
        </div>

        <section className="flex flex-1 flex-col justify-center py-6">
          <h1 className="max-w-xl text-4xl font-extrabold leading-[1.12] tracking-tight text-[var(--fg)] sm:text-5xl">
            {t.homeTitle1}
            <span className="mt-1 block text-[var(--primary)]">{t.homeTitle2}</span>
          </h1>
          <p className="mt-5 max-w-lg text-base leading-relaxed text-[var(--fg-muted)] sm:text-lg">
            {t.homeSubtitle}
          </p>

          <div className="mt-10 grid gap-3 sm:grid-cols-3">
            {modules.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="group rounded-2xl border border-[var(--border)] bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
              >
                <span
                  className="mb-4 block h-1 w-10 rounded-full"
                  style={{ backgroundColor: item.accent }}
                  aria-hidden
                />
                <span className="block text-lg font-extrabold text-[var(--fg)]">
                  {item.title}
                </span>
                <span className="mt-1.5 block text-sm leading-snug text-[var(--fg-muted)]">
                  {item.desc}
                </span>
                <span
                  className="mt-4 inline-block text-xs font-bold uppercase tracking-wider"
                  style={{ color: item.accent }}
                >
                  {t.open}
                </span>
              </Link>
            ))}
          </div>
        </section>

        <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-5 text-sm text-[var(--fg-subtle)]">
          <span>{t.footer}</span>
          <Link
            href="/admin"
            className="font-semibold text-[var(--primary)] hover:underline"
          >
            ⚙ {t.adminLink}
          </Link>
        </footer>
      </main>
    </div>
  );
}
