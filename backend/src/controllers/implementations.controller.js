const db = require('../config/database');
const { normalizeCnpj, formatCnpj, isValidCnpj } = require('../utils/cnpj');
const { calcDurationMinutes, isValidDate, safeJsonParse } = require('../utils/validators');

function serializeImplementation(row) {
  if (!row) return null;
  return {
    ...row,
    cnpj_formatted: row.client_cnpj ? formatCnpj(row.client_cnpj) : '',
    training_done: Boolean(row.training_done),
    training_audience: safeJsonParse(row.training_audience, []),
    modules_presented: safeJsonParse(row.modules_presented, []),
    client_delayed: Boolean(row.client_delayed),
    implementer_delayed: Boolean(row.implementer_delayed),
    had_reschedule: Boolean(row.had_reschedule),
    completed: Boolean(row.completed),
    client_able_to_use: Boolean(row.client_able_to_use),
    has_pending_issues: Boolean(row.has_pending_issues),
  };
}

function list(req, res) {
  const {
    search = '',
    implementer_id = '',
    segment = '',
    status = '',
    attendance_type = '',
    start_date = '',
    end_date = '',
  } = req.query;

  const conditions = [];
  const params = [];

  if (search.trim()) {
    const digits = normalizeCnpj(search);
    const like = `%${search.trim()}%`;
    if (digits) {
      conditions.push('(c.razao_social LIKE ? OR c.nome_fantasia LIKE ? OR c.cnpj LIKE ?)');
      params.push(like, like, `%${digits}%`);
    } else {
      conditions.push('(c.razao_social LIKE ? OR c.nome_fantasia LIKE ? OR u.name LIKE ?)');
      params.push(like, like, like);
    }
  }

  if (implementer_id && implementer_id !== 'todos') {
    conditions.push('i.implementer_id = ?');
    params.push(Number(implementer_id));
  }

  if (segment && segment !== 'todos') {
    conditions.push('c.segment = ?');
    params.push(segment);
  }

  if (status && status !== 'todos') {
    conditions.push('i.status = ?');
    params.push(status);
  }

  if (attendance_type && attendance_type !== 'todos') {
    conditions.push('i.attendance_type = ?');
    params.push(attendance_type);
  }

  if (start_date) {
    conditions.push('i.implementation_date >= ?');
    params.push(start_date);
  }

  if (end_date) {
    conditions.push('i.implementation_date <= ?');
    params.push(end_date);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const rows = db
    .prepare(
      `SELECT
        i.*,
        c.cnpj AS client_cnpj,
        c.razao_social AS client_razao_social,
        c.nome_fantasia AS client_nome_fantasia,
        c.segment AS client_segment,
        c.plan AS client_plan,
        c.city AS client_city,
        c.state AS client_state,
        c.contact_name AS client_contact_name,
        c.contact_phone AS client_contact_phone,
        u.name AS implementer_name,
        u.color_hex AS implementer_color
       FROM implementations i
       JOIN clients c ON c.id = i.client_id
       JOIN users u ON u.id = i.implementer_id
       ${where}
       ORDER BY i.implementation_date DESC, i.start_time DESC, i.id DESC`
    )
    .all(...params);

  res.json({ implementations: rows.map(serializeImplementation) });
}

function getById(req, res) {
  const row = db
    .prepare(
      `SELECT
        i.*,
        c.cnpj AS client_cnpj,
        c.razao_social AS client_razao_social,
        c.nome_fantasia AS client_nome_fantasia,
        c.segment AS client_segment,
        c.plan AS client_plan,
        c.city AS client_city,
        c.state AS client_state,
        c.contact_name AS client_contact_name,
        c.contact_phone AS client_contact_phone,
        u.name AS implementer_name,
        u.color_hex AS implementer_color
       FROM implementations i
       JOIN clients c ON c.id = i.client_id
       JOIN users u ON u.id = i.implementer_id
       WHERE i.id = ?`
    )
    .get(req.params.id);

  if (!row) {
    return res.status(404).json({ error: 'Implantação não encontrada.' });
  }

  const history = db
    .prepare(
      `SELECT h.*, u.name AS changed_by_name
       FROM implementation_history h
       LEFT JOIN users u ON u.id = h.changed_by
       WHERE h.implementation_id = ?
       ORDER BY h.created_at DESC, h.id DESC`
    )
    .all(row.id);

  res.json({
    implementation: serializeImplementation(row),
    history,
  });
}

function resolveClientInTx(payload, userId) {
  if (payload.client_id) {
    const existing = db.prepare('SELECT id FROM clients WHERE id = ?').get(Number(payload.client_id));
    if (!existing) {
      const err = new Error('Cliente selecionado não encontrado.');
      err.status = 404;
      throw err;
    }
    return existing.id;
  }

  const c = payload.client;
  if (!c) {
    const err = new Error('Selecione um cliente ou informe os dados do estabelecimento.');
    err.status = 400;
    throw err;
  }

  const normalized = normalizeCnpj(c.cnpj);
  if (!isValidCnpj(normalized)) {
    const err = new Error('CNPJ do cliente inválido.');
    err.status = 400;
    throw err;
  }

  const byCnpj = db.prepare('SELECT id FROM clients WHERE cnpj = ?').get(normalized);
  if (byCnpj) {
    // Update contact info if provided
    db.prepare(
      `UPDATE clients
       SET razao_social = COALESCE(NULLIF(?, ''), razao_social),
           nome_fantasia = COALESCE(NULLIF(?, ''), nome_fantasia),
           segment = COALESCE(NULLIF(?, ''), segment),
           plan = COALESCE(NULLIF(?, ''), plan),
           city = COALESCE(NULLIF(?, ''), city),
           state = COALESCE(NULLIF(?, ''), state),
           contact_name = COALESCE(NULLIF(?, ''), contact_name),
           contact_phone = COALESCE(NULLIF(?, ''), contact_phone),
           updated_at = datetime('now', 'localtime')
       WHERE id = ?`
    ).run(
      c.razao_social?.trim() || '',
      c.nome_fantasia?.trim() || '',
      c.segment?.trim() || '',
      c.plan?.trim() || '',
      c.city?.trim() || '',
      c.state?.trim().toUpperCase().slice(0, 2) || '',
      c.contact_name?.trim() || '',
      c.contact_phone?.trim() || '',
      byCnpj.id
    );
    return byCnpj.id;
  }

  if (!c.razao_social?.trim() || !c.nome_fantasia?.trim() || !c.segment?.trim() || !c.city?.trim() || !c.state?.trim() || !c.contact_name?.trim() || !c.contact_phone?.trim()) {
    const err = new Error('Preencha todos os dados obrigatórios de identificação do cliente.');
    err.status = 400;
    throw err;
  }

  const result = db
    .prepare(
      `INSERT INTO clients (
        cnpj, razao_social, nome_fantasia, segment, plan, city, state,
        contact_name, contact_phone, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      normalized,
      c.razao_social.trim(),
      c.nome_fantasia.trim(),
      c.segment.trim(),
      c.plan?.trim() || 'Básico',
      c.city.trim(),
      c.state.trim().toUpperCase().slice(0, 2),
      c.contact_name.trim(),
      c.contact_phone.trim(),
      userId
    );

  return result.lastInsertRowid;
}

function create(req, res) {
  const data = req.body;

  if (!isValidDate(data.implementation_date)) {
    return res.status(400).json({ error: 'Data da implantação inválida.' });
  }

  const duration = calcDurationMinutes(data.start_time, data.end_time);
  if (duration === null) {
    return res.status(400).json({ error: 'Horário de término deve ser posterior ao horário de início.' });
  }

  const implementerId = Number(data.implementer_id || req.user.id);
  const implementer = db.prepare('SELECT id FROM users WHERE id = ?').get(implementerId);
  if (!implementer) {
    return res.status(400).json({ error: 'Implantador responsável inválido.' });
  }

  const tx = db.transaction(() => {
    const clientId = resolveClientInTx(data, req.user.id);

    const status = data.status || (data.completed ? 'concluido' : data.has_pending_issues ? 'pendente' : 'em_andamento');
    const trainingDone = data.training_done ? 1 : 0;
    const completed = data.completed ? 1 : status === 'concluido' ? 1 : 0;
    const hadReschedule = data.had_reschedule ? 1 : 0;
    const rescheduleCount = hadReschedule ? Math.max(1, Number(data.reschedule_count || 1)) : 0;

    const result = db
      .prepare(
        `INSERT INTO implementations (
          client_id, implementer_id, appointment_id,
          implementation_date, start_time, end_time, duration_minutes,
          attendance_type, status, operation_description,
          training_done, training_audience, training_audience_other, trained_people_count,
          modules_presented, training_description, training_notes,
          client_delayed, implementer_delayed, delay_reason,
          had_reschedule, reschedule_count, reschedule_reason,
          completed, client_able_to_use, has_pending_issues, pending_description, general_notes,
          created_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        clientId,
        implementerId,
        data.appointment_id ? Number(data.appointment_id) : null,
        data.implementation_date,
        data.start_time,
        data.end_time,
        duration,
        data.attendance_type || 'remoto',
        status,
        (data.operation_description || '').trim(),
        trainingDone,
        JSON.stringify(Array.isArray(data.training_audience) ? data.training_audience : []),
        (data.training_audience_other || '').trim(),
        Number(data.trained_people_count || 0),
        JSON.stringify(Array.isArray(data.modules_presented) ? data.modules_presented : []),
        (data.training_description || '').trim(),
        (data.training_notes || '').trim(),
        data.client_delayed ? 1 : 0,
        data.implementer_delayed ? 1 : 0,
        (data.delay_reason || '').trim(),
        hadReschedule,
        rescheduleCount,
        (data.reschedule_reason || '').trim(),
        completed,
        data.client_able_to_use ? 1 : 0,
        data.has_pending_issues ? 1 : 0,
        (data.pending_description || '').trim(),
        (data.general_notes || '').trim(),
        req.user.id
      );

    const implementationId = result.lastInsertRowid;

    db.prepare(
      `INSERT INTO implementation_history (implementation_id, changed_by, action, summary)
       VALUES (?, ?, 'criado', ?)`
    ).run(implementationId, req.user.id, `Registro criado com situação "${status}".`);

    if (data.appointment_id) {
      db.prepare(
        `UPDATE appointments
         SET status = CASE WHEN status != 'cancelado' THEN ? ELSE status END,
             updated_at = datetime('now', 'localtime')
         WHERE id = ?`
      ).run(completed ? 'concluido' : 'em_andamento', Number(data.appointment_id));

      db.prepare(
        `INSERT INTO appointment_history (appointment_id, changed_by, action, reason)
         VALUES (?, ?, 'concluido', ?)`
      ).run(Number(data.appointment_id), req.user.id, 'Atendimento convertido em registro de implantação.');
    }

    return implementationId;
  });

  const createdId = tx();
  req.params.id = createdId;
  return getById(req, res);
}

