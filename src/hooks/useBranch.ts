"use client";

import { useEffect, useState } from "react";
import { DEFAULT_BRANCH, DEFAULT_BRANCH_ID } from "@/lib/constants";
import { getClinicSlugFromLocation, branchDisplayName } from "@/lib/clinic";
import { getBranches, getClinics } from "@/lib/api";
import { useI18n } from "@/lib/i18n/context";
import type { Branch } from "@/lib/types";

function getClinicIdFromEnv(): string | null {
  const envId = process.env.NEXT_PUBLIC_CLINIC_ID?.trim();
  return envId || null;
}

export function useBranch() {
  const { locale } = useI18n();
  const [branch, setBranch] = useState<Branch>(DEFAULT_BRANCH);
  const [branchId, setBranchId] = useState(DEFAULT_BRANCH_ID);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const slug = getClinicSlugFromLocation();
    const envId = getClinicIdFromEnv();

    Promise.all([getClinics().catch(() => []), getBranches().catch(() => [])])
      .then(([clinics, branches]) => {
        if (!active) return;

        let picked: Branch | undefined;

        if (clinics.length > 0) {
          const clinic =
            (slug && clinics.find((c) => c.slug.toLowerCase() === slug)) ||
            (envId && clinics.find((c) => c.id === envId)) ||
            clinics[0];
          picked = branches.find((b) => b.id === clinic.id) ?? {
            id: clinic.id,
            slug: clinic.slug,
            name: clinic.name_ru,
            name_kk: clinic.name_kk,
            name_ru: clinic.name_ru,
            address: clinic.address,
            categories: DEFAULT_BRANCH.categories,
          };
        } else {
          picked =
            (slug && branches.find((b) => b.slug?.toLowerCase() === slug)) ||
            (envId && branches.find((b) => b.id === envId)) ||
            branches.find((b) => b.id === DEFAULT_BRANCH_ID) ||
            branches[0];
        }

        const next = picked ?? DEFAULT_BRANCH;
        const baseCats = DEFAULT_BRANCH.categories;
        const currentCats = next.categories ?? [];
        const existingIds = new Set(currentCats.map((c) => c.id));
        const mergedCategories = [
          ...currentCats,
          ...baseCats.filter((c) => !existingIds.has(c.id)),
        ];

        setBranch({
          ...next,
          categories: mergedCategories,
          name: branchDisplayName(next, locale),
        });
        setBranchId(next.id);
      })
      .catch(() => {
        if (active) {
          setBranch(DEFAULT_BRANCH);
          setBranchId(DEFAULT_BRANCH_ID);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [locale]);

  return { branch, branchId, loading };
}
