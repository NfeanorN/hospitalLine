"use client";

import type { Category } from "@/lib/types";
import { useI18n } from "@/lib/i18n/context";
import { Select } from "./ui/Select";

type Props = {
  value: string;
  onChange: (id: string) => void;
  categories: Category[];
  dark?: boolean;
};

export function CategorySelect({ value, onChange, categories, dark = false }: Props) {
  const { t, categoryName } = useI18n();

  return (
    <Select
      label={t.department}
      value={value}
      onChange={onChange}
      dark={dark}
      options={categories.map((c) => ({
        value: c.id,
        label: categoryName(c.id),
        color: c.color,
      }))}
    />
  );
}

type CardProps = {
  value: string;
  onChange: (id: string) => void;
  categories: Category[];
};

export function CategoryCards({ value, onChange, categories }: CardProps) {
  const { t, categoryName } = useI18n();

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {categories.map((cat) => {
        const active = value === cat.id;
        const label = categoryName(cat.id);
        return (
          <button
            key={cat.id}
            type="button"
            onClick={() => onChange(cat.id)}
            className={`rounded-2xl border-2 p-5 text-left transition-all ${
              active
                ? "scale-[1.02] shadow-lg"
                : "border-[var(--border)] bg-white hover:border-[var(--border-strong)]"
            }`}
            style={
              active
                ? {
                    borderColor: cat.color,
                    backgroundColor: `${cat.color}10`,
                    boxShadow: `0 8px 24px ${cat.color}25`,
                  }
                : undefined
            }
          >
            <span
              className="flex h-10 w-10 items-center justify-center rounded-xl text-sm font-extrabold text-white"
              style={{ backgroundColor: cat.color }}
            >
              {cat.id.toUpperCase()}
            </span>
            <p className="mt-3 font-bold text-[var(--fg)]">{label}</p>
            {active && (
              <p className="mt-1 text-xs font-semibold" style={{ color: cat.color }}>
                {t.selected}
              </p>
            )}
          </button>
        );
      })}
    </div>
  );
}
