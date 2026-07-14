"use client";

import { useMemo, useState } from "react";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { Logo } from "@/components/Logo";
import { TicketPrintView } from "@/components/TicketPrintView";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useBranch } from "@/hooks/useBranch";
import { createTicket } from "@/lib/api";
import {
  DEFAULT_BRANCH_ID,
  LAB_CATEGORY_ID,
  LAB_ROOM_PRESETS,
  REG_CATEGORY_ID,
} from "@/lib/constants";
import { useI18n } from "@/lib/i18n/context";
import type { Category, Ticket } from "@/lib/types";

type View = "main" | "lab-room";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

function RegIcon() {
  return (
    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" aria-hidden>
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
    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" aria-hidden>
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
  { icon: typeof RegIcon; gradient: string; glow: string }
> = {
  a: {
    icon: RegIcon,
    gradient: "linear-gradient(145deg, #2563eb 0%, #1d4ed8 100%)",
    glow: "rgba(37, 99, 235, 0.25)",
  },
  b: {
    icon: LabIcon,
    gradient: "linear-gradient(145deg, #ea580c 0%, #c2410c 100%)",
    glow: "rgba(234, 88, 12, 0.25)",
  },
};

export default function KioskPage() {
  const { t, branchName, categoryName, ticketLabel } = useI18n();
  const { branch, apiOnline } = useBranch();
  const [view, setView] = useState<View>("main");
  const [room, setRoom] = useState("");
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [activeCategory, setActiveCategory] = useState<Category | null>(null);
  const [error, setError] = useState<string | null>(null);

  const categories = useMemo(() => {
    const list = branch?.categories ?? [];
    const reg = list.find((c) => c.id === REG_CATEGORY_ID);
    const lab = list.find((c) => c.id === LAB_CATEGORY_ID);
    return [reg, lab].filter((c): c is Category => !!c);
  }, [branch]);

  async function issueTicket(cat: Category, cabinet?: string) {
    setLoadingId(cat.id);
    setError(null);
    try {
      const created = await createTicket(
        DEFAULT_BRANCH_ID,
        cat.id,
        1,
        cat.id === LAB_CATEGORY_ID ? cabinet : undefined,
      );
      setActiveCategory(cat);
      setTicket(created);
      setView("main");
      setRoom("");
    } catch (err) {
      setError(err instanceof Error ? err.message : t.error);
    } finally {
      setLoadingId(null);
    }
  }

  function handleSelect(cat: Category) {
    if (cat.id === LAB_CATEGORY_ID) {
      setRoom("");
      setError(null);
      setView("lab-room");
      return;
    }
    issueTicket(cat);
  }

  function handleLabConfirm() {
    const lab = categories.find((c) => c.id === LAB_CATEGORY_ID);
    const trimmed = room.trim();
    if (!lab || !trimmed) return;
    issueTicket(lab, trimmed);
  }

  const labCategory = categories.find((c) => c.id === LAB_CATEGORY_ID);

  return (
    <div className="kiosk-hero">
      <div
        className="kiosk-hero-bg"
        style={{
          backgroundImage: `url(${basePath}/images/kiosk-bg.jpg)`,
        }}
        aria-hidden
      />

      <main className="kiosk-hero-content mx-auto flex min-h-screen max-w-4xl flex-col px-6 py-8 sm:py-10">
        <div className="mb-10 flex items-center justify-between">
          <Logo size="sm" />
          <LanguageSwitcher />
        </div>

        <header className="kiosk-float mb-10 text-center">
          <p className="text-sm font-bold uppercase tracking-[0.28em] text-[var(--primary)]">
            HospitalLine
          </p>
          <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-[var(--fg)] sm:text-6xl">
            {t.kioskTitle}
          </h1>
          <p className="mx-auto mt-4 max-w-md text-lg text-[var(--fg-muted)]">
            {t.kioskSubtitle}
          </p>
        </header>

        <Card padding="lg" className="animate-fade-up flex-1 border-white/80 bg-white/75 shadow-xl backdrop-blur-xl">
          {apiOnline === false && (
            <p className="mb-5 rounded-2xl bg-amber-50 px-4 py-3 text-center text-sm font-medium text-amber-800">
              {t.apiOffline}
            </p>
          )}

          {view === "main" ? (
            <div className="grid gap-5 sm:grid-cols-2">
              {categories.map((cat, i) => {
                const busy = loadingId === cat.id;
                const meta = categoryMeta[cat.id];
                const Icon = meta?.icon ?? RegIcon;

                return (
                  <button
                    key={cat.id}
                    type="button"
                    disabled={!!loadingId}
                    onClick={() => handleSelect(cat)}
                    className="group relative overflow-hidden rounded-[28px] border border-white/60 bg-white/90 p-8 text-left shadow-md transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl disabled:opacity-60"
                    style={{
                      animationDelay: `${i * 80}ms`,
                      boxShadow: busy
                        ? `0 20px 40px ${meta?.glow ?? "rgba(0,0,0,0.1)"}`
                        : undefined,
                    }}
                  >
                    <div
                      className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full opacity-30 blur-2xl transition-opacity group-hover:opacity-50"
                      style={{ background: meta?.gradient }}
                    />

                    <span
                      className="relative flex h-20 w-20 items-center justify-center rounded-3xl text-white shadow-lg transition-transform duration-300 group-hover:scale-110"
                      style={{ background: meta?.gradient ?? cat.color }}
                    >
                      <Icon />
                    </span>

                    <p className="relative mt-6 text-3xl font-extrabold text-[var(--fg)]">
                      {categoryName(cat.id)}
                    </p>

                    <p className="relative mt-2 text-sm font-semibold text-[var(--fg-muted)]">
                      {busy ? t.printing : t.getTicket}
                    </p>

                    <span
                      className="absolute bottom-6 right-6 flex h-10 w-10 items-center justify-center rounded-full bg-[var(--bg)] text-lg font-extrabold text-[var(--fg-subtle)] transition group-hover:bg-[var(--primary-light)] group-hover:text-[var(--primary)]"
                    >
                      →
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-6">
              <div className="text-center">
                <span
                  className="inline-flex h-16 w-16 items-center justify-center rounded-3xl text-white shadow-lg"
                  style={{
                    background:
                      categoryMeta.b?.gradient ??
                      labCategory?.color ??
                      "#ea580c",
                  }}
                >
                  <LabIcon />
                </span>
                <h2 className="mt-5 text-2xl font-extrabold text-[var(--fg)]">
                  {t.kioskRoomTitle}
                </h2>
                <p className="mt-2 text-sm text-[var(--fg-muted)]">
                  {categoryName(LAB_CATEGORY_ID)}
                </p>
              </div>

              <div className="flex flex-wrap justify-center gap-3">
                {LAB_ROOM_PRESETS.map((preset) => {
                  const selected = room === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setRoom(preset)}
                      className={`min-w-[5.5rem] rounded-2xl border-2 px-6 py-4 text-xl font-extrabold transition-all ${
                        selected
                          ? "border-[var(--primary)] bg-[var(--primary-light)] text-[var(--primary)] shadow-md"
                          : "border-[var(--border)] bg-white text-[var(--fg)] hover:border-[var(--primary)]/40"
                      }`}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>

              <label className="flex flex-col gap-2">
                <span className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--fg-subtle)]">
                  {t.room}
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={room}
                  onChange={(e) => setRoom(e.target.value)}
                  placeholder={t.kioskRoomPlaceholder}
                  className="rounded-2xl border border-[var(--border)] bg-white px-4 py-4 text-center text-2xl font-extrabold tracking-wide focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30"
                />
              </label>

              <div className="flex flex-col gap-3 sm:flex-row">
                <Button
                  variant="secondary"
                  fullWidth
                  size="lg"
                  onClick={() => {
                    setView("main");
                    setRoom("");
                    setError(null);
                  }}
                >
                  {t.kioskBack}
                </Button>
                <Button
                  fullWidth
                  size="lg"
                  disabled={!room.trim() || !!loadingId}
                  onClick={handleLabConfirm}
                >
                  {loadingId ? t.printing : t.getTicket}
                </Button>
              </div>
            </div>
          )}

          {error && (
            <p className="mt-5 rounded-2xl bg-red-50 px-4 py-3 text-center text-sm font-medium text-red-700">
              {error}
            </p>
          )}
        </Card>
      </main>

      {ticket && activeCategory && branch && (
        <TicketPrintView
          ticket={ticket}
          branchName={branchName(branch.id)}
          categoryLabel={ticketLabel(activeCategory.id, ticket.room)}
          onDone={() => {
            setTicket(null);
            setActiveCategory(null);
          }}
        />
      )}
    </div>
  );
}
