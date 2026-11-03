import {
  offlineCallNext,
  offlineComplete,
  offlineCreateTicket,
  offlineGetBranches,
  offlineGetBranchState,
  offlineGetTicketStatus,
  offlineRecall,
} from "./offlineStore";
import { loadSettings, saveSettingsLocal } from "./settings";
import { isSupabaseConfigured } from "./supabase/client";
import {
  sbCallNext,
  sbComplete,
  sbCreateClinic,
  sbCreateTicket,
  sbGetBranchState,
  sbGetBranches,
  sbGetClinics,
  sbGetSettings,
  sbGetTicketStatus,
  sbRecall,
  sbSaveSettings,
  sbUpdateClinic,
} from "./supabase/queue";
import type {
  Branch,
  BranchSettings,
  BranchState,
  Clinic,
  Ticket,
  TicketStatusResponse,
} from "./types";

const DEFAULT_RENDER_API = "https://hospitalline-api.onrender.com";

let offlineMode = false;

function isUsingSupabase() {
  return isSupabaseConfigured();
}

function isGithubPages() {
  return (
    typeof window !== "undefined" &&
    window.location.hostname.endsWith("github.io")
  );
}

function getApiUrlBase(): string {
  if (isGithubPages()) {
    return DEFAULT_RENDER_API;
  }

  const fromEnv = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (fromEnv && !fromEnv.includes("localhost") && !fromEnv.includes("127.0.0.1")) {
    return fromEnv.replace(/\/$/, "");
  }

  return "http://localhost:8080";
}

export function isOfflineMode() {
  return offlineMode && !isGithubPages() && !isUsingSupabase();
}

function shouldSkipNetwork() {
  if (isUsingSupabase()) return false;
  if (typeof window === "undefined") return false;
  const apiUrl = getApiUrlBase();
  if (!apiUrl) return true;
  const host = window.location.hostname;
  const apiIsLocal =
    apiUrl.includes("localhost") || apiUrl.includes("127.0.0.1");
  const pageIsLocal = host === "localhost" || host === "127.0.0.1";
  if (apiIsLocal && !pageIsLocal) return true;
  if (window.location.protocol === "https:" && apiUrl.startsWith("http://")) {
    return true;
  }
  return false;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);

  try {
    const res = await fetch(`${getApiUrlBase()}${path}`, {
      ...init,
      signal: controller.signal,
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
  } finally {
    clearTimeout(timeout);
  }
}

async function withFallback<T>(online: () => Promise<T>, offline: () => T): Promise<T> {
  const forceOnline = isGithubPages() || isUsingSupabase();

  if (!forceOnline && (offlineMode || shouldSkipNetwork())) {
    offlineMode = true;
    return offline();
  }

  for (let attempt = 0; attempt < (forceOnline ? 3 : 1); attempt++) {
    try {
      const result = await online();
      offlineMode = false;
      return result;
    } catch (err) {
      if (!forceOnline) {
        offlineMode = true;
        return offline();
      }
      if (attempt === 2) throw err;
      await new Promise((resolve) => setTimeout(resolve, 2000 * (attempt + 1)));
    }
  }

  throw new Error("Request failed");
}

export function getApiUrl() {
  return isUsingSupabase()
    ? process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""
    : getApiUrlBase();
}

export function getWsUrl(branchId: string) {
  const base = getApiUrlBase().replace(/^https/, "wss").replace(/^http/, "ws");
  return `${base}/ws?branch_id=${branchId}`;
}

export function getBranches() {
  if (isUsingSupabase()) return sbGetBranches();
  return withFallback(
    () => request<Branch[]>("/api/branches"),
    offlineGetBranches,
  );
}

export function getBranchState(branchId: string) {
  if (isUsingSupabase()) return sbGetBranchState(branchId);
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
  if (isUsingSupabase()) return sbCreateTicket(branchId, categoryId, partySize, room);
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
  if (isUsingSupabase()) return sbCallNext(branchId, categoryId, window);
  return withFallback(
    () =>
      request<Ticket>(`/api/branches/${branchId}/call`, {
        method: "POST",
        body: JSON.stringify({ category_id: categoryId, window: window || undefined }),
      }),
    () => offlineCallNext(branchId, categoryId, window),
  );
}

export function completeTicket(branchId: string, categoryId: string, window?: string) {
  if (isUsingSupabase()) return sbComplete(branchId, categoryId, window);
  return withFallback(
    () =>
      request<Ticket>(`/api/branches/${branchId}/complete`, {
        method: "POST",
        body: JSON.stringify({ category_id: categoryId, window: window || undefined }),
      }),
    () => offlineComplete(branchId, categoryId, window),
  );
}

export function recallTicket(
  branchId: string,
  categoryId: string,
  window?: string,
  ticketId?: string,
) {
  if (isUsingSupabase()) return sbRecall(branchId, categoryId, window, ticketId);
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
  if (isUsingSupabase()) return sbGetTicketStatus(ticketId);
  return withFallback(
    () => request<TicketStatusResponse>(`/api/tickets/${ticketId}`),
    () => offlineGetTicketStatus(ticketId),
  );
}

export function getSettings(branchId: string) {
  if (isUsingSupabase()) return sbGetSettings(branchId);
  return withFallback(
    () => request<BranchSettings>(`/api/branches/${branchId}/settings`),
    () => loadSettings(branchId),
  );
}

export function saveSettings(branchId: string, settings: BranchSettings) {
  if (isUsingSupabase()) return sbSaveSettings(branchId, settings);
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

export function getClinics() {
  if (isUsingSupabase()) return sbGetClinics();
  return withFallback(
    () => request<Clinic[]>("/api/clinics"),
    () => {
      const branches = offlineGetBranches();
      return branches.map((b) => ({
        id: b.id,
        slug: b.slug ?? `pol${b.id}`,
        name_kk: b.name_kk ?? b.name,
        name_ru: b.name_ru ?? b.name,
        address: b.address ?? "",
        created_at: new Date(0).toISOString(),
      }));
    },
  );
}

export function getClinic(id: string) {
  if (isUsingSupabase()) {
    return sbGetClinics().then((list) => {
      const found = list.find((c) => c.id === id);
      if (!found) throw new Error("clinic not found");
      return found;
    });
  }
  return request<Clinic>(`/api/clinics/${id}`);
}

export function createClinic(clinic: Omit<Clinic, "created_at">) {
  if (isUsingSupabase()) return sbCreateClinic(clinic);
  return request<Clinic>("/api/clinics", {
    method: "POST",
    body: JSON.stringify(clinic),
  });
}

export function updateClinic(id: string, clinic: Partial<Clinic>) {
  if (isUsingSupabase()) return sbUpdateClinic(id, clinic);
  return request<Clinic>(`/api/clinics/${id}`, {
    method: "PUT",
    body: JSON.stringify(clinic),
  });
}
