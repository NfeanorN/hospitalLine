package store

import (
	"fmt"
	"strings"
	"sync"
	"time"

	"hospitalLine/internal/models"
)

const (
	regCategoryID       = "a"
	labCategoryID       = "b"
	screeningCategoryID = "c"
	flgCategoryID       = "d"
	paidCategoryID      = "e"
)

func categoryLetter(categoryID string) string {
	switch categoryID {
	case regCategoryID:
		return "T"
	case labCategoryID:
		return "Z"
	case screeningCategoryID:
		return "S"
	case flgCategoryID:
		return "F"
	case paidCategoryID:
		return "P"
	default:
		if categoryID == "" {
			return "X"
		}
		return strings.ToUpper(categoryID[:1])
	}
}

func defaultSettings() models.BranchSettings {
	return models.BranchSettings{
		BranchNameKK:  "№7 қалалық емхана",
		BranchNameRU:  "Городская поликлиника №7",
		CatRegKK:      "Тіркеу",
		CatRegRU:      "Регистратура",
		CatLabKK:      "Зертхана",
		CatLabRU:      "Лаборатория",
		CatScreeningKK: "Дәрігерге дейінгі / Скрининг",
		CatScreeningRU: "Доврачебный / Скрининг",
		CatFlgKK:       "Флюорография",
		CatFlgRU:       "Флюорография",
		CatPaidKK:      "Ақылы қызметтер",
		CatPaidRU:      "Платное отделение",
		PrintBranchKK: "№7 қалалық емхана",
		PrintBranchRU: "Городская поликлиника №7",
		PrintWelcomeKK: "Қош келдіңіз!",
		PrintWelcomeRU: "Добро пожаловать!",
		PrintFooterKK:  "Алматы қ., Бұқар Жырау б-рі, 14 · Call-орталық: +7 (727) 310-07-07",
		PrintFooterRU:  "г. Алматы, б-р Бухар Жырау, 14 · Call-центр: +7 (727) 310-07-07",
		RegWindows: []models.CabinetItem{
			{ID: "1", Name: "1"},
			{ID: "2", Name: "2"},
			{ID: "3", Name: "3"},
			{ID: "4", Name: "4"},
		},
		LabRooms: []models.CabinetItem{
			{ID: "105", Name: "105"},
			{ID: "106", Name: "106"},
		},
	}
}

func normalizeSettings(input models.BranchSettings) models.BranchSettings {
	defaults := defaultSettings()
	regWindows := make([]models.CabinetItem, 0, len(input.RegWindows))
	for _, w := range input.RegWindows {
		id := strings.TrimSpace(w.ID)
		name := strings.TrimSpace(w.Name)
		if id != "" && name != "" {
			regWindows = append(regWindows, models.CabinetItem{ID: id, Name: name})
		}
	}
	labRooms := make([]models.CabinetItem, 0, len(input.LabRooms))
	for _, r := range input.LabRooms {
		id := strings.TrimSpace(r.ID)
		name := strings.TrimSpace(r.Name)
		if id != "" && name != "" {
			labRooms = append(labRooms, models.CabinetItem{ID: id, Name: name})
		}
	}
	if len(regWindows) == 0 {
		regWindows = defaults.RegWindows
	}
	if len(labRooms) == 0 {
		labRooms = defaults.LabRooms
	}
	branchNameKK := strings.TrimSpace(input.BranchNameKK)
	if branchNameKK == "" {
		branchNameKK = defaults.BranchNameKK
	}
	branchNameRU := strings.TrimSpace(input.BranchNameRU)
	if branchNameRU == "" {
		branchNameRU = defaults.BranchNameRU
	}
	catRegKK := strings.TrimSpace(input.CatRegKK)
	if catRegKK == "" {
		catRegKK = defaults.CatRegKK
	}
	catRegRU := strings.TrimSpace(input.CatRegRU)
	if catRegRU == "" {
		catRegRU = defaults.CatRegRU
	}
	catLabKK := strings.TrimSpace(input.CatLabKK)
	if catLabKK == "" {
		catLabKK = defaults.CatLabKK
	}
	catLabRU := strings.TrimSpace(input.CatLabRU)
	if catLabRU == "" {
		catLabRU = defaults.CatLabRU
	}
	catScreeningKK := strings.TrimSpace(input.CatScreeningKK)
	if catScreeningKK == "" {
		catScreeningKK = defaults.CatScreeningKK
	}
	catScreeningRU := strings.TrimSpace(input.CatScreeningRU)
	if catScreeningRU == "" {
		catScreeningRU = defaults.CatScreeningRU
	}
	catFlgKK := strings.TrimSpace(input.CatFlgKK)
	if catFlgKK == "" {
		catFlgKK = defaults.CatFlgKK
	}
	catFlgRU := strings.TrimSpace(input.CatFlgRU)
	if catFlgRU == "" {
		catFlgRU = defaults.CatFlgRU
	}
	catPaidKK := strings.TrimSpace(input.CatPaidKK)
	if catPaidKK == "" {
		catPaidKK = defaults.CatPaidKK
	}
	catPaidRU := strings.TrimSpace(input.CatPaidRU)
	if catPaidRU == "" {
		catPaidRU = defaults.CatPaidRU
	}
	printBranchKK := strings.TrimSpace(input.PrintBranchKK)
	if printBranchKK == "" {
		printBranchKK = defaults.PrintBranchKK
	}
	printBranchRU := strings.TrimSpace(input.PrintBranchRU)
	if printBranchRU == "" {
		printBranchRU = defaults.PrintBranchRU
	}
	printWelcomeKK := strings.TrimSpace(input.PrintWelcomeKK)
	if printWelcomeKK == "" {
		printWelcomeKK = defaults.PrintWelcomeKK
	}
	printWelcomeRU := strings.TrimSpace(input.PrintWelcomeRU)
	if printWelcomeRU == "" {
		printWelcomeRU = defaults.PrintWelcomeRU
	}
	printFooterKK := strings.TrimSpace(input.PrintFooterKK)
	if printFooterKK == "" {
		printFooterKK = defaults.PrintFooterKK
	}
	printFooterRU := strings.TrimSpace(input.PrintFooterRU)
	if printFooterRU == "" {
		printFooterRU = defaults.PrintFooterRU
	}
	return models.BranchSettings{
		BranchNameKK:  branchNameKK,
		BranchNameRU:  branchNameRU,
		CatRegKK:      catRegKK,
		CatRegRU:      catRegRU,
		CatLabKK:      catLabKK,
		CatLabRU:      catLabRU,
		CatScreeningKK: catScreeningKK,
		CatScreeningRU: catScreeningRU,
		CatFlgKK:       catFlgKK,
		CatFlgRU:       catFlgRU,
		CatPaidKK:      catPaidKK,
		CatPaidRU:      catPaidRU,
		PrintBranchKK: printBranchKK,
		PrintBranchRU: printBranchRU,
		PrintWelcomeKK: printWelcomeKK,
		PrintWelcomeRU: printWelcomeRU,
		PrintFooterKK:  printFooterKK,
		PrintFooterRU:  printFooterRU,
		RegWindows:    regWindows,
		LabRooms:      labRooms,
	}
}

