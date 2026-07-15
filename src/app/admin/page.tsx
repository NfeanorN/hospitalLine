"use client";

import { useEffect, useState } from "react";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useSettings } from "@/hooks/useSettings";
import { TicketSlip } from "@/components/TicketSlip";
import { nextLabRoomId, nextRegWindowId, categoryDisplayName, printBranchName, printFooter, printWelcome } from "@/lib/settings";
import { useI18n } from "@/lib/i18n/context";
import type { CabinetItem } from "@/lib/types";

function ItemRow({
  item,
  onChange,
  onRemove,
  canRemove,
  idLabel,
  nameLabel,
  idReadOnly,
}: {
  item: CabinetItem;
  onChange: (next: CabinetItem) => void;
  onRemove: () => void;
  canRemove: boolean;
  idLabel: string;
  nameLabel: string;
  idReadOnly?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
      <label className="flex min-w-[7rem] flex-1 flex-col gap-1.5">
        <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--fg-subtle)]">
          {idLabel}
        </span>
        <input
          type="text"
          value={item.id}
          readOnly={idReadOnly}
          onChange={(e) => onChange({ ...item, id: e.target.value })}
          className="rounded-xl border border-[var(--border)] bg-white px-3 py-2.5 font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/25"
        />
      </label>
      <label className="flex min-w-[10rem] flex-[2] flex-col gap-1.5">
        <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--fg-subtle)]">
          {nameLabel}
        </span>
        <input
          type="text"
          value={item.name}
          onChange={(e) => onChange({ ...item, name: e.target.value })}
          className="rounded-xl border border-[var(--border)] bg-white px-3 py-2.5 font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/25"
        />
      </label>
      <button
        type="button"
        disabled={!canRemove}
        onClick={onRemove}
        className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-bold text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-40"
      >
        ✕
      </button>
    </div>
  );
}

