import { DEFAULT_SETTINGS, normalizeSettings } from "@/lib/settings";
import type {
  Branch,
  BranchSettings,
  BranchState,
  CabinetItem,
  Clinic,
  QueueState,
  Ticket,
  TicketStatusResponse,
} from "@/lib/types";
import { createClient } from "./client";

type TicketRow = {
  id: string;
  clinic_id: string;
  category_id: string;
  number: number;
  code: string;
  party_size: number;
  room: string;
  window: string;
  status: Ticket["status"];
  created_at: string;
  called_at: string | null;
  served_at?: string | null;
};

function mapTicket(row: TicketRow): Ticket {
  return {
    id: row.id,
    branch_id: row.clinic_id,
    category_id: row.category_id,
    number: row.number,
    code: row.code,
    party_size: row.party_size,
    room: row.room || undefined,
    window: row.window || undefined,
    status: row.status,
    created_at: row.created_at,
    called_at: row.called_at ?? undefined,
  };
}

function slotKey(categoryId: string, window?: string) {
  return window ? `${categoryId}:${window}` : categoryId;
}

async function throwIfError<T>(
  result: { data: T; error: { message: string } | null },
): Promise<T> {
  if (result.error) throw new Error(result.error.message);
  return result.data;
}

export async function sbGetClinics(): Promise<Clinic[]> {
  const supabase = createClient();
  const data = await throwIfError(
    await supabase
      .from("clinics")
      .select("id, slug, name_kk, name_ru, address, created_at")
      .order("created_at"),
  );
  return (data ?? []) as Clinic[];
}

export async function sbCreateClinic(
  input: Omit<Clinic, "created_at">,
): Promise<Clinic> {
  const supabase = createClient();
  const id =
    input.id?.trim() ||
    String(((await sbGetClinics()).length || 0) + 1);

  const row = {
    id,
    slug: input.slug.trim(),
    name_kk: input.name_kk.trim(),
    name_ru: input.name_ru.trim(),
    address: input.address?.trim() ?? "",
  };

  const created = await throwIfError(
    await supabase.from("clinics").insert(row).select().single(),
  );

  await supabase.from("categories").insert([
    {
      id: "a",
      clinic_id: id,
      code_prefix: "T",
      name_kk: "Тіркеу",
      name_ru: "Регистратура",
      color: "#2563eb",
      sort_order: 0,
    },
    {
      id: "b",
      clinic_id: id,
      code_prefix: "Z",
      name_kk: "Зертхана",
      name_ru: "Лаборатория",
      color: "#ea580c",
      sort_order: 1,
    },
  ]);

  await supabase.from("windows").insert([
    { id: "1", clinic_id: id, category_id: "a", name: "1", sort_order: 0 },
    { id: "2", clinic_id: id, category_id: "a", name: "2", sort_order: 1 },
    { id: "3", clinic_id: id, category_id: "a", name: "3", sort_order: 2 },
  ]);

  await supabase.from("rooms").insert([
    { id: "212", clinic_id: id, category_id: "b", name: "212", sort_order: 0 },
  ]);

  await supabase.from("counters").insert([
    { clinic_id: id, category_id: "a", value: 0 },
    { clinic_id: id, category_id: "b", value: 0 },
  ]);

  const settings = normalizeSettings({
    ...DEFAULT_SETTINGS,
    branch_name_kk: row.name_kk,
    branch_name_ru: row.name_ru,
  });
  await sbSaveSettings(id, settings);

  return created as Clinic;
}

export async function sbUpdateClinic(
  id: string,
  patch: Partial<Clinic>,
): Promise<Clinic> {
  const supabase = createClient();
  const data = await throwIfError(
    await supabase
      .from("clinics")
      .update({
        slug: patch.slug,
        name_kk: patch.name_kk,
        name_ru: patch.name_ru,
        address: patch.address,
      })
      .eq("id", id)
      .select()
      .single(),
  );
  return data as Clinic;
}

export async function sbGetBranches(): Promise<Branch[]> {
  const supabase = createClient();
  const clinics = await sbGetClinics();
  const cats = await throwIfError(
    await supabase
      .from("categories")
      .select("id, clinic_id, name_ru, color, sort_order")
      .order("sort_order"),
  );

  return clinics.map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name_ru || c.name_kk,
    name_kk: c.name_kk,
    name_ru: c.name_ru,
    address: c.address,
    categories: ((cats ?? []) as Array<{
      id: string;
      clinic_id: string;
      name_ru: string;
      color: string;
    }>)
      .filter((cat) => cat.clinic_id === c.id)
      .map((cat) => ({
        id: cat.id,
        label: cat.name_ru,
        color: cat.color,
      })),
  }));
}

