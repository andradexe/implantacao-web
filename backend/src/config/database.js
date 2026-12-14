const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const env = require('../config/env');

const dbDir = path.dirname(env.dbPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new Database(env.dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

function migrateUsersRoleConstraint() {
  const row = db
    .prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'users'")
    .get();
  if (!row || !row.sql || row.sql.includes("'supervisor'")) return;

  db.pragma('foreign_keys = OFF');
  const tx = db.transaction(() => {
    db.exec(`
      CREATE TABLE users_new (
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

      INSERT INTO users_new (id, name, username, email, password_hash, role, color_hex, phone, is_active, created_at, updated_at)
      SELECT id, name, username, email, password_hash,
             CASE WHEN role = 'admin' THEN 'implantador' ELSE role END,
             color_hex, phone, is_active, created_at, updated_at
      FROM users;

      DROP TABLE users;
      ALTER TABLE users_new RENAME TO users;
    `);
  });
  tx();
  db.pragma('foreign_keys = ON');
}

function migrateClientsAddPlan() {
  const columns = db.prepare('PRAGMA table_info(clients)').all();
  if (!columns.some((col) => col.name === 'plan')) {
    db.exec("ALTER TABLE clients ADD COLUMN plan TEXT NOT NULL DEFAULT 'Básico'");
  }
}

function initSchema() {
  const schemaPath = path.resolve(__dirname, '../database/schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf-8');
  db.exec(schemaSql);
  migrateUsersRoleConstraint();
  migrateClientsAddPlan();
}

initSchema();

module.exports = db;
