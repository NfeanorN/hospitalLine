"use client";

import { useMemo, useState } from "react";
import { ConnectionStatus } from "@/components/ConnectionStatus";
import { PageHeader } from "@/components/PageHeader";
import { TicketNumber } from "@/components/TicketNumber";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useBranch } from "@/hooks/useBranch";
import { useBranchState } from "@/hooks/useBranchState";
import { callNext, recallTicket } from "@/lib/api";
import { DEFAULT_BRANCH_ID } from "@/lib/constants";
import { useI18n } from "@/lib/i18n/context";

export default function StaffPage() {
  const { t, categoryName, ticketLabel } = useI18n();
  const { branch } = useBranch();
  const [selectedCategory, setSelectedCategory] = useState("a");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState<"recall" | "next" | null>(null);
  const { state, connected, refresh } = useBranchState(DEFAULT_BRANCH_ID);

  const activeCategory = useMemo(
    () => branch?.categories.find((c) => c.id === selectedCategory),
    [branch, selectedCategory],
  );

  const queue = state?.queues.find((q) => q.category_id === selectedCategory);
  const currentTicket = state?.tickets.find((t) => t.id === queue?.current_ticket);
  const hasCurrent = !!queue?.current_code;

  async function handleCall() {
    setBusy("next");
    setMessage(null);
    try {
      const called = await callNext(DEFAULT_BRANCH_ID, selectedCategory);
      setMessage(`${t.called} ${called.code.toUpperCase()}`);
      refresh();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : t.error);
    } finally {
      setBusy(null);
    }
  }

  async function handleRecall() {
    setBusy("recall");
    setMessage(null);
    try {
      const recalled = await recallTicket(DEFAULT_BRANCH_ID, selectedCategory);
      setMessage(`${t.repeatCall}: ${recalled.code.toUpperCase()}`);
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
          badgeColor="var(--accent)"
          title={t.staffTitle}
          subtitle={t.staffSubtitle}
          right={<ConnectionStatus connected={connected} />}
        />

        {branch && branch.categories.length > 1 && (
          <div className="mb-6 flex gap-2 rounded-2xl border border-[var(--border)] bg-white p-1.5 shadow-sm">
            {branch.categories.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat.id);
                    setMessage(null);
                  }}
                  className={`flex-1 rounded-xl px-4 py-3 text-sm font-bold transition ${
                    active
                      ? "text-white shadow-md"
                      : "text-[var(--fg-muted)] hover:bg-[var(--primary-light)]"
                  }`}
                  style={active ? { backgroundColor: cat.color } : undefined}
                >
                  {categoryName(cat.id)}
                </button>
              );
            })}
          </div>
        )}

        <div className="grid gap-5">
          <Card padding="lg" className="animate-fade-up text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--fg-subtle)]">
              {t.nowCalling}
            </p>

            <div className="my-8">
              {hasCurrent ? (
                <TicketNumber
                  code={queue?.current_code ?? ""}
                  size="hero"
                  color={activeCategory?.color ?? "var(--primary)"}
                />
              ) : (
                <p className="py-10 text-2xl font-bold text-[var(--fg-muted)]">
                  {t.staffNoCurrent}
                </p>
              )}
            </div>

            {hasCurrent && currentTicket && (
              <p className="text-lg font-bold text-[var(--fg)]">
                {ticketLabel(currentTicket.category_id, currentTicket.room)}
              </p>
            )}

            <p className="mt-4 text-sm font-semibold text-[var(--fg-muted)]">
              {t.inQueueCount}: {queue?.waiting_count ?? 0}
            </p>
          </Card>

          <div className="grid gap-4 sm:grid-cols-2">
            <Button
              variant="secondary"
              size="xl"
              fullWidth
              disabled={!hasCurrent || busy !== null}
              onClick={handleRecall}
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
