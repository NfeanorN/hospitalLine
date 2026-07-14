"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { Logo } from "@/components/Logo";
import { TicketNumber } from "@/components/TicketNumber";
import { Card } from "@/components/ui/Card";
import { getTicketStatus } from "@/lib/api";
import { useI18n } from "@/lib/i18n/context";
import type { TicketStatusResponse } from "@/lib/types";

export default function TicketClient() {
  const { t, ticketLabel } = useI18n();
  const searchParams = useSearchParams();
  const ticketId = searchParams.get("id");
  const [data, setData] = useState<TicketStatusResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!ticketId) {
      setError(t.notFound);
      return;
    }

    const load = () => {
      getTicketStatus(ticketId)
        .then(setData)
        .catch((err) =>
          setError(err instanceof Error ? err.message : t.notFound),
        );
    };

    load();
    const timer = setInterval(load, 5000);
    return () => clearInterval(timer);
  }, [ticketId, t.notFound]);

  if (error) {
    return (
      <div className="app-bg flex min-h-screen flex-col items-center justify-center px-6 text-center">
        <Card className="max-w-sm">
          <p className="text-4xl">😕</p>
          <p className="mt-4 font-bold text-red-600">{error}</p>
          <Link
            href="/"
            className="mt-5 inline-block rounded-2xl bg-[var(--primary)] px-6 py-3 text-sm font-semibold text-white"
          >
            {t.backHome}
          </Link>
        </Card>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="app-bg flex min-h-screen items-center justify-center">
        <div className="flex items-center gap-3 text-[var(--fg-muted)]">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-[var(--primary)] border-t-transparent" />
          {t.loading}
        </div>
      </div>
    );
  }

  const { ticket, position, ahead, queues } = data;
  const current = queues.find((q) => q.category_id === ticket.category_id);
  const isCalled = ticket.status === "called";
  const isWaiting = ticket.status === "waiting";

  return (
    <div className="app-bg min-h-screen">
      <main className="mx-auto max-w-md px-6 py-10">
        <div className="mb-6 flex items-center justify-between">
          <Logo size="sm" />
          <LanguageSwitcher />
        </div>

        <Card padding="lg" className="text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--fg-subtle)]">
            {t.yourTicket}
          </p>

          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--fg-subtle)]">
            {ticketLabel(ticket.category_id, ticket.room)}
          </p>

          <div className="my-6">
            <TicketNumber code={ticket.code} size="xl" color="var(--primary)" />
          </div>

          <span
            className={`inline-flex rounded-full px-4 py-1.5 text-sm font-bold ${
              isCalled
                ? "bg-emerald-100 text-emerald-700"
                : isWaiting
                  ? "bg-amber-100 text-amber-700"
                  : "bg-slate-100 text-slate-600"
            }`}
          >
            {isWaiting
              ? t.statusWaiting
              : isCalled
                ? t.statusCalled
                : ticket.status}
          </span>

          {isWaiting && (
            <div className="mt-8 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-6">
              <p className="text-sm font-medium text-[var(--fg-muted)]">
                {t.aheadOfYou}
              </p>
              <p className="ticket-number mt-2 text-5xl font-extrabold text-[var(--accent)]">
                {ahead}
              </p>
              <p className="mt-2 text-sm text-[var(--fg-subtle)]">
                {t.yourPosition}: {position || "—"}
              </p>
            </div>
          )}

          {isCalled && (
            <div className="mt-8 rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-600 p-6 text-white shadow-lg">
              <p className="text-2xl font-extrabold">{t.goToRoom}</p>
              <p className="mt-2 text-sm text-emerald-100">{t.announcedOnScreen}</p>
            </div>
          )}

          <div className="mt-8 border-t border-[var(--border)] pt-6">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--fg-subtle)]">
              {t.nowInDepartment}
            </p>
            <p className="ticket-number mt-2 text-4xl font-extrabold text-[var(--fg)]">
              {current?.current_code?.toUpperCase() || "—"}
            </p>
          </div>
        </Card>

        <p className="mt-6 text-center text-xs text-[var(--fg-subtle)]">
          {t.updatesEvery5s}
        </p>

        <Link
          href="/"
          className="mt-4 block text-center text-sm font-semibold text-[var(--primary)] hover:underline"
        >
          {t.backHome}
        </Link>
      </main>
    </div>
  );
}
