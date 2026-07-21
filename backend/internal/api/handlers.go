package api

import (
	"encoding/json"
	"net/http"

	"hospitalLine/internal/hub"
	"hospitalLine/internal/models"
	"hospitalLine/internal/store"
)

type Handler struct {
	store   store.QueueStore
	hub     *hub.Hub
	pgStore *store.PGStore
}

func NewHandler(s store.QueueStore, h *hub.Hub, pg *store.PGStore) *Handler {
	return &Handler{store: s, hub: h, pgStore: pg}
}

func (h *Handler) GetBranches(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, h.store.GetBranches())
}

func (h *Handler) GetBranchState(w http.ResponseWriter, r *http.Request) {
	branchID := r.PathValue("branchID")
	state, ok := h.store.GetBranchState(branchID)
	if !ok {
		writeError(w, http.StatusNotFound, "branch not found")
		return
	}
	writeJSON(w, state)
}

func (h *Handler) CreateTicket(w http.ResponseWriter, r *http.Request) {
	branchID := r.PathValue("branchID")

	var req models.CreateTicketRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	ticket, err := h.store.CreateTicket(branchID, req.CategoryID, req.PartySize, req.Room)
	if err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}

	h.broadcastState(branchID, models.EventTicketCreated, ticket)
	writeJSON(w, ticket)
}

func (h *Handler) CallNext(w http.ResponseWriter, r *http.Request) {
	branchID := r.PathValue("branchID")

	var req models.CallRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	ticket, err := h.store.CallNext(branchID, req.CategoryID, req.Window)
	if err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}

	h.broadcastState(branchID, models.EventTicketCalled, ticket)
	writeJSON(w, ticket)
}

func (h *Handler) Complete(w http.ResponseWriter, r *http.Request) {
	branchID := r.PathValue("branchID")

	var req models.CallRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	ticket, err := h.store.CompleteCurrent(branchID, req.CategoryID, req.Window)
	if err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}

	h.broadcastState(branchID, models.EventStateUpdated, ticket)
	writeJSON(w, ticket)
}

func (h *Handler) Recall(w http.ResponseWriter, r *http.Request) {
	branchID := r.PathValue("branchID")

	var req models.CallRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	var ticket *models.Ticket
	var err error
	if req.TicketID != "" {
		ticket, err = h.store.RecallByID(branchID, req.TicketID, req.CategoryID, req.Window)
		if err != nil {
			writeError(w, http.StatusBadRequest, err.Error())
			return
		}
		h.broadcastState(branchID, models.EventTicketRecalled, ticket)
		writeJSON(w, ticket)
		return
	}

	ticket, err = h.store.Recall(branchID, req.CategoryID, req.Window)
	if err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}

	h.hub.Broadcast(branchID, models.WSEvent{
		Type:   models.EventTicketRecalled,
		Branch: branchID,
		Data:   ticket,
	})
	writeJSON(w, ticket)
}

func (h *Handler) GetTicket(w http.ResponseWriter, r *http.Request) {
	ticketID := r.PathValue("ticketID")
	ticket, ok := h.store.GetTicket(ticketID)
	if !ok {
		writeError(w, http.StatusNotFound, "ticket not found")
		return
	}

	state, _ := h.store.GetBranchState(ticket.BranchID)
	position := 0
	ahead := 0
	for _, t := range state.Tickets {
		if t.CategoryID != ticket.CategoryID || t.Status != models.TicketWaiting {
			continue
		}
		if t.CreatedAt.Before(ticket.CreatedAt) || (t.CreatedAt.Equal(ticket.CreatedAt) && t.Number < ticket.Number) {
			ahead++
		}
		if t.ID == ticket.ID {
			position = ahead + 1
		}
	}

	writeJSON(w, map[string]interface{}{
		"ticket":   ticket,
		"position": position,
		"ahead":    ahead,
		"queues":   state.Queues,
	})
}

func (h *Handler) GetSettings(w http.ResponseWriter, r *http.Request) {
	branchID := r.PathValue("branchID")
	settings, ok := h.store.GetSettingsCompat(branchID)
	if !ok {
		writeError(w, http.StatusNotFound, "branch not found")
		return
	}
	writeJSON(w, settings)
}

