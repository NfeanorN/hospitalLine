"use client";



import { useMemo, useState } from "react";

import { LanguageSwitcher } from "@/components/LanguageSwitcher";

import { Logo } from "@/components/Logo";

import { TicketPrintView } from "@/components/TicketPrintView";

import { Button } from "@/components/ui/Button";

import { useBranch } from "@/hooks/useBranch";

import { useSettings } from "@/hooks/useSettings";

import { createTicket } from "@/lib/api";

import {

  DEFAULT_BRANCH_ID,

  LAB_CATEGORY_ID,

  REG_CATEGORY_ID,

} from "@/lib/constants";

import { branchDisplayName, categoryDisplayName } from "@/lib/settings";

import { useI18n } from "@/lib/i18n/context";

import type { Category, Ticket } from "@/lib/types";



type View = "main" | "lab-room";



function RegIcon() {

  return (

    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" aria-hidden>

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

    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" aria-hidden>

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

  { icon: typeof RegIcon; color: string; light: string; border: string }

> = {

  a: {

    icon: RegIcon,

    color: "#2563eb",

    light: "#eff6ff",

    border: "#bfdbfe",

  },

  b: {

    icon: LabIcon,

    color: "#ea580c",

    light: "#fff7ed",

    border: "#fed7aa",

  },

};



export default function KioskPage() {

  const { t, locale } = useI18n();

  const { branch } = useBranch();

  const { labRooms, settings } = useSettings();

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



  const labMeta = categoryMeta.b;



  return (

    <div className="app-bg min-h-screen">

      <main className="mx-auto flex min-h-screen max-w-5xl flex-col px-6 py-8 sm:px-10 sm:py-12">

        <div className="mb-10 flex items-center justify-between">

          <Logo size="sm" />

          <LanguageSwitcher />

        </div>



        <header className="mb-12 text-center">

          <p className="text-xs font-bold uppercase tracking-[0.28em] text-[var(--fg-subtle)]">

            {branch ? branchDisplayName(settings, locale) : "HospitalLine"}

          </p>

          <h1 className="mt-4 text-5xl font-extrabold tracking-tight text-[var(--fg)] sm:text-7xl">

            {t.kioskTitle}

          </h1>

          <p className="mx-auto mt-4 max-w-lg text-xl text-[var(--fg-muted)]">

            {t.kioskSubtitle}

          </p>

        </header>



        {view === "main" ? (

          <div className="mx-auto grid w-full max-w-3xl flex-1 gap-6 sm:grid-cols-2">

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

                  className="group animate-fade-up flex min-h-[220px] flex-col items-center justify-center rounded-[32px] border-2 bg-white p-10 text-center shadow-lg transition-all duration-200 hover:-translate-y-1 hover:shadow-xl active:scale-[0.98] disabled:opacity-60 sm:min-h-[280px]"

                  style={{

                    animationDelay: `${i * 100}ms`,

                    borderColor: meta?.border,

                    background: `linear-gradient(180deg, ${meta?.light} 0%, #ffffff 55%)`,

                  }}

                >

                  <span

                    className="flex h-24 w-24 items-center justify-center rounded-[28px] text-white shadow-md transition-transform duration-200 group-hover:scale-105"

                    style={{ backgroundColor: meta?.color ?? cat.color }}

                  >

                    <Icon />

                  </span>



                  <p className="mt-8 text-4xl font-extrabold text-[var(--fg)] sm:text-5xl">

                    {categoryDisplayName(settings, locale, cat.id)}

                  </p>



                  <p

                    className="mt-3 text-base font-bold sm:text-lg"

                    style={{ color: meta?.color }}

                  >

                    {busy ? t.printing : t.getTicket}

                  </p>

                </button>

              );

            })}

          </div>

        ) : (

          <div className="mx-auto w-full max-w-lg flex-1 rounded-[32px] border border-[var(--border)] bg-white p-8 shadow-lg sm:p-10">

            <div className="text-center">

              <span

                className="inline-flex h-20 w-20 items-center justify-center rounded-[24px] text-white shadow-md"

                style={{ backgroundColor: labMeta.color }}

              >

                <LabIcon />

              </span>

              <h2 className="mt-6 text-3xl font-extrabold text-[var(--fg)]">

                {t.kioskRoomTitle}

              </h2>

              <p className="mt-2 text-lg text-[var(--fg-muted)]">

                {categoryDisplayName(settings, locale, LAB_CATEGORY_ID)}

              </p>

            </div>



            <div className="mt-8 flex flex-wrap justify-center gap-3">

              {labRooms.map((preset) => {

                const selected = room === preset.id;

                return (

                  <button

                    key={preset.id}

                    type="button"

                    onClick={() => setRoom(preset.id)}

                    className={`min-w-[6rem] rounded-2xl border-2 px-6 py-5 text-2xl font-extrabold transition-all ${

                      selected

                        ? "border-[#ea580c] bg-[#fff7ed] text-[#ea580c] shadow-md"

                        : "border-[var(--border)] bg-white text-[var(--fg)] hover:border-[#fed7aa]"

                    }`}

                  >

                    {preset.name}

                  </button>

                );

              })}

            </div>



            <label className="mt-6 flex flex-col gap-2">

              <span className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--fg-subtle)]">

                {t.room}

              </span>

              <input

                type="text"

                inputMode="numeric"

                value={room}

                onChange={(e) => setRoom(e.target.value)}

                placeholder={t.kioskRoomPlaceholder}

                className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-4 py-5 text-center text-3xl font-extrabold tracking-wide focus:outline-none focus:ring-2 focus:ring-[#ea580c]/30"

              />

            </label>



            <div className="mt-8 flex flex-col gap-3 sm:flex-row">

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

          <p className="mx-auto mt-6 max-w-lg rounded-2xl bg-red-50 px-4 py-3 text-center text-sm font-medium text-red-700">

            {error}

          </p>

        )}

      </main>



      {ticket && (
        <TicketPrintView
          ticket={ticket}
          onDone={() => {
            setTicket(null);
            setActiveCategory(null);
          }}
        />
      )}

    </div>

  );

}

