"use client";

import { useEffect, useMemo, useState } from "react";
import { ConnectionStatus } from "@/components/ConnectionStatus";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { Logo } from "@/components/Logo";
import { TicketNumber } from "@/components/TicketNumber";
import { useBranch } from "@/hooks/useBranch";
import { useBranchState } from "@/hooks/useBranchState";
import { useSettings } from "@/hooks/useSettings";
import { callNext, completeTicket, recallTicket } from "@/lib/api";
import { ticketDisplayLabel } from "@/lib/settings";
import { useI18n } from "@/lib/i18n/context";
import type { CabinetItem } from "@/lib/types";

type Props = {
  categoryId: string;
  categoryColor: string;
  title: string;
  subtitle: string;
  windows?: CabinetItem[];
};

function formatDuration(ms: number) {
  if (ms < 0) ms = 0;
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}

function isSameDay(iso: string, now = new Date()) {
  const d = new Date(iso);
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-b border-[var(--border)] py-3 last:border-b-0">
      <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--fg-subtle)]">
        {label}
      </p>
      <p className="mt-1 text-lg font-extrabold tabular-nums text-[var(--fg)]">
        {value}
      </p>
    </div>
  );
}

function StatCard({
  icon,
  value,
  label,
  tone,
}: {
  icon: string;
  value: string;
  label: string;
  tone: string;
}) {
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-white p-4 shadow-sm">
      <div className="flex items-start gap-3">
        <span
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xl ${tone}`}
        >
          {icon}
        </span>
        <div className="min-w-0">
          <p className="text-2xl font-extrabold tabular-nums text-[var(--fg)]">
            {value}
          </p>
          <p className="mt-0.5 text-sm font-semibold leading-snug text-[var(--fg-muted)]">
            {label}
          </p>
        </div>
      </div>
    </div>
  );
}

export function StaffPanel({
  categoryId,
  categoryColor,
  title,
  subtitle,
  windows,
}: Props) {
  const { t, locale, localeTag } = useI18n();
  const { branchId } = useBranch();
  const { settings } = useSettings(branchId);
  const [windowId, setWindowId] = useState(windows?.[0]?.id ?? "");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState<"recall" | "next" | "done" | string | null>(null);
  const [manualStep, setManualStep] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const { state, connected, refresh } = useBranchState(branchId);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const queue = useMemo(() => {
    if (!state) return undefined;
    return state.queues.find(
      (q) =>
        q.category_id === categoryId &&
        (windows ? q.window === windowId : !q.window),
    );
  }, [state, categoryId, windowId, windows]);

  useEffect(() => {
    if (windows?.length && !windows.some((w) => w.id === windowId)) {
      setWindowId(windows[0].id);
    }
  }, [windows, windowId]);

  const currentTicket = (state?.tickets ?? []).find(
    (t) => t.id === queue?.current_ticket,
  );
  const hasCurrent = !!queue?.current_code;

  const waitingCount = useMemo(() => {
    if (!state) return 0;
    return (state.tickets ?? []).filter(
      (t) => t.category_id === categoryId && t.status === "waiting",
    ).length;
  }, [state, categoryId]);

  const todayTickets = useMemo(() => {
    return (state?.tickets ?? []).filter(
      (t) => t.category_id === categoryId && isSameDay(t.created_at),
    );
  }, [state, categoryId]);

  const acceptedToday = todayTickets.length;
  const calledToday = todayTickets.filter(
    (t) => t.status === "called" || t.status === "served" || !!t.called_at,
  ).length;

  const recentCalled = useMemo(() => {
    return (state?.tickets ?? [])
      .filter(
        (t) =>
          t.category_id === categoryId &&
          (t.status === "called" || t.status === "served") &&
          !!t.called_at,
      )
      .sort((a, b) => {
        const at = a.called_at ? new Date(a.called_at).getTime() : 0;
        const bt = b.called_at ? new Date(b.called_at).getTime() : 0;
        return bt - at;
      })
      .slice(0, 12);
  }, [state, categoryId]);

  const waitMs = currentTicket
    ? (currentTicket.called_at
        ? new Date(currentTicket.called_at).getTime()
        : now) - new Date(currentTicket.created_at).getTime()
    : 0;

  const serviceMs = currentTicket?.called_at
    ? now - new Date(currentTicket.called_at).getTime()
    : 0;

  const activeStep = (() => {
    if (!hasCurrent) return 1;
    if (manualStep && manualStep >= 2 && manualStep <= 3) return manualStep;
    return 2;
  })();

  useEffect(() => {
    if (!hasCurrent) setManualStep(null);
  }, [hasCurrent]);

  const steps = [
    { id: 1, label: t.staffStepCall },
    { id: 2, label: t.staffStepArrive },
    { id: 3, label: t.staffStepData },
    { id: 4, label: t.staffStepDone },
  ];

  function mapError(err: unknown) {
    const raw = err instanceof Error ? err.message : t.error;
    if (/no waiting tickets/i.test(raw)) return t.noWaitingTickets;
    return raw;
  }

  async function handleCall() {
    setBusy("next");
    setMessage(null);
    try {
      const called = await callNext(
        branchId,
        categoryId,
        windows ? windowId : undefined,
      );
      setMessage(`${t.called}: ${called.code.toUpperCase()}`);
      setManualStep(2);
      refresh();
    } catch (err) {
      setMessage(mapError(err));
    } finally {
      setBusy(null);
    }
  }

  async function handleComplete() {
    setBusy("done");
    setMessage(null);
    try {
      const done = await completeTicket(
        branchId,
        categoryId,
        windows ? windowId : undefined,
      );
      setMessage(`${t.staffFinish}: ${done.code.toUpperCase()}`);
      setManualStep(null);
      refresh();
    } catch (err) {
      setMessage(mapError(err));
    } finally {
      setBusy(null);
    }
  }

  async function handleRecall(ticketId?: string) {
    setBusy(ticketId ?? "recall");
    setMessage(null);
    try {
      const recalled = await recallTicket(
        branchId,
        categoryId,
        windows ? windowId : undefined,
        ticketId,
      );
      setMessage(`${t.repeatCall}: ${recalled.code.toUpperCase()}`);
      refresh();
    } catch (err) {
      setMessage(mapError(err));
    } finally {
      setBusy(null);
    }
  }

  const windowName =
    windows?.find((w) => w.id === windowId)?.name ?? windowId;

  return (
    <div className="staff-desk min-h-screen">
      <header className="border-b border-[var(--border)] bg-white/90 px-4 py-3 backdrop-blur sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <Logo size="sm" mark="apple" />
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--fg-subtle)]">
                {t.staffBadge}
              </p>
              <h1 className="text-lg font-extrabold text-[var(--fg)] sm:text-xl">
                {title}
                {windows && windowName ? (
                  <span className="text-[var(--fg-muted)]"> · {windowName}</span>
                ) : null}
              </h1>
              <p className="text-sm text-[var(--fg-muted)]">{subtitle}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <ConnectionStatus connected={connected} />
            <LanguageSwitcher />
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-5 px-4 py-5 sm:px-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="space-y-5">
          {windows && windows.length > 1 && (
            <div>
              <p className="mb-2 text-sm font-bold text-[var(--fg)]">
                {t.selectWindow}
              </p>
              <div className="flex gap-2 rounded-2xl border border-[var(--border)] bg-white p-1.5 shadow-sm">
                {windows.map((w) => {
                  const active = windowId === w.id;
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => {
                        setWindowId(w.id);
                        setMessage(null);
                      }}
                      className={`flex-1 rounded-xl px-4 py-3 text-sm font-bold transition ${
                        active
                          ? "text-white shadow-md"
                          : "text-[var(--fg-muted)] hover:bg-[var(--primary-light)]"
                      }`}
                      style={
                        active ? { backgroundColor: categoryColor } : undefined
                      }
                    >
                      {w.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <nav className="rounded-2xl border border-[var(--border)] bg-white px-3 py-5 shadow-sm sm:px-6">
            <ol className="grid grid-cols-4 gap-2">
              {steps.map((step) => {
                const done = step.id < activeStep;
                const current = step.id === activeStep;
                const canClick =
                  hasCurrent && (step.id === 2 || step.id === 3 || step.id === 4);
                return (
                  <li key={step.id} className="flex flex-col items-center text-center">
                    <button
                      type="button"
                      disabled={!canClick || busy !== null}
                      onClick={() => {
                        if (step.id === 4) {
                          handleComplete();
                          return;
                        }
                        setManualStep(step.id);
                      }}
                      className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-extrabold transition ${
                        current || done
                          ? "bg-[var(--fg)] text-white"
                          : "border-2 border-[var(--border-strong)] bg-white text-[var(--fg-subtle)]"
                      } ${canClick ? "hover:scale-105" : "cursor-default"}`}
                    >
                      {step.id}
                    </button>
                    <span
                      className={`mt-2 text-[11px] font-extrabold leading-tight sm:text-sm ${
                        current ? "text-[var(--fg)]" : "text-[var(--fg-muted)]"
                      }`}
                    >
                      {step.label}
                    </span>
                  </li>
                );
              })}
            </ol>
            {hasCurrent && (
              <p className="mt-4 text-center text-sm text-[var(--fg-muted)]">
                2–3: {t.staffArrived} · 4: {t.staffFinish}
              </p>
            )}
          </nav>

          <div className="rounded-2xl border border-[var(--border)] bg-white p-6 shadow-sm sm:p-8">
            <p className="text-center text-xs font-bold uppercase tracking-[0.2em] text-[var(--fg-subtle)]">
              {t.nowCalling}
            </p>
            <div className="my-6 text-center sm:my-8">
              {hasCurrent ? (
                <TicketNumber
                  code={queue?.current_code ?? ""}
                  size="hero"
                  color={categoryColor}
                />
              ) : (
                <div className="py-6">
                  <p className="text-2xl font-extrabold text-[var(--fg-muted)]">
                    {t.staffNoCurrent}
                  </p>
                  <p className="mx-auto mt-3 max-w-md text-sm text-[var(--fg-muted)]">
                    {t.staffCallHint}
                  </p>
                </div>
              )}
            </div>
            {hasCurrent && currentTicket && (
              <div className="mt-2 space-y-3 text-center">
                <p className="text-lg font-bold text-[var(--fg)]">
                  {ticketDisplayLabel(
                    settings,
                    locale,
                    currentTicket.category_id,
                    currentTicket.room,
                    t.room,
                  )}
                </p>
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => handleRecall()}
                  className="inline-flex items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2 text-sm font-bold text-[var(--fg)] transition hover:bg-[var(--primary-light)] hover:text-[var(--primary)] disabled:opacity-60"
                >
                  🔁 {busy === "recall" ? t.loading : t.repeatCall}
                </button>
                <p className="text-xs text-[var(--fg-muted)]">{t.staffRecallHint}</p>
              </div>
            )}
            {message && (
              <p
                className={`mt-5 rounded-xl px-4 py-3 text-center text-sm font-semibold ${
                  /нет|жоқ|error|қате/i.test(message) ||
                  message === t.noWaitingTickets
                    ? "bg-amber-50 text-amber-800"
                    : "bg-[var(--accent-light)] text-[var(--accent)]"
                }`}
              >
                {message}
              </p>
            )}

            <div className="mt-6 grid gap-3 lg:hidden">
              <button
                type="button"
                disabled={busy !== null}
                onClick={handleCall}
                className="flex w-full flex-col items-center justify-center rounded-2xl px-5 py-4 text-white shadow-lg disabled:opacity-60"
                style={{ backgroundColor: "#e85d04" }}
              >
                <span className="text-xl font-extrabold">
                  📢 {busy === "next" ? t.loading : t.callAction}
                </span>
                <span className="mt-1 text-xs font-semibold text-white/90">
                  {t.staffCallHint}
                </span>
              </button>
              <button
                type="button"
                disabled={!hasCurrent || busy !== null}
                onClick={handleComplete}
                className="flex w-full flex-col items-center justify-center rounded-2xl bg-emerald-600 px-5 py-4 text-white shadow-md disabled:opacity-60"
              >
                <span className="text-lg font-extrabold">
                  ✅ {busy === "done" ? t.loading : t.staffFinish}
                </span>
                <span className="mt-1 text-xs font-semibold text-white/90">
                  {t.staffFinishHint}
                </span>
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-white p-5 shadow-sm">
            <p className="text-sm font-extrabold text-[var(--fg)]">
              {t.recentCalled}
            </p>
            <p className="mt-1 text-sm text-[var(--fg-muted)]">
              {t.recentCalledHint}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {recentCalled.length === 0 ? (
                <p className="text-sm font-semibold text-[var(--fg-subtle)]">
                  {t.recentCalledEmpty}
                </p>
              ) : (
                recentCalled.map((ticket) => {
                  const isCurrent = ticket.id === queue?.current_ticket;
                  const isBusy = busy === ticket.id;
                  return (
                    <button
                      key={ticket.id}
                      type="button"
                      disabled={busy !== null}
                      onClick={() => handleRecall(ticket.id)}
                      className={`ticket-number rounded-xl px-4 py-2.5 text-sm font-extrabold transition ${
                        isCurrent
                          ? "bg-emerald-100 text-emerald-700 ring-2 ring-emerald-400"
                          : "bg-[var(--bg)] text-[var(--fg)] ring-1 ring-[var(--border)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)]"
                      }`}
                    >
                      {isBusy ? "…" : ticket.code.toUpperCase()}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </section>

        <aside className="hidden space-y-4 lg:sticky lg:top-5 lg:block lg:self-start">
          <button
            type="button"
            disabled={busy !== null}
            onClick={handleCall}
            className="flex w-full flex-col items-center justify-center rounded-2xl px-5 py-5 text-white shadow-lg transition hover:brightness-110 active:scale-[0.99] disabled:opacity-60"
            style={{ backgroundColor: "#e85d04" }}
          >
            <span className="text-2xl font-extrabold">
              📢 {busy === "next" ? t.loading : t.callAction}
            </span>
            <span className="mt-2 text-center text-xs font-semibold leading-snug text-white/90">
              {t.staffCallHint}
            </span>
          </button>

          <button
            type="button"
            disabled={!hasCurrent || busy !== null}
            onClick={handleComplete}
            className="flex w-full flex-col items-center justify-center rounded-2xl bg-emerald-600 px-5 py-5 text-white shadow-lg transition hover:brightness-110 disabled:opacity-60"
          >
            <span className="text-xl font-extrabold">
              ✅ {busy === "done" ? t.loading : t.staffFinish}
            </span>
            <span className="mt-2 text-center text-xs font-semibold leading-snug text-white/90">
              {t.staffFinishHint}
            </span>
          </button>

          <div className="rounded-2xl border border-[var(--border)] bg-white p-5 shadow-sm">
            <h2 className="text-base font-extrabold text-[var(--fg)]">
              {t.staffClientCard}{" "}
              <span style={{ color: categoryColor }}>
                {hasCurrent
                  ? queue?.current_code?.toUpperCase()
                  : t.staffNoTicketDash}
              </span>
            </h2>

            <div className="mt-2">
              <InfoRow
                label={t.staffWaitTime}
                value={hasCurrent ? formatDuration(waitMs) : "00:00:00"}
              />
              <InfoRow
                label={t.staffServiceTime}
                value={
                  hasCurrent && currentTicket?.called_at
                    ? formatDuration(serviceMs)
                    : "00:00:00"
                }
              />
              <InfoRow
                label={t.staffLanguage}
                value={locale === "kk" ? "ҚАЗ" : "РУС"}
              />
              <InfoRow
                label={t.staffRoomField}
                value={
                  currentTicket?.room ||
                  (windows ? String(windowName) : t.staffNoTicketDash)
                }
              />
              {currentTicket && (
                <InfoRow
                  label={t.time}
                  value={new Date(currentTicket.created_at).toLocaleTimeString(
                    localeTag,
                    { hour: "2-digit", minute: "2-digit", hour12: false },
                  )}
                />
              )}
            </div>
          </div>
        </aside>

        <section className="lg:col-span-2">
          <h2 className="mb-3 text-sm font-extrabold uppercase tracking-[0.14em] text-[var(--fg-subtle)]">
            {t.staffGeneralData}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              icon="👤"
              value={String(waitingCount)}
              label={t.staffInQueue}
              tone="bg-violet-100"
            />
            <StatCard
              icon="📢"
              value={String(calledToday)}
              label={t.staffCalledToday}
              tone="bg-sky-100"
            />
            <StatCard
              icon="📊"
              value={String(acceptedToday)}
              label={t.staffAcceptedToday}
              tone="bg-emerald-100"
            />
            <StatCard
              icon="✅"
              value={`${calledToday} / ${Math.max(acceptedToday - calledToday, 0)}`}
              label={`${t.called} / ${t.inQueueCount}`}
              tone="bg-rose-100"
            />
          </div>
        </section>
      </main>
    </div>
  );
}
