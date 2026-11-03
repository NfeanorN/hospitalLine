"use client";

import Image from "next/image";
import { useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { Logo } from "@/components/Logo";
import { TicketPrintView } from "@/components/TicketPrintView";
import { useBranch } from "@/hooks/useBranch";
import { useSettings } from "@/hooks/useSettings";
import { createTicket } from "@/lib/api";
import { branchDisplayName, categoryDisplayName } from "@/lib/settings";
import { useI18n } from "@/lib/i18n/context";
import { DEFAULT_BRANCH } from "@/lib/constants";
import type { Category, Ticket } from "@/lib/types";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

function RegIcon() {
  return (
    <svg width="34" height="34" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <rect x="9" y="3" width="6" height="4" rx="1" stroke="currentColor" strokeWidth="1.8" />
      <path d="M9 12h6M9 16h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function LabIcon() {
  return (
    <svg width="34" height="34" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M10 3h4l1 7.2a5 5 0 0 1-2.2 5.8L12 18l-.8-2a5 5 0 0 1-2.2-5.8L10 3Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M8.5 14h7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="12" cy="19" r="1.5" fill="currentColor" />
    </svg>
  );
}

function ScreeningIcon() {
  return (
    <svg width="34" height="34" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M19 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3s-3 1.34-3 3v6c0 1.66 1.34 3 3 3Z"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path
        d="M16 8h-4a4 4 0 0 0-4 4v3a5 5 0 0 0 5 5h1a5 5 0 0 0 5-5v-1"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M3 13h4M5 11v4"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function FlgIcon() {
  return (
    <svg width="34" height="34" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="3" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M12 7v10M8 10c1.5 2 2.5 2 4 2s2.5 0 4-2M8 14c1.5 1.5 2.5 1.5 4 1.5s2.5 0 4-1.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function PaidIcon() {
  return (
    <svg width="34" height="34" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="2" y="5" width="20" height="14" rx="2" stroke="currentColor" strokeWidth="1.8" />
      <path d="M2 10h20M6 15h3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

const categoryMeta: Record<
  string,
  {
    icon: React.FC;
    color: string;
    light: string;
    subtitle: { kk: string; ru: string };
    defaultRoom?: string;
  }
> = {
  a: {
    icon: RegIcon,
    color: "#0284c7",
    light: "#e0f2fe",
    subtitle: { kk: "1–4 терезелер · Ортақ кезек", ru: "Окна 1–4 · Общая очередь" },
  },
  b: {
    icon: LabIcon,
    color: "#ea580c",
    light: "#ffedd5",
    subtitle: { kk: "105, 106 кабинеттер · Қан тапсыру", ru: "Кабинеты 105, 106 · Забор крови" },
    defaultRoom: "105",
  },
  c: {
    icon: ScreeningIcon,
    color: "#0d9488",
    light: "#ccfbf1",
    subtitle: { kk: "101, 102 кабинеттер · Тексеру", ru: "Кабинеты 101, 102 · Доврачебный" },
    defaultRoom: "101",
  },
  d: {
    icon: FlgIcon,
    color: "#7c3aed",
    light: "#f3e8ff",
    subtitle: { kk: "108 кабинет · Өкпе тексеру", ru: "Кабинет 108 · Флюорография" },
    defaultRoom: "108",
  },
  e: {
    icon: PaidIcon,
    color: "#d97706",
    light: "#fef3c7",
    subtitle: { kk: "110 касса · Ақылы қызмет", ru: "Касса 110 · Платные услуги" },
    defaultRoom: "110",
  },
};

export default function KioskPage() {
  const { t, locale } = useI18n();
  const { branch, branchId } = useBranch();
  const { settings } = useSettings(branchId);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [requestPrint, setRequestPrint] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const issuingRef = useRef(false);

  const categories = useMemo(() => {
    const cats = branch?.categories ?? [];
    if (!cats.length) return DEFAULT_BRANCH.categories;
    const existingIds = new Set(cats.map((c) => c.id));
    const missing = DEFAULT_BRANCH.categories.filter((c) => !existingIds.has(c.id));
    return [...cats, ...missing];
  }, [branch]);

  async function issueTicket(cat: Category) {
    if (issuingRef.current || loadingId) return;
    issuingRef.current = true;
    setLoadingId(cat.id);
    setError(null);
    try {
      const meta = categoryMeta[cat.id];
      const created = await createTicket(branchId, cat.id, 1, meta?.defaultRoom);
      flushSync(() => {
        setTicket(created);
        setRequestPrint(true);
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : t.error);
    } finally {
      issuingRef.current = false;
      setLoadingId(null);
    }
  }

  const heroSrc = `${basePath}/brand/hero-doctor.jpg`;

  return (
    <div className="home-shell min-h-screen lg:grid lg:min-h-screen lg:grid-cols-[minmax(320px,0.75fr)_minmax(0,1.25fr)]">
      <div
        className="home-hero-photo relative order-first h-44 w-full sm:h-56 lg:order-none lg:col-start-1 lg:row-start-1 lg:h-auto lg:min-h-screen"
        aria-hidden
      >
        <Image
          src={heroSrc}
          alt=""
          fill
          priority
          sizes="(max-width: 1023px) 100vw, 40vw"
          className="object-cover"
          style={{ objectPosition: "78% center" }}
        />
        <div className="home-hero-photo-fade hidden lg:block" />
      </div>

      <main className="relative z-10 flex min-h-screen flex-col bg-[#f3f7f8] px-6 py-6 sm:px-10 sm:py-8 lg:col-start-2 lg:row-start-1 lg:px-12">
        <div className="mb-6 flex items-center justify-between gap-4">
          <Logo size="lg" mark="apple" />
          <LanguageSwitcher />
        </div>

        <section className="flex flex-1 flex-col justify-center py-2">
          <div className="flex items-center gap-2">
            <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--fg-subtle)]">
              {branchDisplayName(settings, locale)} · {locale === "kk" ? "«Қалқаман» ықшамауданы, 20" : "мкр. Калкаман, 20"}
            </p>
          </div>

          <h1 className="mt-2 text-3xl font-extrabold leading-[1.15] tracking-tight text-[var(--fg)] sm:text-4xl">
            {t.kioskTitle}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--fg-muted)] sm:text-base">
            {t.kioskSubtitle}
          </p>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat) => {
              const meta = categoryMeta[cat.id] ?? {
                icon: RegIcon,
                color: cat.color || "#0284c7",
                light: "#e0f2fe",
                subtitle: { kk: "Бөлім", ru: "Отделение" },
              };
              const Icon = meta.icon;
              const busy = loadingId === cat.id;
              const catTitle = categoryDisplayName(settings, locale, cat.id);
              const catSub = locale === "kk" ? meta.subtitle.kk : meta.subtitle.ru;

              return (
                <button
                  key={cat.id}
                  type="button"
                  disabled={!!loadingId}
                  onClick={() => issueTicket(cat)}
                  className="group flex min-h-[170px] flex-col items-start justify-between rounded-2xl border border-[var(--border)] bg-white p-5 text-left shadow-sm transition hover:-translate-y-1 hover:shadow-lg active:scale-[0.99] disabled:opacity-60"
                >
                  <div className="w-full">
                    <div className="mb-3 flex items-center justify-between">
                      <span
                        className="flex h-12 w-12 items-center justify-center rounded-xl text-white shadow-sm transition group-hover:scale-105"
                        style={{ backgroundColor: meta.color }}
                      >
                        <Icon />
                      </span>
                      <span
                        className="rounded-lg px-2.5 py-1 text-xs font-extrabold uppercase tracking-wider"
                        style={{ backgroundColor: meta.light, color: meta.color }}
                      >
                        {cat.id.toUpperCase()}
                      </span>
                    </div>

                    <span className="block text-xl font-extrabold text-[var(--fg)] sm:text-2xl leading-tight">
                      {catTitle}
                    </span>
                    <span className="mt-1 block text-xs font-semibold text-[var(--fg-muted)]">
                      {catSub}
                    </span>
                  </div>

                  <div className="mt-4 flex w-full items-center justify-between border-t border-[var(--border)] pt-3">
                    <span
                      className="text-xs font-bold uppercase tracking-wider"
                      style={{ color: meta.color }}
                    >
                      {busy ? t.printing : t.getTicket}
                    </span>
                    <span className="text-base text-[var(--fg-subtle)] transition group-hover:translate-x-1">
                      →
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {error && (
            <p className="mt-6 max-w-xl rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
              {error}
            </p>
          )}
        </section>
      </main>

      {ticket && (
        <TicketPrintView
          ticket={ticket}
          requestPrint={requestPrint}
          onDone={() => {
            setTicket(null);
            setRequestPrint(false);
          }}
        />
      )}
    </div>
  );
}