export async function sbGetBranchState(clinicId: string): Promise<BranchState> {
  const supabase = createClient();

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const [ticketsRes, currentRes, countersRes, windowsRes] = await Promise.all([
    supabase
      .from("tickets")
      .select("*")
      .eq("clinic_id", clinicId)
      .in("status", ["waiting", "called", "served"])
      .gte("created_at", startOfDay.toISOString())
      .order("created_at"),
    supabase.from("current_tickets").select("*").eq("clinic_id", clinicId),
    supabase.from("counters").select("*").eq("clinic_id", clinicId),
    supabase
      .from("windows")
      .select("*")
      .eq("clinic_id", clinicId)
      .eq("category_id", "a")
      .order("sort_order"),
  ]);

  if (ticketsRes.error) throw new Error(ticketsRes.error.message);
  if (currentRes.error) throw new Error(currentRes.error.message);
  if (countersRes.error) throw new Error(countersRes.error.message);
  if (windowsRes.error) throw new Error(windowsRes.error.message);

  const tickets = ((ticketsRes.data ?? []) as TicketRow[]).map(mapTicket);
  const activeTickets = tickets.filter(
    (t) => t.status === "waiting" || t.status === "called",
  );
  const currentMap = new Map(
    ((currentRes.data ?? []) as Array<{ slot_key: string; ticket_id: string }>).map(
      (r) => [r.slot_key, r.ticket_id],
    ),
  );
  const counterMap = new Map(
    ((countersRes.data ?? []) as Array<{ category_id: string; value: number }>).map(
      (r) => [r.category_id, r.value],
    ),
  );
  const windows = (windowsRes.data ?? []) as Array<{ id: string }>;

  const queues: QueueState[] = [];

  for (const w of windows) {
    const key = slotKey("a", w.id);
    const ticketId = currentMap.get(key) ?? "";
    const current = activeTickets.find((t) => t.id === ticketId);
    queues.push({
      category_id: "a",
      window: w.id,
      current_ticket: ticketId,
      current_code: current?.code ?? "",
      waiting_count: activeTickets.filter(
        (t) => t.category_id === "a" && t.status === "waiting",
      ).length,
      last_number: counterMap.get("a") ?? 0,
    });
  }

  for (const catId of ["b", "c", "d", "e"]) {
    const key = slotKey(catId);
    const ticketId = currentMap.get(key) ?? "";
    const current = activeTickets.find((t) => t.id === ticketId);
    queues.push({
      category_id: catId,
      current_ticket: ticketId,
      current_code: current?.code ?? "",
      waiting_count: activeTickets.filter(
        (t) => t.category_id === catId && t.status === "waiting",
      ).length,
      last_number: counterMap.get(catId) ?? 0,
    });
  }

  return { branch_id: clinicId, queues, tickets };
}

export async function sbCreateTicket(
  clinicId: string,
  categoryId: string,
  partySize: number,
  room?: string,
): Promise<Ticket> {
  const supabase = createClient();
  const data = await throwIfError(
    await supabase.rpc("hl_create_ticket", {
      p_clinic_id: clinicId,
      p_category_id: categoryId,
      p_party_size: partySize,
      p_room: room ?? "",
    }),
  );
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) throw new Error("Failed to create ticket");
  return mapTicket(row as TicketRow);
}

export async function sbCallNext(
  clinicId: string,
  categoryId: string,
  window?: string,
): Promise<Ticket> {
  const supabase = createClient();
  const data = await throwIfError(
    await supabase.rpc("hl_call_next", {
      p_clinic_id: clinicId,
      p_category_id: categoryId,
      p_window: window ?? "",
    }),
  );
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) throw new Error("no waiting tickets");
  return mapTicket(row as TicketRow);
}

export async function sbComplete(
  clinicId: string,
  categoryId: string,
  window?: string,
): Promise<Ticket> {
  const supabase = createClient();
  const data = await throwIfError(
    await supabase.rpc("hl_complete_current", {
      p_clinic_id: clinicId,
      p_category_id: categoryId,
      p_window: window ?? "",
    }),
  );
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) throw new Error("no current ticket");
  return mapTicket(row as TicketRow);
}

