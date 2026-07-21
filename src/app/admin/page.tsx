"use client";

import { useCallback, useEffect, useState } from "react";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useSettings } from "@/hooks/useSettings";
import { TicketSlip } from "@/components/TicketSlip";
import { nextLabRoomId, nextRegWindowId, categoryDisplayName, printBranchName } from "@/lib/settings";
import { useI18n } from "@/lib/i18n/context";
import { getClinics, createClinic, updateClinic } from "@/lib/api";
import type { CabinetItem, Clinic } from "@/lib/types";
import { DEFAULT_BRANCH_ID } from "@/lib/constants";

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
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [selectedBranchId, setSelectedBranchId] = useState(DEFAULT_BRANCH_ID);
  const [clinicDraft, setClinicDraft] = useState<Clinic | null>(null);
  const [clinicBusy, setClinicBusy] = useState(false);
  const { settings, save, loading, refresh } = useSettings(selectedBranchId);
  const [draft, setDraft] = useState(settings);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);

  async function reloadClinics() {
    const c = await getClinics();
    setClinics(c);
    if (c.length > 0 && !c.some((cl) => cl.id === selectedBranchId)) {
      setSelectedBranchId(c[0].id);
    }
  }

  useEffect(() => {
    reloadClinics().catch(() => {});
  }, []);

  useEffect(() => {
    const clinic = clinics.find((c) => c.id === selectedBranchId);
    setClinicDraft(clinic ? { ...clinic } : null);
  }, [clinics, selectedBranchId]);

  useEffect(() => {
    if (!dirty) setDraft(settings);
  }, [settings, dirty]);

  function updateDraft(next: typeof draft) {
    setDraft(next);
    setDirty(true);
    setMessage(null);
  }

  async function handleSaveClinic() {
    if (!clinicDraft) return;
    setClinicBusy(true);
    setMessage(null);
    try {
      await updateClinic(clinicDraft.id, clinicDraft);
      await reloadClinics();
      await refresh();
      setMessage(t.adminSaved);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : t.error);
    } finally {
      setClinicBusy(false);
    }
  }

  async function handleAddClinic() {
    const slug = `pol${clinics.length + 1}`;
    setClinicBusy(true);
    setMessage(null);
    try {
      const created = await createClinic({
        id: "",
        slug,
        name_kk: `Жаңа филиал ${clinics.length + 1}`,
        name_ru: `Новый филиал ${clinics.length + 1}`,
        address: "",
      });
      await reloadClinics();
      setSelectedBranchId(created.id);
      setMessage(t.adminSaved);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : t.error);
    } finally {
      setClinicBusy(false);
    }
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

        {clinics.length > 0 && (
          <div className="mt-4">
            <p className="mb-2 text-sm font-bold text-[var(--fg)]">{t.adminSelectClinic}</p>
            <div className="flex flex-wrap gap-2 rounded-2xl border border-[var(--border)] bg-white p-1.5 shadow-sm">
              {clinics.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setSelectedBranchId(c.id);
                    setDirty(false);
                    setMessage(null);
                  }}
                  className={`rounded-xl px-4 py-3 text-sm font-bold transition ${
                    selectedBranchId === c.id
                      ? "bg-[var(--primary)] text-white shadow-md"
                      : "text-[var(--fg-muted)] hover:bg-[var(--primary-light)]"
                  }`}
                >
                  {locale === "kk" ? c.name_kk : c.name_ru}
                </button>
              ))}
            </div>
          </div>
        )}

        {clinicDraft && (
          <Card padding="lg" className="mt-6 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-extrabold text-[var(--fg)]">{t.adminClinics}</h2>
                <p className="mt-1 text-sm text-[var(--fg-muted)]">{t.adminClinicsDesc}</p>
              </div>
              <Button variant="secondary" size="sm" disabled={clinicBusy} onClick={handleAddClinic}>
                + {t.adminAddClinic}
              </Button>
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--fg-subtle)]">
                {t.adminClinicSlug}
              </span>
              <input
                type="text"
                value={clinicDraft.slug}
                onChange={(e) =>
                  setClinicDraft({ ...clinicDraft, slug: e.target.value.toLowerCase() })
                }
                className="rounded-xl border border-[var(--border)] bg-white px-3 py-2.5 font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/25"
              />
              <span className="text-xs text-[var(--fg-subtle)]">
                {t.adminClinicUrlHint.replace("{slug}", clinicDraft.slug || "pol1")}
              </span>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--fg-subtle)]">
                {t.adminClinicNameKk}
              </span>
              <input
                type="text"
                value={clinicDraft.name_kk}
                onChange={(e) => setClinicDraft({ ...clinicDraft, name_kk: e.target.value })}
                className="rounded-xl border border-[var(--border)] bg-white px-3 py-2.5 font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/25"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--fg-subtle)]">
                {t.adminClinicNameRu}
              </span>
              <input
                type="text"
                value={clinicDraft.name_ru}
                onChange={(e) => setClinicDraft({ ...clinicDraft, name_ru: e.target.value })}
                className="rounded-xl border border-[var(--border)] bg-white px-3 py-2.5 font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/25"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--fg-subtle)]">
                {t.adminClinicAddress}
              </span>
              <input
                type="text"
                value={clinicDraft.address}
                onChange={(e) => setClinicDraft({ ...clinicDraft, address: e.target.value })}
                className="rounded-xl border border-[var(--border)] bg-white px-3 py-2.5 font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/25"
              />
            </label>

            <Button fullWidth disabled={clinicBusy} onClick={handleSaveClinic}>
              {clinicBusy ? t.loading : t.adminSaveClinic}
            </Button>
          </Card>
        )}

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

              <div className="overflow-hidden rounded-2xl border border-black/10 bg-white shadow-sm">
                <p className="border-b border-black/10 bg-[#f7f7f7] px-4 py-3 text-xs font-bold uppercase tracking-[0.14em] text-black/50">
                  {t.adminPrintPreview}
                </p>
                <div className="ticket-modal-body !py-6">
                  <TicketSlip
                    branch={printBranchName(draft, locale)}
                    department={categoryDisplayName(draft, locale, "a")}
                    code="T5"
                    issuedAt="16.07.2026 16:04:05"
                    aheadLabel={t.aheadOfYou}
                    aheadValue={0}
                    issuedLabel={t.ticketIssuedAt}
                    thanks={t.thankYouVisit}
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
