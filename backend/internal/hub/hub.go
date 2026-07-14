package hub

import (
	"encoding/json"
	"sync"

	"hospitalLine/internal/models"
)

type Hub struct {
	mu      sync.RWMutex
	clients map[string]map[*Client]bool
}

type Client struct {
	BranchID string
	Send     chan []byte
}

func New() *Hub {
	return &Hub{
		clients: make(map[string]map[*Client]bool),
	}
}

func (h *Hub) Register(branchID string, client *Client) {
	h.mu.Lock()
	defer h.mu.Unlock()
	if h.clients[branchID] == nil {
		h.clients[branchID] = make(map[*Client]bool)
	}
	h.clients[branchID][client] = true
}

func (h *Hub) Unregister(branchID string, client *Client) {
	h.mu.Lock()
	defer h.mu.Unlock()
	if clients, ok := h.clients[branchID]; ok {
		delete(clients, client)
		close(client.Send)
		if len(clients) == 0 {
			delete(h.clients, branchID)
		}
	}
}

func (h *Hub) Broadcast(branchID string, event models.WSEvent) {
	payload, err := json.Marshal(event)
	if err != nil {
		return
	}

	h.mu.RLock()
	defer h.mu.RUnlock()

	for client := range h.clients[branchID] {
		select {
		case client.Send <- payload:
		default:
		}
	}
}
