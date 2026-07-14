import type {
  Branch,
  BranchState,
  Ticket,
  TicketStatusResponse,
} from "./types";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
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

export function getApiUrl() {
  return API_URL;
}

export function getWsUrl(branchId: string) {
  const base = API_URL.replace(/^http/, "ws");
  return `${base}/ws?branch_id=${branchId}`;
}

export function getBranches() {
  return request<Branch[]>("/api/branches");
}

export function getBranchState(branchId: string) {
  return request<BranchState>(`/api/branches/${branchId}/state`);
}

export function createTicket(
  branchId: string,
  categoryId: string,
  partySize: number,
  room?: string,
) {
  return request<Ticket>(`/api/branches/${branchId}/tickets`, {
    method: "POST",
    body: JSON.stringify({
      category_id: categoryId,
      party_size: partySize,
      room: room?.trim() || undefined,
    }),
  });
}

export function callNext(branchId: string, categoryId: string) {
  return request<Ticket>(`/api/branches/${branchId}/call`, {
    method: "POST",
    body: JSON.stringify({ category_id: categoryId }),
  });
}

export function recallTicket(branchId: string, categoryId: string) {
  return request<Ticket>(`/api/branches/${branchId}/recall`, {
    method: "POST",
    body: JSON.stringify({ category_id: categoryId }),
  });
}

export function getTicketStatus(ticketId: string) {
  return request<TicketStatusResponse>(`/api/tickets/${ticketId}`);
}

export function categoryLabel(id: string) {
  const map: Record<string, string> = {
    a: "A",
    b: "B",
  };
  return map[id] ?? id.toUpperCase();
}
