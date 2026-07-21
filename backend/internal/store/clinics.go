package store

import (
	"fmt"
	"strings"
	"time"

	"hospitalLine/internal/models"
)

func defaultCategories() []models.Category {
	return []models.Category{
		{ID: regCategoryID, Label: "Регистратура", Color: "#2563eb"},
		{ID: labCategoryID, Label: "Лаборатория", Color: "#ea580c"},
	}
}

func defaultClinics() []models.Clinic {
	now := time.Now()
	return []models.Clinic{
		{ID: "1", Slug: "pol1", NameKK: "1-филиал — Орталық", NameRU: "Филиал №1 — Центральный", CreatedAt: now},
		{ID: "2", Slug: "pol2", NameKK: "2-филиал — Солтүстік", NameRU: "Филиал №2 — Северный", CreatedAt: now},
		{ID: "3", Slug: "pol3", NameKK: "3-филиал — Оңтүстік", NameRU: "Филиал №3 — Южный", CreatedAt: now},
	}
}

func clinicToBranch(c models.Clinic) models.Branch {
	return models.Branch{
		ID:         c.ID,
		Slug:       c.Slug,
		Name:       c.NameRU,
		NameKK:     c.NameKK,
		NameRU:     c.NameRU,
		Address:    c.Address,
		Categories: defaultCategories(),
	}
}

func (s *Store) syncBranchesFromClinicsLocked() {
	s.branches = make([]models.Branch, 0, len(s.clinics))
	for _, c := range s.clinics {
		s.branches = append(s.branches, clinicToBranch(c))
	}
}

func (s *Store) initClinicStateLocked(id string) {
	if s.tickets[id] == nil {
		s.tickets[id] = []models.Ticket{}
	}
	if s.counters[id] == nil {
		s.counters[id] = make(map[string]int)
	}
	if s.current[id] == nil {
		s.current[id] = make(map[string]string)
	}
	if _, ok := s.settings[id]; !ok {
		def := defaultSettings()
		for _, c := range s.clinics {
			if c.ID == id {
				def.BranchNameKK = c.NameKK
				def.BranchNameRU = c.NameRU
				def.PrintBranchKK = c.NameKK
				def.PrintBranchRU = c.NameRU
				break
			}
		}
		s.settings[id] = def
	}
	for _, cat := range defaultCategories() {
		if _, ok := s.counters[id][cat.ID]; !ok {
			s.counters[id][cat.ID] = 0
		}
		if cat.ID != regCategoryID {
			if _, ok := s.current[id][cat.ID]; !ok {
				s.current[id][cat.ID] = ""
			}
		}
	}
	s.syncRegWindowsLocked(id)
}

func (s *Store) GetClinics() ([]models.Clinic, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	out := make([]models.Clinic, len(s.clinics))
	copy(out, s.clinics)
	return out, nil
}

func (s *Store) GetClinicByID(id string) (*models.Clinic, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	for _, c := range s.clinics {
		if c.ID == id {
			copy := c
			return &copy, nil
		}
	}
	return nil, fmt.Errorf("clinic not found")
}

func (s *Store) GetClinicBySlug(slug string) (*models.Clinic, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	slug = strings.TrimSpace(strings.ToLower(slug))
	for _, c := range s.clinics {
		if strings.ToLower(c.Slug) == slug {
			copy := c
			return &copy, nil
		}
	}
	return nil, fmt.Errorf("clinic not found")
}

func (s *Store) CreateClinic(input models.Clinic) (*models.Clinic, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	input.Slug = strings.TrimSpace(strings.ToLower(input.Slug))
	if input.Slug == "" {
		return nil, fmt.Errorf("slug required")
	}
	for _, c := range s.clinics {
		if strings.ToLower(c.Slug) == input.Slug {
			return nil, fmt.Errorf("slug already exists")
		}
	}

	id := input.ID
	if id == "" {
		maxID := 0
		for _, c := range s.clinics {
			var n int
			if _, err := fmt.Sscanf(c.ID, "%d", &n); err == nil && n > maxID {
				maxID = n
			}
		}
		id = fmt.Sprintf("%d", maxID+1)
	}
	for _, c := range s.clinics {
		if c.ID == id {
			return nil, fmt.Errorf("clinic id already exists")
		}
	}

	created := models.Clinic{
		ID:        id,
		Slug:      input.Slug,
		NameKK:    strings.TrimSpace(input.NameKK),
		NameRU:    strings.TrimSpace(input.NameRU),
		Address:   strings.TrimSpace(input.Address),
		CreatedAt: time.Now(),
	}
	if created.NameRU == "" {
		created.NameRU = created.Slug
	}
	if created.NameKK == "" {
		created.NameKK = created.NameRU
	}

	s.clinics = append(s.clinics, created)
	s.syncBranchesFromClinicsLocked()
	s.initClinicStateLocked(created.ID)
	s.persist()
	return &created, nil
}

func (s *Store) UpdateClinic(input models.Clinic) (*models.Clinic, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	input.Slug = strings.TrimSpace(strings.ToLower(input.Slug))
	if input.Slug == "" {
		return nil, fmt.Errorf("slug required")
	}

	var found *models.Clinic
	for i, c := range s.clinics {
		if c.ID != input.ID {
			if strings.ToLower(c.Slug) == input.Slug {
				return nil, fmt.Errorf("slug already exists")
			}
			continue
		}
		c.Slug = input.Slug
		c.NameKK = strings.TrimSpace(input.NameKK)
		c.NameRU = strings.TrimSpace(input.NameRU)
		c.Address = strings.TrimSpace(input.Address)
		if c.NameRU == "" {
			c.NameRU = c.Slug
		}
		if c.NameKK == "" {
			c.NameKK = c.NameRU
		}
		s.clinics[i] = c
		found = &s.clinics[i]

		settings := s.settings[c.ID]
		settings.BranchNameKK = c.NameKK
		settings.BranchNameRU = c.NameRU
		if strings.TrimSpace(settings.PrintBranchKK) == "" || settings.PrintBranchKK == defaultSettings().PrintBranchKK {
			settings.PrintBranchKK = c.NameKK
		}
		if strings.TrimSpace(settings.PrintBranchRU) == "" || settings.PrintBranchRU == defaultSettings().PrintBranchRU {
			settings.PrintBranchRU = c.NameRU
		}
		s.settings[c.ID] = normalizeSettings(settings)
		break
	}
	if found == nil {
		return nil, fmt.Errorf("clinic not found")
	}

	s.syncBranchesFromClinicsLocked()
	s.persist()
	return found, nil
}