export async function sbRecall(
  clinicId: string,
  categoryId: string,
  window?: string,
  ticketId?: string,
): Promise<Ticket> {
  const supabase = createClient();
  const data = await throwIfError(
    await supabase.rpc("hl_recall", {
      p_clinic_id: clinicId,
      p_category_id: categoryId,
      p_window: window ?? "",
      p_ticket_id: ticketId ?? null,
    }),
  );
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) throw new Error("no current ticket");
  return mapTicket(row as TicketRow);
}

export async function sbGetTicketStatus(
  ticketId: string,
): Promise<TicketStatusResponse> {
  const supabase = createClient();
  const row = await throwIfError(
    await supabase.from("tickets").select("*").eq("id", ticketId).single(),
  );
  const ticket = mapTicket(row as TicketRow);
  const state = await sbGetBranchState(ticket.branch_id);

  const waiting = (state.tickets ?? [])
    .filter(
      (t) =>
        t.category_id === ticket.category_id && t.status === "waiting",
    )
    .sort(
      (a, b) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
    );

  const idx = waiting.findIndex((t) => t.id === ticket.id);
  const ahead = ticket.status === "waiting" ? Math.max(idx, 0) : 0;

  return {
    ticket,
    position: ticket.status === "waiting" ? ahead + 1 : 0,
    ahead,
    queues: state.queues,
  };
}

function settingsFromKv(
  kv: Record<string, string>,
  windows: CabinetItem[],
  rooms: CabinetItem[],
): BranchSettings {
  const get = (key: string, fallback: string) =>
    kv[key]?.trim() ? kv[key] : fallback;

  return normalizeSettings({
    branch_name_kk: get("branch_name_kk", DEFAULT_SETTINGS.branch_name_kk),
    branch_name_ru: get("branch_name_ru", DEFAULT_SETTINGS.branch_name_ru),
    cat_reg_kk: get("cat_reg_kk", DEFAULT_SETTINGS.cat_reg_kk),
    cat_reg_ru: get("cat_reg_ru", DEFAULT_SETTINGS.cat_reg_ru),
    cat_lab_kk: get("cat_lab_kk", DEFAULT_SETTINGS.cat_lab_kk),
    cat_lab_ru: get("cat_lab_ru", DEFAULT_SETTINGS.cat_lab_ru),
    cat_screening_kk: get("cat_screening_kk", DEFAULT_SETTINGS.cat_screening_kk ?? ""),
    cat_screening_ru: get("cat_screening_ru", DEFAULT_SETTINGS.cat_screening_ru ?? ""),
    cat_flg_kk: get("cat_flg_kk", DEFAULT_SETTINGS.cat_flg_kk ?? ""),
    cat_flg_ru: get("cat_flg_ru", DEFAULT_SETTINGS.cat_flg_ru ?? ""),
    cat_paid_kk: get("cat_paid_kk", DEFAULT_SETTINGS.cat_paid_kk ?? ""),
    cat_paid_ru: get("cat_paid_ru", DEFAULT_SETTINGS.cat_paid_ru ?? ""),
    print_branch_name_kk: get(
      "print_branch_name_kk",
      DEFAULT_SETTINGS.print_branch_name_kk,
    ),
    print_branch_name_ru: get(
      "print_branch_name_ru",
      DEFAULT_SETTINGS.print_branch_name_ru,
    ),
    print_welcome_kk: get("print_welcome_kk", DEFAULT_SETTINGS.print_welcome_kk),
    print_welcome_ru: get("print_welcome_ru", DEFAULT_SETTINGS.print_welcome_ru),
    print_footer_kk: get("print_footer_kk", DEFAULT_SETTINGS.print_footer_kk),
    print_footer_ru: get("print_footer_ru", DEFAULT_SETTINGS.print_footer_ru),
    reg_windows: windows.length ? windows : DEFAULT_SETTINGS.reg_windows,
    lab_rooms: rooms.length ? rooms : DEFAULT_SETTINGS.lab_rooms,
  });
}