func slotKey(categoryID, window string) string {
	if window != "" {
		return categoryID + ":" + window
	}
	return categoryID
}

type Store struct {
	mu             sync.RWMutex
	branches       []models.Branch
	tickets        map[string][]models.Ticket
	counters       map[string]map[string]int
	current        map[string]map[string]string
	settings       map[string]models.BranchSettings
	lastQueueReset string
}

func defaultCategories() []models.Category {
	return []models.Category{
		{ID: regCategoryID, Label: "Регистратура", Color: "#0284c7"},
		{ID: labCategoryID, Label: "Лаборатория", Color: "#ea580c"},
		{ID: screeningCategoryID, Label: "Доврачебный / Скрининг", Color: "#0d9488"},
		{ID: flgCategoryID, Label: "Флюорография", Color: "#7c3aed"},
		{ID: paidCategoryID, Label: "Платное отделение", Color: "#d97706"},
	}
}

func New() *Store {
	branches := []models.Branch{
		{
			ID:         "1",
			Name:       "№7 қалалық емхана — Бухар Жырау, 14",
			NameKK:     "№7 қалалық емхана — Бұқар Жырау, 14",
			NameRU:     "Городская поликлиника №7 — Бухар Жырау, 14",
			Address:    "г. Алматы, бульвар Бухар Жырау, 14",
			Categories: defaultCategories(),
		},
	}

	s := &Store{
		branches: branches,
		tickets:  make(map[string][]models.Ticket),
		counters: make(map[string]map[string]int),
		current:  make(map[string]map[string]string),
		settings: make(map[string]models.BranchSettings),
	}

	for _, b := range branches {
		s.tickets[b.ID] = []models.Ticket{}
		s.counters[b.ID] = make(map[string]int)
		s.current[b.ID] = make(map[string]string)
		s.settings[b.ID] = defaultSettings()
		for _, c := range b.Categories {
			s.counters[b.ID][c.ID] = 0
			if c.ID != regCategoryID {
				s.current[b.ID][c.ID] = ""
			}
		}
		s.syncRegWindowsLocked(b.ID)
	}

	s.loadFromDisk()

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

	queues := make([]models.QueueState, 0)
	for _, cat := range branch.Categories {
		if cat.ID == regCategoryID {
			settings := s.settings[branchID]
			for _, w := range settings.RegWindows {
				queues = append(queues, s.queueStateLocked(branchID, cat.ID, w.ID))
			}
		} else {
			queues = append(queues, s.queueStateLocked(branchID, cat.ID, ""))
		}
	}

	tickets := append([]models.Ticket(nil), s.tickets[branchID]...)
	if tickets == nil {
		tickets = []models.Ticket{}
	}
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
	if categoryID == labCategoryID && room == "" {
		room = "105"
	}
	if categoryID == screeningCategoryID && room == "" {
		room = "101"
	}
	if categoryID == flgCategoryID && room == "" {
		room = "108"
	}
	if categoryID == paidCategoryID && room == "" {
		room = "110"
	}

	s.counters[branchID][categoryID]++
	num := s.counters[branchID][categoryID]
	code := fmt.Sprintf("%s%d", categoryLetter(categoryID), num)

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
	s.persist()
	return &ticket, nil
}

