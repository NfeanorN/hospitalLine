import { Suspense } from "react";
import StatusClient from "./StatusClient";
import { translations } from "@/lib/i18n/translations";

export default function StatusPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-[var(--fg-muted)]">
          {translations.kk.loading}
        </div>
      }
    >
      <StatusClient />
    </Suspense>
  );
}
