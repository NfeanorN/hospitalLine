"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n/context";

type Props = {
  size?: "sm" | "md" | "lg";
  variant?: "light" | "dark";
};

export function Logo({ size = "md", variant = "light" }: Props) {
  const { t } = useI18n();
  const sizes = {
    sm: { icon: 28, text: "text-base" },
    md: { icon: 36, text: "text-xl" },
    lg: { icon: 48, text: "text-2xl" },
  };
  const s = sizes[size];
  const isDark = variant === "dark";

  return (
    <Link href="/" className="inline-flex items-center gap-3 group">
      <div
        className="flex items-center justify-center rounded-2xl shadow-md transition group-hover:scale-105"
        style={{
          width: s.icon,
          height: s.icon,
          background: "linear-gradient(135deg, #0b7a75 0%, #1d6fd8 100%)",
        }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path
            d="M12 4v16M4 12h16"
            stroke="white"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
      </div>
      <div className="leading-tight">
        <span
          className={`block font-extrabold tracking-tight ${s.text} ${
            isDark ? "text-white" : "text-[var(--fg)]"
          }`}
        >
          HospitalLine
        </span>
        {size !== "sm" && (
          <span
            className={`text-[11px] font-semibold uppercase tracking-[0.2em] ${
              isDark ? "text-white/50" : "text-[var(--fg-subtle)]"
            }`}
          >
            {t.tagline}
          </span>
        )}
      </div>
    </Link>
  );
}
