"use client";

import Link from "next/link";
import { ClinicLogoMark } from "@/components/ClinicLogoMark";
import { useI18n } from "@/lib/i18n/context";

type Props = {
  size?: "sm" | "md" | "lg" | "xl";
  variant?: "light" | "dark";
  mark?: "cross" | "apple";
};

export function Logo({ size = "md", variant = "light" }: Props) {
  const { locale } = useI18n();
  const sizes = {
    sm: { icon: 32, text: "text-base", sub: "text-[10px]" },
    md: { icon: 42, text: "text-xl", sub: "text-[11px]" },
    lg: { icon: 50, text: "text-2xl", sub: "text-xs" },
    xl: { icon: 60, text: "text-3xl", sub: "text-sm" },
  };
  const s = sizes[size];
  const isDark = variant === "dark";

  const clinicTitle =
    locale === "kk" ? "№7 ҚАЛАЛЫҚ КЛИНИКАЛЫҚ АУРУХАНА" : "ГКБ №7";

  const subtitle =
    locale === "kk"
      ? "«Алматы қаласы ҚДСБ» ШЖҚ КМК"
      : "КГП на ПХВ Городская Клиническая Больница №7";

  return (
    <Link href="/" className="inline-flex items-center gap-3.5 group">
      <div className="shrink-0 transition-transform group-hover:scale-105">
        <ClinicLogoMark size={s.icon} />
      </div>
      <div className="leading-tight">
        <span
          className={`block font-black tracking-tight ${s.text} ${
            isDark ? "text-white" : "text-[var(--fg)]"
          }`}
        >
          {clinicTitle}
        </span>
        {size !== "sm" && (
          <span
            className={`block font-bold uppercase tracking-[0.12em] text-[#0284c7] ${s.sub}`}
          >
            {subtitle}
          </span>
        )}
      </div>
    </Link>
  );
}
