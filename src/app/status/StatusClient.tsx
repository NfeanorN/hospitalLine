"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { BranchSelector } from "@/components/BranchSelector";
import { PageHeader } from "@/components/PageHeader";
import { TicketNumber } from "@/components/TicketNumber";
import { Card } from "@/components/ui/Card";
import { useBranchState } from "@/hooks/useBranchState";
import { getBranches } from "@/lib/api";
import { useI18n } from "@/lib/i18n/context";
import type { Branch } from "@/lib/types";

export default function StatusClient() {
  const { t, branchName, categoryName } = useI18n();
  const searchParams = useSearchParams();
  const [branchId, setBranchId] = useState("1");
  const [branches, setBranches] = useState<Branch[]>([]);
  const { state } = useBranchState(branchId);
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    const fromUrl = searchParams.get("branch");
    if (fromUrl) setBranchId(fromUrl);
  }, [searchParams]);

  useEffect(() => {
    getBranches().then(setBranches).catch(() => setBranches([]));
    setOrigin(window.location.origin);
  }, []);

  const branch = branches.find((b) => b.id === branchId);
  const statusUrl = `${origin}/status?branch=${branchId}`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=280x280&margin=12&color=0b7a75&data=${encodeURIComponent(statusUrl)}`;

  return (
    <div className="app-bg min-h-screen">
      <main className="mx-auto max-w-5xl px-6 py-8">
        <PageHeader
          badge={t.statusBadge}
          badgeColor="var(--dept-c)"
          title={t.statusTitle}
          subtitle={t.statusSubtitle}
        />

        <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
          <Card className="text-center">
            <BranchSelector value={branchId} onChange={setBranchId} />
            {origin && (
              <>
                <div className="mx-auto mt-6 w-fit rounded-3xl border-2 border-[var(--primary-light)] bg-white p-4 shadow-sm">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={qrUrl}
                    alt="QR"
                    width={240}
                    height={240}
                    className="rounded-xl"
                  />
                </div>
                <p className="mt-4 text-[11px] leading-relaxed text-[var(--fg-subtle)]">
                  {t.scanQr}
                </p>
                <p className="mt-2 break-all rounded-xl bg-[var(--bg)] px-3 py-2 text-[10px] text-[var(--fg-muted)]">
                  {statusUrl}
                </p>
              </>
            )}
          </Card>

          <Card padding="lg">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-5">
              <div>
                <h2 className="text-xl font-extrabold">
                  {branch ? branchName(branch.id) : ""}
                </h2>
                <p className="mt-1 text-sm text-[var(--fg-muted)]">{t.realtime}</p>
              </div>
              <span className="flex items-center gap-2 text-xs font-semibold text-emerald-600">
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                {t.live}
              </span>
            </div>

            <div className="mt-6 space-y-3">
              {branch?.categories.map((cat) => {
                const queue = state?.queues.find((q) => q.category_id === cat.id);
                return (
                  <div
                    key={cat.id}
                    className="flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-5 py-4 transition hover:border-[var(--border-strong)]"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="flex h-10 w-10 items-center justify-center rounded-xl text-xs font-extrabold text-white"
                        style={{ backgroundColor: cat.color }}
                      >
                        {cat.id.toUpperCase()}
                      </span>
                      <div>
                        <p className="font-bold text-[var(--fg)]">
                          {categoryName(cat.id)}
                        </p>
                        <p className="text-sm text-[var(--fg-muted)]">
                          {t.inQueueCount}: {queue?.waiting_count ?? 0}
                        </p>
                      </div>
                    </div>
                    <TicketNumber
                      code={queue?.current_code ?? ""}
                      size="md"
                      color={cat.color}
                      label={t.calling}
                    />
                  </div>
                );
              })}
            </div>

            <p className="mt-6 rounded-2xl bg-[var(--primary-light)] px-4 py-3 text-sm text-[var(--primary)]">
              {t.hasTicketHint} <strong>{t.ticketStatusLink}</strong>
            </p>
          </Card>
        </div>
      </main>
    </div>
  );
}
