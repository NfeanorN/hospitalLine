"use client";

import { StaffPanel } from "@/components/StaffPanel";
import { LAB_CATEGORY_ID } from "@/lib/constants";
import { useI18n } from "@/lib/i18n/context";

export default function StaffLabPage() {
  const { t } = useI18n();

  return (
    <StaffPanel
      categoryId={LAB_CATEGORY_ID}
      categoryColor="#ea580c"
      title={t.staffLabTitle}
      subtitle={t.staffLabSubtitle}
    />
  );
}
