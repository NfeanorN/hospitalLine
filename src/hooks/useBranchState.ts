"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getBranchState, getWsUrl } from "@/lib/api";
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
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load state");
    }
  }, [branchId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    let active = true;
    let reconnectTimer: ReturnType<typeof setTimeout>;

    const connect = () => {
      if (!active) return;

      const ws = new WebSocket(getWsUrl(branchId));
      wsRef.current = ws;

      ws.onopen = () => setConnected(true);
      ws.onclose = () => {
        setConnected(false);
        if (active) reconnectTimer = setTimeout(connect, 2000);
      };
      ws.onerror = () => ws.close();
      ws.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data) as WSEvent;
          if (payload.data && "queues" in payload.data) {
            setState(payload.data);
          }
        } catch {
          /* ignore malformed messages */
        }
      };
    };

    connect();

    return () => {
      active = false;
      clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
  }, [branchId]);

  return { state, connected, error, refresh };
}
