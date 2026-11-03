"use client";

import { StaffPanel } from "@/components/StaffPanel";
import { useSettings } from "@/hooks/useSettings";
import { PAID_CATEGORY_ID } from "@/lib/constants";
import { categoryDisplayName } from "@/lib/settings";
import { useI18n } from "@/lib/i18n/context";

export default function StaffPaidPage() {
  const { t, locale } = useI18n();
  const { settings } = useSettings();

  const paidWindows = settings.paid_windows ?? [
    { id: "110", name: "110 (Касса)" },
  ];

  return (
    <StaffPanel
      categoryId={PAID_CATEGORY_ID}
      categoryColor="#d97706"
      title={categoryDisplayName(settings, locale, PAID_CATEGORY_ID)}
      subtitle={t.staffPaidSubtitle}
      windows={paidWindows}
    />
  );
}

