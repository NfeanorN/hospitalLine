"use client";

import { useEffect, useMemo, useState } from "react";
import { TicketNumber } from "@/components/TicketNumber";
import { useBranch } from "@/hooks/useBranch";
import { useBranchState } from "@/hooks/useBranchState";
import { useSettings } from "@/hooks/useSettings";
import {
  LAB_CATEGORY_ID,
  REG_CATEGORY_ID,
} from "@/lib/constants";
import { categoryDisplayName } from "@/lib/settings";
import { useI18n } from "@/lib/i18n/context";
import type { Ticket } from "@/lib/types";

function waitingTickets(
  tickets: Ticket[] | undefined,
  categoryId: string,
): Ticket[] {
  return (tickets ?? [])
    .filter((t) => t.category_id === categoryId && t.status === "waiting")
    .slice()
    .sort(
      (a, b) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
    );
}

function NextRow({
  label,
  codes,
  empty,
}: {
  label: string;
  codes: string[];
  empty: string;
}) {
  return (
    <div className="mt-5 flex flex-wrap items-baseline gap-x-4 gap-y-2 border-t border-[var(--border)] pt-4">
      <span className="text-sm font-bold uppercase tracking-[0.16em] text-[var(--fg-subtle)]">
        {label}
      </span>
      {codes.length > 0 ? (
        codes.map((code) => (
          <span
            key={code}
            className="ticket-number text-2xl font-extrabold text-[var(--fg)] sm:text-3xl"
          >
            {code.toUpperCase()}
          </span>
        ))
      ) : (
        <span className="text-base font-semibold text-[var(--fg-subtle)]">
          {empty}
        </span>
      )}
    </div>
  );
}

export default function DisplayPage() {
  const { t, localeTag, locale } = useI18n();
  const { branch, branchId } = useBranch();
  const { state } = useBranchState(branchId);
  const { regWindows, labRooms, settings } = useSettings(branchId);
  const [now, setNow] = useState("");

  useEffect(() => {
    const tick = () =>
      setNow(
        new Date().toLocaleTimeString(localeTag, {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        }),
      );
    tick();
    const id = window.setInterval(tick, 15_000);
    return () => window.clearInterval(id);
  }, [localeTag]);

  const regCat = branch?.categories.find((c) => c.id === REG_CATEGORY_ID);
  const labCat = branch?.categories.find((c) => c.id === LAB_CATEGORY_ID);
  const labRoom = labRooms[0];

  const labQueue = state?.queues.find(
    (q) => q.category_id === LAB_CATEGORY_ID && !q.window,
  );

  const labCurrentTicket = (state?.tickets ?? []).find(
    (ticket) =>
      ticket.id === labQueue?.current_ticket ||
      (ticket.category_id === LAB_CATEGORY_ID &&
        ticket.status === "called" &&
        ticket.code === labQueue?.current_code),
  );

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

  const regNext = waitingTickets(state?.tickets, REG_CATEGORY_ID)
    .slice(0, 5)
    .map((t) => t.code);

  const labNext = waitingTickets(state?.tickets, LAB_CATEGORY_ID)
    .slice(0, 5)
    .map((t) => t.code);

  const labCabinet =
    labCurrentTicket?.room?.trim() ||
    labRoom?.name ||
    labRoom?.id ||
    "";

  return (
    <div className="app-bg min-h-screen text-[var(--fg)]">
      <div className="flex justify-end px-6 pt-4 sm:px-8">
        <p className="ticket-number text-xl font-bold text-[var(--fg-muted)] sm:text-2xl">
          {now}
        </p>
      </div>

      <div className="mx-auto flex max-w-[1600px] flex-col gap-6 px-4 pb-8 pt-2 sm:px-6 lg:px-8">
        {regCat && (
          <section className="rounded-[var(--radius-xl)] border border-[var(--border)] bg-white p-5 shadow-md sm:p-7">
            <p
              className="mb-5 text-sm font-bold uppercase tracking-[0.2em]"
              style={{ color: regCat.color }}
            >
              {categoryDisplayName(settings, locale, REG_CATEGORY_ID)}
            </p>

            <div
              className={`grid gap-4 ${
                regSlots.length === 1
                  ? "grid-cols-1"
                  : regSlots.length === 2
                    ? "grid-cols-1 md:grid-cols-2"
                    : "grid-cols-1 sm:grid-cols-3"
              }`}
            >
              {regSlots.map((slot) => (
                <div
                  key={slot.id}
                  className="flex flex-col items-center justify-center rounded-3xl border-2 px-4 py-8 sm:py-10"
                  style={{
                    borderColor: slot.active
                      ? `${regCat.color}55`
                      : "var(--border)",
                    background: slot.active
                      ? `linear-gradient(165deg, ${regCat.color}18 0%, #fff 55%)`
                      : "var(--bg)",
                  }}
                >
                  <p className="mb-2 text-sm font-extrabold uppercase tracking-[0.18em] text-[var(--fg-muted)]">
                    {t.window} {slot.name}
                  </p>
                  {slot.active ? (
                    <TicketNumber
                      code={slot.code}
                      size={regSlots.length <= 2 ? "hero" : "xl"}
                      color={regCat.color}
                    />
                  ) : (
                    <p className="ticket-number text-5xl font-extrabold text-[var(--fg-subtle)] sm:text-6xl">
                      —
                    </p>
                  )}
                </div>
              ))}
            </div>

            <NextRow
              label={t.displayNext}
              codes={regNext}
              empty={t.queueEmpty}
            />
          </section>
        )}

        {labCat && (
          <section
            className="rounded-[var(--radius-xl)] border border-[var(--border)] bg-white p-6 shadow-md sm:p-8"
            style={{
              background: labQueue?.current_code
                ? `linear-gradient(160deg, ${labCat.color}14 0%, #ffffff 60%)`
                : undefined,
            }}
          >
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p
                  className="text-sm font-bold uppercase tracking-[0.2em]"
                  style={{ color: labCat.color }}
                >
                  {categoryDisplayName(settings, locale, LAB_CATEGORY_ID)}
                </p>
                {labCabinet && (
                  <p className="mt-1 text-lg font-extrabold text-[var(--fg)] sm:text-xl">
                    {t.displayCabinet} №{labCabinet}
                  </p>
                )}
              </div>
              <p className="text-sm font-bold uppercase tracking-[0.14em] text-[var(--fg-subtle)]">
                {t.nowCalling}
              </p>
            </div>

            <TicketNumber
              code={labQueue?.current_code ?? ""}
              size="hero"
              color={labQueue?.current_code ? labCat.color : undefined}
            />

            <NextRow
              label={t.displayNext}
              codes={labNext}
              empty={t.queueEmpty}
            />
          </section>
        )}
      </div>
    </div>
  );
}
