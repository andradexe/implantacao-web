const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/database');
const env = require('../config/env');

function login(req, res) {
  const { login: identifier, password } = req.body;

  if (!identifier || !password) {
    return res.status(400).json({ error: 'Informe usuário/e-mail e senha.' });
  }

  const normalized = String(identifier).trim().toLowerCase();
  const user = db
    .prepare(
      `SELECT id, name, username, email, password_hash, role, color_hex, phone, is_active
       FROM users
       WHERE LOWER(username) = ? OR LOWER(email) = ?`
    )
    .get(normalized, normalized);

  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'Usuário ou senha inválidos.' });
  }

  if (!user.is_active) {
    return res.status(403).json({ error: 'Este usuário está inativo. Contate o administrador.' });
  }

  const token = jwt.sign(
    { sub: user.id, role: user.role, username: user.username },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );

  const { password_hash, ...safeUser } = user;
  res.json({ token, user: safeUser });
}

function me(req, res) {
  res.json({ user: req.user });
}

function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword || String(newPassword).length < 6) {
    return res.status(400).json({
      error: 'Informe a senha atual e uma nova senha com pelo menos 6 caracteres.',
    });
  }

  const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user.id);
  if (!row || !bcrypt.compareSync(currentPassword, row.password_hash)) {
    return res.status(400).json({ error: 'Senha atual incorreta.' });
  }

  const nextHash = bcrypt.hashSync(newPassword, 10);
  db.prepare("UPDATE users SET password_hash = ?, updated_at = datetime('now', 'localtime') WHERE id = ?").run(
    nextHash,
    req.user.id
  );

  res.json({ message: 'Senha atualizada com sucesso.' });
}

module.exports = {
  login,
  me,
  changePassword,
};
