"use client";

import type { Ticket } from "@/lib/types";
import { useI18n } from "@/lib/i18n/context";
import { Button } from "./ui/Button";

type Props = {
  ticket: Ticket;
  branchName: string;
  categoryLabel: string;
  onDone?: () => void;
};

export function TicketPrintView({
  ticket,
  branchName,
  categoryLabel,
  onDone,
}: Props) {
  const { t, localeTag } = useI18n();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--fg)]/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md animate-fade-up overflow-hidden rounded-[var(--radius-xl)] bg-white shadow-2xl">
        <div
          className="px-6 py-5 text-center text-white"
          style={{ background: "linear-gradient(135deg, #0b7a75, #1d6fd8)" }}
        >
          <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-white/70">
            HospitalLine
          </p>
          <h2 className="mt-1 text-lg font-bold">{branchName}</h2>
        </div>

        <div id="ticket-print" className="px-6 py-8 text-center">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--fg-subtle)]">
            {categoryLabel}
          </p>
          <div className="mx-auto my-6 max-w-[280px] rounded-3xl border-2 border-dashed border-[var(--border)] bg-[var(--primary-light)] px-6 py-10">
            <p className="text-sm font-medium text-[var(--fg-muted)]">{t.yourNumber}</p>
            <p className="ticket-number mt-2 text-7xl font-extrabold text-[var(--primary)]">
              {ticket.code.toUpperCase()}
            </p>
          </div>
          <div className="flex justify-center gap-6 text-sm text-[var(--fg-muted)]">
            {ticket.room ? (
              <span>
                {t.room}:{" "}
                <strong className="text-[var(--fg)]">{ticket.room}</strong>
              </span>
            ) : (
              <span>
                {t.patients}:{" "}
                <strong className="text-[var(--fg)]">{ticket.party_size}</strong>
              </span>
            )}
            <span>
              {t.time}:{" "}
              <strong className="text-[var(--fg)]">
                {new Date(ticket.created_at).toLocaleTimeString(localeTag, {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </strong>
            </span>
          </div>
          <p className="mt-5 text-xs leading-relaxed text-[var(--fg-subtle)]">
            {t.waitForCall}
            <br />
            /ticket?id={ticket.id}
          </p>
        </div>

        <div className="flex gap-3 border-t border-[var(--border)] px-6 py-5">
          <Button variant="primary" fullWidth onClick={() => window.print()}>
            {t.printTicket}
          </Button>
          <Button variant="secondary" fullWidth onClick={onDone}>
            {t.done}
          </Button>
        </div>
      </div>

      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #ticket-print,
          #ticket-print * {
            visibility: visible;
          }
          #ticket-print {
            position: absolute;
            left: 0;
            top: 0;
            width: 80mm;
            padding: 8mm;
          }
        }
      `}</style>
    </div>
  );
}
