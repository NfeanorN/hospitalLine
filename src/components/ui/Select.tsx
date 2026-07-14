"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n/context";

export type SelectOption = {
  value: string;
  label: string;
  color?: string;
};

type Props = {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  label?: string;
  placeholder?: string;
  dark?: boolean;
};

export function Select({
  value,
  onChange,
  options,
  label,
  placeholder = "",
  dark = false,
}: Props) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  return (
    <div ref={rootRef} className="relative flex flex-col gap-2">
      {label && (
        <span
          className={`text-xs font-bold uppercase tracking-[0.16em] ${
            dark ? "text-white/50" : "text-[var(--fg-subtle)]"
          }`}
        >
          {label}
        </span>
      )}

      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((v) => !v)}
        className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-left text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30 ${
          dark
            ? "border-white/12 bg-white/6 text-white hover:border-white/20 hover:bg-white/10"
            : "border-[var(--border)] bg-white text-[var(--fg)] hover:border-[var(--border-strong)]"
        } ${open ? (dark ? "border-white/25 ring-2 ring-white/10" : "border-[var(--primary)]/40 ring-2 ring-[var(--primary)]/15") : ""}`}
      >
        <span className="flex min-w-0 items-center gap-2.5">
          {selected?.color && (
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: selected.color }}
            />
          )}
          <span className="truncate">
            {selected?.label ?? (placeholder || t.selectPlaceholder)}
          </span>
        </span>
        <svg
          className={`h-4 w-4 shrink-0 transition-transform ${open ? "rotate-180" : ""} ${
            dark ? "text-white/40" : "text-[var(--fg-subtle)]"
          }`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2.5}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <ul
          id={listId}
          role="listbox"
          className={`absolute left-0 right-0 top-full z-50 mt-2 max-h-60 overflow-auto rounded-2xl border p-1.5 shadow-xl ${
            dark
              ? "border-white/12 bg-[#0c1829] shadow-black/40"
              : "border-[var(--border)] bg-white shadow-[var(--shadow-lg)]"
          }`}
        >
          {options.map((opt) => {
            const isActive = opt.value === value;
            return (
              <li key={opt.value} role="option" aria-selected={isActive}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-3.5 py-3 text-left text-sm font-semibold transition ${
                    isActive
                      ? dark
                        ? "bg-[var(--primary)]/25 text-white"
                        : "bg-[var(--primary-light)] text-[var(--primary)]"
                      : dark
                        ? "text-white/80 hover:bg-white/8"
                        : "text-[var(--fg)] hover:bg-[var(--bg)]"
                  }`}
                >
                  {opt.color && (
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: opt.color }}
                    />
                  )}
                  <span className="flex-1">{opt.label}</span>
                  {isActive && (
                    <svg
                      className={`h-4 w-4 shrink-0 ${dark ? "text-[var(--primary)]" : "text-[var(--primary)]"}`}
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2.5}
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
