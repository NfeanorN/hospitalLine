"use client";

import { useEffect, useState } from "react";
import { DEFAULT_BRANCH, DEFAULT_BRANCH_ID } from "@/lib/constants";
import { getBranches } from "@/lib/api";
import type { Branch } from "@/lib/types";

function getClinicIdFromEnv(): string | null {
  const envId = process.env.NEXT_PUBLIC_CLINIC_ID;
  if (envId) return envId;
  return null;
}

export function useBranch() {
  const [branch, setBranch] = useState<Branch>(DEFAULT_BRANCH);

  useEffect(() => {
    const clinicId = getClinicIdFromEnv();
    getBranches()
      .then((branches) => {
        const target = clinicId ?? DEFAULT_BRANCH_ID;
        setBranch(
          branches.find((b) => b.id === target) ??
            branches[0] ??
            DEFAULT_BRANCH,
        );
      })
      .catch(() => setBranch(DEFAULT_BRANCH));
  }, []);

  return { branch };
}
