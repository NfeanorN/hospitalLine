"use client";

import { useMemo } from "react";
import type { Ticket } from "@/lib/types";
import { useSettings } from "@/hooks/useSettings";
import { categoryDisplayName, printBranchName } from "@/lib/settings";
import { useI18n } from "@/lib/i18n/context";
import { Button } from "./ui/Button";
import { TicketSlip } from "./TicketSlip";

type Props = {
  ticket: Ticket;
  onDone?: () => void;
  ahead?: number;
};

export function TicketPrintView({ ticket, onDone, ahead = 0 }: Props) {
  const { t, locale, localeTag } = useI18n();
  const { settings } = useSettings();

  const branch = printBranchName(settings, locale);
  const department = categoryDisplayName(settings, locale, ticket.category_id);
  const issuedAt = new Date(ticket.created_at).toLocaleString(localeTag, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  const roomLine =
    ticket.room?.trim() && `${t.room}: ${ticket.room}`;

  const slipProps = useMemo(
    () => ({
      branch,
      department,
      code: ticket.code,
      issuedAt,
      aheadLabel: t.aheadOfYou,
      aheadValue: ahead,
      issuedLabel: t.ticketIssuedAt,
      thanks: t.thankYouVisit,
      roomLine: roomLine || undefined,
    }),
    [
      branch,
      department,
      ticket.code,
      issuedAt,
      ahead,
      t.aheadOfYou,
      t.ticketIssuedAt,
      t.thankYouVisit,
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
        <TicketSlip {...slipProps} />
      </div>

      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
        <div className="w-full max-w-[380px] animate-fade-up overflow-hidden rounded-2xl bg-white shadow-2xl">
          <div className="border-b border-black/10 px-5 py-4 text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-black/50">
              HospitalLine
            </p>
            <p className="mt-1 text-lg font-extrabold text-black">{branch}</p>
          </div>

          <div className="ticket-modal-body">
            <TicketSlip {...slipProps} />
          </div>

          <div className="flex gap-3 border-t border-black/10 px-5 py-4">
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
