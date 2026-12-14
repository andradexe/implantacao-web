const db = require('../config/database');

function list(req, res) {
  const todayAppointments = db
    .prepare(
      `SELECT a.id, a.title, a.appointment_date, a.start_time, a.end_time, a.attendance_type,
              c.nome_fantasia AS client_name, u.name AS implementer_name, a.implementer_id
       FROM appointments a
       JOIN clients c ON c.id = a.client_id
       JOIN users u ON u.id = a.implementer_id
       WHERE a.appointment_date >= date('now', 'localtime')
         AND a.appointment_date <= date('now', 'localtime', '+2 days')
         AND a.status IN ('agendado', 'em_andamento', 'pendente')
       ORDER BY a.appointment_date ASC, a.start_time ASC
       LIMIT 8`
    )
    .all();

  const pendingImplementations = db
    .prepare(
      `SELECT i.id, i.implementation_date, i.pending_description, c.nome_fantasia AS client_name,
              u.name AS implementer_name
       FROM implementations i
       JOIN clients c ON c.id = i.client_id
       JOIN users u ON u.id = i.implementer_id
       WHERE i.has_pending_issues = 1 OR i.status = 'pendente'
       ORDER BY i.implementation_date DESC
       LIMIT 5`
    )
    .all();

  const notifications = [
    ...todayAppointments.map((a) => ({
      id: `apt-${a.id}`,
      type: 'appointment',
      title: `${a.client_name} (${a.start_time})`,
      description: `${a.title} • ${a.implementer_name}`,
      date: a.appointment_date,
      mine: a.implementer_id === req.user.id,
      link: '/agenda',
    })),
    ...pendingImplementations.map((p) => ({
      id: `imp-${p.id}`,
      type: 'pending',
      title: `Pendência: ${p.client_name}`,
      description: p.pending_description || `Atendimento por ${p.implementer_name}`,
      date: p.implementation_date,
      mine: false,
      link: '/implantacoes',
    })),
  ];

  res.json({
    count: notifications.length,
    notifications,
  });
}

module.exports = { list };
