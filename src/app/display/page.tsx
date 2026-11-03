"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ClinicLogoMark } from "@/components/ClinicLogoMark";
import { useBranch } from "@/hooks/useBranch";
import { useBranchState } from "@/hooks/useBranchState";
import { useSettings } from "@/hooks/useSettings";
import {
  REG_CATEGORY_ID,
  LAB_CATEGORY_ID,
  SCREENING_CATEGORY_ID,
  FLG_CATEGORY_ID,
  PAID_CATEGORY_ID,
} from "@/lib/constants";
import type { Ticket } from "@/lib/types";

// Kazakh & Russian Calendar Localization
const KZ_WEEKDAYS = [
  "Жексенбі",
  "Дүйсенбі",
  "Сейсенбі",
  "Сәрсенбі",
  "Бейсенбі",
  "Жұма",
  "Сенбі",
];

const KZ_MONTHS = [
  "Қаңтар",
  "Ақпан",
  "Наурыз",
  "Сәуір",
  "Мамыр",
  "Маусым",
  "Шілде",
  "Тамыз",
  "Қыркүйек",
  "Қазан",
  "Қараша",
  "Желтоқсан",
];

const RU_WEEKDAYS = [
  "Воскресенье",
  "Понедельник",
  "Вторник",
  "Среда",
  "Четверг",
  "Пятница",
  "Суббота",
];

const RU_MONTHS = [
  "Января",
  "Февраля",
  "Марта",
  "Апреля",
  "Мая",
  "Июня",
  "Июля",
  "Августа",
  "Сентября",
  "Октября",
  "Ноября",
  "Декабря",
];

function waitingTickets(
  tickets: Ticket[] | undefined,
  categoryId: string,
): Ticket[] {
  return (tickets ?? [])
    .filter((t) => t.category_id === categoryId && t.status === "waiting")
    .slice()
    .sort(
      (a, b) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
    );
}

// Gentle pleasant 2-tone hospital chime on ticket call
function playHospitalChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    if (ctx.state === "suspended") {
      ctx.resume();
    }
    const t0 = ctx.currentTime;

    // Note 1: E5 (659.25 Hz)
    const o1 = ctx.createOscillator();
    const g1 = ctx.createGain();
    o1.type = "sine";
    o1.frequency.setValueAtTime(659.25, t0);
    g1.gain.setValueAtTime(0, t0);
    g1.gain.linearRampToValueAtTime(0.2, t0 + 0.04);
    g1.gain.exponentialRampToValueAtTime(0.001, t0 + 0.55);
    o1.connect(g1);
    g1.connect(ctx.destination);
    o1.start(t0);
    o1.stop(t0 + 0.55);

    // Note 2: A5 (880 Hz)
    const o2 = ctx.createOscillator();
    const g2 = ctx.createGain();
    o2.type = "sine";
    o2.frequency.setValueAtTime(880, t0 + 0.16);
    g2.gain.setValueAtTime(0, t0 + 0.16);
    g2.gain.linearRampToValueAtTime(0.22, t0 + 0.2);
    g2.gain.exponentialRampToValueAtTime(0.001, t0 + 0.85);
    o2.connect(g2);
    g2.connect(ctx.destination);
    o2.start(t0 + 0.16);
    o2.stop(t0 + 0.85);
  } catch {
    // Audio context may be restricted before user interaction
  }
}