export default function AdminPage() {
  const { t, locale } = useI18n();
  const { settings, save, loading } = useSettings();
  const [draft, setDraft] = useState(settings);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!dirty) setDraft(settings);
  }, [settings, dirty]);

  function updateDraft(next: typeof draft) {
    setDraft(next);
    setDirty(true);
    setMessage(null);
  }

  async function handleSave() {
    setBusy(true);
    setMessage(null);
    try {
      await save(draft);
      setDirty(false);
      setMessage(t.adminSaved);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : t.error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="app-bg min-h-screen">
      <main className="mx-auto max-w-2xl px-6 py-10">
        <div className="mb-8 flex items-center justify-between">
          <Logo size="sm" />
          <LanguageSwitcher />
        </div>

        <h1 className="text-3xl font-extrabold text-[var(--fg)]">{t.adminTitle}</h1>
        <p className="mt-2 text-[var(--fg-muted)]">{t.adminSubtitle}</p>

        {loading ? (
          <p className="mt-10 text-[var(--fg-muted)]">{t.loading}</p>
        ) : (
          <div className="mt-8 space-y-6">
            <Card padding="lg" className="space-y-4">
              <div>
                <h2 className="text-xl font-extrabold text-[var(--fg)]">
                  {t.adminBranchName}
                </h2>
                <p className="mt-1 text-sm text-[var(--fg-muted)]">
                  {t.adminBranchNameDesc}
                </p>
              </div>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--fg-subtle)]">
                  {t.adminBranchNameKk}
                </span>
                <input
                  type="text"
                  value={draft.branch_name_kk}
                  onChange={(e) =>
                    updateDraft({ ...draft, branch_name_kk: e.target.value })
                  }
                  className="rounded-xl border border-[var(--border)] bg-white px-3 py-2.5 font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/25"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--fg-subtle)]">
                  {t.adminBranchNameRu}
                </span>
                <input
                  type="text"
                  value={draft.branch_name_ru}
                  onChange={(e) =>
                    updateDraft({ ...draft, branch_name_ru: e.target.value })
                  }
                  className="rounded-xl border border-[var(--border)] bg-white px-3 py-2.5 font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/25"
                />
              </label>
            </Card>

            <Card padding="lg" className="space-y-4">
              <div>
                <h2 className="text-xl font-extrabold text-[var(--fg)]">
                  {t.adminCategories}
                </h2>
                <p className="mt-1 text-sm text-[var(--fg-muted)]">
                  {t.adminCategoriesDesc}
                </p>
              </div>
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-3">
                <p className="text-sm font-bold text-[var(--fg)]">{t.adminCategoryReg}</p>
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--fg-subtle)]">
                    {t.adminBranchNameKk}
                  </span>
                  <input
                    type="text"
                    value={draft.cat_reg_kk}
                    onChange={(e) =>
                      updateDraft({ ...draft, cat_reg_kk: e.target.value })
                    }
                    className="rounded-xl border border-[var(--border)] bg-white px-3 py-2.5 font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/25"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--fg-subtle)]">
                    {t.adminBranchNameRu}
                  </span>
                  <input
                    type="text"
                    value={draft.cat_reg_ru}
                    onChange={(e) =>
                      updateDraft({ ...draft, cat_reg_ru: e.target.value })
                    }
                    className="rounded-xl border border-[var(--border)] bg-white px-3 py-2.5 font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/25"
                  />
                </label>
              </div>
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-3">
                <p className="text-sm font-bold text-[var(--fg)]">{t.adminCategoryLab}</p>
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--fg-subtle)]">
                    {t.adminBranchNameKk}
                  </span>
                  <input
                    type="text"
                    value={draft.cat_lab_kk}
                    onChange={(e) =>
                      updateDraft({ ...draft, cat_lab_kk: e.target.value })
                    }
                    className="rounded-xl border border-[var(--border)] bg-white px-3 py-2.5 font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/25"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--fg-subtle)]">
                    {t.adminBranchNameRu}
                  </span>
                  <input
                    type="text"
                    value={draft.cat_lab_ru}
                    onChange={(e) =>
                      updateDraft({ ...draft, cat_lab_ru: e.target.value })
                    }
                    className="rounded-xl border border-[var(--border)] bg-white px-3 py-2.5 font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/25"
                  />
                </label>
              </div>
            </Card>

            <Card padding="lg" className="space-y-4">
              <div>
                <h2 className="text-xl font-extrabold text-[var(--fg)]">
                  {t.adminPrint}
                </h2>
                <p className="mt-1 text-sm text-[var(--fg-muted)]">
                  {t.adminPrintDesc}
                </p>
                <p className="mt-2 text-xs text-[var(--fg-subtle)]">
                  {t.adminPrintDeptHint}
                </p>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--fg-subtle)]">
                  {t.adminPrintBranch} ({t.adminBranchNameKk})
                </span>
                <input
                  type="text"
                  value={draft.print_branch_name_kk}
                  onChange={(e) =>
                    updateDraft({ ...draft, print_branch_name_kk: e.target.value })
                  }
                  className="rounded-xl border border-[var(--border)] bg-white px-3 py-2.5 font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/25"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--fg-subtle)]">
                  {t.adminPrintBranch} ({t.adminBranchNameRu})
                </span>
                <input
                  type="text"
                  value={draft.print_branch_name_ru}
                  onChange={(e) =>
                    updateDraft({ ...draft, print_branch_name_ru: e.target.value })
                  }
                  className="rounded-xl border border-[var(--border)] bg-white px-3 py-2.5 font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/25"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--fg-subtle)]">
                  {t.adminPrintWelcome} ({t.adminBranchNameKk})
                </span>
                <input
                  type="text"
                  value={draft.print_welcome_kk}
                  onChange={(e) =>
                    updateDraft({ ...draft, print_welcome_kk: e.target.value })
                  }
                  className="rounded-xl border border-[var(--border)] bg-white px-3 py-2.5 font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/25"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--fg-subtle)]">
                  {t.adminPrintWelcome} ({t.adminBranchNameRu})
                </span>
                <input
                  type="text"
                  value={draft.print_welcome_ru}
                  onChange={(e) =>
                    updateDraft({ ...draft, print_welcome_ru: e.target.value })
                  }
                  className="rounded-xl border border-[var(--border)] bg-white px-3 py-2.5 font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/25"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--fg-subtle)]">
                  {t.adminPrintFooter} ({t.adminBranchNameKk})
                </span>
                <input
                  type="text"
                  value={draft.print_footer_kk}
                  onChange={(e) =>
                    updateDraft({ ...draft, print_footer_kk: e.target.value })
                  }
                  className="rounded-xl border border-[var(--border)] bg-white px-3 py-2.5 font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/25"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--fg-subtle)]">
                  {t.adminPrintFooter} ({t.adminBranchNameRu})
                </span>
                <input
                  type="text"
                  value={draft.print_footer_ru}
                  onChange={(e) =>
                    updateDraft({ ...draft, print_footer_ru: e.target.value })
                  }
                  className="rounded-xl border border-[var(--border)] bg-white px-3 py-2.5 font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/25"
                />
              </label>

              <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-white shadow-sm">
                <p className="border-b border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-xs font-bold uppercase tracking-[0.14em] text-[var(--fg-subtle)]">
                  {t.adminPrintPreview}
                </p>
                <div className="ticket-modal-hero !py-5">
                  <p className="ticket-modal-brand">HospitalLine</p>
                  <p className="ticket-modal-branch !text-lg">
                    {printBranchName(draft, locale)}
                  </p>
                </div>
                <div className="ticket-modal-body !py-5">
                  <TicketSlip
                    branch={printBranchName(draft, locale)}
                    welcome={printWelcome(draft, locale)}
                    department={categoryDisplayName(draft, locale, "a")}
                    code="A5"
                    time="14:09"
                    footer={printFooter(draft, locale)}
                    yourNumberLabel={t.yourNumber}
                    patientsLabel={t.patients}
                    timeLabel={t.time}
                    partySize={1}
                  />
                </div>
              </div>
            </Card>

            <Card padding="lg" className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-extrabold text-[var(--fg)]">
                    {t.adminRegWindows}
                  </h2>
                  <p className="mt-1 text-sm text-[var(--fg-muted)]">
                    {t.adminRegWindowsDesc}
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    const id = nextRegWindowId(draft.reg_windows);
                    updateDraft({
                      ...draft,
                      reg_windows: [
                        ...draft.reg_windows,
                        { id, name: `${t.window} ${id}` },
                      ],
                    });
                  }}
                >
                  + {t.adminAdd}
                </Button>
              </div>

              <div className="space-y-3">
                {draft.reg_windows.map((item, index) => (
                  <ItemRow
                    key={`${item.id}-${index}`}
                    item={item}
                    idLabel={t.adminWindowId}
                    nameLabel={t.adminWindowName}
                    idReadOnly
                    canRemove={draft.reg_windows.length > 1}
                    onChange={(next) => {
                      const reg_windows = [...draft.reg_windows];
                      reg_windows[index] = next;
                      updateDraft({ ...draft, reg_windows });
                    }}
                    onRemove={() => {
                      updateDraft({
                        ...draft,
                        reg_windows: draft.reg_windows.filter((_, i) => i !== index),
                      });
                    }}
                  />
                ))}
              </div>
            </Card>

            <Card padding="lg" className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-extrabold text-[var(--fg)]">
                    {t.adminLabRooms}
                  </h2>
                  <p className="mt-1 text-sm text-[var(--fg-muted)]">
                    {t.adminLabRoomsDesc}
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    const id = nextLabRoomId(draft.lab_rooms);
                    updateDraft({
                      ...draft,
                      lab_rooms: [...draft.lab_rooms, { id, name: id }],
                    });
                  }}
                >
                  + {t.adminAdd}
                </Button>
              </div>

              <div className="space-y-3">
                {draft.lab_rooms.map((item, index) => (
                  <ItemRow
                    key={`${item.id}-${index}`}
                    item={item}
                    idLabel={t.adminRoomId}
                    nameLabel={t.adminRoomName}
                    canRemove={draft.lab_rooms.length > 1}
                    onChange={(next) => {
                      const lab_rooms = [...draft.lab_rooms];
                      lab_rooms[index] = next;
                      updateDraft({ ...draft, lab_rooms });
                    }}
                    onRemove={() => {
                      updateDraft({
                        ...draft,
                        lab_rooms: draft.lab_rooms.filter((_, i) => i !== index),
                      });
                    }}
                  />
                ))}
              </div>
            </Card>

            <Button fullWidth size="lg" disabled={busy || !dirty} onClick={handleSave}>
              {busy ? t.loading : t.adminSave}
            </Button>

            {message && (
              <p className="rounded-2xl bg-[var(--accent-light)] px-4 py-3 text-center text-sm font-semibold text-[var(--accent)]">
                {message}
              </p>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
