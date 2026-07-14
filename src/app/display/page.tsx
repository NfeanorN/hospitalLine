"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BranchSelector } from "@/components/BranchSelector";
import { ConnectionStatus } from "@/components/ConnectionStatus";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { Logo } from "@/components/Logo";
import { TicketNumber } from "@/components/TicketNumber";
import { useBranchState } from "@/hooks/useBranchState";
import { getBranches } from "@/lib/api";
import { useI18n } from "@/lib/i18n/context";
import { speakTicket } from "@/lib/speech";
import type { Branch } from "@/lib/types";

export default function DisplayPage() {
  const { t, locale, branchName, categoryName, localeTag } = useI18n();
  const [branchId, setBranchId] = useState("1");
  const [branches, setBranches] = useState<Branch[]>([]);
  const { state, connected } = useBranchState(branchId);
  const prevCodes = useRef<Record<string, string>>({});

  useEffect(() => {
    getBranches().then(setBranches).catch(() => setBranches([]));
  }, []);

  const branch = branches.find((b) => b.id === branchId);

  useEffect(() => {
    if (!state || !branch) return;

    for (const queue of state.queues) {
      const prev = prevCodes.current[queue.category_id];
      if (queue.current_code && queue.current_code !== prev) {
        speakTicket(queue.current_code, categoryName(queue.category_id), locale);
      }
      prevCodes.current[queue.category_id] = queue.current_code;
    }
  }, [state, branch, locale, categoryName]);

  const now = new Date().toLocaleTimeString(localeTag, {
    hour: "2-digit",
    minute: "2-digit",
  });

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

      <div className="px-6 py-6 lg:px-10">
        <div className="mb-8 max-w-xs">
          <BranchSelector value={branchId} onChange={setBranchId} dark />
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {branch?.categories.map((cat, i) => {
            const queue = state?.queues.find((q) => q.category_id === cat.id);
            const isActive = !!queue?.current_code;

            return (
              <section
                key={cat.id}
                className="animate-fade-up relative overflow-hidden rounded-[var(--radius-xl)] border border-white/8 p-8 lg:p-10"
                style={{
                  background: `linear-gradient(160deg, ${cat.color}18 0%, var(--display-card) 50%)`,
                  animationDelay: `${i * 100}ms`,
                }}
              >
                {isActive && (
                  <div
                    className="absolute inset-0 animate-pulse-ring opacity-20"
                    style={{
                      background: `radial-gradient(circle at 50% 60%, ${cat.color}40, transparent 70%)`,
                    }}
                  />
                )}

                <div className="relative">
                  <div className="flex items-center gap-3">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: cat.color }}
                    />
                    <p
                      className="text-sm font-bold uppercase tracking-[0.2em]"
                      style={{ color: cat.color }}
                    >
                      {categoryName(cat.id)}
                    </p>
                  </div>

                  <div className="mt-10">
                    <TicketNumber
                      code={queue?.current_code ?? ""}
                      size="hero"
                      dark
                      label={t.nowCalling}
                    />
                  </div>

                  <p className="mt-8 text-center text-sm text-white/40">
                    {t.waiting}:{" "}
                    <span className="ticket-number font-bold text-white/70">
                      {queue?.waiting_count ?? 0}
                    </span>
                  </p>
                </div>
              </section>
            );
          })}
        </div>

        <div className="mt-8 rounded-[var(--radius-xl)] border border-white/8 bg-[var(--display-card)] p-6">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/35">
            {t.recentTickets}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {state?.tickets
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
            {!state?.tickets.length && (
              <span className="text-sm text-white/30">{t.queueEmpty}</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
