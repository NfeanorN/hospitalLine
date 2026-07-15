"use client";

import { useEffect, useMemo, useState } from "react";
import { ConnectionStatus } from "@/components/ConnectionStatus";
import { PageHeader } from "@/components/PageHeader";
import { TicketNumber } from "@/components/TicketNumber";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useBranchState } from "@/hooks/useBranchState";
import { useSettings } from "@/hooks/useSettings";
import { callNext, recallTicket } from "@/lib/api";
import { DEFAULT_BRANCH_ID } from "@/lib/constants";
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

export function StaffPanel({
  categoryId,
  categoryColor,
  title,
  subtitle,
  windows,
}: Props) {
  const { t, locale } = useI18n();
  const { settings } = useSettings();
  const [windowId, setWindowId] = useState(windows?.[0]?.id ?? "");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState<"recall" | "next" | string | null>(null);
  const { state, connected, refresh } = useBranchState(DEFAULT_BRANCH_ID);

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

  const currentTicket = (state?.tickets ?? []).find((t) => t.id === queue?.current_ticket);
  const hasCurrent = !!queue?.current_code;

  const waitingCount = useMemo(() => {
    if (!state) return 0;
    const base = state.queues.find(
      (q) => q.category_id === categoryId && !q.window,
    );
    if (base) return base.waiting_count;
    const withWindow = state.queues.find((q) => q.category_id === categoryId);
    return withWindow?.waiting_count ?? 0;
  }, [state, categoryId]);

  const recentCalled = useMemo(() => {
    return (state?.tickets ?? [])
      .filter((t) => t.category_id === categoryId && t.status === "called")
      .sort((a, b) => {
        const at = a.called_at ? new Date(a.called_at).getTime() : 0;
        const bt = b.called_at ? new Date(b.called_at).getTime() : 0;
        return bt - at;
      })
      .slice(0, 12);
  }, [state, categoryId]);

  async function handleCall() {
    setBusy("next");
    setMessage(null);
    try {
      const called = await callNext(
        DEFAULT_BRANCH_ID,
        categoryId,
        windows ? windowId : undefined,
      );
      setMessage(`${t.called} ${called.code.toUpperCase()}`);
      refresh();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : t.error);
    } finally {
      setBusy(null);
    }
  }

  async function handleRecall(ticketId?: string) {
    setBusy(ticketId ?? "recall");
    setMessage(null);
    try {
      const recalled = await recallTicket(
        DEFAULT_BRANCH_ID,
        categoryId,
        windows ? windowId : undefined,
        ticketId,
      );
      setMessage(`${t.repeatCall}: ${recalled.code.toUpperCase()}`);
      refresh();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : t.error);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="app-bg min-h-screen">
      <main className="mx-auto max-w-2xl px-6 py-8">
        <PageHeader
          badge={t.staffBadge}
          badgeColor={categoryColor}
          title={title}
          subtitle={subtitle}
          right={<ConnectionStatus connected={connected} />}
        />

        {windows && windows.length > 1 && (
          <div className="mb-6">
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-[var(--fg-subtle)]">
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
                    style={active ? { backgroundColor: categoryColor } : undefined}
                  >
                    {w.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="grid gap-5">
          <Card padding="lg" className="animate-fade-up text-center">
            {windows && (
              <p className="mb-2 text-sm font-bold text-[var(--fg-muted)]">
                {windows.find((w) => w.id === windowId)?.name ?? windowId}
              </p>
            )}
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--fg-subtle)]">
              {t.nowCalling}
            </p>

            <div className="my-8">
              {hasCurrent ? (
                <TicketNumber
                  code={queue?.current_code ?? ""}
                  size="hero"
                  color={categoryColor}
                />
              ) : (
                <p className="py-10 text-2xl font-bold text-[var(--fg-muted)]">
                  {t.staffNoCurrent}
                </p>
              )}
            </div>

            {hasCurrent && currentTicket && (
              <p className="text-lg font-bold text-[var(--fg)]">
                {ticketDisplayLabel(settings, locale, currentTicket.category_id, currentTicket.room, t.room)}
              </p>
            )}

            <p className="mt-4 text-sm font-semibold text-[var(--fg-muted)]">
              {t.inQueueCount}: {waitingCount}
            </p>
          </Card>

          <div className="grid gap-4 sm:grid-cols-2">
            <Button
              variant="secondary"
              size="xl"
              fullWidth
              disabled={!hasCurrent || busy !== null}
              onClick={() => handleRecall()}
            >
              {busy === "recall" ? t.loading : `🔁 ${t.repeatCall}`}
            </Button>
            <Button
              variant="dark"
              size="xl"
              fullWidth
              disabled={busy !== null}
              onClick={handleCall}
            >
              {busy === "next" ? t.loading : `▶ ${t.callNext}`}
            </Button>
          </div>

          {recentCalled.length > 0 && (
            <Card padding="lg">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--fg-subtle)]">
                {t.recentCalled}
              </p>
              <p className="mt-1 text-sm text-[var(--fg-muted)]">{t.recentCalledHint}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {recentCalled.map((ticket) => {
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
                })}
              </div>
            </Card>
          )}

          {message && (
            <div className="rounded-2xl bg-[var(--accent-light)] px-4 py-3 text-center text-sm font-semibold text-[var(--accent)]">
              {message}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

