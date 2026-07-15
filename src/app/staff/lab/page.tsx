"use client";

import { StaffPanel } from "@/components/StaffPanel";
import { useSettings } from "@/hooks/useSettings";
import { LAB_CATEGORY_ID } from "@/lib/constants";
import { categoryDisplayName } from "@/lib/settings";
import { useI18n } from "@/lib/i18n/context";

export default function StaffLabPage() {
  const { t, locale } = useI18n();
  const { settings } = useSettings();

  return (
    <StaffPanel
      categoryId={LAB_CATEGORY_ID}
      categoryColor="#ea580c"
      title={categoryDisplayName(settings, locale, LAB_CATEGORY_ID)}
      subtitle={t.staffLabSubtitle}
    />
  );
}
