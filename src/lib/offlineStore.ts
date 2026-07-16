import {
  DEFAULT_BRANCH,
  DEFAULT_BRANCH_ID,
  LAB_CATEGORY_ID,
  REG_CATEGORY_ID,
} from "./constants";
import { loadSettings } from "./settings";
import type {
  Branch,
  BranchState,
  QueueState,
  Ticket,
  TicketStatusResponse,
} from "./types";

const STORAGE_KEY = "hospitalline-queue";

type StoreData = {
  tickets: Record<string, Ticket[]>;
  counters: Record<string, Record<string, number>>;
  current: Record<string, Record<string, string>>;
};

function slotKey(categoryId: string, window?: string) {
  return window ? `${categoryId}:${window}` : categoryId;
}

function emptyStore(): StoreData {
  const settings = loadSettings();
  const branchCounters: Record<string, number> = {};
  const branchCurrent: Record<string, string> = {};
  for (const cat of DEFAULT_BRANCH.categories) {
    branchCounters[cat.id] = 0;
    if (cat.id === REG_CATEGORY_ID) {
      for (const w of settings.reg_windows) {
        branchCurrent[slotKey(cat.id, w.id)] = "";
      }
    } else {
      branchCurrent[cat.id] = "";
    }
  }
  return {
    tickets: { [DEFAULT_BRANCH_ID]: [] },
    counters: { [DEFAULT_BRANCH_ID]: branchCounters },
    current: { [DEFAULT_BRANCH_ID]: branchCurrent },
  };
}

function load(): StoreData {
  const base = emptyStore();
  if (typeof window === "undefined") return base;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<StoreData>;

    for (const branchId of Object.keys(base.current)) {
      base.current[branchId] = {
        ...base.current[branchId],
        ...(parsed.current?.[branchId] ?? {}),
      };
    }

    return {
      tickets: { ...base.tickets, ...(parsed.tickets ?? {}) },
      counters: { ...base.counters, ...(parsed.counters ?? {}) },
      current: base.current,
    };
  } catch {
    return base;
  }
}

function save(data: StoreData) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  window.dispatchEvent(new Event("hospitalline-update"));
}

function queueState(
  data: StoreData,
  branchId: string,
  categoryId: string,
  window?: string,
): QueueState {
  let waiting = 0;
  let currentCode = "";
  const key = slotKey(categoryId, window);
  const ticketId = data.current[branchId]?.[key] ?? "";

  for (const t of data.tickets[branchId] ?? []) {
    if (t.category_id !== categoryId) continue;
    if (t.status === "waiting") waiting++;
    if (t.id === ticketId) currentCode = t.code;
  }

  return {
    category_id: categoryId,
    window,
    current_ticket: ticketId,
    current_code: currentCode,
    waiting_count: waiting,
    last_number: data.counters[branchId]?.[categoryId] ?? 0,
  };
}

export function offlineGetBranches(): Branch[] {
  return [DEFAULT_BRANCH];
}

export function offlineGetBranchState(branchId: string): BranchState {
  const data = load();
  const settings = loadSettings(branchId);
  const queues: QueueState[] = [];
  for (const cat of DEFAULT_BRANCH.categories) {
    if (cat.id === REG_CATEGORY_ID) {
      for (const w of settings.reg_windows) {
        queues.push(queueState(data, branchId, cat.id, w.id));
      }
    } else {
      queues.push(queueState(data, branchId, cat.id));
    }
  }
  return {
    branch_id: branchId,
    queues,
    tickets: [...(data.tickets[branchId] ?? [])],
  };
}

