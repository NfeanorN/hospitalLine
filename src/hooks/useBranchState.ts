"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getBranchState, getWsUrl, isOfflineMode } from "@/lib/api";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import type { BranchState, WSEvent } from "@/lib/types";

export function useBranchState(branchId: string) {
  const [state, setState] = useState<BranchState | null>(null);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  const refresh = useCallback(async () => {
    try {
      const data = await getBranchState(branchId);
      setState(data);
      setError(null);
      if (
        isSupabaseConfigured() ||
        isOfflineMode() ||
        (typeof window !== "undefined" &&
          window.location.hostname.endsWith("github.io"))
      ) {
        setConnected(true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load state");
      if (
        typeof window !== "undefined" &&
        window.location.hostname.endsWith("github.io")
      ) {
        setConnected(false);
      }
    }
  }, [branchId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    const onUpdate = () => refresh();
    window.addEventListener("hospitalline-update", onUpdate);
    window.addEventListener("storage", onUpdate);
    return () => {
      window.removeEventListener("hospitalline-update", onUpdate);
      window.removeEventListener("storage", onUpdate);
    };
  }, [refresh]);

  // Supabase Realtime — replace Go WebSocket when configured
  useEffect(() => {
    if (!isSupabaseConfigured() || !branchId) return;

    const supabase = createClient();
    const channel = supabase
      .channel(`hl-clinic-${branchId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tickets", filter: `clinic_id=eq.${branchId}` },
        () => {
          void refresh();
        },
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "current_tickets",
          filter: `clinic_id=eq.${branchId}`,
        },
        () => {
          void refresh();
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "counters", filter: `clinic_id=eq.${branchId}` },
        () => {
          void refresh();
        },
      )
      .subscribe((status) => {
        setConnected(status === "SUBSCRIBED");
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [branchId, refresh]);

  // Legacy Go WebSocket (only when Supabase is not configured)
  useEffect(() => {
    if (isSupabaseConfigured()) return;

    const isCloud =
      typeof window !== "undefined" &&
      window.location.hostname.endsWith("github.io");
    if (isCloud) {
      const timer = setInterval(refresh, 5000);
      return () => clearInterval(timer);
    }

    if (isOfflineMode()) {
      setConnected(true);
      const timer = setInterval(refresh, 2000);
      return () => clearInterval(timer);
    }

    let active = true;
    let reconnectTimer: ReturnType<typeof setTimeout>;

    const connect = () => {
      if (!active || isOfflineMode()) return;

      const ws = new WebSocket(getWsUrl(branchId));
      wsRef.current = ws;

      ws.onopen = () => setConnected(true);
      ws.onclose = () => {
        setConnected(false);
        if (active && !isOfflineMode()) {
          reconnectTimer = setTimeout(connect, 2000);
        }
      };
      ws.onerror = () => ws.close();
      ws.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data) as WSEvent;
          if (payload.data && "queues" in payload.data) {
            setState(payload.data);
          }
        } catch {
          /* ignore */
        }
      };
    };

    const startTimer = setTimeout(() => {
      if (!isOfflineMode()) connect();
    }, 300);

    return () => {
      active = false;
      clearTimeout(startTimer);
      clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
  }, [branchId, refresh]);

  return { state, connected, error, refresh };
}
