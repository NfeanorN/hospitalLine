import {
  offlineCallNext,
  offlineCreateTicket,
  offlineGetBranches,
  offlineGetBranchState,
  offlineGetTicketStatus,
  offlineRecall,
} from "./offlineStore";
import { loadSettings, saveSettingsLocal } from "./settings";
import type {
  Branch,
  BranchSettings,
  BranchState,
  Ticket,
  TicketStatusResponse,
} from "./types";

const DEFAULT_RENDER_API = "https://hospitalline-api.onrender.com";

let offlineMode = false;

function getApiUrlBase(): string {
  const fromEnv = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (fromEnv) return fromEnv.replace(/\/$/, "");

  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    if (host.endsWith("github.io")) {
      return DEFAULT_RENDER_API;
    }
  }

  return "http://localhost:8080";
}

export function isOfflineMode() {
  return offlineMode;
}

function shouldSkipNetwork() {
  if (typeof window === "undefined") return false;
  const apiUrl = getApiUrlBase();
  if (!apiUrl) return true;
  const host = window.location.hostname;
  const apiIsLocal =
    apiUrl.includes("localhost") || apiUrl.includes("127.0.0.1");
  const pageIsLocal = host === "localhost" || host === "127.0.0.1";
  // GitHub Pages + localhost API, or HTTPS page + HTTP API
  if (apiIsLocal && !pageIsLocal) return true;
  if (window.location.protocol === "https:" && apiUrl.startsWith("http://")) {
    return true;
  }
  return false;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${getApiUrlBase()}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(body.error ?? "Request failed");
  }

  return res.json();
}

async function withFallback<T>(online: () => Promise<T>, offline: () => T): Promise<T> {
  if (offlineMode || shouldSkipNetwork()) {
    offlineMode = true;
    return offline();
  }
  try {
    return await online();
  } catch {
    offlineMode = true;
    return offline();
  }
}

export function getApiUrl() {
  return getApiUrlBase();
}

export function getWsUrl(branchId: string) {
  const base = getApiUrlBase().replace(/^https/, "wss").replace(/^http/, "ws");
  return `${base}/ws?branch_id=${branchId}`;
}

export function getBranches() {
  return withFallback(
    () => request<Branch[]>("/api/branches"),
    offlineGetBranches,
  );
}

export function getBranchState(branchId: string) {
  return withFallback(
    () => request<BranchState>(`/api/branches/${branchId}/state`),
    () => offlineGetBranchState(branchId),
  );
}

export function createTicket(
  branchId: string,
  categoryId: string,
  partySize: number,
  room?: string,
) {
  return withFallback(
    () =>
      request<Ticket>(`/api/branches/${branchId}/tickets`, {
        method: "POST",
        body: JSON.stringify({
          category_id: categoryId,
          party_size: partySize,
          room: room?.trim() || undefined,
        }),
      }),
    () => offlineCreateTicket(branchId, categoryId, partySize, room),
  );
}

export function callNext(branchId: string, categoryId: string, window?: string) {
  return withFallback(
    () =>
      request<Ticket>(`/api/branches/${branchId}/call`, {
        method: "POST",
        body: JSON.stringify({ category_id: categoryId, window: window || undefined }),
      }),
    () => offlineCallNext(branchId, categoryId, window),
  );
}

export function recallTicket(
  branchId: string,
  categoryId: string,
  window?: string,
  ticketId?: string,
) {
  return withFallback(
    () =>
      request<Ticket>(`/api/branches/${branchId}/recall`, {
        method: "POST",
        body: JSON.stringify({
          category_id: categoryId,
          window: window || undefined,
          ticket_id: ticketId || undefined,
        }),
      }),
    () => offlineRecall(branchId, categoryId, window, ticketId),
  );
}

export function getTicketStatus(ticketId: string) {
  return withFallback(
    () => request<TicketStatusResponse>(`/api/tickets/${ticketId}`),
    () => offlineGetTicketStatus(ticketId),
  );
}

export function getSettings(branchId: string) {
  return withFallback(
    () => request<BranchSettings>(`/api/branches/${branchId}/settings`),
    () => loadSettings(branchId),
  );
}

export function saveSettings(branchId: string, settings: BranchSettings) {
  return withFallback(
    () =>
      request<BranchSettings>(`/api/branches/${branchId}/settings`, {
        method: "PUT",
        body: JSON.stringify(settings),
      }),
    () => saveSettingsLocal(settings, branchId),
  );
}

export function categoryLabel(id: string) {
  const map: Record<string, string> = {
    a: "A",
    b: "B",
  };
  return map[id] ?? id.toUpperCase();
}
