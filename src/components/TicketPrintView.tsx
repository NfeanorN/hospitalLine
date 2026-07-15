"use client";

import { useMemo } from "react";
import type { Ticket } from "@/lib/types";
import { useSettings } from "@/hooks/useSettings";
import {
  categoryDisplayName,
  printBranchName,
  printFooter,
  printWelcome,
} from "@/lib/settings";
import { useI18n } from "@/lib/i18n/context";
import { Button } from "./ui/Button";
import { TicketSlip } from "./TicketSlip";

type Props = {
  ticket: Ticket;
  onDone?: () => void;
};

export function TicketPrintView({ ticket, onDone }: Props) {
  const { t, locale, localeTag } = useI18n();
  const { settings } = useSettings();

  const branch = printBranchName(settings, locale);
  const welcome = printWelcome(settings, locale);
  const department = categoryDisplayName(settings, locale, ticket.category_id);
  const footer = printFooter(settings, locale);
  const time = new Date(ticket.created_at).toLocaleTimeString(localeTag, {
    hour: "2-digit",
    minute: "2-digit",
  });
  const roomLine =
    ticket.room?.trim() && `${t.room}: ${ticket.room}`;

  const slipProps = useMemo(
    () => ({
      branch,
      welcome,
      department,
      code: ticket.code,
      time,
      footer,
      yourNumberLabel: t.yourNumber,
      patientsLabel: t.patients,
      timeLabel: t.time,
      partySize: ticket.party_size,
      roomLine: roomLine || undefined,
    }),
    [
      branch,
      welcome,
      department,
      ticket.code,
      ticket.party_size,
      time,
      footer,
      t.yourNumber,
      t.patients,
      t.time,
      roomLine,
    ],
  );

  function handlePrint() {
    const prevTitle = document.title;
    document.title = `${ticket.code.toUpperCase()} — ${branch}`;
    window.addEventListener(
      "afterprint",
      () => {
        document.title = prevTitle;
      },
      { once: true },
    );
    window.print();
  }

  return (
    <>
      <div id="ticket-print-root" aria-hidden="true">
        <TicketSlip {...slipProps} showBranch />
      </div>

      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--fg)]/55 p-4 backdrop-blur-md">
        <div className="w-full max-w-[420px] animate-fade-up overflow-hidden rounded-[var(--radius-xl)] bg-white shadow-2xl">
          <div className="ticket-modal-hero">
            <div className="ticket-modal-hero-glow" aria-hidden />
            <p className="ticket-modal-brand">HospitalLine</p>
            <p className="ticket-modal-branch">{branch}</p>
          </div>

          <div className="ticket-modal-body">
            <TicketSlip {...slipProps} />
          </div>

          <div className="flex gap-3 border-t border-[var(--border)] px-6 py-5">
            <Button variant="primary" fullWidth onClick={handlePrint}>
              {t.printTicket}
            </Button>
            <Button variant="secondary" fullWidth onClick={onDone}>
              {t.done}
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
