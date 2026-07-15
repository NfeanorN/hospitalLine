"use client";

import { StaffPanel } from "@/components/StaffPanel";
import { useSettings } from "@/hooks/useSettings";
import { REG_CATEGORY_ID } from "@/lib/constants";
import { useI18n } from "@/lib/i18n/context";

export default function StaffRegPage() {
  const { t } = useI18n();
  const { regWindows } = useSettings();

  return (
    <StaffPanel
      categoryId={REG_CATEGORY_ID}
      categoryColor="#2563eb"
      title={t.staffRegTitle}
      subtitle={t.staffRegSubtitle}
      windows={regWindows}
    />
  );
}
