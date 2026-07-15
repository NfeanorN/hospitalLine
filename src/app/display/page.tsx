"use client";

import Link from "next/link";
import { ConnectionStatus } from "@/components/ConnectionStatus";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { Logo } from "@/components/Logo";
import { TicketNumber } from "@/components/TicketNumber";
import { useBranch } from "@/hooks/useBranch";
import { useBranchState } from "@/hooks/useBranchState";
import { useSettings } from "@/hooks/useSettings";
import {
  DEFAULT_BRANCH_ID,
  LAB_CATEGORY_ID,
  REG_CATEGORY_ID,
} from "@/lib/constants";
import { useI18n } from "@/lib/i18n/context";

export default function DisplayPage() {
  const { t, branchName, categoryName, localeTag } = useI18n();
  const { branch } = useBranch();
  const { state, connected } = useBranchState(DEFAULT_BRANCH_ID);
  const { regWindows } = useSettings();

  const now = new Date().toLocaleTimeString(localeTag, {
    hour: "2-digit",
    minute: "2-digit",
  });

  const regCat = branch?.categories.find((c) => c.id === REG_CATEGORY_ID);
  const labCat = branch?.categories.find((c) => c.id === LAB_CATEGORY_ID);
  const labQueue = state?.queues.find(
    (q) => q.category_id === LAB_CATEGORY_ID && !q.window,
  );

  return (
    <div className="app-bg-dark min-h-screen text-white">
      <header className="flex items-center justify-between border-b border-white/8 px-8 py-5">
        <Logo variant="dark" size="md" />
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-white/40">
            {branch ? branchName(branch.id) : t.displayFallback}
          </p>
          <p className="ticket-number mt-1 text-2xl font-bold text-white/80">{now}</p>
        </div>
        <div className="flex items-center gap-4">
          <ConnectionStatus connected={connected} dark />
          <LanguageSwitcher dark />
          <Link
            href="/"
            className="rounded-full border border-white/10 px-4 py-2 text-xs font-semibold text-white/50 transition hover:bg-white/5 hover:text-white"
          >
            {t.menu}
          </Link>
        </div>
      </header>

      <div className="space-y-6 px-6 py-6 lg:px-10">
        {regCat && (
          <section className="rounded-[var(--radius-xl)] border border-white/8 bg-[var(--display-card)] p-6 lg:p-8">
            <p
              className="text-sm font-bold uppercase tracking-[0.2em]"
              style={{ color: regCat.color }}
            >
              {categoryName(REG_CATEGORY_ID)}
            </p>
            <div
              className="mt-6 grid gap-4"
              style={{
                gridTemplateColumns: `repeat(${Math.min(regWindows.length, 4)}, minmax(0, 1fr))`,
              }}
            >
              {regWindows.map((win) => {
                const queue = state?.queues.find(
                  (q) => q.category_id === REG_CATEGORY_ID && q.window === win.id,
                );
                const active = !!queue?.current_code;
                return (
                  <div
                    key={win.id}
                    className="relative overflow-hidden rounded-2xl border border-white/8 p-6"
                    style={{
                      background: active
                        ? `linear-gradient(160deg, ${regCat.color}22 0%, transparent 70%)`
                        : undefined,
                    }}
                  >
                    <p className="text-xs font-bold uppercase tracking-wider text-white/40">
                      {win.name}
                    </p>
                    <div className="mt-4">
                      <TicketNumber
                        code={queue?.current_code ?? ""}
                        size="lg"
                        dark
                        label={t.nowCalling}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="mt-4 text-center text-sm text-white/40">
              {t.waiting}:{" "}
              <span className="ticket-number font-bold text-white/70">
                {state?.queues.find((q) => q.category_id === REG_CATEGORY_ID)?.waiting_count ?? 0}
              </span>
            </p>
          </section>
        )}

        {labCat && (
          <section
            className="relative overflow-hidden rounded-[var(--radius-xl)] border border-white/8 p-8 lg:p-10"
            style={{
              background: `linear-gradient(160deg, ${labCat.color}18 0%, var(--display-card) 50%)`,
            }}
          >
            <p
              className="text-sm font-bold uppercase tracking-[0.2em]"
              style={{ color: labCat.color }}
            >
              {categoryName(LAB_CATEGORY_ID)}
            </p>
            <div className="mt-8">
              <TicketNumber
                code={labQueue?.current_code ?? ""}
                size="hero"
                dark
                label={t.nowCalling}
              />
            </div>
            <p className="mt-6 text-center text-sm text-white/40">
              {t.waiting}:{" "}
              <span className="ticket-number font-bold text-white/70">
                {labQueue?.waiting_count ?? 0}
              </span>
            </p>
          </section>
        )}

        <div className="rounded-[var(--radius-xl)] border border-white/8 bg-[var(--display-card)] p-6">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/35">
            {t.recentTickets}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {(state?.tickets ?? [])
              .slice()
              .reverse()
              .slice(0, 16)
              .map((ticket) => (
                <span
                  key={ticket.id}
                  className={`ticket-number rounded-xl px-4 py-2 text-sm font-bold ${
                    ticket.status === "called"
                      ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/30"
                      : ticket.status === "waiting"
                        ? "bg-white/8 text-white/70"
                        : "bg-white/4 text-white/30"
                  }`}
                >
                  {ticket.code.toUpperCase()}
                </span>
              ))}
            {!(state?.tickets ?? []).length && (
              <span className="text-sm text-white/30">{t.queueEmpty}</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
