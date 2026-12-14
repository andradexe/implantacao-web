const bcrypt = require('bcryptjs');
const db = require('../config/database');

function list(req, res) {
  const includeInactive = req.query.includeInactive === 'true';
  const sql = includeInactive
    ? 'SELECT id, name, username, email, role, color_hex, phone, is_active, created_at FROM users ORDER BY name ASC'
    : 'SELECT id, name, username, email, role, color_hex, phone, is_active, created_at FROM users WHERE is_active = 1 ORDER BY name ASC';

  const users = db.prepare(sql).all();
  res.json({ users });
}

function create(req, res) {
  const { name, username, email, password, role = 'implantador', color_hex = '#0B304B', phone = '' } = req.body;

  if (!name || !username || !email || !password) {
    return res.status(400).json({ error: 'Nome, usuário, e-mail e senha são obrigatórios.' });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ error: 'A senha deve ter no mínimo 6 caracteres.' });
  }

  const passwordHash = bcrypt.hashSync(password, 10);
  const result = db
    .prepare(
      `INSERT INTO users (name, username, email, password_hash, role, color_hex, phone)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      name.trim(),
      username.trim().toLowerCase(),
      email.trim().toLowerCase(),
      passwordHash,
      role,
      color_hex,
      phone.trim()
    );

  const created = db
    .prepare('SELECT id, name, username, email, role, color_hex, phone, is_active, created_at FROM users WHERE id = ?')
    .get(result.lastInsertRowid);

  res.status(201).json({ user: created });
}

function update(req, res) {
  const targetId = Number(req.params.id);
  const isSelf = req.user.id === targetId;
  const isSupervisor = req.user.role === 'supervisor';

  if (!isSelf && !isSupervisor) {
    return res.status(403).json({ error: 'Você só pode alterar seu próprio perfil.' });
  }

  const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(targetId);
  if (!existing) {
    return res.status(404).json({ error: 'Usuário não encontrado.' });
  }

  const {
    name = existing.name,
    email = existing.email,
    phone = existing.phone,
    color_hex = existing.color_hex,
    role = existing.role,
    is_active = existing.is_active,
    password,
  } = req.body;

  const finalRole = isSupervisor ? role : existing.role;
  const finalActive = isSupervisor ? Number(Boolean(is_active)) : existing.is_active;

  db.prepare(
    `UPDATE users
     SET name = ?, email = ?, phone = ?, color_hex = ?, role = ?, is_active = ?, updated_at = datetime('now', 'localtime')
     WHERE id = ?`
  ).run(name.trim(), email.trim().toLowerCase(), phone?.trim() || '', color_hex, finalRole, finalActive, targetId);

  if (password && String(password).length >= 6 && isSupervisor) {
    const hash = bcrypt.hashSync(password, 10);
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hash, targetId);
  }

  const updated = db
    .prepare('SELECT id, name, username, email, role, color_hex, phone, is_active, created_at FROM users WHERE id = ?')
    .get(targetId);

  res.json({ user: updated });
}

module.exports = {
  list,
  create,
  update,
};
