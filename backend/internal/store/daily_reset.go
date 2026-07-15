package store

import (
	"log"
	"time"

	"hospitalLine/internal/models"
)

const resetHour = 3 // 03:00 Asia/Almaty

func queueTZ() *time.Location {
	loc, err := time.LoadLocation("Asia/Almaty")
	if err != nil {
		return time.FixedZone("Asia/Almaty", 5*3600)
	}
	return loc
}

// requiredResetDay is the calendar day (in Almaty) whose 03:00 reset
// should already have run by `now`.
func requiredResetDay(now time.Time) string {
	loc := queueTZ()
	local := now.In(loc)
	day := local
	if local.Hour() < resetHour {
		day = local.AddDate(0, 0, -1)
	}
	return day.Format("2006-01-02")
}

func (s *Store) resetQueuesLocked(day string) {
	for _, b := range s.branches {
		s.tickets[b.ID] = []models.Ticket{}
		s.counters[b.ID] = make(map[string]int)
		s.current[b.ID] = make(map[string]string)
		for _, c := range b.Categories {
			s.counters[b.ID][c.ID] = 0
			if c.ID != regCategoryID {
				s.current[b.ID][c.ID] = ""
			}
		}
		s.syncRegWindowsLocked(b.ID)
	}
	s.lastQueueReset = day
}

// MaybeResetDaily clears tickets/counters if the 03:00 Almaty reset is due.
// Settings are kept. Returns branch IDs when a reset actually happened.
func (s *Store) MaybeResetDaily() []string {
	s.mu.Lock()
	defer s.mu.Unlock()

	required := requiredResetDay(time.Now())
	if s.lastQueueReset == required {
		return nil
	}

	s.resetQueuesLocked(required)
	s.persist()

	ids := make([]string, 0, len(s.branches))
	for _, b := range s.branches {
		ids = append(ids, b.ID)
	}
	log.Printf("store: daily queue reset for %s (Asia/Almaty 03:00)", required)
	return ids
}

// StartDailyResetWatcher checks every minute and on start.
// onReset is called with branch IDs after a successful reset.
func (s *Store) StartDailyResetWatcher(onReset func(branchIDs []string)) {
	run := func() {
		ids := s.MaybeResetDaily()
		if len(ids) > 0 && onReset != nil {
			onReset(ids)
		}
	}

	run()
	go func() {
		ticker := time.NewTicker(time.Minute)
		defer ticker.Stop()
		for range ticker.C {
			run()
		}
	}()
}
