"use client";

import { useEffect, useState } from "react";
import { DEFAULT_BRANCH_ID } from "@/lib/constants";
import { getBranches } from "@/lib/api";
import type { Branch } from "@/lib/types";

export function useBranch() {
  const [branch, setBranch] = useState<Branch | null>(null);

  useEffect(() => {
    getBranches()
      .then((branches) => {
        setBranch(
          branches.find((b) => b.id === DEFAULT_BRANCH_ID) ?? branches[0] ?? null,
        );
      })
      .catch(() => setBranch(null));
  }, []);

  return branch;
}
