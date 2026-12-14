const db = require('../config/database');
const { formatCnpj } = require('../utils/cnpj');

function getOverview(req, res) {
  const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM

  const totalImplementations = db
    .prepare("SELECT COUNT(*) AS total FROM implementations WHERE status != 'cancelado'")
    .get().total;

  const monthImplementations = db
    .prepare(
      "SELECT COUNT(*) AS total FROM implementations WHERE substr(implementation_date, 1, 7) = ? AND status != 'cancelado'"
    )
    .get(currentMonth).total;

  const scheduledAppointments = db
    .prepare(
      "SELECT COUNT(*) AS total FROM appointments WHERE status IN ('agendado', 'em_andamento', 'pendente') AND appointment_date >= date('now', 'localtime')"
    )
    .get().total;

  const pendingImplementations = db
    .prepare(
      "SELECT COUNT(*) AS total FROM implementations WHERE status = 'pendente' OR has_pending_issues = 1"
    )
    .get().total;

  const trainingsDone = db
    .prepare('SELECT COUNT(*) AS total FROM implementations WHERE training_done = 1')
    .get().total;

  const implReschedules = db
    .prepare('SELECT COALESCE(SUM(reschedule_count), 0) AS total FROM implementations')
    .get().total;
  const aptReschedules = db
    .prepare('SELECT COALESCE(SUM(reschedule_count), 0) AS total FROM appointments')
    .get().total;
  const totalReschedules = implReschedules + aptReschedules;

  const delayedAttendances = db
    .prepare(
      'SELECT COUNT(*) AS total FROM implementations WHERE client_delayed = 1 OR implementer_delayed = 1'
    )
    .get().total;

  const upcomingAppointments = db
    .prepare(
      `SELECT
        a.id, a.title, a.appointment_date, a.start_time, a.end_time, a.attendance_type, a.status,
        c.id AS client_id, c.nome_fantasia AS client_name, c.segment AS client_segment,
        u.id AS implementer_id, u.name AS implementer_name, u.color_hex AS implementer_color
       FROM appointments a
       JOIN clients c ON c.id = a.client_id
       JOIN users u ON u.id = a.implementer_id
       WHERE a.appointment_date >= date('now', 'localtime')
         AND a.status IN ('agendado', 'em_andamento', 'pendente')
       ORDER BY a.appointment_date ASC, a.start_time ASC
       LIMIT 6`
    )
    .all();

  const recentImplementations = db
    .prepare(
      `SELECT
        i.id, i.implementation_date, i.start_time, i.end_time, i.attendance_type, i.status,
        i.completed, i.training_done,
        c.id AS client_id, c.nome_fantasia AS client_name, c.cnpj AS client_cnpj, c.segment AS client_segment,
        u.id AS implementer_id, u.name AS implementer_name, u.color_hex AS implementer_color
       FROM implementations i
       JOIN clients c ON c.id = i.client_id
       JOIN users u ON u.id = i.implementer_id
       ORDER BY i.implementation_date DESC, i.id DESC
       LIMIT 6`
    )
    .all()
    .map((item) => ({
      ...item,
      client_cnpj_formatted: formatCnpj(item.client_cnpj),
    }));

  const byImplementer = db
    .prepare(
      `SELECT
        u.id, u.name, u.color_hex,
        COUNT(i.id) AS total,
        COALESCE(SUM(CASE WHEN i.completed = 1 THEN 1 ELSE 0 END), 0) AS completed_total,
        COALESCE(SUM(CASE WHEN i.training_done = 1 THEN 1 ELSE 0 END), 0) AS trainings_total
       FROM users u
       LEFT JOIN implementations i ON i.implementer_id = u.id
       WHERE u.is_active = 1
       GROUP BY u.id
       ORDER BY total DESC, u.name ASC`
    )
    .all();

  const byPeriod = db
    .prepare(
      `SELECT
        substr(implementation_date, 1, 7) AS period,
        COUNT(*) AS total,
        COALESCE(SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END), 0) AS completed_total
       FROM implementations
       GROUP BY substr(implementation_date, 1, 7)
       ORDER BY period ASC
       LIMIT 12`
    )
    .all();

  const bySegment = db
    .prepare(
      `SELECT
        c.segment,
        COUNT(i.id) AS total
       FROM implementations i
       JOIN clients c ON c.id = i.client_id
       GROUP BY c.segment
       ORDER BY total DESC`
    )
    .all();

  res.json({
    kpis: {
      total_implementations: totalImplementations,
      month_implementations: monthImplementations,
      scheduled_appointments: scheduledAppointments,
      pending_implementations: pendingImplementations,
      trainings_done: trainingsDone,
      total_reschedules: totalReschedules,
      delayed_attendances: delayedAttendances,
    },
    upcoming_appointments: upcomingAppointments,
    recent_implementations: recentImplementations,
    by_implementer: byImplementer,
    by_period: byPeriod,
    by_segment: bySegment,
  });
}

module.exports = { getOverview };
