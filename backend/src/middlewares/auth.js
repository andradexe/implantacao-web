const jwt = require('jsonwebtoken');
const env = require('../config/env');
const db = require('../config/database');

function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token de autenticação não fornecido.' });
  }

  const token = authHeader.slice(7);
  try {
    const payload = jwt.verify(token, env.jwtSecret);
    const user = db
      .prepare('SELECT id, name, username, email, role, color_hex, phone, is_active FROM users WHERE id = ?')
      .get(payload.sub);

    if (!user || !user.is_active) {
      return res.status(401).json({ error: 'Usuário inativo ou não encontrado.' });
    }

    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: 'Sessão expirada ou token inválido.' });
  }
}

function authorizeRoles(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Permissão insuficiente para realizar esta ação.' });
    }
    next();
  };
}

module.exports = {
  authenticate,
  authorizeRoles,
};
