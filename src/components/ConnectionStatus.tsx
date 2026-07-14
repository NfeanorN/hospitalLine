"use client";

import { useI18n } from "@/lib/i18n/context";

type Props = {
  connected: boolean;
  dark?: boolean;
};

export function ConnectionStatus({ connected, dark }: Props) {
  const { t } = useI18n();

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${
        dark
          ? connected
            ? "bg-emerald-500/15 text-emerald-300"
            : "bg-amber-500/15 text-amber-300"
          : connected
            ? "bg-emerald-50 text-emerald-700"
            : "bg-amber-50 text-amber-700"
      }`}
    >
      <span
        className={`h-2 w-2 rounded-full ${
          connected ? "bg-emerald-500 animate-pulse" : "bg-amber-500"
        }`}
      />
      {connected ? t.connected : t.reconnecting}
    </span>
  );
}
