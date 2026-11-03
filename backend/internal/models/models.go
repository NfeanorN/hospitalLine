package models

import "time"

type Category struct {
	ID         string `json:"id"`
	Label      string `json:"label"`
	Color      string `json:"color"`
	CodePrefix string `json:"code_prefix,omitempty"`
	NameKK     string `json:"name_kk,omitempty"`
	NameRU     string `json:"name_ru,omitempty"`
	SortOrder  int    `json:"sort_order,omitempty"`
}

type Branch struct {
	ID         string     `json:"id"`
	Slug       string     `json:"slug,omitempty"`
	Name       string     `json:"name"`
	NameKK     string     `json:"name_kk,omitempty"`
	NameRU     string     `json:"name_ru,omitempty"`
	Address    string     `json:"address,omitempty"`
	Categories []Category `json:"categories"`
}

type Clinic struct {
	ID        string    `json:"id"`
	Slug      string    `json:"slug"`
	NameKK    string    `json:"name_kk"`
	NameRU    string    `json:"name_ru"`
	Address   string    `json:"address"`
	CreatedAt time.Time `json:"created_at"`
}

type Room struct {
	ID         string `json:"id"`
	CategoryID string `json:"category_id"`
	Name       string `json:"name"`
	SortOrder  int    `json:"sort_order"`
}

type Window struct {
	ID         string `json:"id"`
	CategoryID string `json:"category_id"`
	Name       string `json:"name"`
	SortOrder  int    `json:"sort_order"`
}

type TicketStatus string

const (
	TicketWaiting  TicketStatus = "waiting"
	TicketCalled   TicketStatus = "called"
	TicketServed   TicketStatus = "served"
	TicketSkipped  TicketStatus = "skipped"
)

type Ticket struct {
	ID         string       `json:"id"`
	BranchID   string       `json:"branch_id"`
	CategoryID string       `json:"category_id"`
	Number     int          `json:"number"`
	Code       string       `json:"code"`
	PartySize  int          `json:"party_size"`
	Room       string       `json:"room,omitempty"`
	Window     string       `json:"window,omitempty"`
	Status     TicketStatus `json:"status"`
	CreatedAt  time.Time    `json:"created_at"`
	CalledAt   *time.Time   `json:"called_at,omitempty"`
}

type QueueState struct {
	CategoryID     string `json:"category_id"`
	Window         string `json:"window,omitempty"`
	CurrentTicket  string `json:"current_ticket"`
	CurrentCode    string `json:"current_code"`
	WaitingCount   int    `json:"waiting_count"`
	LastNumber     int    `json:"last_number"`
}

type BranchState struct {
	BranchID string       `json:"branch_id"`
	Queues   []QueueState `json:"queues"`
	Tickets  []Ticket     `json:"tickets"`
}

type CreateTicketRequest struct {
	CategoryID string `json:"category_id"`
	PartySize  int    `json:"party_size"`
	Room       string `json:"room,omitempty"`
}

type CallRequest struct {
	CategoryID string `json:"category_id"`
	Window     string `json:"window,omitempty"`
	TicketID   string `json:"ticket_id,omitempty"`
}

type CabinetItem struct {
	ID   string `json:"id"`
	Name string `json:"name"`
}

type BranchSettings struct {
	BranchNameKK string        `json:"branch_name_kk"`
	BranchNameRU string        `json:"branch_name_ru"`
	CatRegKK     string        `json:"cat_reg_kk"`
	CatRegRU     string        `json:"cat_reg_ru"`
	CatLabKK     string        `json:"cat_lab_kk"`
	CatLabRU     string        `json:"cat_lab_ru"`
	CatScreeningKK string      `json:"cat_screening_kk,omitempty"`
	CatScreeningRU string      `json:"cat_screening_ru,omitempty"`
	CatFlgKK     string        `json:"cat_flg_kk,omitempty"`
	CatFlgRU     string        `json:"cat_flg_ru,omitempty"`
	CatPaidKK    string        `json:"cat_paid_kk,omitempty"`
	CatPaidRU    string        `json:"cat_paid_ru,omitempty"`
	PrintBranchKK string       `json:"print_branch_name_kk"`
	PrintBranchRU string       `json:"print_branch_name_ru"`
	PrintWelcomeKK string      `json:"print_welcome_kk"`
	PrintWelcomeRU string      `json:"print_welcome_ru"`
	PrintFooterKK string       `json:"print_footer_kk"`
	PrintFooterRU string       `json:"print_footer_ru"`
	RegWindows   []CabinetItem `json:"reg_windows"`
	LabRooms     []CabinetItem `json:"lab_rooms"`
}

type EventType string

const (
	EventTicketCreated EventType = "ticket_created"
	EventTicketCalled  EventType = "ticket_called"
	EventTicketRecalled EventType = "ticket_recalled"
	EventStateUpdated  EventType = "state_updated"
)

type WSEvent struct {
	Type   EventType   `json:"type"`
	Branch string      `json:"branch_id"`
	Data   interface{} `json:"data"`
}
