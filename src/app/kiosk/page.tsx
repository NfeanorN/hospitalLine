"use client";

import { useEffect, useState } from "react";
import { BranchSelector } from "@/components/BranchSelector";
import { CategoryCards } from "@/components/CategorySelector";
import { PageHeader } from "@/components/PageHeader";
import { TicketPrintView } from "@/components/TicketPrintView";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { createTicket, getBranches } from "@/lib/api";
import { useI18n } from "@/lib/i18n/context";
import type { Branch, Ticket } from "@/lib/types";

const partySizes = [1, 2, 3, 4, 5, 6];

export default function KioskPage() {
  const { t, branchName, categoryName, peopleLabel } = useI18n();
  const [branchId, setBranchId] = useState("1");
  const [branches, setBranches] = useState<Branch[]>([]);
  const [categoryId, setCategoryId] = useState("a");
  const [partySize, setPartySize] = useState(1);
  const [loading, setLoading] = useState(false);
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getBranches().then(setBranches).catch(() => setBranches([]));
  }, []);

  const branch = branches.find((b) => b.id === branchId);
  const category = branch?.categories.find((c) => c.id === categoryId);

  useEffect(() => {
    if (branch?.categories.length && !branch.categories.find((c) => c.id === categoryId)) {
      setCategoryId(branch.categories[0].id);
    }
  }, [branch, categoryId]);

  async function handleTakeTicket() {
    if (!category) return;
    setLoading(true);
    setError(null);
    try {
      const created = await createTicket(branchId, category.id, partySize);
      setTicket(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app-bg min-h-screen">
      <main className="mx-auto max-w-2xl px-6 py-8 sm:py-12">
        <PageHeader
          badge={t.kioskBadge}
          badgeColor="var(--primary)"
          title={t.kioskTitle}
          subtitle={t.kioskSubtitle}
          showBack={false}
        />

        <Card padding="lg" className="animate-fade-up">
          <BranchSelector value={branchId} onChange={setBranchId} />

          <div className="mt-8">
            <p className="text-center text-xs font-bold uppercase tracking-[0.2em] text-[var(--fg-subtle)]">
              {t.step} 1
            </p>
            <h2 className="mt-2 text-center text-2xl font-extrabold text-[var(--fg)]">
              {t.chooseDepartment}
            </h2>
            {branch && (
              <div className="mt-5">
                <CategoryCards
                  value={categoryId}
                  onChange={setCategoryId}
                  categories={branch.categories}
                />
              </div>
            )}
          </div>

          <div className="mt-10 text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--fg-subtle)]">
              {t.step} 2
            </p>
            <h2 className="mt-2 text-2xl font-extrabold text-[var(--fg)]">
              {t.howManyPeople}
            </h2>
          </div>

          <div className="mt-6 grid grid-cols-3 gap-3 sm:grid-cols-6">
            {partySizes.map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => setPartySize(size)}
                className={`ticket-number aspect-square rounded-2xl text-3xl font-extrabold transition-all sm:text-4xl ${
                  partySize === size
                    ? "scale-105 bg-[var(--primary)] text-white shadow-lg shadow-[var(--primary)]/30"
                    : "border border-[var(--border)] bg-white text-[var(--fg)] hover:border-[var(--primary)] hover:bg-[var(--primary-light)]"
                }`}
              >
                {size}
              </button>
            ))}
          </div>

          {category && (
            <div
              className="mt-8 flex items-center justify-center gap-3 rounded-2xl px-5 py-4"
              style={{ backgroundColor: `${category.color}12` }}
            >
              <span
                className="h-3 w-3 rounded-full"
                style={{ backgroundColor: category.color }}
              />
              <p className="font-semibold text-[var(--fg)]">
                {categoryName(category.id)} · {peopleLabel(partySize)}
              </p>
            </div>
          )}

          {error && (
            <p className="mt-5 rounded-2xl bg-red-50 px-4 py-3 text-center text-sm font-medium text-red-700">
              {error}
            </p>
          )}

          <div className="mt-8">
            <p className="mb-3 text-center text-xs font-bold uppercase tracking-[0.2em] text-[var(--fg-subtle)]">
              {t.step} 3
            </p>
            <Button
              size="xl"
              fullWidth
              disabled={loading || !category}
              onClick={handleTakeTicket}
            >
              {loading ? t.printing : t.getTicket}
            </Button>
          </div>
        </Card>
      </main>

      {ticket && category && branch && (
        <TicketPrintView
          ticket={ticket}
          branchName={branchName(branch.id)}
          categoryLabel={categoryName(category.id)}
          onDone={() => setTicket(null)}
        />
      )}
    </div>
  );
}
