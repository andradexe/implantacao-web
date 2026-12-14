const db = require('../config/database');
const { formatCnpj } = require('../utils/cnpj');
const { calcDurationMinutes, isValidDate } = require('../utils/validators');
const { findScheduleConflicts, getAvailableSlots } = require('../services/conflict.service');

function serializeAppointment(row) {
  if (!row) return null;
  return {
    ...row,
    client_cnpj_formatted: row.client_cnpj ? formatCnpj(row.client_cnpj) : '',
  };
}

function list(req, res) {
  const { start_date = '', end_date = '', implementer_id = '', status = '', search = '' } = req.query;
  const conditions = [];
  const params = [];

  if (start_date) {
    conditions.push('a.appointment_date >= ?');
    params.push(start_date);
  }
  if (end_date) {
    conditions.push('a.appointment_date <= ?');
    params.push(end_date);
  }
  if (implementer_id && implementer_id !== 'todos') {
    conditions.push('a.implementer_id = ?');
    params.push(Number(implementer_id));
  }
  if (status && status !== 'todos') {
    conditions.push('a.status = ?');
    params.push(status);
  }
  if (search.trim()) {
    const like = `%${search.trim()}%`;
    conditions.push('(c.nome_fantasia LIKE ? OR c.razao_social LIKE ? OR a.title LIKE ? OR c.cnpj LIKE ?)');
    params.push(like, like, like, like);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const rows = db
    .prepare(
      `SELECT
        a.*,
        c.cnpj AS client_cnpj,
        c.nome_fantasia AS client_nome_fantasia,
        c.razao_social AS client_razao_social,
        c.segment AS client_segment,
        c.city AS client_city,
        c.state AS client_state,
        c.contact_name AS client_contact_name,
        c.contact_phone AS client_contact_phone,
        u.name AS implementer_name,
        u.color_hex AS implementer_color,
        (SELECT id FROM implementations i WHERE i.appointment_id = a.id LIMIT 1) AS linked_implementation_id
       FROM appointments a
       JOIN clients c ON c.id = a.client_id
       JOIN users u ON u.id = a.implementer_id
       ${where}
       ORDER BY a.appointment_date ASC, a.start_time ASC`
    )
    .all(...params);

  res.json({ appointments: rows.map(serializeAppointment) });
}

function checkConflicts(req, res) {
  const { implementer_id, date, start_time, end_time, exclude_id, duration_minutes } = req.query;

  if (!implementer_id || !isValidDate(date)) {
    return res.status(400).json({ error: 'Informe implantador e data válida.' });
  }

  const implId = Number(implementer_id);
  const excludeId = exclude_id ? Number(exclude_id) : null;
  const availableSlots = getAvailableSlots({
    implementerId: implId,
    date,
    durationMinutes: Number(duration_minutes || 60),
    excludeAppointmentId: excludeId,
  });

  let conflicts = [];
  if (start_time && end_time && calcDurationMinutes(start_time, end_time) !== null) {
    conflicts = findScheduleConflicts({
      implementerId: implId,
      date,
      startTime: start_time,
      endTime: end_time,
      excludeAppointmentId: excludeId,
    });
  }

  res.json({
    hasConflict: conflicts.length > 0,
    conflicts,
    availableSlots,
  });
}

function getById(req, res) {
  const row = db
    .prepare(
      `SELECT
        a.*,
        c.cnpj AS client_cnpj,
        c.nome_fantasia AS client_nome_fantasia,
        c.razao_social AS client_razao_social,
        c.segment AS client_segment,
        c.city AS client_city,
        c.state AS client_state,
        c.contact_name AS client_contact_name,
        c.contact_phone AS client_contact_phone,
        u.name AS implementer_name,
        u.color_hex AS implementer_color,
        (SELECT id FROM implementations i WHERE i.appointment_id = a.id LIMIT 1) AS linked_implementation_id
       FROM appointments a
       JOIN clients c ON c.id = a.client_id
       JOIN users u ON u.id = a.implementer_id
       WHERE a.id = ?`
    )
    .get(req.params.id);

  if (!row) {
    return res.status(404).json({ error: 'Agendamento não encontrado.' });
  }

  const history = db
    .prepare(
      `SELECT h.*, u.name AS changed_by_name
       FROM appointment_history h
       LEFT JOIN users u ON u.id = h.changed_by
       WHERE h.appointment_id = ?
       ORDER BY h.created_at DESC, h.id DESC`
    )
    .all(row.id);

  res.json({ appointment: serializeAppointment(row), history });
}

function create(req, res) {
  const {
    client_id,
    implementer_id,
    appointment_date,
    start_time,
    end_time,
    attendance_type = 'remoto',
    location_or_link = '',
    title,
    description = '',
    notes = '',
    status = 'agendado',
  } = req.body;

  if (!client_id || !implementer_id || !isValidDate(appointment_date) || !title?.trim()) {
    return res.status(400).json({ error: 'Cliente, implantador, data e título do compromisso são obrigatórios.' });
  }

  if (calcDurationMinutes(start_time, end_time) === null) {
    return res.status(400).json({ error: 'Horário de término deve ser posterior ao horário de início.' });
  }

  const conflicts = findScheduleConflicts({
    implementerId: Number(implementer_id),
    date: appointment_date,
    startTime: start_time,
    endTime: end_time,
  });

  if (conflicts.length > 0) {
    const availableSlots = getAvailableSlots({
      implementerId: Number(implementer_id),
      date: appointment_date,
      durationMinutes: calcDurationMinutes(start_time, end_time),
    });
    return res.status(409).json({
      error: `Conflito de horário: ${conflicts[0].implementer_name} já possui "${conflicts[0].title}" (${conflicts[0].client_name}) das ${conflicts[0].start_time} às ${conflicts[0].end_time}.`,
      conflicts,
      availableSlots,
    });
  }

  const tx = db.transaction(() => {
    const result = db
      .prepare(
        `INSERT INTO appointments (
          client_id, implementer_id, appointment_date, start_time, end_time,
          attendance_type, location_or_link, title, description, notes, status, created_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        Number(client_id),
        Number(implementer_id),
        appointment_date,
        start_time,
        end_time,
        attendance_type,
        location_or_link.trim(),
        title.trim(),
        description.trim(),
        notes.trim(),
        status,
        req.user.id
      );

    db.prepare(
      `INSERT INTO appointment_history (
        appointment_id, changed_by, action, new_date, new_start_time, new_end_time, reason
      ) VALUES (?, ?, 'criado', ?, ?, ?, 'Agendamento criado')`
    ).run(result.lastInsertRowid, req.user.id, appointment_date, start_time, end_time);

    return result.lastInsertRowid;
  });

  const createdId = tx();
  req.params.id = createdId;
  return getById(req, res);
}

function update(req, res) {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM appointments WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Agendamento não encontrado.' });
  }

  const {
    client_id = existing.client_id,
    implementer_id = existing.implementer_id,
    appointment_date = existing.appointment_date,
    start_time = existing.start_time,
    end_time = existing.end_time,
    attendance_type = existing.attendance_type,
    location_or_link = existing.location_or_link,
    title = existing.title,
    description = existing.description,
    notes = existing.notes,
    status = existing.status,
  } = req.body;

  if (!isValidDate(appointment_date) || calcDurationMinutes(start_time, end_time) === null) {
    return res.status(400).json({ error: 'Data ou intervalo de horários inválido.' });
  }

  if (!['cancelado', 'remarcado'].includes(status)) {
    const conflicts = findScheduleConflicts({
      implementerId: Number(implementer_id),
      date: appointment_date,
      startTime: start_time,
      endTime: end_time,
      excludeAppointmentId: id,
    });
    if (conflicts.length > 0) {
      const availableSlots = getAvailableSlots({
        implementerId: Number(implementer_id),
        date: appointment_date,
        durationMinutes: calcDurationMinutes(start_time, end_time),
        excludeAppointmentId: id,
      });
      return res.status(409).json({
        error: `Conflito de horário: ${conflicts[0].implementer_name} já possui compromisso das ${conflicts[0].start_time} às ${conflicts[0].end_time}.`,
        conflicts,
        availableSlots,
      });
    }
  }

  const tx = db.transaction(() => {
    db.prepare(
      `UPDATE appointments SET
        client_id = ?, implementer_id = ?, appointment_date = ?, start_time = ?, end_time = ?,
        attendance_type = ?, location_or_link = ?, title = ?, description = ?, notes = ?, status = ?,
        updated_at = datetime('now', 'localtime')
       WHERE id = ?`
    ).run(
      Number(client_id),
      Number(implementer_id),
      appointment_date,
      start_time,
      end_time,
      attendance_type,
      (location_or_link || '').trim(),
      title.trim(),
      (description || '').trim(),
      (notes || '').trim(),
      status,
      id
    );

    db.prepare(
      `INSERT INTO appointment_history (
        appointment_id, changed_by, action,
        previous_date, previous_start_time, previous_end_time,
        new_date, new_start_time, new_end_time, reason
      ) VALUES (?, ?, 'editado', ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      req.user.id,
      existing.appointment_date,
      existing.start_time,
      existing.end_time,
      appointment_date,
      start_time,
      end_time,
      `Compromisso atualizado (status: ${status})`
    );
  });

  tx();
  return getById(req, res);
}

function reschedule(req, res) {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM appointments WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Agendamento não encontrado.' });
  }

  const { appointment_date, start_time, end_time, implementer_id = existing.implementer_id, reason = '' } = req.body;

  if (!isValidDate(appointment_date) || calcDurationMinutes(start_time, end_time) === null) {
    return res.status(400).json({ error: 'Informe uma nova data e horário válidos para remarcar.' });
  }

  if (!reason.trim()) {
    return res.status(400).json({ error: 'Informe o motivo da remarcação para registro e análise.' });
  }

  const conflicts = findScheduleConflicts({
    implementerId: Number(implementer_id),
    date: appointment_date,
    startTime: start_time,
    endTime: end_time,
    excludeAppointmentId: id,
  });

  if (conflicts.length > 0) {
    const availableSlots = getAvailableSlots({
      implementerId: Number(implementer_id),
      date: appointment_date,
      durationMinutes: calcDurationMinutes(start_time, end_time),
      excludeAppointmentId: id,
    });
    return res.status(409).json({
      error: `Conflito no novo horário: ${conflicts[0].implementer_name} já possui "${conflicts[0].title}" das ${conflicts[0].start_time} às ${conflicts[0].end_time}.`,
      conflicts,
      availableSlots,
    });
  }

  const tx = db.transaction(() => {
    db.prepare(
      `UPDATE appointments SET
        implementer_id = ?, appointment_date = ?, start_time = ?, end_time = ?,
        status = 'agendado',
        reschedule_count = reschedule_count + 1,
        reschedule_reason = ?,
        updated_at = datetime('now', 'localtime')
       WHERE id = ?`
    ).run(Number(implementer_id), appointment_date, start_time, end_time, reason.trim(), id);

    db.prepare(
      `INSERT INTO appointment_history (
        appointment_id, changed_by, action,
        previous_date, previous_start_time, previous_end_time,
        new_date, new_start_time, new_end_time, reason
      ) VALUES (?, ?, 'remarcado', ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      req.user.id,
      existing.appointment_date,
      existing.start_time,
      existing.end_time,
      appointment_date,
      start_time,
      end_time,
      reason.trim()
    );
  });

  tx();
  return getById(req, res);
}

function cancel(req, res) {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM appointments WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Agendamento não encontrado.' });
  }

  const { reason = 'Cancelado pelo implantador' } = req.body;

  const tx = db.transaction(() => {
    db.prepare(
      `UPDATE appointments SET
        status = 'cancelado',
        cancel_reason = ?,
        updated_at = datetime('now', 'localtime')
       WHERE id = ?`
    ).run(reason.trim(), id);

    db.prepare(
      `INSERT INTO appointment_history (appointment_id, changed_by, action, reason)
       VALUES (?, ?, 'cancelado', ?)`
    ).run(id, req.user.id, reason.trim());
  });

  tx();
  return getById(req, res);
}

module.exports = {
  list,
  checkConflicts,
  getById,
  create,
  update,
  reschedule,
  cancel,
};