export async function sbGetSettings(clinicId: string): Promise<BranchSettings> {
  const supabase = createClient();
  const [settingsRes, windowsRes, roomsRes] = await Promise.all([
    supabase.from("settings").select("key, value").eq("clinic_id", clinicId),
    supabase
      .from("windows")
      .select("id, name, sort_order")
      .eq("clinic_id", clinicId)
      .eq("category_id", "a")
      .order("sort_order"),
    supabase
      .from("rooms")
      .select("id, name, sort_order")
      .eq("clinic_id", clinicId)
      .eq("category_id", "b")
      .order("sort_order"),
  ]);

  if (settingsRes.error) throw new Error(settingsRes.error.message);
  if (windowsRes.error) throw new Error(windowsRes.error.message);
  if (roomsRes.error) throw new Error(roomsRes.error.message);

  const kv: Record<string, string> = {};
  for (const row of (settingsRes.data ?? []) as Array<{ key: string; value: string }>) {
    kv[row.key] = row.value;
  }

  const windows = ((windowsRes.data ?? []) as Array<{ id: string; name: string }>).map(
    (w) => ({ id: w.id, name: w.name }),
  );
  const rooms = ((roomsRes.data ?? []) as Array<{ id: string; name: string }>).map(
    (r) => ({ id: r.id, name: r.name }),
  );

  return settingsFromKv(kv, windows, rooms);
}

export async function sbSaveSettings(
  clinicId: string,
  input: BranchSettings,
): Promise<BranchSettings> {
  const supabase = createClient();
  const settings = normalizeSettings(input);

  const kv: Record<string, string> = {
    branch_name_kk: settings.branch_name_kk,
    branch_name_ru: settings.branch_name_ru,
    cat_reg_kk: settings.cat_reg_kk,
    cat_reg_ru: settings.cat_reg_ru,
    cat_lab_kk: settings.cat_lab_kk,
    cat_lab_ru: settings.cat_lab_ru,
    cat_screening_kk: settings.cat_screening_kk ?? "",
    cat_screening_ru: settings.cat_screening_ru ?? "",
    cat_flg_kk: settings.cat_flg_kk ?? "",
    cat_flg_ru: settings.cat_flg_ru ?? "",
    cat_paid_kk: settings.cat_paid_kk ?? "",
    cat_paid_ru: settings.cat_paid_ru ?? "",
    print_branch_name_kk: settings.print_branch_name_kk,
    print_branch_name_ru: settings.print_branch_name_ru,
    print_welcome_kk: settings.print_welcome_kk,
    print_welcome_ru: settings.print_welcome_ru,
    print_footer_kk: settings.print_footer_kk,
    print_footer_ru: settings.print_footer_ru,
  };

  const settingRows = Object.entries(kv).map(([key, value]) => ({
    clinic_id: clinicId,
    key,
    value,
  }));

  const settingsErr = (
    await supabase.from("settings").upsert(settingRows, {
      onConflict: "clinic_id,key",
    })
  ).error;
  if (settingsErr) throw new Error(settingsErr.message);

  await supabase.from("windows").delete().eq("clinic_id", clinicId).eq("category_id", "a");
  await supabase.from("rooms").delete().eq("clinic_id", clinicId).eq("category_id", "b");

  if (settings.reg_windows.length) {
    const winErr = (
      await supabase.from("windows").insert(
        settings.reg_windows.map((w, i) => ({
          id: w.id,
          clinic_id: clinicId,
          category_id: "a",
          name: w.name,
          sort_order: i,
        })),
      )
    ).error;
    if (winErr) throw new Error(winErr.message);
  }

  if (settings.lab_rooms.length) {
    const roomErr = (
      await supabase.from("rooms").insert(
        settings.lab_rooms.map((r, i) => ({
          id: r.id,
          clinic_id: clinicId,
          category_id: "b",
          name: r.name,
          sort_order: i,
        })),
      )
    ).error;
    if (roomErr) throw new Error(roomErr.message);
  }

  await supabase.from("clinics").update({
    name_kk: settings.branch_name_kk,
    name_ru: settings.branch_name_ru,
  }).eq("id", clinicId);

  await supabase.from("categories").upsert(
    [
      {
        id: "a",
        clinic_id: clinicId,
        code_prefix: "T",
        name_kk: settings.cat_reg_kk,
        name_ru: settings.cat_reg_ru,
        color: "#2563eb",
        sort_order: 0,
      },
      {
        id: "b",
        clinic_id: clinicId,
        code_prefix: "Z",
        name_kk: settings.cat_lab_kk,
        name_ru: settings.cat_lab_ru,
        color: "#ea580c",
        sort_order: 1,
      },
    ],
    { onConflict: "clinic_id,id" },
  );

  return settings;
}
