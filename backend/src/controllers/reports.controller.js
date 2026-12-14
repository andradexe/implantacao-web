const db = require('../config/database');
const { formatCnpj } = require('../utils/cnpj');
const { buildCsvReport } = require('../services/export.service');

function buildFilters(query) {
  const { start_date = '', end_date = '', implementer_id = '', segment = '' } = query;
  const conditions = [];
  const params = [];

  if (start_date) {
    conditions.push('i.implementation_date >= ?');
    params.push(start_date);
  }
  if (end_date) {
    conditions.push('i.implementation_date <= ?');
    params.push(end_date);
  }
  if (implementer_id && implementer_id !== 'todos') {
    conditions.push('i.implementer_id = ?');
    params.push(Number(implementer_id));
  }
  if (segment && segment !== 'todos') {
    conditions.push('c.segment = ?');
    params.push(segment);
  }

  return {
    where: conditions.length ? `WHERE ${conditions.join(' AND ')}` : '',
    params,
  };
}

function getTelemetry(req, res) {
  const { where, params } = buildFilters(req.query);

  const summary = db
    .prepare(
      `SELECT
        COUNT(i.id) AS total_implementations,
        COALESCE(SUM(CASE WHEN i.completed = 1 THEN 1 ELSE 0 END), 0) AS completed_count,
        COALESCE(SUM(CASE WHEN i.training_done = 1 THEN 1 ELSE 0 END), 0) AS trainings_done,
        COALESCE(SUM(i.trained_people_count), 0) AS total_people_trained,
        COALESCE(SUM(CASE WHEN i.client_delayed = 1 THEN 1 ELSE 0 END), 0) AS client_delays,
        COALESCE(SUM(CASE WHEN i.implementer_delayed = 1 THEN 1 ELSE 0 END), 0) AS implementer_delays,
        COALESCE(SUM(i.reschedule_count), 0) AS total_reschedules,
        COALESCE(AVG(i.duration_minutes), 0) AS avg_duration_minutes,
        COALESCE(SUM(CASE WHEN i.attendance_type = 'presencial' THEN 1 ELSE 0 END), 0) AS presencial_count,
        COALESCE(SUM(CASE WHEN i.attendance_type = 'remoto' THEN 1 ELSE 0 END), 0) AS remoto_count
       FROM implementations i
       JOIN clients c ON c.id = i.client_id
       ${where}`
    )
    .get(...params);

  const total = summary.total_implementations || 0;
  const completionRate = total > 0 ? Math.round((summary.completed_count / total) * 100) : 0;
  const clientDelayRate = total > 0 ? Math.round((summary.client_delays / total) * 100) : 0;

  const byImplementer = db
    .prepare(
      `SELECT
        u.id, u.name, u.color_hex,
        COUNT(i.id) AS total,
        COALESCE(SUM(CASE WHEN i.completed = 1 THEN 1 ELSE 0 END), 0) AS completed_count,
        COALESCE(SUM(CASE WHEN i.training_done = 1 THEN 1 ELSE 0 END), 0) AS trainings_done,
        COALESCE(SUM(i.reschedule_count), 0) AS reschedules,
        COALESCE(ROUND(AVG(i.duration_minutes), 0), 0) AS avg_duration_minutes
       FROM users u
       LEFT JOIN implementations i ON i.implementer_id = u.id
       LEFT JOIN clients c ON c.id = i.client_id
       ${where ? where.replace('WHERE', 'AND') : ''}
       WHERE u.is_active = 1
       GROUP BY u.id
       ORDER BY total DESC, u.name ASC`
    )
    .all(...params);

  // Clean query for byImplementer respecting filters accurately
  const byImplementerFiltered = db
    .prepare(
      `SELECT
        u.id, u.name, u.color_hex,
        COUNT(filtered.id) AS total,
        COALESCE(SUM(CASE WHEN filtered.completed = 1 THEN 1 ELSE 0 END), 0) AS completed_count,
        COALESCE(SUM(CASE WHEN filtered.training_done = 1 THEN 1 ELSE 0 END), 0) AS trainings_done,
        COALESCE(SUM(filtered.reschedule_count), 0) AS reschedules,
        COALESCE(ROUND(AVG(filtered.duration_minutes), 0), 0) AS avg_duration_minutes
       FROM users u
       LEFT JOIN (
         SELECT i.*
         FROM implementations i
         JOIN clients c ON c.id = i.client_id
         ${where}
       ) filtered ON filtered.implementer_id = u.id
       WHERE u.is_active = 1
       GROUP BY u.id
       ORDER BY total DESC, u.name ASC`
    )
    .all(...params);

  const bySegment = db
    .prepare(
      `SELECT
        c.segment,
        COUNT(i.id) AS total,
        COALESCE(SUM(CASE WHEN i.completed = 1 THEN 1 ELSE 0 END), 0) AS completed_count
       FROM implementations i
       JOIN clients c ON c.id = i.client_id
       ${where}
       GROUP BY c.segment
       ORDER BY total DESC`
    )
    .all(...params);

  const rescheduleReasons = db
    .prepare(
      `SELECT reason, COUNT(*) AS count
       FROM (
         SELECT TRIM(i.reschedule_reason) AS reason
         FROM implementations i
         JOIN clients c ON c.id = i.client_id
         ${where ? `${where} AND` : 'WHERE'} i.had_reschedule = 1 AND TRIM(COALESCE(i.reschedule_reason, '')) != ''
         UNION ALL
         SELECT TRIM(ah.reason) AS reason
         FROM appointment_history ah
         JOIN appointments a ON a.id = ah.appointment_id
         JOIN clients c ON c.id = a.client_id
         WHERE ah.action = 'remarcado' AND TRIM(COALESCE(ah.reason, '')) != ''
       )
       GROUP BY reason
       ORDER BY count DESC
       LIMIT 8`
    )
    .all(...params);

  const rows = db
    .prepare(
      `SELECT
        i.id, i.implementation_date, i.start_time, i.end_time, i.duration_minutes,
        i.attendance_type, i.status, i.training_done, i.trained_people_count,
        i.client_delayed, i.implementer_delayed, i.reschedule_count, i.completed,
        c.nome_fantasia AS client_name, c.cnpj AS client_cnpj, c.segment AS client_segment,
        u.name AS implementer_name
       FROM implementations i
       JOIN clients c ON c.id = i.client_id
       JOIN users u ON u.id = i.implementer_id
       ${where}
       ORDER BY i.implementation_date DESC, i.id DESC`
    )
    .all(...params)
    .map((r) => ({ ...r, client_cnpj_formatted: formatCnpj(r.client_cnpj) }));

  void byImplementer;

  res.json({
    summary: {
      total_implementations: total,
      completed_count: summary.completed_count,
      completion_rate: completionRate,
      trainings_done: summary.trainings_done,
      total_people_trained: summary.total_people_trained,
      client_delays: summary.client_delays,
      client_delay_rate: clientDelayRate,
      implementer_delays: summary.implementer_delays,
      total_reschedules: summary.total_reschedules,
      avg_duration_minutes: Math.round(summary.avg_duration_minutes || 0),
      presencial_count: summary.presencial_count,
      remoto_count: summary.remoto_count,
    },
    by_implementer: byImplementerFiltered,
    by_segment: bySegment,
    reschedule_reasons: rescheduleReasons,
    records: rows,
  });
}

