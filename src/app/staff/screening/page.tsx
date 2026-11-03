"use client";

import { StaffPanel } from "@/components/StaffPanel";
import { useSettings } from "@/hooks/useSettings";
import { SCREENING_CATEGORY_ID } from "@/lib/constants";
import { categoryDisplayName } from "@/lib/settings";
import { useI18n } from "@/lib/i18n/context";

export default function StaffScreeningPage() {
  const { t, locale } = useI18n();
  const { settings } = useSettings();

  const screeningRooms = settings.screening_rooms ?? [
    { id: "101", name: "101" },
    { id: "102", name: "102" },
  ];

  return (
    <StaffPanel
      categoryId={SCREENING_CATEGORY_ID}
      categoryColor="#0d9488"
      title={categoryDisplayName(settings, locale, SCREENING_CATEGORY_ID)}
      subtitle={t.staffScreeningSubtitle}
      windows={screeningRooms}
    />
  );
}

