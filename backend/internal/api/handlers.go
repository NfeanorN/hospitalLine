package api

import (
	"encoding/json"
	"net/http"

	"hospitalLine/internal/hub"
	"hospitalLine/internal/models"
	"hospitalLine/internal/store"
)

type Handler struct {
	store *store.Store
	hub   *hub.Hub
}

func NewHandler(s *store.Store, h *hub.Hub) *Handler {
	return &Handler{store: s, hub: h}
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
	settings, ok := h.store.GetSettings(branchID)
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
