package api

import (
	"net/http"
	"time"

	"github.com/gorilla/websocket"

	"hospitalLine/internal/hub"
	"hospitalLine/internal/models"
)

var upgrader = websocket.Upgrader{
	CheckOrigin: func(r *http.Request) bool { return true },
}

func (h *Handler) HandleWebSocket(w http.ResponseWriter, r *http.Request) {
	branchID := r.URL.Query().Get("branch_id")
	if branchID == "" {
		branchID = "1"
	}

	conn, err := upgrader.Upgrade(w, r, nil)
	if err != nil {
		return
	}

	client := &hub.Client{
		BranchID: branchID,
		Send:     make(chan []byte, 64),
	}

	h.hub.Register(branchID, client)

	if state, ok := h.store.GetBranchState(branchID); ok {
		h.hub.Broadcast(branchID, models.WSEvent{
			Type:   models.EventStateUpdated,
			Branch: branchID,
			Data:   state,
		})
	}

	go h.writePump(conn, client)
	h.readPump(conn, branchID, client)
}

func (h *Handler) writePump(conn *websocket.Conn, client *hub.Client) {
	ticker := time.NewTicker(30 * time.Second)
	defer func() {
		ticker.Stop()
		conn.Close()
	}()

	for {
		select {
		case message, ok := <-client.Send:
			if !ok {
				conn.WriteMessage(websocket.CloseMessage, []byte{})
				return
			}
			if err := conn.WriteMessage(websocket.TextMessage, message); err != nil {
				return
			}
		case <-ticker.C:
			if err := conn.WriteMessage(websocket.PingMessage, nil); err != nil {
				return
			}
		}
	}
}

func (h *Handler) readPump(conn *websocket.Conn, branchID string, client *hub.Client) {
	defer func() {
		h.hub.Unregister(branchID, client)
		conn.Close()
	}()

	conn.SetReadLimit(512)
	conn.SetPongHandler(func(string) error {
		return nil
	})

	for {
		if _, _, err := conn.ReadMessage(); err != nil {
			break
		}
	}
}
