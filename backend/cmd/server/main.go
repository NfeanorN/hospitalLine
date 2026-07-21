package main

import (
	"context"
	"log"
	"net/http"
	"os"
	"time"

	"hospitalLine/internal/api"
	"hospitalLine/internal/db"
	"hospitalLine/internal/hub"
	"hospitalLine/internal/models"
	"hospitalLine/internal/store"
)

func main() {
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	h := hub.New()
	dbURL := os.Getenv("DATABASE_URL")

	var queueStore store.QueueStore
	var pgStore *store.PGStore

	if dbURL != "" {
		log.Println("Connecting to PostgreSQL...")
		database, err := db.Connect(context.Background(), dbURL)
		if err != nil {
			log.Fatalf("Failed to connect to database: %v", err)
		}
		defer database.Close()

		pg := store.NewPG(database.Pool)
		if err := pg.SeedDefaultClinic(); err != nil {
			log.Printf("seed warning: %v", err)
		}
		pgStore = pg
		queueStore = pg
		log.Println("Using PostgreSQL store")

		go startDailyReset(pg, h)
	} else {
		log.Println("No DATABASE_URL set, using in-memory store")
		s := store.New()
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
		queueStore = s
	}

	handler := api.NewHandler(queueStore, h, pgStore)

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

	mux.HandleFunc("GET /api/clinics", handler.GetClinics)
	mux.HandleFunc("GET /api/clinics/{clinicID}", handler.GetClinic)
	mux.HandleFunc("POST /api/clinics", handler.CreateClinic)
	mux.HandleFunc("PUT /api/clinics/{clinicID}", handler.UpdateClinic)

	mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) {
		w.Write([]byte("ok"))
	})

	var root http.Handler = mux
	if pgStore != nil {
		root = api.ClinicMiddleware(pgStore)(mux)
	}
	root = corsMiddleware(root)

	log.Printf("HospitalLine API running on http://localhost:%s", port)
	log.Fatal(http.ListenAndServe(":"+port, root))
}

func corsMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type")
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func startDailyReset(pg *store.PGStore, h *hub.Hub) {
	for {
		now := time.Now()
		loc, _ := time.LoadLocation("Asia/Almaty")
		if loc == nil {
			loc = time.FixedZone("Asia/Almaty", 5*3600)
		}
		local := now.In(loc)
		next := time.Date(local.Year(), local.Month(), local.Day()+1, 3, 0, 0, 0, loc)
		if local.Hour() < 3 {
			next = time.Date(local.Year(), local.Month(), local.Day(), 3, 0, 0, 0, loc)
		}
		time.Sleep(time.Until(next))

		ids := pg.ResetDailyQueues()
		for _, id := range ids {
			state, ok := pg.GetBranchState(id)
			if !ok {
				continue
			}
			h.Broadcast(id, models.WSEvent{
				Type:   models.EventStateUpdated,
				Branch: id,
				Data:   state,
			})
		}
		log.Printf("Daily queue reset completed for %d clinics", len(ids))
	}
}
