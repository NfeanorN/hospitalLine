"use client";

import { useMemo } from "react";
import { ConnectionStatus } from "@/components/ConnectionStatus";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { Logo } from "@/components/Logo";
import { TicketNumber } from "@/components/TicketNumber";
import { useBranch } from "@/hooks/useBranch";
import { useBranchState } from "@/hooks/useBranchState";
import { useSettings } from "@/hooks/useSettings";
import {
  DEFAULT_BRANCH_ID,
  LAB_CATEGORY_ID,
  REG_CATEGORY_ID,
} from "@/lib/constants";
import { branchDisplayName, categoryDisplayName } from "@/lib/settings";
import { useI18n } from "@/lib/i18n/context";

export default function DisplayPage() {
  const { t, localeTag, locale } = useI18n();
  const { branch } = useBranch();
  const { state, connected } = useBranchState(DEFAULT_BRANCH_ID);
  const { regWindows, settings } = useSettings();

  const now = new Date().toLocaleTimeString(localeTag, {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  const regCat = branch?.categories.find((c) => c.id === REG_CATEGORY_ID);
  const labCat = branch?.categories.find((c) => c.id === LAB_CATEGORY_ID);
  const labQueue = state?.queues.find(
    (q) => q.category_id === LAB_CATEGORY_ID && !q.window,
  );

  const regWaiting = (state?.tickets ?? []).filter(
    (ticket) =>
      ticket.category_id === REG_CATEGORY_ID && ticket.status === "waiting",
  ).length;

  const regSlots = useMemo(() => {
    return regWindows.map((win) => {
      const queue = state?.queues.find(
        (q) => q.category_id === REG_CATEGORY_ID && q.window === win.id,
      );
      return {
        id: win.id,
        name: win.name,
        code: queue?.current_code ?? "",
        active: !!queue?.current_code,
      };
    });
  }, [regWindows, state?.queues]);

  const activeReg = regSlots.filter((s) => s.active);
  const heroSize =
    activeReg.length <= 1 ? "hero" : activeReg.length <= 3 ? "xl" : "lg";

  return (
    <div className="app-bg min-h-screen text-[var(--fg)]">
      <header className="flex items-center justify-between border-b border-[var(--border)] bg-white/90 px-6 py-4 backdrop-blur-sm sm:px-8">
        <Logo size="md" mark="apple" />
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-[var(--fg-subtle)]">
            {branch ? branchDisplayName(settings, locale) : t.displayFallback}
          </p>
          <p className="ticket-number mt-1 text-2xl font-bold text-[var(--fg)]">
            {now}
          </p>
        </div>
        <div className="flex items-center gap-4">
          <ConnectionStatus connected={connected} />
          <LanguageSwitcher />
        </div>
      </header>

      <div className="mx-auto flex max-w-[1600px] flex-col gap-5 px-4 py-5 sm:px-6 lg:px-8">
        {/* REG: big active calls */}
        {regCat && (
          <section className="rounded-[var(--radius-xl)] border border-[var(--border)] bg-white p-5 shadow-md sm:p-7">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <p
                className="text-sm font-bold uppercase tracking-[0.2em]"
                style={{ color: regCat.color }}
              >
                {categoryDisplayName(settings, locale, REG_CATEGORY_ID)}
              </p>
              <p className="rounded-full bg-[var(--bg)] px-4 py-1.5 text-sm font-bold text-[var(--fg-muted)]">
                {t.waiting}:{" "}
                <span className="ticket-number text-[var(--fg)]">{regWaiting}</span>
              </p>
            </div>

            {activeReg.length > 0 ? (
              <div
                className={`grid gap-4 ${
                  activeReg.length === 1
                    ? "grid-cols-1"
                    : activeReg.length === 2
                      ? "grid-cols-1 md:grid-cols-2"
                      : "grid-cols-1 sm:grid-cols-2 xl:grid-cols-3"
                }`}
              >
                {activeReg.map((slot) => (
                  <div
                    key={slot.id}
                    className="flex flex-col items-center justify-center rounded-3xl border-2 px-4 py-8 sm:py-10"
                    style={{
                      borderColor: `${regCat.color}55`,
                      background: `linear-gradient(165deg, ${regCat.color}18 0%, #fff 55%)`,
                    }}
                  >
                    <p className="mb-2 text-sm font-extrabold uppercase tracking-[0.18em] text-[var(--fg-muted)]">
                      {t.window} {slot.name}
                    </p>
                    <TicketNumber
                      code={slot.code}
                      size={heroSize}
                      color={regCat.color}
                      label={t.nowCalling}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-3xl border border-dashed border-[var(--border)] bg-[var(--bg)] px-6 py-16 text-center">
                <p className="text-2xl font-extrabold text-[var(--fg-muted)]">
                  {t.staffNoCurrent}
                </p>
                <p className="mt-2 text-sm text-[var(--fg-subtle)]">
                  {t.waiting}: {regWaiting}
                </p>
              </div>
            )}

            {/* All windows — compact board (scales to many) */}
            <div className="mt-6 overflow-hidden rounded-2xl border border-[var(--border)]">
              <div className="grid grid-cols-[minmax(0,1.1fr)_minmax(0,1.4fr)] border-b border-[var(--border)] bg-[var(--bg)] px-4 py-2.5 text-xs font-bold uppercase tracking-[0.14em] text-[var(--fg-subtle)] sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1.2fr)]">
                <span>{t.window}</span>
                <span>{t.nowCalling}</span>
                <span className="hidden sm:inline">{t.window}</span>
                <span className="hidden sm:inline">{t.nowCalling}</span>
              </div>
              <div className="grid sm:grid-cols-2">
                {regSlots.map((slot) => (
                  <div
                    key={slot.id}
                    className={`flex items-center justify-between gap-3 border-b border-[var(--border)] px-4 py-3 sm:odd:border-r ${
                      slot.active ? "bg-emerald-50/70" : "bg-white"
                    }`}
                  >
                    <span className="text-base font-bold text-[var(--fg-muted)]">
                      {slot.name}
                    </span>
                    <span
                      className={`ticket-number text-2xl font-extrabold sm:text-3xl ${
                        slot.active ? "" : "text-[var(--fg-subtle)]"
                      }`}
                      style={slot.active ? { color: regCat.color } : undefined}
                    >
                      {slot.code ? slot.code.toUpperCase() : "—"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* LAB */}
        {labCat && (
          <section
            className="rounded-[var(--radius-xl)] border border-[var(--border)] bg-white p-6 shadow-md sm:p-8"
            style={{
              background: labQueue?.current_code
                ? `linear-gradient(160deg, ${labCat.color}14 0%, #ffffff 60%)`
                : undefined,
            }}
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <p
                className="text-sm font-bold uppercase tracking-[0.2em]"
                style={{ color: labCat.color }}
              >
                {categoryDisplayName(settings, locale, LAB_CATEGORY_ID)}
              </p>
              <p className="text-sm font-bold text-[var(--fg-muted)]">
                {t.waiting}:{" "}
                <span className="ticket-number text-[var(--fg)]">
                  {labQueue?.waiting_count ?? 0}
                </span>
              </p>
            </div>
            <TicketNumber
              code={labQueue?.current_code ?? ""}
              size="hero"
              color={labQueue?.current_code ? labCat.color : undefined}
              label={t.nowCalling}
            />
          </section>
        )}

        <section className="rounded-[var(--radius-xl)] border border-[var(--border)] bg-white p-5 shadow-md sm:p-6">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--fg-subtle)]">
            {t.recentTickets}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {(state?.tickets ?? [])
              .slice()
              .reverse()
              .slice(0, 16)
              .map((ticket) => (
                <span
                  key={ticket.id}
                  className={`ticket-number rounded-xl px-4 py-2 text-sm font-bold ${
                    ticket.status === "called"
                      ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                      : ticket.status === "waiting"
                        ? "bg-[var(--bg)] text-[var(--fg)] ring-1 ring-[var(--border)]"
                        : "bg-[var(--bg)] text-[var(--fg-subtle)] ring-1 ring-[var(--border)]"
                  }`}
                >
                  {ticket.code.toUpperCase()}
                </span>
              ))}
            {!(state?.tickets ?? []).length && (
              <span className="text-sm text-[var(--fg-subtle)]">
                {t.queueEmpty}
              </span>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
