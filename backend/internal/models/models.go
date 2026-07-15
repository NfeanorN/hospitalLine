package models

import "time"

type Category struct {
	ID    string `json:"id"`
	Label string `json:"label"`
	Color string `json:"color"`
}

type Branch struct {
	ID         string     `json:"id"`
	Name       string     `json:"name"`
	Categories []Category `json:"categories"`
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
	RegWindows []CabinetItem `json:"reg_windows"`
	LabRooms   []CabinetItem `json:"lab_rooms"`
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