export function offlineCreateTicket(
  branchId: string,
  categoryId: string,
  partySize: number,
  room?: string,
): Ticket {
  if (categoryId === LAB_CATEGORY_ID && !room?.trim()) {
    throw new Error("room required for laboratory");
  }

  const data = load();
  data.tickets[branchId] ??= [];
  data.counters[branchId] ??= {};
  data.current[branchId] ??= {};

  data.counters[branchId][categoryId] = (data.counters[branchId][categoryId] ?? 0) + 1;
  const num = data.counters[branchId][categoryId];
  const letter =
    categoryId === REG_CATEGORY_ID ? "T" : categoryId === LAB_CATEGORY_ID ? "Z" : categoryId.toUpperCase();
  const code = `${letter}${num}`;

  const ticket: Ticket = {
    id: `${branchId}-${categoryId}-${num}`,
    branch_id: branchId,
    category_id: categoryId,
    number: num,
    code,
    party_size: partySize < 1 ? 1 : partySize,
    room: room?.trim() || undefined,
    status: "waiting",
    created_at: new Date().toISOString(),
  };

  data.tickets[branchId].push(ticket);
  save(data);
  return ticket;
}

export function offlineCallNext(
  branchId: string,
  categoryId: string,
  window?: string,
): Ticket {
  if (categoryId === REG_CATEGORY_ID && !window) {
    throw new Error("window required for registration");
  }

  const data = load();
  const list = data.tickets[branchId] ?? [];
  const idx = list.findIndex(
    (t) => t.category_id === categoryId && t.status === "waiting",
  );
  if (idx === -1) throw new Error("no waiting tickets");

  const now = new Date().toISOString();
  list[idx] = {
    ...list[idx],
    status: "called",
    called_at: now,
    window,
  };
  data.current[branchId] ??= {};
  data.current[branchId][slotKey(categoryId, window)] = list[idx].id;
  save(data);
  return list[idx];
}

export function offlineRecall(
  branchId: string,
  categoryId: string,
  window?: string,
  ticketId?: string,
): Ticket {
  const data = load();

  if (ticketId) {
    const list = data.tickets[branchId] ?? [];
    const ticket = list.find((t) => t.id === ticketId);
    if (!ticket) throw new Error("ticket not found");
    if (ticket.category_id !== categoryId) throw new Error("ticket category mismatch");
    if (ticket.status !== "called") throw new Error("ticket not called");

    data.current[branchId] ??= {};
    data.current[branchId][slotKey(categoryId, window)] = ticketId;
    const idx = list.findIndex((t) => t.id === ticketId);
    list[idx] = { ...ticket, window };
    save(data);
    return list[idx];
  }

  const currentId = data.current[branchId]?.[slotKey(categoryId, window)];
  if (!currentId) throw new Error("no current ticket");

  const ticket = (data.tickets[branchId] ?? []).find((t) => t.id === currentId);
  if (!ticket) throw new Error("ticket not found");
  return ticket;
}

export function offlineComplete(
  branchId: string,
  categoryId: string,
  window?: string,
): Ticket {
  if (categoryId === REG_CATEGORY_ID && !window) {
    throw new Error("window required for registration");
  }

  const data = load();
  const key = slotKey(categoryId, window);
  const currentId = data.current[branchId]?.[key];
  if (!currentId) throw new Error("no current ticket");

  const list = data.tickets[branchId] ?? [];
  const idx = list.findIndex((t) => t.id === currentId);
  if (idx === -1) throw new Error("ticket not found");

  list[idx] = { ...list[idx], status: "served" };
  data.current[branchId][key] = "";
  save(data);
  return list[idx];
}

export function offlineGetTicketStatus(ticketId: string): TicketStatusResponse {
  const data = load();
  let ticket: Ticket | undefined;

  for (const list of Object.values(data.tickets)) {
    ticket = list.find((t) => t.id === ticketId);
    if (ticket) break;
  }
  if (!ticket) throw new Error("ticket not found");

  const state = offlineGetBranchState(ticket.branch_id);
  let ahead = 0;
  let position = 0;

  for (const t of state.tickets) {
    if (t.category_id !== ticket.category_id || t.status !== "waiting") continue;
    if (
      new Date(t.created_at).getTime() < new Date(ticket.created_at).getTime() ||
      (t.created_at === ticket.created_at && t.number < ticket.number)
    ) {
      ahead++;
    }
    if (t.id === ticket.id) position = ahead + 1;
  }

  return { ticket, position, ahead, queues: state.queues };
}
