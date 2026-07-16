package store

import (
	"encoding/json"
	"fmt"
	"log"
	"os"
	"path/filepath"

	"hospitalLine/internal/models"
)

type persistedData struct {
	Tickets        map[string][]models.Ticket       `json:"tickets"`
	Counters       map[string]map[string]int        `json:"counters"`
	Current        map[string]map[string]string     `json:"current"`
	Settings       map[string]models.BranchSettings `json:"settings"`
	LastQueueReset string                           `json:"last_queue_reset"`
}

func dataFilePath() string {
	if path := os.Getenv("DATA_PATH"); path != "" {
		return path
	}
	return filepath.Join("data", "store.json")
}

func (s *Store) loadFromDisk() {
	path := dataFilePath()
	raw, err := os.ReadFile(path)
	if err != nil {
		return
	}

	var data persistedData
	if err := json.Unmarshal(raw, &data); err != nil {
		log.Printf("store: failed to parse %s: %v", path, err)
		return
	}

	if data.Tickets != nil {
		s.tickets = data.Tickets
	}
	if data.Counters != nil {
		s.counters = data.Counters
	}
	if data.Current != nil {
		s.current = data.Current
	}
	if data.Settings != nil {
		for id, settings := range data.Settings {
			s.settings[id] = normalizeSettings(settings)
		}
	}
	s.lastQueueReset = data.LastQueueReset

	for _, b := range s.branches {
		if s.tickets[b.ID] == nil {
			s.tickets[b.ID] = []models.Ticket{}
		}
		if s.counters[b.ID] == nil {
			s.counters[b.ID] = make(map[string]int)
		}
		if s.current[b.ID] == nil {
			s.current[b.ID] = make(map[string]string)
		}
		if _, ok := s.settings[b.ID]; !ok {
			s.settings[b.ID] = defaultSettings()
		}
		for _, c := range b.Categories {
			if _, ok := s.counters[b.ID][c.ID]; !ok {
				s.counters[b.ID][c.ID] = 0
			}
			if c.ID != regCategoryID {
				if _, ok := s.current[b.ID][c.ID]; !ok {
					s.current[b.ID][c.ID] = ""
				}
			}
		}
		s.syncRegWindowsLocked(b.ID)
	}

	if s.migrateTicketLettersLocked() {
		log.Printf("store: migrated ticket letters to T/Z")
		s.persist()
	}

	log.Printf("store: loaded from %s", path)
}

func (s *Store) migrateTicketLettersLocked() bool {
	changed := false
	for branchID, list := range s.tickets {
		for i := range list {
			want := categoryLetter(list[i].CategoryID) + fmt.Sprintf("%d", list[i].Number)
			if list[i].Code != want {
				list[i].Code = want
				changed = true
			}
		}
		s.tickets[branchID] = list
	}
	return changed
}

func (s *Store) saveToDisk() {
	s.mu.RLock()
	data := persistedData{
		Tickets:        s.tickets,
		Counters:       s.counters,
		Current:        s.current,
		Settings:       s.settings,
		LastQueueReset: s.lastQueueReset,
	}
	s.mu.RUnlock()

	path := dataFilePath()
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		log.Printf("store: mkdir failed: %v", err)
		return
	}

	raw, err := json.MarshalIndent(data, "", "  ")
	if err != nil {
		log.Printf("store: marshal failed: %v", err)
		return
	}

	if err := os.WriteFile(path, raw, 0o644); err != nil {
		log.Printf("store: write failed: %v", err)
		return
	}
}

func (s *Store) persist() {
	go s.saveToDisk()
}
