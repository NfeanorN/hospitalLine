-- HospitalLine queue schema (Supabase)
-- Shares Assistenza project DB; table names do not overlap with majors/exams.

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
    "window"    TEXT NOT NULL DEFAULT '',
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

-- Public kiosk/TV: open policies (queue is public by design)
ALTER TABLE clinics ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE windows ENABLE ROW LEVEL SECURITY;
ALTER TABLE tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE counters ENABLE ROW LEVEL SECURITY;
ALTER TABLE current_tickets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS hl_clinics_all ON clinics;
CREATE POLICY hl_clinics_all ON clinics FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS hl_categories_all ON categories;
CREATE POLICY hl_categories_all ON categories FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS hl_rooms_all ON rooms;
CREATE POLICY hl_rooms_all ON rooms FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS hl_windows_all ON windows;
CREATE POLICY hl_windows_all ON windows FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS hl_tickets_all ON tickets;
CREATE POLICY hl_tickets_all ON tickets FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS hl_settings_all ON settings;
CREATE POLICY hl_settings_all ON settings FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS hl_counters_all ON counters;
CREATE POLICY hl_counters_all ON counters FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS hl_current_tickets_all ON current_tickets;
CREATE POLICY hl_current_tickets_all ON current_tickets FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- Realtime for display/staff
DO $$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE tickets;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE current_tickets;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE counters;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE settings;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
END $$;

-- Atomic ticket create
CREATE OR REPLACE FUNCTION hl_create_ticket(
  p_clinic_id text,
  p_category_id text,
  p_party_size int DEFAULT 1,
  p_room text DEFAULT ''
)
RETURNS SETOF tickets
LANGUAGE plpgsql
AS $$
DECLARE
  v_num int;
  v_prefix text;
  v_code text;
  v_id text;
  v_party int := GREATEST(COALESCE(p_party_size, 1), 1);
BEGIN
  IF p_category_id = 'b' AND COALESCE(trim(p_room), '') = '' THEN
    RAISE EXCEPTION 'room required for laboratory';
  END IF;

  INSERT INTO counters (clinic_id, category_id, value)
  VALUES (p_clinic_id, p_category_id, 1)
  ON CONFLICT (clinic_id, category_id)
  DO UPDATE SET value = counters.value + 1
  RETURNING value INTO v_num;

  SELECT code_prefix INTO v_prefix
  FROM categories
  WHERE clinic_id = p_clinic_id AND id = p_category_id;

  IF v_prefix IS NULL OR v_prefix = '' THEN
    v_prefix := CASE WHEN p_category_id = 'a' THEN 'T' WHEN p_category_id = 'b' THEN 'Z' ELSE upper(p_category_id) END;
  END IF;

  v_code := v_prefix || v_num::text;
  v_id := p_clinic_id || '-' || p_category_id || '-' || v_num::text;

  RETURN QUERY
  INSERT INTO tickets (id, clinic_id, category_id, number, code, party_size, room, status, created_at)
  VALUES (v_id, p_clinic_id, p_category_id, v_num, v_code, v_party, COALESCE(p_room, ''), 'waiting', now())
  RETURNING *;
END;
$$;

GRANT EXECUTE ON FUNCTION hl_create_ticket(text, text, int, text) TO anon, authenticated;

-- Call next waiting ticket
CREATE OR REPLACE FUNCTION hl_call_next(
  p_clinic_id text,
  p_category_id text,
  p_window text DEFAULT ''
)
RETURNS SETOF tickets
LANGUAGE plpgsql
AS $$
DECLARE
  v_ticket tickets%ROWTYPE;
  v_slot text;
BEGIN
  IF p_category_id = 'a' AND COALESCE(trim(p_window), '') = '' THEN
    RAISE EXCEPTION 'window required for registration';
  END IF;

  UPDATE tickets SET
    status = 'called',
    called_at = now(),
    "window" = COALESCE(p_window, '')
  WHERE id = (
    SELECT id FROM tickets
    WHERE clinic_id = p_clinic_id
      AND category_id = p_category_id
      AND status = 'waiting'
    ORDER BY created_at
    LIMIT 1
  )
  RETURNING * INTO v_ticket;

  IF v_ticket.id IS NULL THEN
    RAISE EXCEPTION 'no waiting tickets';
  END IF;

  v_slot := CASE
    WHEN COALESCE(p_window, '') <> '' THEN p_category_id || ':' || p_window
    ELSE p_category_id
  END;

  INSERT INTO current_tickets (clinic_id, slot_key, ticket_id)
  VALUES (p_clinic_id, v_slot, v_ticket.id)
  ON CONFLICT (clinic_id, slot_key)
  DO UPDATE SET ticket_id = EXCLUDED.ticket_id;

  RETURN NEXT v_ticket;
END;
$$;

GRANT EXECUTE ON FUNCTION hl_call_next(text, text, text) TO anon, authenticated;

-- Complete current ticket in slot
CREATE OR REPLACE FUNCTION hl_complete_current(
  p_clinic_id text,
  p_category_id text,
  p_window text DEFAULT ''
)
RETURNS SETOF tickets
LANGUAGE plpgsql
AS $$
DECLARE
  v_slot text;
  v_ticket_id text;
  v_ticket tickets%ROWTYPE;
