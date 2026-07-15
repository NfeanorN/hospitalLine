"use client";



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

import { branchDisplayName, categoryDisplayName } from "@/lib/settings";

import { useI18n } from "@/lib/i18n/context";



export default function DisplayPage() {

  const { t, localeTag, locale } = useI18n();

  const { branch } = useBranch();

  const { state, connected } = useBranchState(DEFAULT_BRANCH_ID);

  const { regWindows, settings } = useSettings();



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

    <div className="app-bg min-h-screen text-[var(--fg)]">

      <header className="flex items-center justify-between border-b border-[var(--border)] bg-white/80 px-8 py-5 backdrop-blur-sm">

        <Logo size="md" />

        <div className="text-center">

          <p className="text-xs font-bold uppercase tracking-[0.25em] text-[var(--fg-subtle)]">

            {branch ? branchDisplayName(settings, locale) : t.displayFallback}

          </p>

          <p className="ticket-number mt-1 text-2xl font-bold text-[var(--fg)]">{now}</p>

        </div>

        <div className="flex items-center gap-4">

          <ConnectionStatus connected={connected} />

          <LanguageSwitcher />

        </div>

      </header>



      <div className="space-y-6 px-6 py-6 lg:px-10">

        {regCat && (

          <section className="rounded-[var(--radius-xl)] border border-[var(--border)] bg-white p-6 shadow-md lg:p-8">

            <p

              className="text-sm font-bold uppercase tracking-[0.2em]"

              style={{ color: regCat.color }}

            >

              {categoryDisplayName(settings, locale, REG_CATEGORY_ID)}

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

                    className="relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-6"

                    style={{

                      background: active

                        ? `linear-gradient(160deg, ${regCat.color}14 0%, #ffffff 70%)`

                        : undefined,

                      borderColor: active ? `${regCat.color}44` : undefined,

                    }}

                  >

                    <p className="text-xs font-bold uppercase tracking-wider text-[var(--fg-subtle)]">

                      {win.name}

                    </p>

                    <div className="mt-4">

                      <TicketNumber

                        code={queue?.current_code ?? ""}

                        size="lg"

                        color={active ? regCat.color : undefined}

                        label={t.nowCalling}

                      />

                    </div>

                  </div>

                );

              })}

            </div>

            <p className="mt-4 text-center text-sm text-[var(--fg-muted)]">

              {t.waiting}:{" "}

              <span className="ticket-number font-bold text-[var(--fg)]">

                {state?.queues.find((q) => q.category_id === REG_CATEGORY_ID)?.waiting_count ?? 0}

              </span>

            </p>

          </section>

        )}



        {labCat && (

          <section

            className="relative overflow-hidden rounded-[var(--radius-xl)] border border-[var(--border)] bg-white p-8 shadow-md lg:p-10"

            style={{

              background: `linear-gradient(160deg, ${labCat.color}10 0%, #ffffff 55%)`,

            }}

          >

            <p

              className="text-sm font-bold uppercase tracking-[0.2em]"

              style={{ color: labCat.color }}

            >

              {categoryDisplayName(settings, locale, LAB_CATEGORY_ID)}

            </p>

            <div className="mt-8">

              <TicketNumber

                code={labQueue?.current_code ?? ""}

                size="hero"

                color={labQueue?.current_code ? labCat.color : undefined}

                label={t.nowCalling}

              />

            </div>

            <p className="mt-6 text-center text-sm text-[var(--fg-muted)]">

              {t.waiting}:{" "}

              <span className="ticket-number font-bold text-[var(--fg)]">

                {labQueue?.waiting_count ?? 0}

              </span>

            </p>

          </section>

        )}



        <div className="rounded-[var(--radius-xl)] border border-[var(--border)] bg-white p-6 shadow-md">

          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--fg-subtle)]">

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

                      ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"

                      : ticket.status === "waiting"

                        ? "bg-[var(--bg)] text-[var(--fg)] ring-1 ring-[var(--border)]"

                        : "bg-[var(--bg)] text-[var(--fg-subtle)] ring-1 ring-[var(--border)]"

                  }`}

                >

                  {ticket.code.toUpperCase()}

                </span>

              ))}

            {!(state?.tickets ?? []).length && (

              <span className="text-sm text-[var(--fg-subtle)]">{t.queueEmpty}</span>

            )}

          </div>

        </div>

      </div>

    </div>

  );

}

