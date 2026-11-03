"use client";

import { StaffPanel } from "@/components/StaffPanel";
import { useSettings } from "@/hooks/useSettings";
import { FLG_CATEGORY_ID } from "@/lib/constants";
import { categoryDisplayName } from "@/lib/settings";
import { useI18n } from "@/lib/i18n/context";

export default function StaffFlgPage() {
  const { t, locale } = useI18n();
  const { settings } = useSettings();

  const flgRooms = settings.flg_rooms ?? [
    { id: "108", name: "108 (Флюорография)" },
  ];

  return (
    <StaffPanel
      categoryId={FLG_CATEGORY_ID}
      categoryColor="#7c3aed"
      title={categoryDisplayName(settings, locale, FLG_CATEGORY_ID)}
      subtitle={t.staffFlgSubtitle}
      windows={flgRooms}
    />
  );
}

