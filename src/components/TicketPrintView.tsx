"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import type { Ticket } from "@/lib/types";
import { useSettings } from "@/hooks/useSettings";
import { categoryDisplayName, printBranchName, printFooter } from "@/lib/settings";
import { useI18n } from "@/lib/i18n/context";
import { assetPath } from "@/lib/assetPath";
import { DEFAULT_BRANCH_ID } from "@/lib/constants";
import { Button } from "./ui/Button";
import { TicketSlip } from "./TicketSlip";

type Props = {
  ticket: Ticket;
  onDone?: () => void;
  ahead?: number;
  requestPrint?: boolean;
};

/** Survives remounts — one physical print job per ticket id. */
const printedTicketIds = new Set<string>();
let printLock = false;

function preloadImage(src: string): Promise<void> {
  return new Promise((resolve) => {
    const img = new Image();
    const done = () => resolve();
    img.onload = done;
    img.onerror = done;
    img.src = src;
    if (img.complete) done();
  });
}

export function TicketPrintView({
  ticket,
  onDone,
  ahead = 0,
  requestPrint = false,
}: Props) {
  const { t, locale, localeTag } = useI18n();
  const { settings } = useSettings(ticket.branch_id || DEFAULT_BRANCH_ID);
  const branchRef = useRef("");
  const codeRef = useRef(ticket.code);

  const branch = printBranchName(settings, locale);
  branchRef.current = branch;
  codeRef.current = ticket.code;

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
    ticket.room?.trim() && `${t.room} №${ticket.room}`;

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
      footer: printFooter(settings, locale),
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
      settings,
      locale,
    ],
  );

  // Only re-run when print is requested for this ticket — not when branch/settings change.
  useLayoutEffect(() => {
    if (!requestPrint) return;
    if (!ticket.id || printedTicketIds.has(ticket.id) || printLock) return;

    let cancelled = false;

    const runPrint = () => {
      if (cancelled || printedTicketIds.has(ticket.id) || printLock) return;
      printedTicketIds.add(ticket.id);
      printLock = true;

      const prevTitle = document.title;
      document.title = `${codeRef.current.toUpperCase()} — ${branchRef.current}`;

      let released = false;
      const release = () => {
        if (released) return;
        released = true;
        document.title = prevTitle;
        printLock = false;
      };

      window.addEventListener("afterprint", release, { once: true });
      window.setTimeout(release, 4000);

      window.print();
    };

    void preloadImage(assetPath("/brand/logo-apple-print.png")).then(runPrint);

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- print once per ticket id
  }, [requestPrint, ticket.id]);

  const printNode =
    typeof document !== "undefined"
      ? createPortal(
          <div id="ticket-print-root" aria-hidden="true">
            <TicketSlip {...slipProps} logoVariant="print" />
          </div>,
          document.body,
        )
      : null;

  return (
    <>
      {printNode}

      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
        <div className="w-full max-w-[380px] animate-fade-up overflow-hidden rounded-2xl bg-white shadow-2xl">
          <div className="border-b border-black/10 px-5 py-4 text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-black/50">
              Bridge KZ · №7 Қалалық клиникалық аурухана
            </p>
          </div>

          <div className="ticket-modal-body">
            <TicketSlip {...slipProps} logoVariant="screen" />
          </div>

          <div className="border-t border-black/10 px-5 py-4">
            <Button variant="secondary" fullWidth onClick={onDone}>
              {t.done}
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
