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
import {
  LAB_CATEGORY_ID,
  REG_CATEGORY_ID,
} from "@/lib/constants";
import { branchDisplayName, categoryDisplayName } from "@/lib/settings";
import { useI18n } from "@/lib/i18n/context";
import type { Category, Ticket } from "@/lib/types";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

function roomLoadingKey(categoryId: string, room?: string) {
  return room ? `${categoryId}:${room}` : categoryId;
}

function RegIcon() {
  return (
    <svg width="36" height="36" viewBox="0 0 24 24" fill="none" aria-hidden>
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
    <svg width="36" height="36" viewBox="0 0 24 24" fill="none" aria-hidden>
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

const categoryMeta: Record<
  string,
  { icon: typeof RegIcon; color: string; light: string }
> = {
  a: { icon: RegIcon, color: "#0b7a75", light: "#e6f6f5" },
  b: { icon: LabIcon, color: "#1d6fd8", light: "#e8f1fd" },
};

export default function KioskPage() {
  const { t, locale } = useI18n();
  const { branch, branchId } = useBranch();
  const { labRooms, settings } = useSettings(branchId);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [requestPrint, setRequestPrint] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const issuingRef = useRef(false);

  const categories = useMemo(() => {
    const list = branch?.categories ?? [];
    const reg = list.find((c) => c.id === REG_CATEGORY_ID);
    const lab = list.find((c) => c.id === LAB_CATEGORY_ID);
    return [reg, lab].filter((c): c is Category => !!c);
  }, [branch]);

  async function issueTicket(cat: Category, cabinet?: string) {
    if (issuingRef.current || loadingId) return;
    issuingRef.current = true;
    const loadKey = roomLoadingKey(cat.id, cabinet);
    setLoadingId(loadKey);
    setError(null);
    try {
      const created = await createTicket(
        branchId,
        cat.id,
        1,
        cat.id === LAB_CATEGORY_ID ? cabinet : undefined,
      );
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

  function handleRegSelect(cat: Category) {
    issueTicket(cat);
  }

  function handleLabRoomSelect(lab: Category, roomId: string) {
    issueTicket(lab, roomId);
  }

  const labCategory = categories.find((c) => c.id === LAB_CATEGORY_ID);
  const regCategory = categories.find((c) => c.id === REG_CATEGORY_ID);
  const labLabel = labCategory
    ? categoryDisplayName(settings, locale, LAB_CATEGORY_ID)
    : "";
  const heroSrc = `${basePath}/brand/hero-doctor.jpg`;

  return (
    <div className="home-shell min-h-screen lg:grid lg:min-h-screen lg:grid-cols-[minmax(320px,0.85fr)_minmax(0,1.15fr)]">
      <div
        className="home-hero-photo relative order-first h-44 w-full sm:h-56 lg:order-none lg:col-start-1 lg:row-start-1 lg:h-auto lg:min-h-screen"
        aria-hidden
      >
        <Image
          src={heroSrc}
          alt=""
          fill
          priority
          sizes="(max-width: 1023px) 100vw, 45vw"
          className="object-cover"
          style={{ objectPosition: "78% center" }}
        />
        <div className="home-hero-photo-fade hidden lg:block" />
      </div>

      <main className="relative z-10 flex min-h-screen flex-col bg-[#f3f7f8] px-6 py-8 sm:px-10 sm:py-10 lg:col-start-2 lg:row-start-1 lg:px-14">
        <div className="mb-8 flex items-center justify-between gap-4">
          <Logo size="lg" mark="apple" />
          <LanguageSwitcher />
        </div>

        <section className="flex flex-1 flex-col justify-center py-4">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[var(--fg-subtle)]">
            {branch ? branchDisplayName(settings, locale) : "HospitalLine"}
          </p>
          <h1 className="mt-3 max-w-xl text-4xl font-extrabold leading-[1.12] tracking-tight text-[var(--fg)] sm:text-5xl">
            {t.kioskTitle}
          </h1>
          <p className="mt-4 max-w-lg text-base leading-relaxed text-[var(--fg-muted)] sm:text-lg">
            {t.kioskSubtitle}
          </p>

          <div className="mt-10 grid gap-4 sm:grid-cols-2">
              {regCategory && (() => {
                const cat = regCategory;
                const busy = loadingId === roomLoadingKey(cat.id);
                const meta = categoryMeta[cat.id];
                const Icon = meta?.icon ?? RegIcon;

                return (
                  <button
                    key={cat.id}
                    type="button"
                    disabled={!!loadingId}
                    onClick={() => handleRegSelect(cat)}
                    className="group flex min-h-[200px] flex-col items-start rounded-2xl border border-[var(--border)] bg-white p-6 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.99] disabled:opacity-60 sm:min-h-[240px] sm:p-7"
                  >
                    <span
                      className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl text-white shadow-sm transition group-hover:scale-105"
                      style={{ backgroundColor: meta?.color ?? cat.color }}
                    >
                      <Icon />
                    </span>
                    <span
                      className="mb-3 block h-1 w-10 rounded-full"
                      style={{ backgroundColor: meta?.color }}
                      aria-hidden
                    />
                    <span className="text-2xl font-extrabold text-[var(--fg)] sm:text-3xl">
                      {categoryDisplayName(settings, locale, cat.id)}
                    </span>
                    <span
                      className="mt-3 text-sm font-bold uppercase tracking-wider"
                      style={{ color: meta?.color }}
                    >
                      {busy ? t.printing : t.getTicket}
                    </span>
                  </button>
                );
              })()}

              {labCategory &&
                labRooms[0] &&
                (() => {
                  const preset = labRooms[0];
                  const busy =
                    loadingId === roomLoadingKey(LAB_CATEGORY_ID, preset.id);
                  const meta = categoryMeta.b;
                  const Icon = LabIcon;

                  return (
                    <button
                      key={`lab-${preset.id}`}
                      type="button"
                      disabled={!!loadingId}
                      onClick={() => handleLabRoomSelect(labCategory, preset.id)}
                      className="group flex min-h-[200px] flex-col items-start rounded-2xl border border-[var(--border)] bg-white p-6 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.99] disabled:opacity-60 sm:min-h-[240px] sm:p-7"
                    >
                      <span
                        className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl text-white shadow-sm transition group-hover:scale-105"
                        style={{ backgroundColor: meta.color }}
                      >
                        <Icon />
                      </span>
                      <span
                        className="mb-3 block h-1 w-10 rounded-full"
                        style={{ backgroundColor: meta.color }}
                        aria-hidden
                      />
                      <span className="text-2xl font-extrabold text-[var(--fg)] sm:text-3xl">
                        {labLabel}
                      </span>
                      <span className="mt-2 text-base font-semibold text-[var(--fg-muted)]">
                        {t.room} №{preset.name}
                      </span>
                      <span
                        className="mt-3 text-sm font-bold uppercase tracking-wider"
                        style={{ color: meta.color }}
                      >
                        {busy ? t.printing : t.getTicket}
                      </span>
                    </button>
                  );
                })()}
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
