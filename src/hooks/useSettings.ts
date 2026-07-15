"use client";

import { useCallback, useEffect, useState } from "react";
import { getSettings, saveSettings } from "@/lib/api";
import { DEFAULT_BRANCH_ID } from "@/lib/constants";
import { DEFAULT_SETTINGS, loadSettings } from "@/lib/settings";
import type { BranchSettings } from "@/lib/types";

export function useSettings(branchId = DEFAULT_BRANCH_ID) {
  const [settings, setSettings] = useState<BranchSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(() => {
    return getSettings(branchId).then((next) => {
      setSettings(next);
      return next;
    });
  }, [branchId]);

  useEffect(() => {
    let active = true;
    refresh().finally(() => {
      if (active) setLoading(false);
    });

    const onSettings = () => {
      setSettings(loadSettings(branchId));
    };
    const onQueue = () => {
      refresh();
    };

    window.addEventListener("hospitalline-settings-update", onSettings);
    window.addEventListener("hospitalline-update", onQueue);

    return () => {
      active = false;
      window.removeEventListener("hospitalline-settings-update", onSettings);
      window.removeEventListener("hospitalline-update", onQueue);
    };
  }, [branchId, refresh]);

  const save = useCallback(
    async (next: BranchSettings) => {
      const saved = await saveSettings(branchId, next);
      setSettings(saved);
      return saved;
    },
    [branchId],
  );

  return {
    settings,
    regWindows: settings.reg_windows,
    labRooms: settings.lab_rooms,
    loading,
    save,
    refresh,
  };
}
