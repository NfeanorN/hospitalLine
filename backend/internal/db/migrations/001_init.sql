CREATE TABLE IF NOT EXISTS clinics (
    id          TEXT PRIMARY KEY,
    slug        TEXT UNIQUE NOT NULL,
    name_kk     TEXT NOT NULL DEFAULT '',
    name_ru     TEXT NOT NULL DEFAULT '',
    address     TEXT NOT NULL DEFAULT '',
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS categories (
    id          TEXT NOT NULL,
    clinic_id   TEXT NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
    code_prefix TEXT NOT NULL DEFAULT '',
    name_kk     TEXT NOT NULL DEFAULT '',
    name_ru     TEXT NOT NULL DEFAULT '',
    color       TEXT NOT NULL DEFAULT '#2563eb',
    sort_order  INT NOT NULL DEFAULT 0,
    PRIMARY KEY (clinic_id, id)
);

CREATE TABLE IF NOT EXISTS rooms (
    id          TEXT NOT NULL,
    clinic_id   TEXT NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
    category_id TEXT NOT NULL,
    name        TEXT NOT NULL DEFAULT '',
    sort_order  INT NOT NULL DEFAULT 0,
    PRIMARY KEY (clinic_id, id),
    FOREIGN KEY (clinic_id, category_id) REFERENCES categories(clinic_id, id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS windows (
    id          TEXT NOT NULL,
    clinic_id   TEXT NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
    category_id TEXT NOT NULL,
    name        TEXT NOT NULL DEFAULT '',
    sort_order  INT NOT NULL DEFAULT 0,
    PRIMARY KEY (clinic_id, id),
    FOREIGN KEY (clinic_id, category_id) REFERENCES categories(clinic_id, id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS tickets (
    id          TEXT PRIMARY KEY,
    clinic_id   TEXT NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
    category_id TEXT NOT NULL,
    number      INT NOT NULL,
    code        TEXT NOT NULL,
    party_size  INT NOT NULL DEFAULT 1,
    room        TEXT NOT NULL DEFAULT '',
    window      TEXT NOT NULL DEFAULT '',
    status      TEXT NOT NULL DEFAULT 'waiting',
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    called_at   TIMESTAMPTZ,
    served_at   TIMESTAMPTZ,
    FOREIGN KEY (clinic_id, category_id) REFERENCES categories(clinic_id, id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_tickets_clinic_status ON tickets(clinic_id, status);
CREATE INDEX IF NOT EXISTS idx_tickets_clinic_category ON tickets(clinic_id, category_id);

CREATE TABLE IF NOT EXISTS settings (
    clinic_id   TEXT NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
    key         TEXT NOT NULL,
    value       TEXT NOT NULL DEFAULT '',
    PRIMARY KEY (clinic_id, key)
);

CREATE TABLE IF NOT EXISTS counters (
    clinic_id   TEXT NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
    category_id TEXT NOT NULL,
    value       INT NOT NULL DEFAULT 0,
    PRIMARY KEY (clinic_id, category_id),
    FOREIGN KEY (clinic_id, category_id) REFERENCES categories(clinic_id, id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS current_tickets (
    clinic_id   TEXT NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
    slot_key    TEXT NOT NULL,
    ticket_id   TEXT NOT NULL DEFAULT '',
    PRIMARY KEY (clinic_id, slot_key)
);

CREATE TABLE IF NOT EXISTS schema_migrations (
    version INT PRIMARY KEY,
    applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