BEGIN
  IF p_category_id = 'a' AND COALESCE(trim(p_window), '') = '' THEN
    RAISE EXCEPTION 'window required for registration';
  END IF;

  v_slot := CASE
    WHEN COALESCE(p_window, '') <> '' THEN p_category_id || ':' || p_window
    ELSE p_category_id
  END;

  SELECT ticket_id INTO v_ticket_id
  FROM current_tickets
  WHERE clinic_id = p_clinic_id AND slot_key = v_slot;

  IF v_ticket_id IS NULL OR v_ticket_id = '' THEN
    RAISE EXCEPTION 'no current ticket';
  END IF;

  UPDATE tickets SET status = 'served', served_at = now()
  WHERE id = v_ticket_id
  RETURNING * INTO v_ticket;

  UPDATE current_tickets SET ticket_id = ''
  WHERE clinic_id = p_clinic_id AND slot_key = v_slot;

  RETURN NEXT v_ticket;
END;
$$;

GRANT EXECUTE ON FUNCTION hl_complete_current(text, text, text) TO anon, authenticated;

-- Recall / set current by ticket id
CREATE OR REPLACE FUNCTION hl_recall(
  p_clinic_id text,
  p_category_id text,
  p_window text DEFAULT '',
  p_ticket_id text DEFAULT NULL
)
RETURNS SETOF tickets
LANGUAGE plpgsql
AS $$
DECLARE
  v_slot text;
  v_ticket tickets%ROWTYPE;
  v_ticket_id text;
BEGIN
  v_slot := CASE
    WHEN COALESCE(p_window, '') <> '' THEN p_category_id || ':' || p_window
    ELSE p_category_id
  END;

  IF p_ticket_id IS NOT NULL AND p_ticket_id <> '' THEN
    v_ticket_id := p_ticket_id;
  ELSE
    SELECT ticket_id INTO v_ticket_id
    FROM current_tickets
    WHERE clinic_id = p_clinic_id AND slot_key = v_slot;
  END IF;

  IF v_ticket_id IS NULL OR v_ticket_id = '' THEN
    RAISE EXCEPTION 'no current ticket';
  END IF;

  SELECT * INTO v_ticket FROM tickets WHERE id = v_ticket_id;
  IF v_ticket.id IS NULL THEN
    RAISE EXCEPTION 'ticket not found';
  END IF;
  IF v_ticket.category_id <> p_category_id THEN
    RAISE EXCEPTION 'ticket category mismatch';
  END IF;

  IF p_category_id = 'a' AND COALESCE(trim(p_window), '') = '' THEN
    RAISE EXCEPTION 'window required for registration';
  END IF;

  IF COALESCE(p_window, '') <> '' THEN
    UPDATE tickets SET "window" = p_window WHERE id = v_ticket_id
    RETURNING * INTO v_ticket;
  END IF;

  INSERT INTO current_tickets (clinic_id, slot_key, ticket_id)
  VALUES (p_clinic_id, v_slot, v_ticket_id)
  ON CONFLICT (clinic_id, slot_key)
  DO UPDATE SET ticket_id = EXCLUDED.ticket_id;

  RETURN NEXT v_ticket;
END;
$$;

GRANT EXECUTE ON FUNCTION hl_recall(text, text, text, text) TO anon, authenticated;

-- Seed default clinic if empty
INSERT INTO clinics (id, slug, name_kk, name_ru, address)
VALUES ('1', 'pol1', '1-филиал — Орталық', 'Филиал №1 — Центральный', '')
ON CONFLICT (id) DO NOTHING;

INSERT INTO categories (id, clinic_id, code_prefix, name_kk, name_ru, color, sort_order)
VALUES
  ('a', '1', 'T', 'Тіркеу', 'Регистратура', '#2563eb', 0),
  ('b', '1', 'Z', 'Зертхана', 'Лаборатория', '#ea580c', 1)
ON CONFLICT (clinic_id, id) DO NOTHING;

INSERT INTO windows (id, clinic_id, category_id, name, sort_order)
VALUES
  ('1', '1', 'a', '1', 0),
  ('2', '1', 'a', '2', 1),
  ('3', '1', 'a', '3', 2)
ON CONFLICT (clinic_id, id) DO NOTHING;

INSERT INTO rooms (id, clinic_id, category_id, name, sort_order)
VALUES ('212', '1', 'b', '212', 0)
ON CONFLICT (clinic_id, id) DO NOTHING;

INSERT INTO counters (clinic_id, category_id, value)
VALUES ('1', 'a', 0), ('1', 'b', 0)
ON CONFLICT (clinic_id, category_id) DO NOTHING;

INSERT INTO settings (clinic_id, key, value) VALUES
  ('1', 'branch_name_kk', '1-филиал — Орталық'),
  ('1', 'branch_name_ru', 'Филиал №1 — Центральный'),
  ('1', 'cat_reg_kk', 'Тіркеу'),
  ('1', 'cat_reg_ru', 'Регистратура'),
  ('1', 'cat_lab_kk', 'Зертхана'),
  ('1', 'cat_lab_ru', 'Лаборатория'),
  ('1', 'print_branch_name_kk', '25 қалалық емхана'),
  ('1', 'print_branch_name_ru', '25 городская поликлиника'),
  ('1', 'print_welcome_kk', 'Қош келдіңіз'),
  ('1', 'print_welcome_ru', 'Добро пожаловать'),
  ('1', 'print_footer_kk', 'Күту залындағы экранда шақыруды күтіңіз'),
  ('1', 'print_footer_ru', 'Ожидайте вызова на экране в зале ожидания')
ON CONFLICT (clinic_id, key) DO NOTHING;