func (h *Handler) UpdateSettings(w http.ResponseWriter, r *http.Request) {
	branchID := r.PathValue("branchID")

	var req models.BranchSettings
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	settings, err := h.store.UpdateSettings(branchID, req)
	if err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}

	h.broadcastState(branchID, models.EventStateUpdated, settings)
	writeJSON(w, settings)
}

// --- Clinic CRUD ---

func (h *Handler) GetClinics(w http.ResponseWriter, r *http.Request) {
	if h.pgStore == nil {
		writeError(w, http.StatusNotImplemented, "postgres not configured")
		return
	}
	clinics, err := h.pgStore.GetClinics()
	if err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}
	if clinics == nil {
		clinics = []models.Clinic{}
	}
	writeJSON(w, clinics)
}

func (h *Handler) GetClinic(w http.ResponseWriter, r *http.Request) {
	if h.pgStore == nil {
		writeError(w, http.StatusNotImplemented, "postgres not configured")
		return
	}
	id := r.PathValue("clinicID")
	clinic, err := h.pgStore.GetClinicByID(id)
	if err != nil {
		writeError(w, http.StatusNotFound, "clinic not found")
		return
	}
	writeJSON(w, clinic)
}

func (h *Handler) CreateClinic(w http.ResponseWriter, r *http.Request) {
	if h.pgStore == nil {
		writeError(w, http.StatusNotImplemented, "postgres not configured")
		return
	}
	var c models.Clinic
	if err := json.NewDecoder(r.Body).Decode(&c); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	if c.Slug == "" || c.ID == "" {
		writeError(w, http.StatusBadRequest, "id and slug required")
		return
	}
	created, err := h.pgStore.CreateClinic(c)
	if err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}

	cats := []models.Category{
		{ID: "a", CodePrefix: "T", NameKK: "Тіркеу", NameRU: "Регистратура", Color: "#2563eb", SortOrder: 0},
		{ID: "b", CodePrefix: "Z", NameKK: "Зертхана", NameRU: "Лаборатория", Color: "#ea580c", SortOrder: 1},
	}
	for _, cat := range cats {
		h.pgStore.UpsertCategory(c.ID, cat)
	}

	def := models.BranchSettings{
		BranchNameKK:   c.NameKK,
		BranchNameRU:   c.NameRU,
		CatRegKK:       "Тіркеу",
		CatRegRU:       "Регистратура",
		CatLabKK:       "Зертхана",
		CatLabRU:       "Лаборатория",
		PrintBranchKK:  c.NameKK,
		PrintBranchRU:  c.NameRU,
		PrintWelcomeKK: "Қош келдіңіз",
		PrintWelcomeRU: "Добро пожаловать",
		PrintFooterKK:  "Күту залындағы экранда шақыруды күтіңіз",
		PrintFooterRU:  "Ожидайте вызова на экране в зале ожидания",
		RegWindows:     []models.CabinetItem{{ID: "1", Name: "1"}, {ID: "2", Name: "2"}, {ID: "3", Name: "3"}},
		LabRooms:       []models.CabinetItem{{ID: "205", Name: "205"}, {ID: "206", Name: "206"}},
	}
	def.BranchNameKK = c.NameKK
	def.BranchNameRU = c.NameRU
	def.PrintBranchKK = c.NameKK
	def.PrintBranchRU = c.NameRU
	h.pgStore.SaveSettings(c.ID, def)

	writeJSON(w, created)
}

func (h *Handler) UpdateClinic(w http.ResponseWriter, r *http.Request) {
	if h.pgStore == nil {
		writeError(w, http.StatusNotImplemented, "postgres not configured")
		return
	}
	id := r.PathValue("clinicID")
	var c models.Clinic
	if err := json.NewDecoder(r.Body).Decode(&c); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	c.ID = id
	updated, err := h.pgStore.UpdateClinic(c)
	if err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, updated)
}

// --- helpers ---

func (h *Handler) broadcastState(branchID string, eventType models.EventType, data interface{}) {
	state, _ := h.store.GetBranchState(branchID)
	h.hub.Broadcast(branchID, models.WSEvent{
		Type:   eventType,
		Branch: branchID,
		Data:   state,
	})
	h.hub.Broadcast(branchID, models.WSEvent{
		Type:   models.EventStateUpdated,
		Branch: branchID,
		Data:   state,
	})
}

func writeJSON(w http.ResponseWriter, data interface{}) {
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(data)
}

func writeError(w http.ResponseWriter, status int, message string) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(map[string]string{"error": message})
}