function update(req, res) {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM implementations WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Implantação não encontrada.' });
  }

  const data = req.body;
  const implDate = data.implementation_date || existing.implementation_date;
  const startTime = data.start_time || existing.start_time;
  const endTime = data.end_time || existing.end_time;

  if (!isValidDate(implDate)) {
    return res.status(400).json({ error: 'Data da implantação inválida.' });
  }

  const duration = calcDurationMinutes(startTime, endTime);
  if (duration === null) {
    return res.status(400).json({ error: 'Horário de término deve ser posterior ao horário de início.' });
  }

  const tx = db.transaction(() => {
    const clientId = data.client_id ? Number(data.client_id) : existing.client_id;
    const status = data.status || existing.status;
    const completed = data.completed !== undefined ? (data.completed ? 1 : 0) : status === 'concluido' ? 1 : 0;
    const hadReschedule = data.had_reschedule !== undefined ? (data.had_reschedule ? 1 : 0) : existing.had_reschedule;
    const rescheduleCount = hadReschedule
      ? Math.max(1, Number(data.reschedule_count ?? existing.reschedule_count ?? 1))
      : 0;

    db.prepare(
      `UPDATE implementations SET
        client_id = ?, implementer_id = ?, implementation_date = ?, start_time = ?, end_time = ?,
        duration_minutes = ?, attendance_type = ?, status = ?, operation_description = ?,
        training_done = ?, training_audience = ?, training_audience_other = ?, trained_people_count = ?,
        modules_presented = ?, training_description = ?, training_notes = ?,
        client_delayed = ?, implementer_delayed = ?, delay_reason = ?,
        had_reschedule = ?, reschedule_count = ?, reschedule_reason = ?,
        completed = ?, client_able_to_use = ?, has_pending_issues = ?, pending_description = ?,
        general_notes = ?, updated_at = datetime('now', 'localtime')
       WHERE id = ?`
    ).run(
      clientId,
      Number(data.implementer_id || existing.implementer_id),
      implDate,
      startTime,
      endTime,
      duration,
      data.attendance_type || existing.attendance_type,
      status,
      data.operation_description !== undefined ? data.operation_description.trim() : existing.operation_description,
      data.training_done !== undefined ? (data.training_done ? 1 : 0) : existing.training_done,
      data.training_audience !== undefined ? JSON.stringify(data.training_audience) : existing.training_audience,
      data.training_audience_other !== undefined ? data.training_audience_other.trim() : existing.training_audience_other,
      data.trained_people_count !== undefined ? Number(data.trained_people_count || 0) : existing.trained_people_count,
      data.modules_presented !== undefined ? JSON.stringify(data.modules_presented) : existing.modules_presented,
      data.training_description !== undefined ? data.training_description.trim() : existing.training_description,
      data.training_notes !== undefined ? data.training_notes.trim() : existing.training_notes,
      data.client_delayed !== undefined ? (data.client_delayed ? 1 : 0) : existing.client_delayed,
      data.implementer_delayed !== undefined ? (data.implementer_delayed ? 1 : 0) : existing.implementer_delayed,
      data.delay_reason !== undefined ? data.delay_reason.trim() : existing.delay_reason,
      hadReschedule,
      rescheduleCount,
      data.reschedule_reason !== undefined ? data.reschedule_reason.trim() : existing.reschedule_reason,
      completed,
      data.client_able_to_use !== undefined ? (data.client_able_to_use ? 1 : 0) : existing.client_able_to_use,
      data.has_pending_issues !== undefined ? (data.has_pending_issues ? 1 : 0) : existing.has_pending_issues,
      data.pending_description !== undefined ? data.pending_description.trim() : existing.pending_description,
      data.general_notes !== undefined ? data.general_notes.trim() : existing.general_notes,
      id
    );

    db.prepare(
      `INSERT INTO implementation_history (implementation_id, changed_by, action, summary)
       VALUES (?, ?, 'editado', ?)`
    ).run(id, req.user.id, `Registro atualizado (situação: "${status}").`);
  });

  tx();
  return getById(req, res);
}

function remove(req, res) {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT id FROM implementations WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Implantação não encontrada.' });
  }
  db.prepare('DELETE FROM implementations WHERE id = ?').run(id);
  res.json({ message: 'Registro de implantação excluído com sucesso.' });
}

module.exports = {
  list,
  getById,
  create,
  update,
  remove,
};