func (s *Store) CallNext(branchID, categoryID, window string) (*models.Ticket, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	branch, ok := s.findBranch(branchID)
	if !ok {
		return nil, fmt.Errorf("branch not found")
	}
	if !s.categoryExists(branch, categoryID) {
		return nil, fmt.Errorf("category not found")
	}
	if categoryID == regCategoryID && window == "" {
		return nil, fmt.Errorf("window required for registration")
	}

	key := slotKey(categoryID, window)

	for i := range s.tickets[branchID] {
		t := &s.tickets[branchID][i]
		if t.CategoryID == categoryID && t.Status == models.TicketWaiting {
			now := time.Now()
			t.Status = models.TicketCalled
			t.CalledAt = &now
			t.Window = window
			s.current[branchID][key] = t.ID
			copy := *t
			s.persist()
			return &copy, nil
		}
	}
	return nil, fmt.Errorf("no waiting tickets")
}

func (s *Store) CompleteCurrent(branchID, categoryID, window string) (*models.Ticket, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	branch, ok := s.findBranch(branchID)
	if !ok {
		return nil, fmt.Errorf("branch not found")
	}
	if !s.categoryExists(branch, categoryID) {
		return nil, fmt.Errorf("category not found")
	}
	if categoryID == regCategoryID && window == "" {
		return nil, fmt.Errorf("window required for registration")
	}

	key := slotKey(categoryID, window)
	ticketID := s.current[branchID][key]
	if ticketID == "" {
		return nil, fmt.Errorf("no current ticket")
	}

	var found *models.Ticket
	for i := range s.tickets[branchID] {
		t := &s.tickets[branchID][i]
		if t.ID == ticketID {
			t.Status = models.TicketServed
			copy := *t
			found = &copy
			break
		}
	}
	if found == nil {
		return nil, fmt.Errorf("ticket not found")
	}

	s.current[branchID][key] = ""
	s.persist()
	return found, nil
}

func (s *Store) Recall(branchID, categoryID, window string) (*models.Ticket, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()

	key := slotKey(categoryID, window)
	ticketID, ok := s.current[branchID][key]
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

func (s *Store) RecallByID(branchID, ticketID, categoryID, window string) (*models.Ticket, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	branch, ok := s.findBranch(branchID)
	if !ok {
		return nil, fmt.Errorf("branch not found")
	}
	if !s.categoryExists(branch, categoryID) {
		return nil, fmt.Errorf("category not found")
	}
	if categoryID == regCategoryID && window == "" {
		return nil, fmt.Errorf("window required for registration")
	}

	var found *models.Ticket
	for i := range s.tickets[branchID] {
		t := &s.tickets[branchID][i]
		if t.ID == ticketID {
			if t.CategoryID != categoryID {
				return nil, fmt.Errorf("ticket category mismatch")
			}
			if t.Status != models.TicketCalled {
				return nil, fmt.Errorf("ticket not called")
			}
			found = t
			break
		}
	}
	if found == nil {
		return nil, fmt.Errorf("ticket not found")
	}

	key := slotKey(categoryID, window)
	s.current[branchID][key] = ticketID
	found.Window = window

	copy := *found
	s.persist()
	return &copy, nil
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

func (s *Store) queueStateLocked(branchID, categoryID, window string) models.QueueState {
	waiting := 0
	var currentCode string
	key := slotKey(categoryID, window)
	ticketID := s.current[branchID][key]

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
		Window:        window,
		CurrentTicket: ticketID,
		CurrentCode:   currentCode,
		WaitingCount:  waiting,
		LastNumber:    s.counters[branchID][categoryID],
	}
}

func (s *Store) GetSettings(branchID string) (*models.BranchSettings, bool) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	if _, ok := s.findBranch(branchID); !ok {
		return nil, false
	}
	settings := s.settings[branchID]
	return &settings, true
}

func (s *Store) GetSettingsCompat(branchID string) (*models.BranchSettings, bool) {
	return s.GetSettings(branchID)
}

func (s *Store) UpdateSettings(branchID string, input models.BranchSettings) (*models.BranchSettings, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	if _, ok := s.findBranch(branchID); !ok {
		return nil, fmt.Errorf("branch not found")
	}

	settings := normalizeSettings(input)
	s.settings[branchID] = settings
	s.syncRegWindowsLocked(branchID)
	s.persist()
	return &settings, nil
}

func (s *Store) syncRegWindowsLocked(branchID string) {
	settings := s.settings[branchID]
	for _, w := range settings.RegWindows {
		key := slotKey(regCategoryID, w.ID)
		if _, ok := s.current[branchID][key]; !ok {
			s.current[branchID][key] = ""
		}
	}
}
