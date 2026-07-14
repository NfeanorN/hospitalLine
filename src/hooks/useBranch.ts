"use client";

import { useEffect, useState } from "react";
import { DEFAULT_BRANCH, DEFAULT_BRANCH_ID } from "@/lib/constants";
import { getBranches } from "@/lib/api";
import type { Branch } from "@/lib/types";

export function useBranch() {
  const [branch, setBranch] = useState<Branch>(DEFAULT_BRANCH);

  useEffect(() => {
    getBranches()
      .then((branches) => {
        setBranch(
          branches.find((b) => b.id === DEFAULT_BRANCH_ID) ??
            branches[0] ??
            DEFAULT_BRANCH,
        );
      })
      .catch(() => setBranch(DEFAULT_BRANCH));
  }, []);

  return { branch };
}