export default function DisplayPage() {
  const { branchId } = useBranch();
  const { state } = useBranchState(branchId);
  const { settings } = useSettings(branchId);

  // Time & Date state
  const [nowDate, setNowDate] = useState(() => new Date());
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const prevCalledCodes = useRef<Record<string, string>>({});

  useEffect(() => {
    const id = window.setInterval(() => {
      setNowDate(new Date());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Format digital time HH:MM:SS
  const timeStr = useMemo(() => {
    const h = String(nowDate.getHours()).padStart(2, "0");
    const m = String(nowDate.getMinutes()).padStart(2, "0");
    const s = String(nowDate.getSeconds()).padStart(2, "0");
    return `${h}:${m}:${s}`;
  }, [nowDate]);

  // Format Kazakh Date: e.g. "Сейсенбі, 3 Қараша"
  const kzDateStr = useMemo(() => {
    const day = KZ_WEEKDAYS[nowDate.getDay()];
    const date = nowDate.getDate();
    const month = KZ_MONTHS[nowDate.getMonth()];
    return `${day}, ${date} ${month}`;
  }, [nowDate]);

  // Format Russian Date: e.g. "Вторник, 3 Ноября"
  const ruDateStr = useMemo(() => {
    const day = RU_WEEKDAYS[nowDate.getDay()];
    const date = nowDate.getDate();
    const month = RU_MONTHS[nowDate.getMonth()];
    return `${day}, ${date} ${month}`;
  }, [nowDate]);

  // Columns definition matching GP #7 departments
  const columns = useMemo(() => {
    const tickets = state?.tickets ?? [];
    const queues = state?.queues ?? [];

    const getDeptData = (
      catId: string,
      defaultBadge: { type: string; number: string },
      titleKK: string,
      titleRU: string,
      color: string,
    ) => {
      // Find latest called ticket
      const calledTickets = tickets
        .filter((t) => t.category_id === catId && t.status === "called")
        .sort(
          (a, b) =>
            new Date(b.called_at || b.created_at).getTime() -
            new Date(a.called_at || a.created_at).getTime(),
        );

      const latestCalled = calledTickets[0];
      const queue = queues.find((q) => q.category_id === catId);
      const currentCode = latestCalled?.code || queue?.current_code || "";

      // Waiting tickets list
      const waiting = waitingTickets(tickets, catId);
      const waitingCodes = waiting.slice(0, 4).map((t) => t.code);

      // Badge info
      let badgeType = defaultBadge.type;
      let badgeNumber = defaultBadge.number;
      let destinationSubtext = "";

      if (catId === REG_CATEGORY_ID) {
        if (latestCalled?.window) {
          badgeNumber = latestCalled.window;
          destinationSubtext = `${latestCalled.window}-терезе / Окно ${latestCalled.window}`;
        } else {
          badgeNumber = "1";
          destinationSubtext = "1–4 терезелер / Окна 1–4";
        }
      } else {
        if (latestCalled?.room) {
          badgeNumber = latestCalled.room;
        }
      }

      return {
        id: catId,
        badgeType,
        badgeNumber,
        titleKK,
        titleRU,
        color,
        currentCode,
        destinationSubtext,
        waitingCount: waiting.length,
        waitingCodes,
      };
    };

    return [
      getDeptData(
        REG_CATEGORY_ID,
        { type: "ТЕРЕЗЕ", number: "1" },
        settings.cat_reg_kk || "ТІРКЕУ БӨЛІМІ",
        settings.cat_reg_ru || "Регистратура",
        "#0284c7", // Clinical Blue
      ),
      getDeptData(
        LAB_CATEGORY_ID,
        { type: "КАБ.", number: "105" },
        settings.cat_lab_kk || "ЗЕРТХАНА",
        settings.cat_lab_ru || "Лаборатория",
        "#ea580c", // Lab Orange
      ),
      getDeptData(
        SCREENING_CATEGORY_ID,
        { type: "КАБ.", number: "101" },
        settings.cat_screening_kk || "ДӘРІГЕРГЕ ДЕЙІНГІ / СКРИНИНГ",
        settings.cat_screening_ru || "Доврачебный / Скрининг",
        "#0d9488", // Screening Teal
      ),
      getDeptData(
        FLG_CATEGORY_ID,
        { type: "КАБ.", number: "108" },
        settings.cat_flg_kk || "ФЛЮОРОГРАФИЯ",
        settings.cat_flg_ru || "Флюорография",
        "#7c3aed", // FLG Purple
      ),
      getDeptData(
        PAID_CATEGORY_ID,
        { type: "КАБ.", number: "110" },
        settings.cat_paid_kk || "АҚЫЛЫ ҚЫЗМЕТТЕР",
        settings.cat_paid_ru || "Платное отделение",
        "#d97706", // Paid Amber
      ),
    ];
  }, [state?.tickets, state?.queues, settings]);

  // Audio announcement trigger on new code called
  useEffect(() => {
    let hasNewCall = false;
    columns.forEach((col) => {
      if (
        col.currentCode &&
        prevCalledCodes.current[col.id] !== col.currentCode
      ) {
        hasNewCall = true;
        prevCalledCodes.current[col.id] = col.currentCode;
      }
    });

    if (hasNewCall && soundEnabled) {
      playHospitalChime();
    }
  }, [columns, soundEnabled]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  return (
    <div className="relative flex h-screen max-h-screen w-full flex-col overflow-hidden bg-gradient-to-br from-[#eef5fa] via-[#f4f8fb] to-[#e8f1f7] text-[#0f2e4d] select-none">
      {/* Decorative Subtle Kazakh National Ornament Watermark in Top Corners */}
      <div className="pointer-events-none absolute -top-8 -left-8 h-64 w-64 opacity-5 text-[#0284c7]">
        <svg viewBox="0 0 100 100" fill="currentColor">
          <path d="M50 10 C35 10 20 25 20 40 C20 55 35 60 45 50 C50 45 45 35 38 38 C32 40 28 35 32 30 C38 22 50 20 55 28 C60 36 55 45 48 50 C38 58 25 50 20 65 C15 80 30 90 50 90 C70 90 85 80 80 65 C75 50 62 58 52 50 C45 45 40 36 45 28 C50 20 62 22 68 30 C72 35 68 40 62 38 C55 35 50 45 55 50 C65 60 80 55 80 40 C80 25 65 10 50 10 Z" />
        </svg>
      </div>
      <div className="pointer-events-none absolute -top-8 -right-8 h-64 w-64 opacity-5 text-[#0284c7]">
        <svg viewBox="0 0 100 100" fill="currentColor">
          <path d="M50 10 C35 10 20 25 20 40 C20 55 35 60 45 50 C50 45 45 35 38 38 C32 40 28 35 32 30 C38 22 50 20 55 28 C60 36 55 45 48 50 C38 58 25 50 20 65 C15 80 30 90 50 90 C70 90 85 80 80 65 C75 50 62 58 52 50 C45 45 40 36 45 28 C50 20 62 22 68 30 C72 35 68 40 62 38 C55 35 50 45 55 50 C65 60 80 55 80 40 C80 25 65 10 50 10 Z" />
        </svg>
      </div>

      {/* Top Header Bar matching Reference Layout */}
      <header className="relative z-10 flex flex-none items-center justify-between px-6 py-3.5 sm:px-8 sm:py-4">
        {/* Top-Left: Kazakh bold header & Russian subheader */}
        <div className="flex items-center gap-4">
          <div className="shrink-0 drop-shadow-sm">
            <ClinicLogoMark size={48} />
          </div>
          <div>
            <h1 className="text-2xl font-black uppercase tracking-tight text-[#0b3c6d] sm:text-3xl lg:text-4xl leading-none">
              ЭЛЕКТРОНДЫ КЕЗЕК
            </h1>
            <p className="mt-1 text-xs font-semibold text-[#486581] sm:text-sm">
              Bridge KZ · Электрондық кезек / Электронная очередь · ГКБ №7
            </p>
          </div>
        </div>

        {/* Top-Right: Digital Clock & Bilingual Date Card */}
        <div className="flex items-center gap-3">
          {/* Controls: Audio & Fullscreen (subtle) */}
          <div className="hidden sm:flex items-center gap-1.5 opacity-60 hover:opacity-100 transition-opacity">
            <button
              onClick={() => {
                setSoundEnabled(!soundEnabled);
                if (!soundEnabled) playHospitalChime();
              }}
              title={soundEnabled ? "Дыбысты өшіру / Выключить звук" : "Дыбысты қосу / Включить звук"}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/80 border border-slate-200 text-slate-700 shadow-sm hover:bg-white"
            >
              {soundEnabled ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                  <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <line x1="23" y1="9" x2="17" y2="15" />
                  <line x1="17" y1="9" x2="23" y2="15" />
                </svg>
              )}
            </button>
            <button
              onClick={toggleFullscreen}
              title={isFullscreen ? "Толық экраннан шығу" : "Толық экранға шығару"}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/80 border border-slate-200 text-slate-700 shadow-sm hover:bg-white"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
              </svg>
            </button>
          </div>

          {/* Clock & Bilingual Date Card (Matching image 2) */}
          <div className="flex flex-col items-end justify-center rounded-2xl border border-slate-200/90 bg-white/95 px-5 py-2 shadow-sm backdrop-blur-md">
            <div className="ticket-number text-2xl font-black tabular-nums tracking-tight text-[#0284c7] sm:text-3xl leading-none">
              {timeStr}
            </div>
            <div className="mt-1 text-xs font-extrabold text-[#0f2e4d] sm:text-sm leading-tight">
              {kzDateStr}
            </div>
            <div className="text-[10px] font-semibold text-slate-500 sm:text-xs leading-tight">
              {ruDateStr}
            </div>
          </div>
        </div>
      </header>

      {/* Main Full-Height Columns Grid matching Image 2 */}
      <main className="relative z-10 flex flex-1 min-h-0 w-full px-4 sm:px-6 lg:px-8 pb-5 pt-1">
        <div className="grid h-full w-full grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5 sm:gap-4 lg:gap-5">
          {columns.map((col) => {
            const hasCalled = !!col.currentCode;

            return (
              <section
                key={col.id}
                className="flex h-full flex-col overflow-hidden rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-white shadow-lg shadow-slate-200/40 transition-shadow duration-300 hover:shadow-xl"
              >
                {/* Top Banner Header with Badge & Bilingual Department Titles */}
                <div
                  className="flex flex-none items-center gap-3 px-3.5 py-3 sm:px-4 sm:py-3.5 text-white"
                  style={{ backgroundColor: col.color }}
                >
                  {/* Left Badge: КАБ. or ТЕРЕЗЕ + Number */}
                  <div className="flex flex-col items-center justify-center rounded-xl bg-white/20 border border-white/30 px-2.5 py-1 min-w-[52px] text-center shadow-inner shrink-0">
                    <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-white/90 leading-none">
                      {col.badgeType}
                    </span>
                    <span className="mt-0.5 text-xl sm:text-2xl font-black leading-none text-white">
                      {col.badgeNumber}
                    </span>
                  </div>

                  {/* Right Bilingual Titles */}
                  <div className="flex flex-1 flex-col justify-center min-w-0">
                    <h2 className="text-xs sm:text-sm font-black uppercase tracking-tight text-white leading-tight line-clamp-2">
                      {col.titleKK}
                    </h2>
                    <p className="mt-0.5 text-[11px] sm:text-xs font-semibold text-white/85 leading-tight line-clamp-1">
                      {col.titleRU}
                    </p>
                  </div>
                </div>

                {/* Card Body: White, tall, centered ticket call & bottom upcoming tickets */}
                <div className="flex flex-1 flex-col justify-between p-5 sm:p-6 bg-white text-center">
                  {/* Center Section: ҚАЗІР / СЕЙЧАС */}
                  <div className="flex flex-1 flex-col items-center justify-center my-auto">
                    <span className="text-[11px] sm:text-xs font-black uppercase tracking-[0.2em] text-slate-400 mb-3">
                      ҚАЗІР / СЕЙЧАС
                    </span>

                    {hasCalled ? (
                      <div className="flex flex-col items-center justify-center">
                        <div
                          className="ticket-number text-5xl sm:text-6xl xl:text-7xl font-black tracking-tight drop-shadow-sm transition-transform duration-300 animate-in fade-in zoom-in-95"
                          style={{ color: col.color }}
                        >
                          {col.currentCode}
                        </div>
                        {col.destinationSubtext && (
                          <div
                            className="mt-2.5 inline-flex items-center rounded-full px-3 py-1 text-xs font-extrabold uppercase tracking-wide"
                            style={{
                              backgroundColor: `${col.color}18`,
                              color: col.color,
                            }}
                          >
                            {col.destinationSubtext}
                          </div>
                        )}
                      </div>
                    ) : (
                      /* Idle state: horizontal rounded colored bar matching reference photo */
                      <div
                        className="h-2 w-14 rounded-full mx-auto"
                        style={{ backgroundColor: col.color }}
                      />
                    )}
                  </div>

                  {/* Bottom Section: КЕЛЕСІ / ДАЛЕЕ (count) */}
                  <div className="flex-none pt-4 border-t border-slate-100">
                    <span className="block text-[11px] sm:text-xs font-bold uppercase tracking-[0.16em] text-slate-400 mb-2.5">
                      КЕЛЕСІ / ДАЛЕЕ ({col.waitingCount})
                    </span>

                    {col.waitingCodes.length > 0 ? (
                      <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
                        {col.waitingCodes.map((code) => (
                          <span
                            key={code}
                            className="ticket-number inline-block rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 text-base sm:text-lg font-black text-slate-700 shadow-2xs"
                          >
                            {code}
                          </span>
                        ))}
                      </div>
                    ) : (
                      /* Idle waiting: smaller colored bar dash matching reference photo */
                      <div
                        className="h-1 w-8 rounded-full mx-auto opacity-35"
                        style={{ backgroundColor: col.color }}
                      />
                    )}
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      </main>
    </div>
  );
}
