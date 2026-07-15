"use client";

import { StaffPanel } from "@/components/StaffPanel";
import { useSettings } from "@/hooks/useSettings";
import { REG_CATEGORY_ID } from "@/lib/constants";
import { categoryDisplayName } from "@/lib/settings";
import { useI18n } from "@/lib/i18n/context";

export default function StaffRegPage() {
  const { t, locale } = useI18n();
  const { regWindows, settings } = useSettings();

  return (
    <StaffPanel
      categoryId={REG_CATEGORY_ID}
      categoryColor="#2563eb"
      title={categoryDisplayName(settings, locale, REG_CATEGORY_ID)}
      subtitle={t.staffRegSubtitle}
      windows={regWindows}
    />
  );
}
