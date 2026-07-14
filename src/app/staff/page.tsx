"use client";

import { useEffect, useState } from "react";
import { BranchSelector } from "@/components/BranchSelector";
import { CategorySelect } from "@/components/CategorySelector";
import { ConnectionStatus } from "@/components/ConnectionStatus";
import { PageHeader } from "@/components/PageHeader";
import { TicketNumber } from "@/components/TicketNumber";
import { TicketPrintView } from "@/components/TicketPrintView";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useBranchState } from "@/hooks/useBranchState";
import {
  callNext,
  createTicket,
  getBranches,
  recallTicket,
} from "@/lib/api";
import { useI18n } from "@/lib/i18n/context";
import { speakTicket } from "@/lib/speech";
import type { Branch, Ticket } from "@/lib/types";

export default function StaffPage() {
  const { t, locale, branchName, categoryName } = useI18n();
  const [branchId, setBranchId] = useState("1");
  const [branches, setBranches] = useState<Branch[]>([]);
  const [partySize, setPartySize] = useState(2);
  const [selectedCategory, setSelectedCategory] = useState("a");
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const { state, connected, refresh } = useBranchState(branchId);

  useEffect(() => {
    getBranches().then(setBranches).catch(() => setBranches([]));
  }, []);

  const branch = branches.find((b) => b.id === branchId);

  async function handleCreate() {
    try {
      const created = await createTicket(branchId, selectedCategory, partySize);
      setTicket(created);
      setMessage(`${t.ticketIssued} ${created.code.toUpperCase()}`);
      refresh();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : t.error);
    }
  }

  async function handleCall(categoryId: string) {
    try {
      const called = await callNext(branchId, categoryId);
      speakTicket(called.code, categoryName(categoryId), locale);
      setMessage(`${t.called} ${called.code.toUpperCase()}`);
      refresh();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : t.error);
    }
  }

  async function handleRecall(categoryId: string) {
    try {
      const recalled = await recallTicket(branchId, categoryId);
      speakTicket(recalled.code, categoryName(categoryId), locale);
      setMessage(`${t.recall}: ${recalled.code.toUpperCase()}`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : t.error);
    }
  }

  return (
    <div className="app-bg min-h-screen">
      <main className="mx-auto max-w-7xl px-6 py-8">
        <PageHeader
          badge={t.staffBadge}
          badgeColor="var(--accent)"
          title={t.staffTitle}
          subtitle={t.staffSubtitle}
          right={<ConnectionStatus connected={connected} />}
        />

        <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
          <Card className="h-fit space-y-5">
            <BranchSelector value={branchId} onChange={setBranchId} />

            <label className="flex flex-col gap-2">
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--fg-subtle)]">
                {t.patientCount}
              </span>
              <input
                type="number"
                min={1}
                max={20}
                value={partySize}
                onChange={(e) => setPartySize(Number(e.target.value))}
                className="rounded-2xl border border-[var(--border)] bg-white px-4 py-3.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30"
              />
            </label>

            <CategorySelect
              value={selectedCategory}
              onChange={setSelectedCategory}
              categories={branch?.categories ?? []}
            />

            <Button fullWidth size="lg" onClick={handleCreate}>
              {t.issueTicket}
            </Button>

            {message && (
              <div className="rounded-2xl bg-[var(--accent-light)] px-4 py-3 text-sm font-semibold text-[var(--accent)]">
                {message}
              </div>
            )}
          </Card>

          <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {branch?.categories.map((cat, i) => {
              const queue = state?.queues.find((q) => q.category_id === cat.id);
              return (
                <Card
                  key={cat.id}
                  className="animate-fade-up flex flex-col"
                  style={{ animationDelay: `${i * 60}ms` } as React.CSSProperties}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className="rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white"
                      style={{ backgroundColor: cat.color }}
                    >
                      {categoryName(cat.id)}
                    </span>
                    <span className="ticket-number text-sm font-bold text-[var(--fg-subtle)]">
                      {queue?.waiting_count ?? 0} {t.inQueue}
                    </span>
                  </div>

                  <div className="my-6 flex-1">
                    <TicketNumber
                      code={queue?.current_code ?? ""}
                      size="lg"
                      color={cat.color}
                      label={t.nowCalling}
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <Button variant="dark" fullWidth onClick={() => handleCall(cat.id)}>
                      {t.callNext}
                    </Button>
                    <Button
                      variant="secondary"
                      fullWidth
                      onClick={() => handleRecall(cat.id)}
                    >
                      {t.repeatCall}
                    </Button>
                  </div>
                </Card>
              );
            })}
          </section>
        </div>
      </main>

      {ticket && branch && (
        <TicketPrintView
          ticket={ticket}
          branchName={branchName(branch.id)}
          categoryLabel={categoryName(ticket.category_id)}
          onDone={() => setTicket(null)}
        />
      )}
    </div>
  );
}
