import { Suspense } from "react";
import TicketClient from "./TicketClient";
import { translations } from "@/lib/i18n/translations";

export default function TicketPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-[var(--fg-muted)]">
          {translations.kk.loading}
        </div>
      }
    >
      <TicketClient />
    </Suspense>
  );
}
