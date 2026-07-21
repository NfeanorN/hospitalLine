package api

import (
	"context"
	"net/http"
	"strings"

	"hospitalLine/internal/store"
)

type ctxKey string

const clinicIDKey ctxKey = "clinic_id"

func ClinicFromContext(ctx context.Context) string {
	v, _ := ctx.Value(clinicIDKey).(string)
	return v
}

func ClinicMiddleware(pgStore *store.PGStore) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			slug := r.URL.Query().Get("clinic")
			if slug == "" {
				slug = extractSlug(r.Host)
			}

			if slug == "" {
				next.ServeHTTP(w, r)
				return
			}

			clinic, err := pgStore.GetClinicBySlug(slug)
			if err != nil {
				next.ServeHTTP(w, r)
				return
			}

			ctx := context.WithValue(r.Context(), clinicIDKey, clinic.ID)
			next.ServeHTTP(w, r.WithContext(ctx))
		})
	}
}

func extractSlug(host string) string {
	host = strings.Split(host, ":")[0]
	parts := strings.Split(host, ".")
	if len(parts) >= 3 {
		return parts[0]
	}
	return ""
}
