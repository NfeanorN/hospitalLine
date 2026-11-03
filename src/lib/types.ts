export type Category = {
  id: string;
  label: string;
  color: string;
};

export type Branch = {
  id: string;
  slug?: string;
  name: string;
  name_kk?: string;
  name_ru?: string;
  address?: string;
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

export type Clinic = {
  id: string;
  slug: string;
  name_kk: string;
  name_ru: string;
  address: string;
  created_at: string;
};

export type BranchSettings = {
  branch_name_kk: string;
  branch_name_ru: string;
  cat_reg_kk: string;
  cat_reg_ru: string;
  cat_lab_kk: string;
  cat_lab_ru: string;
  cat_screening_kk?: string;
  cat_screening_ru?: string;
  cat_flg_kk?: string;
  cat_flg_ru?: string;
  cat_paid_kk?: string;
  cat_paid_ru?: string;
  print_branch_name_kk: string;
  print_branch_name_ru: string;
  print_welcome_kk: string;
  print_welcome_ru: string;
  print_footer_kk: string;
  print_footer_ru: string;
  reg_windows: CabinetItem[];
  lab_rooms: CabinetItem[];
  screening_rooms?: CabinetItem[];
  flg_rooms?: CabinetItem[];
  paid_windows?: CabinetItem[];
};
