package store

import "hospitalLine/internal/models"

type QueueStore interface {
	GetBranches() []models.Branch
	GetBranch(id string) (*models.Branch, bool)
	GetBranchState(branchID string) (*models.BranchState, bool)
	CreateTicket(branchID, categoryID string, partySize int, room string) (*models.Ticket, error)
	CallNext(branchID, categoryID, window string) (*models.Ticket, error)
	CompleteCurrent(branchID, categoryID, window string) (*models.Ticket, error)
	Recall(branchID, categoryID, window string) (*models.Ticket, error)
	RecallByID(branchID, ticketID, categoryID, window string) (*models.Ticket, error)
	GetTicket(ticketID string) (*models.Ticket, bool)
	GetSettingsCompat(branchID string) (*models.BranchSettings, bool)
	UpdateSettings(branchID string, input models.BranchSettings) (*models.BranchSettings, error)
}
