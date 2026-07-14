package store

import (
	"fmt"
	"sync"
	"time"

	"hospitalLine/internal/models"
)

type Store struct {
	mu       sync.RWMutex
	branches []models.Branch
	tickets  map[string][]models.Ticket
	counters map[string]map[string]int
	current  map[string]map[string]string
}

func New() *Store {
	branches := []models.Branch{
		{
			ID:   "1",
			Name: "Филиал №1 — Центральный",
			Categories: []models.Category{
				{ID: "a", Label: "Регистратура", Color: "#2563eb"},
				{ID: "b", Label: "Лаборатория", Color: "#ea580c"},
			},
		},
		{
			ID:   "2",
			Name: "Филиал №2 — Северный",
			Categories: []models.Category{
				{ID: "a", Label: "Регистратура", Color: "#2563eb"},
				{ID: "b", Label: "Лаборатория", Color: "#ea580c"},
			},
		},
		{
			ID:   "3",
			Name: "Филиал №3 — Южный",
			Categories: []models.Category{
				{ID: "a", Label: "Регистратура", Color: "#2563eb"},
				{ID: "b", Label: "Лаборатория", Color: "#ea580c"},
			},
		},
	}

	s := &Store{
		branches: branches,
		tickets:  make(map[string][]models.Ticket),
		counters: make(map[string]map[string]int),
		current:  make(map[string]map[string]string),
	}

	for _, b := range branches {
		s.tickets[b.ID] = []models.Ticket{}
		s.counters[b.ID] = make(map[string]int)
		s.current[b.ID] = make(map[string]string)
		for _, c := range b.Categories {
			s.counters[b.ID][c.ID] = 0
		}
	}

	return s
}

func (s *Store) GetBranches() []models.Branch {
	s.mu.RLock()
	defer s.mu.RUnlock()
	return s.branches
}

func (s *Store) GetBranch(id string) (*models.Branch, bool) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	for _, b := range s.branches {
		if b.ID == id {
			copy := b
			return &copy, true
		}
	}
	return nil, false
}

func (s *Store) GetBranchState(branchID string) (*models.BranchState, bool) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	branch, ok := s.findBranch(branchID)
	if !ok {
		return nil, false
	}

	queues := make([]models.QueueState, 0, len(branch.Categories))
	for _, cat := range branch.Categories {
		queues = append(queues, s.queueStateLocked(branchID, cat.ID))
	}

	tickets := append([]models.Ticket(nil), s.tickets[branchID]...)
	return &models.BranchState{
		BranchID: branchID,
		Queues:   queues,
		Tickets:  tickets,
	}, true
}

func (s *Store) CreateTicket(branchID string, categoryID string, partySize int, room string) (*models.Ticket, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	branch, ok := s.findBranch(branchID)
	if !ok {
		return nil, fmt.Errorf("branch not found")
	}
	if !s.categoryExists(branch, categoryID) {
		return nil, fmt.Errorf("category not found")
	}
	if partySize < 1 {
		partySize = 1
	}
	if categoryID == "b" && room == "" {
		return nil, fmt.Errorf("room required for laboratory")
	}

	s.counters[branchID][categoryID]++
	num := s.counters[branchID][categoryID]
	code := fmt.Sprintf("%s%d", categoryID, num)

	ticket := models.Ticket{
		ID:         fmt.Sprintf("%s-%s-%d", branchID, categoryID, num),
		BranchID:   branchID,
		CategoryID: categoryID,
		Number:     num,
		Code:       code,
		PartySize:  partySize,
		Room:       room,
		Status:     models.TicketWaiting,
		CreatedAt:  time.Now(),
	}

	s.tickets[branchID] = append(s.tickets[branchID], ticket)
	return &ticket, nil
}

func (s *Store) CallNext(branchID, categoryID string) (*models.Ticket, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	branch, ok := s.findBranch(branchID)
	if !ok {
		return nil, fmt.Errorf("branch not found")
	}
	if !s.categoryExists(branch, categoryID) {
		return nil, fmt.Errorf("category not found")
	}

	for i := range s.tickets[branchID] {
		t := &s.tickets[branchID][i]
		if t.CategoryID == categoryID && t.Status == models.TicketWaiting {
			now := time.Now()
			t.Status = models.TicketCalled
			t.CalledAt = &now
			s.current[branchID][categoryID] = t.ID
			copy := *t
			return &copy, nil
		}
	}
	return nil, fmt.Errorf("no waiting tickets")
}

func (s *Store) Recall(branchID, categoryID string) (*models.Ticket, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()

	ticketID, ok := s.current[branchID][categoryID]
	if !ok || ticketID == "" {
		return nil, fmt.Errorf("no current ticket")
	}

	for _, t := range s.tickets[branchID] {
		if t.ID == ticketID {
			copy := t
			return &copy, nil
		}
	}
	return nil, fmt.Errorf("ticket not found")
}

func (s *Store) GetTicket(ticketID string) (*models.Ticket, bool) {
	s.mu.RLock()
	defer s.mu.RUnlock()

	for _, list := range s.tickets {
		for _, t := range list {
			if t.ID == ticketID {
				copy := t
				return &copy, true
			}
		}
	}
	return nil, false
}

func (s *Store) findBranch(id string) (*models.Branch, bool) {
	for _, b := range s.branches {
		if b.ID == id {
			return &b, true
		}
	}
	return nil, false
}

func (s *Store) categoryExists(branch *models.Branch, categoryID string) bool {
	for _, c := range branch.Categories {
		if c.ID == categoryID {
			return true
		}
	}
	return false
}

func (s *Store) queueStateLocked(branchID, categoryID string) models.QueueState {
	waiting := 0
	var currentCode string
	ticketID := s.current[branchID][categoryID]

	for _, t := range s.tickets[branchID] {
		if t.CategoryID != categoryID {
			continue
		}
		if t.Status == models.TicketWaiting {
			waiting++
		}
		if t.ID == ticketID {
			currentCode = t.Code
		}
	}

	return models.QueueState{
		CategoryID:    categoryID,
		CurrentTicket: ticketID,
		CurrentCode:   currentCode,
		WaitingCount:  waiting,
		LastNumber:    s.counters[branchID][categoryID],
	}
}
