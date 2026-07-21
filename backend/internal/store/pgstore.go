package store

import (
	"context"
	"fmt"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"hospitalLine/internal/models"
)

type PGStore struct {
	pool *pgxpool.Pool
}

func NewPG(pool *pgxpool.Pool) *PGStore {
	return &PGStore{pool: pool}
}

func (s *PGStore) ctx() context.Context {
	return context.Background()
}

// --- Clinic CRUD ---

func (s *PGStore) GetClinics() ([]models.Clinic, error) {
	rows, err := s.pool.Query(s.ctx(),
		`SELECT id, slug, name_kk, name_ru, address, created_at FROM clinics ORDER BY created_at`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []models.Clinic
	for rows.Next() {
		var c models.Clinic
		if err := rows.Scan(&c.ID, &c.Slug, &c.NameKK, &c.NameRU, &c.Address, &c.CreatedAt); err != nil {
			return nil, err
		}
		out = append(out, c)
	}
	return out, nil
}

func (s *PGStore) GetClinicBySlug(slug string) (*models.Clinic, error) {
	var c models.Clinic
	err := s.pool.QueryRow(s.ctx(),
		`SELECT id, slug, name_kk, name_ru, address, created_at FROM clinics WHERE slug=$1`, slug).
		Scan(&c.ID, &c.Slug, &c.NameKK, &c.NameRU, &c.Address, &c.CreatedAt)
	if err != nil {
		return nil, err
	}
	return &c, nil
}

func (s *PGStore) GetClinicByID(id string) (*models.Clinic, error) {
	var c models.Clinic
	err := s.pool.QueryRow(s.ctx(),
		`SELECT id, slug, name_kk, name_ru, address, created_at FROM clinics WHERE id=$1`, id).
		Scan(&c.ID, &c.Slug, &c.NameKK, &c.NameRU, &c.Address, &c.CreatedAt)
	if err != nil {
		return nil, err
	}
	return &c, nil
}

func (s *PGStore) CreateClinic(c models.Clinic) (*models.Clinic, error) {
	err := s.pool.QueryRow(s.ctx(),
		`INSERT INTO clinics (id, slug, name_kk, name_ru, address) VALUES ($1,$2,$3,$4,$5) RETURNING created_at`,
		c.ID, c.Slug, c.NameKK, c.NameRU, c.Address).Scan(&c.CreatedAt)
	if err != nil {
		return nil, err
	}
	return &c, nil
}

func (s *PGStore) UpdateClinic(c models.Clinic) (*models.Clinic, error) {
	_, err := s.pool.Exec(s.ctx(),
		`UPDATE clinics SET slug=$2, name_kk=$3, name_ru=$4, address=$5 WHERE id=$1`,
		c.ID, c.Slug, c.NameKK, c.NameRU, c.Address)
	if err != nil {
		return nil, err
	}
	return s.GetClinicByID(c.ID)
}

// --- Categories ---

func (s *PGStore) GetCategories(clinicID string) ([]models.Category, error) {
	rows, err := s.pool.Query(s.ctx(),
		`SELECT id, code_prefix, name_kk, name_ru, color, sort_order FROM categories WHERE clinic_id=$1 ORDER BY sort_order`, clinicID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []models.Category
	for rows.Next() {
		var c models.Category
		if err := rows.Scan(&c.ID, &c.CodePrefix, &c.NameKK, &c.NameRU, &c.Color, &c.SortOrder); err != nil {
			return nil, err
		}
		out = append(out, c)
	}
	return out, nil
}

func (s *PGStore) UpsertCategory(clinicID string, c models.Category) error {
	_, err := s.pool.Exec(s.ctx(),
		`INSERT INTO categories (id, clinic_id, code_prefix, name_kk, name_ru, color, sort_order)
		 VALUES ($1,$2,$3,$4,$5,$6,$7)
		 ON CONFLICT (clinic_id, id) DO UPDATE SET code_prefix=$3, name_kk=$4, name_ru=$5, color=$6, sort_order=$7`,
		c.ID, clinicID, c.CodePrefix, c.NameKK, c.NameRU, c.Color, c.SortOrder)
	return err
}

// --- Rooms ---

func (s *PGStore) GetRooms(clinicID, categoryID string) ([]models.Room, error) {
	rows, err := s.pool.Query(s.ctx(),
		`SELECT id, name, sort_order FROM rooms WHERE clinic_id=$1 AND category_id=$2 ORDER BY sort_order`,
		clinicID, categoryID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []models.Room
	for rows.Next() {
		var r models.Room
		if err := rows.Scan(&r.ID, &r.Name, &r.SortOrder); err != nil {
			return nil, err
		}
		r.CategoryID = categoryID
		out = append(out, r)
	}
	return out, nil
}

// --- Windows ---

func (s *PGStore) GetWindows(clinicID, categoryID string) ([]models.Window, error) {
	rows, err := s.pool.Query(s.ctx(),
		`SELECT id, name, sort_order FROM windows WHERE clinic_id=$1 AND category_id=$2 ORDER BY sort_order`,
		clinicID, categoryID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []models.Window
	for rows.Next() {
		var w models.Window
		if err := rows.Scan(&w.ID, &w.Name, &w.SortOrder); err != nil {
			return nil, err
		}
		w.CategoryID = categoryID
		out = append(out, w)
	}
	return out, nil
}

// --- Settings ---

func (s *PGStore) GetSettings(clinicID string) (models.BranchSettings, error) {
	rows, err := s.pool.Query(s.ctx(),
		`SELECT key, value FROM settings WHERE clinic_id=$1`, clinicID)
	if err != nil {
		return models.BranchSettings{}, err
	}
	defer rows.Close()
	kv := make(map[string]string)
	for rows.Next() {
		var k, v string
		if err := rows.Scan(&k, &v); err != nil {
			return models.BranchSettings{}, err
		}
		kv[k] = v
	}
	return settingsFromKV(kv, clinicID, s)
}

func (s *PGStore) SaveSettings(clinicID string, settings models.BranchSettings) error {
	kv := settingsToKV(settings)
	tx, err := s.pool.Begin(s.ctx())
	if err != nil {
		return err
	}
	defer tx.Rollback(s.ctx())

	for k, v := range kv {
		_, err := tx.Exec(s.ctx(),
			`INSERT INTO settings (clinic_id, key, value) VALUES ($1,$2,$3)
			 ON CONFLICT (clinic_id, key) DO UPDATE SET value=$3`,
			clinicID, k, v)
		if err != nil {
			return err
		}
	}

	if err := s.syncRoomsAndWindows(tx, clinicID, settings); err != nil {
		return err
	}

	return tx.Commit(s.ctx())
}

func (s *PGStore) syncRoomsAndWindows(tx pgx.Tx, clinicID string, settings models.BranchSettings) error {
	_, err := tx.Exec(s.ctx(), `DELETE FROM windows WHERE clinic_id=$1 AND category_id='a'`, clinicID)
	if err != nil {
		return err
	}
	for i, w := range settings.RegWindows {
		_, err := tx.Exec(s.ctx(),
			`INSERT INTO windows (id, clinic_id, category_id, name, sort_order) VALUES ($1,$2,'a',$3,$4)`,
			w.ID, clinicID, w.Name, i)
		if err != nil {
			return err
		}
	}

	_, err = tx.Exec(s.ctx(), `DELETE FROM rooms WHERE clinic_id=$1 AND category_id='b'`, clinicID)
	if err != nil {
		return err
	}
	for i, r := range settings.LabRooms {
		_, err := tx.Exec(s.ctx(),
			`INSERT INTO rooms (id, clinic_id, category_id, name, sort_order) VALUES ($1,$2,'b',$3,$4)`,
			r.ID, clinicID, r.Name, i)
		if err != nil {
			return err
		}
	}
	return nil
}

// --- Branches (compatibility layer) ---

func (s *PGStore) GetBranches() []models.Branch {
	clinics, err := s.GetClinics()
	if err != nil {
		return nil
	}
	var branches []models.Branch
	for _, c := range clinics {
		cats, _ := s.GetCategories(c.ID)
		branch := models.Branch{
			ID:       c.ID,
			Slug:     c.Slug,
			Name:     c.NameRU,
			NameKK:   c.NameKK,
			NameRU:   c.NameRU,
			Address:  c.Address,
		}
		for _, cat := range cats {
			branch.Categories = append(branch.Categories, models.Category{
				ID:    cat.ID,
				Label: cat.NameRU,
				Color: cat.Color,
			})
		}
		branches = append(branches, branch)
	}
	return branches
}

func (s *PGStore) GetBranch(id string) (*models.Branch, bool) {
	for _, b := range s.GetBranches() {
		if b.ID == id {
			return &b, true
		}
	}
	return nil, false
}

func (s *PGStore) GetBranchState(clinicID string) (*models.BranchState, bool) {
	branch, ok := s.GetBranch(clinicID)
	if !ok {
		return nil, false
	}

	tickets := s.getActiveTickets(clinicID)
	currentMap := s.getCurrentMap(clinicID)

	var queues []models.QueueState
	for _, cat := range branch.Categories {
		if cat.ID == regCategoryID {
			windows, _ := s.GetWindows(clinicID, regCategoryID)
			for _, w := range windows {
				queues = append(queues, s.buildQueueState(clinicID, cat.ID, w.ID, tickets, currentMap))
			}
		} else {
			queues = append(queues, s.buildQueueState(clinicID, cat.ID, "", tickets, currentMap))
		}
	}

	return &models.BranchState{
		BranchID: clinicID,
		Queues:   queues,
		Tickets:  tickets,
	}, true
}

func (s *PGStore) getActiveTickets(clinicID string) []models.Ticket {
	rows, err := s.pool.Query(s.ctx(),
		`SELECT id, clinic_id, category_id, number, code, party_size, room, "window", status, created_at, called_at
		 FROM tickets WHERE clinic_id=$1 AND status IN ('waiting','called')
		 ORDER BY created_at`, clinicID)
	if err != nil {
		return nil
	}
	defer rows.Close()
	var out []models.Ticket
	for rows.Next() {
		var t models.Ticket
		if err := rows.Scan(&t.ID, &t.BranchID, &t.CategoryID, &t.Number, &t.Code,
			&t.PartySize, &t.Room, &t.Window, &t.Status, &t.CreatedAt, &t.CalledAt); err != nil {
			continue
		}
		out = append(out, t)
	}
	if out == nil {
		out = []models.Ticket{}
	}
	return out
}

func (s *PGStore) getCurrentMap(clinicID string) map[string]string {
	rows, err := s.pool.Query(s.ctx(),
		`SELECT slot_key, ticket_id FROM current_tickets WHERE clinic_id=$1`, clinicID)
	if err != nil {
		return make(map[string]string)
	}
	defer rows.Close()
	m := make(map[string]string)
	for rows.Next() {
		var k, v string
		if err := rows.Scan(&k, &v); err != nil {
			continue
		}
		m[k] = v
	}
	return m
}

func (s *PGStore) buildQueueState(clinicID, categoryID, window string, tickets []models.Ticket, currentMap map[string]string) models.QueueState {
	key := slotKey(categoryID, window)
	ticketID := currentMap[key]
	waiting := 0
	var currentCode string
	for _, t := range tickets {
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
	counter := s.getCounter(clinicID, categoryID)
	return models.QueueState{
		CategoryID:    categoryID,
		Window:        window,
		CurrentTicket: ticketID,
		CurrentCode:   currentCode,
		WaitingCount:  waiting,
		LastNumber:    counter,
	}
}

func (s *PGStore) getCounter(clinicID, categoryID string) int {
	var v int
	err := s.pool.QueryRow(s.ctx(),
		`SELECT value FROM counters WHERE clinic_id=$1 AND category_id=$2`, clinicID, categoryID).Scan(&v)
	if err != nil {
		return 0
	}
	return v
}

func (s *PGStore) incrementCounter(clinicID, categoryID string) int {
	var v int
	err := s.pool.QueryRow(s.ctx(),
		`INSERT INTO counters (clinic_id, category_id, value) VALUES ($1,$2,1)
		 ON CONFLICT (clinic_id, category_id) DO UPDATE SET value=counters.value+1
		 RETURNING value`, clinicID, categoryID).Scan(&v)
	if err != nil {
		return 0
	}
	return v
}

func (s *PGStore) setCurrent(clinicID, key, ticketID string) {
	s.pool.Exec(s.ctx(),
		`INSERT INTO current_tickets (clinic_id, slot_key, ticket_id) VALUES ($1,$2,$3)
		 ON CONFLICT (clinic_id, slot_key) DO UPDATE SET ticket_id=$3`,
		clinicID, key, ticketID)
}

func (s *PGStore) getCurrent(clinicID, key string) string {
	var v string
	err := s.pool.QueryRow(s.ctx(),
		`SELECT ticket_id FROM current_tickets WHERE clinic_id=$1 AND slot_key=$2`, clinicID, key).Scan(&v)
	if err != nil {
		return ""
	}
	return v
}

// --- Ticket operations ---

func (s *PGStore) CreateTicket(clinicID, categoryID string, partySize int, room string) (*models.Ticket, error) {
	_, ok := s.GetBranch(clinicID)
	if !ok {
		return nil, fmt.Errorf("branch not found")
	}
	if partySize < 1 {
		partySize = 1
	}
	if categoryID == labCategoryID && room == "" {
		return nil, fmt.Errorf("room required for laboratory")
	}

	num := s.incrementCounter(clinicID, categoryID)
	prefix := s.getCategoryPrefix(clinicID, categoryID)
	code := fmt.Sprintf("%s%d", prefix, num)
	id := fmt.Sprintf("%s-%s-%d", clinicID, categoryID, num)

	t := models.Ticket{
		ID:         id,
		BranchID:   clinicID,
		CategoryID: categoryID,
		Number:     num,
		Code:       code,
		PartySize:  partySize,
		Room:       room,
		Status:     models.TicketWaiting,
		CreatedAt:  time.Now(),
	}

	_, err := s.pool.Exec(s.ctx(),
		`INSERT INTO tickets (id, clinic_id, category_id, number, code, party_size, room, status, created_at)
		 VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
		t.ID, t.BranchID, t.CategoryID, t.Number, t.Code, t.PartySize, t.Room, t.Status, t.CreatedAt)
	if err != nil {
		return nil, err
	}
	return &t, nil
}

func (s *PGStore) getCategoryPrefix(clinicID, categoryID string) string {
	var prefix string
	err := s.pool.QueryRow(s.ctx(),
		`SELECT code_prefix FROM categories WHERE clinic_id=$1 AND id=$2`, clinicID, categoryID).Scan(&prefix)
	if err != nil || prefix == "" {
		return categoryLetter(categoryID)
	}
	return prefix
}

func (s *PGStore) CallNext(clinicID, categoryID, window string) (*models.Ticket, error) {
	if categoryID == regCategoryID && window == "" {
		return nil, fmt.Errorf("window required for registration")
	}

	var t models.Ticket
	err := s.pool.QueryRow(s.ctx(),
		`UPDATE tickets SET status='called', called_at=now(), "window"=$3
		 WHERE id = (SELECT id FROM tickets WHERE clinic_id=$1 AND category_id=$2 AND status='waiting' ORDER BY created_at LIMIT 1)
		 RETURNING id, clinic_id, category_id, number, code, party_size, room, "window", status, created_at, called_at`,
		clinicID, categoryID, window).
		Scan(&t.ID, &t.BranchID, &t.CategoryID, &t.Number, &t.Code, &t.PartySize, &t.Room, &t.Window, &t.Status, &t.CreatedAt, &t.CalledAt)
	if err != nil {
		return nil, fmt.Errorf("no waiting tickets")
	}

	key := slotKey(categoryID, window)
	s.setCurrent(clinicID, key, t.ID)
	return &t, nil
}

func (s *PGStore) CompleteCurrent(clinicID, categoryID, window string) (*models.Ticket, error) {
	if categoryID == regCategoryID && window == "" {
		return nil, fmt.Errorf("window required for registration")
	}

	key := slotKey(categoryID, window)
	ticketID := s.getCurrent(clinicID, key)
	if ticketID == "" {
		return nil, fmt.Errorf("no current ticket")
	}

	var t models.Ticket
	err := s.pool.QueryRow(s.ctx(),
		`UPDATE tickets SET status='served', served_at=now()
		 WHERE id=$1
		 RETURNING id, clinic_id, category_id, number, code, party_size, room, "window", status, created_at, called_at`,
		ticketID).
		Scan(&t.ID, &t.BranchID, &t.CategoryID, &t.Number, &t.Code, &t.PartySize, &t.Room, &t.Window, &t.Status, &t.CreatedAt, &t.CalledAt)
	if err != nil {
		return nil, fmt.Errorf("ticket not found")
	}

	s.setCurrent(clinicID, key, "")
	return &t, nil
}

func (s *PGStore) Recall(clinicID, categoryID, window string) (*models.Ticket, error) {
	key := slotKey(categoryID, window)
	ticketID := s.getCurrent(clinicID, key)
	if ticketID == "" {
		return nil, fmt.Errorf("no current ticket")
	}
	return s.getTicketByID(ticketID)
}

func (s *PGStore) RecallByID(clinicID, ticketID, categoryID, window string) (*models.Ticket, error) {
	if categoryID == regCategoryID && window == "" {
		return nil, fmt.Errorf("window required for registration")
	}
	t, err := s.getTicketByID(ticketID)
	if err != nil {
		return nil, err
	}
	if t.CategoryID != categoryID {
		return nil, fmt.Errorf("ticket category mismatch")
	}
	if t.Status != models.TicketCalled {
		return nil, fmt.Errorf("ticket not called")
	}
	key := slotKey(categoryID, window)
	s.setCurrent(clinicID, key, ticketID)
	if window != "" {
		s.pool.Exec(s.ctx(), `UPDATE tickets SET "window"=$2 WHERE id=$1`, ticketID, window)
		t.Window = window
	}
	return t, nil
}

func (s *PGStore) GetTicket(ticketID string) (*models.Ticket, bool) {
	t, err := s.getTicketByID(ticketID)
	if err != nil {
		return nil, false
	}
	return t, true
}

func (s *PGStore) getTicketByID(ticketID string) (*models.Ticket, error) {
	var t models.Ticket
	err := s.pool.QueryRow(s.ctx(),
		`SELECT id, clinic_id, category_id, number, code, party_size, room, "window", status, created_at, called_at
		 FROM tickets WHERE id=$1`, ticketID).
		Scan(&t.ID, &t.BranchID, &t.CategoryID, &t.Number, &t.Code, &t.PartySize, &t.Room, &t.Window, &t.Status, &t.CreatedAt, &t.CalledAt)
	if err != nil {
		return nil, fmt.Errorf("ticket not found")
	}
	return &t, nil
}

// --- Settings KV helpers ---

func settingsToKV(s models.BranchSettings) map[string]string {
	return map[string]string{
		"branch_name_kk":      s.BranchNameKK,
		"branch_name_ru":      s.BranchNameRU,
		"cat_reg_kk":          s.CatRegKK,
		"cat_reg_ru":          s.CatRegRU,
		"cat_lab_kk":          s.CatLabKK,
		"cat_lab_ru":          s.CatLabRU,
		"print_branch_name_kk": s.PrintBranchKK,
		"print_branch_name_ru": s.PrintBranchRU,
		"print_welcome_kk":    s.PrintWelcomeKK,
		"print_welcome_ru":    s.PrintWelcomeRU,
		"print_footer_kk":     s.PrintFooterKK,
		"print_footer_ru":     s.PrintFooterRU,
	}
}

func settingsFromKV(kv map[string]string, clinicID string, s *PGStore) (models.BranchSettings, error) {
	def := defaultSettings()
	get := func(key, fallback string) string {
		if v, ok := kv[key]; ok && strings.TrimSpace(v) != "" {
			return v
		}
		return fallback
	}

	windows, _ := s.GetWindows(clinicID, regCategoryID)
	rooms, _ := s.GetRooms(clinicID, labCategoryID)

	var regWindows []models.CabinetItem
	for _, w := range windows {
		regWindows = append(regWindows, models.CabinetItem{ID: w.ID, Name: w.Name})
	}
	if len(regWindows) == 0 {
		regWindows = def.RegWindows
	}

	var labRooms []models.CabinetItem
	for _, r := range rooms {
		labRooms = append(labRooms, models.CabinetItem{ID: r.ID, Name: r.Name})
	}
	if len(labRooms) == 0 {
		labRooms = def.LabRooms
	}

	return models.BranchSettings{
		BranchNameKK:  get("branch_name_kk", def.BranchNameKK),
		BranchNameRU:  get("branch_name_ru", def.BranchNameRU),
		CatRegKK:      get("cat_reg_kk", def.CatRegKK),
		CatRegRU:      get("cat_reg_ru", def.CatRegRU),
		CatLabKK:      get("cat_lab_kk", def.CatLabKK),
		CatLabRU:      get("cat_lab_ru", def.CatLabRU),
		PrintBranchKK: get("print_branch_name_kk", def.PrintBranchKK),
		PrintBranchRU: get("print_branch_name_ru", def.PrintBranchRU),
		PrintWelcomeKK: get("print_welcome_kk", def.PrintWelcomeKK),
		PrintWelcomeRU: get("print_welcome_ru", def.PrintWelcomeRU),
		PrintFooterKK: get("print_footer_kk", def.PrintFooterKK),
		PrintFooterRU: get("print_footer_ru", def.PrintFooterRU),
		RegWindows:    regWindows,
		LabRooms:      labRooms,
	}, nil
}

// --- Daily reset ---

func (s *PGStore) ResetDailyQueues() []string {
	clinics, err := s.GetClinics()
	if err != nil {
		return nil
	}
	var ids []string
	for _, c := range clinics {
		s.pool.Exec(s.ctx(), `DELETE FROM tickets WHERE clinic_id=$1`, c.ID)
		s.pool.Exec(s.ctx(), `DELETE FROM current_tickets WHERE clinic_id=$1`, c.ID)
		s.pool.Exec(s.ctx(), `UPDATE counters SET value=0 WHERE clinic_id=$1`, c.ID)
		ids = append(ids, c.ID)
	}
	return ids
}

// --- UpdateSettings (compatibility) ---

func (s *PGStore) UpdateSettings(clinicID string, input models.BranchSettings) (*models.BranchSettings, error) {
	_, ok := s.GetBranch(clinicID)
	if !ok {
		return nil, fmt.Errorf("branch not found")
	}
	normalized := normalizeSettings(input)
	if err := s.SaveSettings(clinicID, normalized); err != nil {
		return nil, err
	}
	return &normalized, nil
}

// --- GetSettings compatibility ---

func (s *PGStore) GetSettingsCompat(clinicID string) (*models.BranchSettings, bool) {
	_, ok := s.GetBranch(clinicID)
	if !ok {
		return nil, false
	}
	settings, err := s.GetSettings(clinicID)
	if err != nil {
		def := defaultSettings()
		return &def, true
	}
	return &settings, true
}

// --- Seed default clinic ---

func (s *PGStore) SeedDefaultClinic() error {
	clinics, err := s.GetClinics()
	if err != nil {
		return err
	}
	if len(clinics) > 0 {
		return nil
	}

	c := models.Clinic{
		ID:      "1",
		Slug:    "pol1",
		NameKK:  "1-филиал — Орталық",
		NameRU:  "Филиал №1 — Центральный",
		Address: "",
	}
	if _, err := s.CreateClinic(c); err != nil {
		return err
	}

	cats := []models.Category{
		{ID: "a", CodePrefix: "T", NameKK: "Тіркеу", NameRU: "Регистратура", Color: "#2563eb", SortOrder: 0},
		{ID: "b", CodePrefix: "Z", NameKK: "Зертхана", NameRU: "Лаборатория", Color: "#ea580c", SortOrder: 1},
	}
	for _, cat := range cats {
		if err := s.UpsertCategory(c.ID, cat); err != nil {
			return err
		}
	}

	def := defaultSettings()
	return s.SaveSettings(c.ID, def)
}