function exportCsv(req, res) {
  const { where, params } = buildFilters(req.query);

  const rows = db
    .prepare(
      `SELECT
        i.id,
        i.implementation_date,
        i.start_time,
        i.end_time,
        i.duration_minutes,
        i.attendance_type,
        i.status,
        c.razao_social,
        c.nome_fantasia,
        c.cnpj,
        c.segment,
        c.plan,
        c.city,
        c.state,
        u.name AS implementer_name,
        CASE WHEN i.training_done = 1 THEN 'Sim' ELSE 'Não' END AS training_done_label,
        i.trained_people_count,
        CASE WHEN i.client_delayed = 1 THEN 'Sim' ELSE 'Não' END AS client_delayed_label,
        CASE WHEN i.implementer_delayed = 1 THEN 'Sim' ELSE 'Não' END AS implementer_delayed_label,
        i.reschedule_count,
        i.reschedule_reason,
        CASE WHEN i.completed = 1 THEN 'Sim' ELSE 'Não' END AS completed_label,
        CASE WHEN i.has_pending_issues = 1 THEN 'Sim' ELSE 'Não' END AS has_pending_label,
        i.pending_description
       FROM implementations i
       JOIN clients c ON c.id = i.client_id
       JOIN users u ON u.id = i.implementer_id
       ${where}
       ORDER BY i.implementation_date DESC, i.id DESC`
    )
    .all(...params)
    .map((r) => ({
      ...r,
      cnpj: formatCnpj(r.cnpj),
      cidade_uf: `${r.city}/${r.state}`,
    }));

  const headers = [
    { key: 'id', label: 'ID' },
    { key: 'implementation_date', label: 'Data' },
    { key: 'start_time', label: 'Início' },
    { key: 'end_time', label: 'Término' },
    { key: 'duration_minutes', label: 'Duração (min)' },
    { key: 'nome_fantasia', label: 'Nome Fantasia' },
    { key: 'razao_social', label: 'Razão Social' },
    { key: 'cnpj', label: 'CNPJ' },
    { key: 'segment', label: 'Segmento' },
    { key: 'plan', label: 'Plano' },
    { key: 'cidade_uf', label: 'Cidade/UF' },
    { key: 'implementer_name', label: 'Implantador' },
    { key: 'attendance_type', label: 'Atendimento' },
    { key: 'status', label: 'Situação' },
    { key: 'training_done_label', label: 'Treinamento Realizado' },
    { key: 'trained_people_count', label: 'Pessoas Treinadas' },
    { key: 'client_delayed_label', label: 'Atraso Cliente' },
    { key: 'implementer_delayed_label', label: 'Atraso Implantador' },
    { key: 'reschedule_count', label: 'Qtd. Remarcações' },
    { key: 'reschedule_reason', label: 'Motivo Remarcação' },
    { key: 'completed_label', label: 'Concluída' },
    { key: 'has_pending_label', label: 'Pendências' },
    { key: 'pending_description', label: 'Descrição Pendências' },
  ];

  const csv = buildCsvReport(headers, rows);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="relatorio-implantacoes-datacaixa.csv"');
  res.send(csv);
}

module.exports = {
  getTelemetry,
  exportCsv,
};
