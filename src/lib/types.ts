export type Category = {
  id: string;
  label: string;
  color: string;
};

export type Branch = {
  id: string;
  name: string;
  categories: Category[];
};

export type TicketStatus = "waiting" | "called" | "served" | "skipped";

export type Ticket = {
  id: string;
  branch_id: string;
  category_id: string;
  number: number;
  code: string;
  party_size: number;
  room?: string;
  window?: string;
  status: TicketStatus;
  created_at: string;
  called_at?: string;
};

export type QueueState = {
  category_id: string;
  window?: string;
  current_ticket: string;
  current_code: string;
  waiting_count: number;
  last_number: number;
};

export type BranchState = {
  branch_id: string;
  queues: QueueState[];
  tickets: Ticket[];
};

export type WSEvent = {
  type: string;
  branch_id: string;
  data: BranchState | Ticket;
};

export type TicketStatusResponse = {
  ticket: Ticket;
  position: number;
  ahead: number;
  queues: QueueState[];
};

export type CabinetItem = {
  id: string;
  name: string;
};

export type BranchSettings = {
  reg_windows: CabinetItem[];
  lab_rooms: CabinetItem[];
};
