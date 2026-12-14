PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  username TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'implantador' CHECK (role IN ('supervisor', 'implantador', 'gestor')),
  color_hex TEXT NOT NULL DEFAULT '#0B304B',
  phone TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS clients (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  cnpj TEXT NOT NULL UNIQUE,
  razao_social TEXT NOT NULL,
  nome_fantasia TEXT NOT NULL,
  segment TEXT NOT NULL,
  plan TEXT NOT NULL DEFAULT 'Básico' CHECK (plan IN ('Básico', 'Profissional', 'Empresarial', 'Corporativo')),
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  address TEXT,
  contact_name TEXT NOT NULL,
  contact_phone TEXT NOT NULL,
  contact_email TEXT,
  notes TEXT,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE INDEX IF NOT EXISTS idx_clients_cnpj ON clients(cnpj);
CREATE INDEX IF NOT EXISTS idx_clients_segment ON clients(segment);
CREATE INDEX IF NOT EXISTS idx_clients_nome_fantasia ON clients(nome_fantasia);

CREATE TABLE IF NOT EXISTS appointments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE RESTRICT,
  implementer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  appointment_date TEXT NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  attendance_type TEXT NOT NULL CHECK (attendance_type IN ('presencial', 'remoto')),
  location_or_link TEXT,
  title TEXT NOT NULL,
  description TEXT,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'agendado' CHECK (status IN ('agendado', 'em_andamento', 'concluido', 'remarcado', 'cancelado', 'pendente')),
  reschedule_count INTEGER NOT NULL DEFAULT 0,
  reschedule_reason TEXT,
  cancel_reason TEXT,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE INDEX IF NOT EXISTS idx_appointments_date ON appointments(appointment_date);
CREATE INDEX IF NOT EXISTS idx_appointments_implementer ON appointments(implementer_id, appointment_date);
CREATE INDEX IF NOT EXISTS idx_appointments_client ON appointments(client_id);
CREATE INDEX IF NOT EXISTS idx_appointments_status ON appointments(status);

CREATE TABLE IF NOT EXISTS appointment_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  appointment_id INTEGER NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
  changed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  previous_date TEXT,
  previous_start_time TEXT,
  previous_end_time TEXT,
  new_date TEXT,
  new_start_time TEXT,
  new_end_time TEXT,
  reason TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS implementations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE RESTRICT,
  implementer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  appointment_id INTEGER REFERENCES appointments(id) ON DELETE SET NULL,
  implementation_date TEXT NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 0,
  attendance_type TEXT NOT NULL CHECK (attendance_type IN ('presencial', 'remoto')),
  status TEXT NOT NULL DEFAULT 'concluido' CHECK (status IN ('agendado', 'em_andamento', 'concluido', 'pendente', 'cancelado')),
  operation_description TEXT,
  training_done INTEGER NOT NULL DEFAULT 0,
  training_audience TEXT DEFAULT '[]',
  training_audience_other TEXT,
  trained_people_count INTEGER NOT NULL DEFAULT 0,
  modules_presented TEXT DEFAULT '[]',
  training_description TEXT,
  training_notes TEXT,
  client_delayed INTEGER NOT NULL DEFAULT 0,
  implementer_delayed INTEGER NOT NULL DEFAULT 0,
  delay_reason TEXT,
  had_reschedule INTEGER NOT NULL DEFAULT 0,
  reschedule_count INTEGER NOT NULL DEFAULT 0,
  reschedule_reason TEXT,
  completed INTEGER NOT NULL DEFAULT 0,
  client_able_to_use INTEGER NOT NULL DEFAULT 0,
  has_pending_issues INTEGER NOT NULL DEFAULT 0,
  pending_description TEXT,
  general_notes TEXT,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE INDEX IF NOT EXISTS idx_implementations_date ON implementations(implementation_date);
CREATE INDEX IF NOT EXISTS idx_implementations_implementer ON implementations(implementer_id);
CREATE INDEX IF NOT EXISTS idx_implementations_client ON implementations(client_id);
CREATE INDEX IF NOT EXISTS idx_implementations_status ON implementations(status);

CREATE TABLE IF NOT EXISTS implementation_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  implementation_id INTEGER NOT NULL REFERENCES implementations(id) ON DELETE CASCADE,
  changed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  summary TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);
