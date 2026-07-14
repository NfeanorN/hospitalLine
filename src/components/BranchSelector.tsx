"use client";

import { useEffect, useState } from "react";
import { getBranches } from "@/lib/api";
import { useI18n } from "@/lib/i18n/context";
import { Select } from "./ui/Select";

type Props = {
  value: string;
  onChange: (id: string) => void;
  dark?: boolean;
};

export function BranchSelector({ value, onChange, dark = false }: Props) {
  const { t, branchName } = useI18n();
  const [branches, setBranches] = useState<{ id: string }[]>([]);

  useEffect(() => {
    getBranches()
      .then((data) => setBranches(data.map((b) => ({ id: b.id }))))
      .catch(() => setBranches([]));
  }, []);

  return (
    <Select
      label={t.branch}
      value={value}
      onChange={onChange}
      dark={dark}
      placeholder={t.loadingBranches}
      options={branches.map((b) => ({
        value: b.id,
        label: branchName(b.id),
      }))}
    />
  );
}
