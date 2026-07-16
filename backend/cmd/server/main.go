package main

import (
	"log"
	"net/http"
	"os"

	"hospitalLine/internal/api"
	"hospitalLine/internal/hub"
	"hospitalLine/internal/models"
	"hospitalLine/internal/store"
)

func main() {
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	s := store.New()
	h := hub.New()
	handler := api.NewHandler(s, h)

	s.StartDailyResetWatcher(func(branchIDs []string) {
		for _, branchID := range branchIDs {
			state, ok := s.GetBranchState(branchID)
			if !ok {
				continue
			}
			h.Broadcast(branchID, models.WSEvent{
				Type:   models.EventStateUpdated,
				Branch: branchID,
				Data:   state,
			})
		}
	})

	mux := http.NewServeMux()

	mux.HandleFunc("GET /api/branches", handler.GetBranches)
	mux.HandleFunc("GET /api/branches/{branchID}/state", handler.GetBranchState)
	mux.HandleFunc("POST /api/branches/{branchID}/tickets", handler.CreateTicket)
	mux.HandleFunc("POST /api/branches/{branchID}/call", handler.CallNext)
	mux.HandleFunc("POST /api/branches/{branchID}/complete", handler.Complete)
	mux.HandleFunc("POST /api/branches/{branchID}/recall", handler.Recall)
	mux.HandleFunc("GET /api/branches/{branchID}/settings", handler.GetSettings)
	mux.HandleFunc("PUT /api/branches/{branchID}/settings", handler.UpdateSettings)
	mux.HandleFunc("GET /api/tickets/{ticketID}", handler.GetTicket)
	mux.HandleFunc("GET /ws", handler.HandleWebSocket)

	mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) {
		w.Write([]byte("ok"))
	})

	cors := corsMiddleware(mux)

	log.Printf("HospitalLine API running on http://localhost:%s", port)
	log.Fatal(http.ListenAndServe(":"+port, cors))
}

func corsMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type")
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}
