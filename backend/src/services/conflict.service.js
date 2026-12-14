const db = require('../config/database');
const { timeToMinutes, minutesToTime } = require('../utils/validators');

function findScheduleConflicts({ implementerId, date, startTime, endTime, excludeAppointmentId = null }) {
  const params = [implementerId, date, endTime, startTime];
  let sql = `
    SELECT
      a.id,
      a.title,
      a.appointment_date,
      a.start_time,
      a.end_time,
      a.status,
      c.nome_fantasia AS client_name,
      u.name AS implementer_name
    FROM appointments a
    JOIN clients c ON c.id = a.client_id
    JOIN users u ON u.id = a.implementer_id
    WHERE a.implementer_id = ?
      AND a.appointment_date = ?
      AND a.status NOT IN ('cancelado', 'remarcado')
      AND a.start_time < ?
      AND a.end_time > ?
  `;

  if (excludeAppointmentId) {
    sql += ' AND a.id != ?';
    params.push(excludeAppointmentId);
  }

  sql += ' ORDER BY a.start_time ASC';
  return db.prepare(sql).all(...params);
}

function getAvailableSlots({ implementerId, date, durationMinutes = 60, excludeAppointmentId = null }) {
  const workStart = 8 * 60; // 08:00
  const workEnd = 18 * 60; // 18:00

  const params = [implementerId, date];
  let sql = `
    SELECT start_time, end_time
    FROM appointments
    WHERE implementer_id = ?
      AND appointment_date = ?
      AND status NOT IN ('cancelado', 'remarcado')
  `;
  if (excludeAppointmentId) {
    sql += ' AND id != ?';
    params.push(excludeAppointmentId);
  }
  sql += ' ORDER BY start_time ASC';

  const busy = db
    .prepare(sql)
    .all(...params)
    .map((item) => ({
      start: Math.max(workStart, timeToMinutes(item.start_time) ?? workStart),
      end: Math.min(workEnd, timeToMinutes(item.end_time) ?? workEnd),
    }))
    .filter((b) => b.end > b.start);

  // Merge overlapping busy intervals
  const merged = [];
  for (const interval of busy) {
    if (!merged.length || interval.start > merged[merged.length - 1].end) {
      merged.push({ ...interval });
    } else {
      merged[merged.length - 1].end = Math.max(merged[merged.length - 1].end, interval.end);
    }
  }

  const freeBlocks = [];
  let cursor = workStart;

  for (const block of merged) {
    if (block.start - cursor >= durationMinutes) {
      freeBlocks.push({
        start_time: minutesToTime(cursor),
        end_time: minutesToTime(block.start),
        duration_minutes: block.start - cursor,
      });
    }
    cursor = Math.max(cursor, block.end);
  }

  if (workEnd - cursor >= durationMinutes) {
    freeBlocks.push({
      start_time: minutesToTime(cursor),
      end_time: minutesToTime(workEnd),
      duration_minutes: workEnd - cursor,
    });
  }

  return freeBlocks;
}

module.exports = {
  findScheduleConflicts,
  getAvailableSlots,
};
