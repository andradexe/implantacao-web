const db = require('../config/database');
const { normalizeCnpj, formatCnpj, isValidCnpj } = require('../utils/cnpj');

const VALID_PLANS = ['Básico', 'Profissional', 'Empresarial', 'Corporativo'];

function serializeClient(row) {
  if (!row) return null;
  return {
    ...row,
    cnpj_formatted: formatCnpj(row.cnpj),
  };
}

function list(req, res) {
  const { search = '', segment = '', plan = '' } = req.query;
  const conditions = [];
  const params = [];

  if (search.trim()) {
    const digits = normalizeCnpj(search);
    const like = `%${search.trim()}%`;
    if (digits) {
      conditions.push('(c.razao_social LIKE ? OR c.nome_fantasia LIKE ? OR c.cnpj LIKE ? OR c.city LIKE ?)');
      params.push(like, like, `%${digits}%`, like);
    } else {
      conditions.push('(c.razao_social LIKE ? OR c.nome_fantasia LIKE ? OR c.city LIKE ?)');
      params.push(like, like, like);
    }
  }

  if (segment && segment !== 'todos') {
    conditions.push('c.segment = ?');
    params.push(segment);
  }

  if (plan && plan !== 'todos') {
    conditions.push('c.plan = ?');
    params.push(plan);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const rows = db
    .prepare(
      `SELECT
        c.*,
        (SELECT COUNT(*) FROM implementations i WHERE i.client_id = c.id) AS implementations_count,
        (SELECT COUNT(*) FROM implementations i WHERE i.client_id = c.id AND i.training_done = 1) AS trainings_count,
        (SELECT COUNT(*) FROM appointments a WHERE a.client_id = c.id AND a.status IN ('agendado', 'em_andamento', 'pendente') AND a.appointment_date >= date('now', 'localtime')) AS upcoming_appointments_count,
        (SELECT MAX(implementation_date) FROM implementations i WHERE i.client_id = c.id) AS last_implementation_date
       FROM clients c
       ${where}
       ORDER BY c.nome_fantasia ASC`
    )
    .all(...params);

  res.json({ clients: rows.map(serializeClient) });
}

function getByCnpj(req, res) {
  const digits = normalizeCnpj(req.params.cnpj);
  if (digits.length !== 14) {
    return res.status(400).json({ error: 'CNPJ inválido.' });
  }
  const client = db.prepare('SELECT * FROM clients WHERE cnpj = ?').get(digits);
  if (!client) {
    return res.status(404).json({ error: 'Cliente não encontrado para este CNPJ.' });
  }
  res.json({ client: serializeClient(client) });
}

function getById(req, res) {
  const client = db.prepare('SELECT * FROM clients WHERE id = ?').get(req.params.id);
  if (!client) {
    return res.status(404).json({ error: 'Cliente não encontrado.' });
  }

  const implementations = db
    .prepare(
      `SELECT i.*, u.name AS implementer_name, u.color_hex AS implementer_color
       FROM implementations i
       JOIN users u ON u.id = i.implementer_id
       WHERE i.client_id = ?
       ORDER BY i.implementation_date DESC, i.start_time DESC`
    )
    .all(client.id);

  const appointments = db
    .prepare(
      `SELECT a.*, u.name AS implementer_name, u.color_hex AS implementer_color
       FROM appointments a
       JOIN users u ON u.id = a.implementer_id
       WHERE a.client_id = ?
       ORDER BY a.appointment_date DESC, a.start_time DESC`
    )
    .all(client.id);

  res.json({
    client: serializeClient(client),
    implementations,
    appointments,
  });
}

function create(req, res) {
  const {
    cnpj,
    razao_social,
    nome_fantasia,
    segment,
    plan = 'Básico',
    city,
    state,
    address = '',
    contact_name,
    contact_phone,
    contact_email = '',
    notes = '',
  } = req.body;

  if (!VALID_PLANS.includes(plan)) {
    return res.status(400).json({ error: 'Plano inválido. Selecione Básico, Profissional, Empresarial ou Corporativo.' });
  }

  const normalized = normalizeCnpj(cnpj);
  if (!isValidCnpj(normalized)) {
    return res.status(400).json({ error: 'CNPJ inválido. Verifique os 14 dígitos informados.' });
  }

  if (!razao_social?.trim() || !nome_fantasia?.trim() || !segment?.trim() || !city?.trim() || !state?.trim() || !contact_name?.trim() || !contact_phone?.trim()) {
    return res.status(400).json({
      error: 'Preencha todos os campos obrigatórios do cliente (Razão Social, Nome Fantasia, Segmento, Cidade/UF, Contato e Telefone).',
    });
  }

  const duplicate = db.prepare('SELECT id, nome_fantasia FROM clients WHERE cnpj = ?').get(normalized);
  if (duplicate) {
    return res.status(409).json({
      error: `Já existe um cliente cadastrado com este CNPJ (${duplicate.nome_fantasia}).`,
      existingClientId: duplicate.id,
    });
  }

  const result = db
    .prepare(
      `INSERT INTO clients (
        cnpj, razao_social, nome_fantasia, segment, plan, city, state, address,
        contact_name, contact_phone, contact_email, notes, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      normalized,
      razao_social.trim(),
      nome_fantasia.trim(),
      segment.trim(),
      plan,
      city.trim(),
      state.trim().toUpperCase().slice(0, 2),
      address.trim(),
      contact_name.trim(),
      contact_phone.trim(),
      contact_email.trim(),
      notes.trim(),
      req.user.id
    );

  const created = db.prepare('SELECT * FROM clients WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ client: serializeClient(created) });
}

function update(req, res) {
  const clientId = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM clients WHERE id = ?').get(clientId);
  if (!existing) {
    return res.status(404).json({ error: 'Cliente não encontrado.' });
  }

  const {
    cnpj = existing.cnpj,
    razao_social = existing.razao_social,
    nome_fantasia = existing.nome_fantasia,
    segment = existing.segment,
    plan = existing.plan || 'Básico',
    city = existing.city,
    state = existing.state,
    address = existing.address,
    contact_name = existing.contact_name,
    contact_phone = existing.contact_phone,
    contact_email = existing.contact_email,
    notes = existing.notes,
  } = req.body;

  if (!VALID_PLANS.includes(plan)) {
    return res.status(400).json({ error: 'Plano inválido. Selecione Básico, Profissional, Empresarial ou Corporativo.' });
  }

  const normalized = normalizeCnpj(cnpj);
  if (!isValidCnpj(normalized)) {
    return res.status(400).json({ error: 'CNPJ inválido.' });
  }

  const duplicate = db.prepare('SELECT id FROM clients WHERE cnpj = ? AND id != ?').get(normalized, clientId);
  if (duplicate) {
    return res.status(409).json({ error: 'Outro cliente já utiliza este CNPJ.' });
  }

  db.prepare(
    `UPDATE clients
     SET cnpj = ?, razao_social = ?, nome_fantasia = ?, segment = ?, plan = ?, city = ?, state = ?,
         address = ?, contact_name = ?, contact_phone = ?, contact_email = ?, notes = ?,
         updated_at = datetime('now', 'localtime')
     WHERE id = ?`
  ).run(
    normalized,
    razao_social.trim(),
    nome_fantasia.trim(),
    segment.trim(),
    plan,
    city.trim(),
    state.trim().toUpperCase().slice(0, 2),
    (address || '').trim(),
    contact_name.trim(),
    contact_phone.trim(),
    (contact_email || '').trim(),
    (notes || '').trim(),
    clientId
  );

  const updated = db.prepare('SELECT * FROM clients WHERE id = ?').get(clientId);
  res.json({ client: serializeClient(updated) });
}

module.exports = {
  list,
  getByCnpj,
  getById,
  create,
  update,
};
