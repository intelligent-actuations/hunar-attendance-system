const db = require('../config/db');
const { todayStr, isValidDate, statsFrom } = require('../utils/helpers');

const STATUSES = ['present', 'absent', 'leave'];

// POST /api/attendance   (teacher)
// Body: { date, records: [{ student_id, status }, ...] }   or   { date, student_id, status }
exports.mark = async (req, res) => {
  const { date } = req.body;
  let records = req.body.records;
  if (!records && req.body.student_id) records = [{ student_id: req.body.student_id, status: req.body.status }];

  if (!isValidDate(date)) return res.status(400).json({ message: 'A valid date (YYYY-MM-DD) is required.' });
  if (date > todayStr()) return res.status(400).json({ message: 'Attendance cannot be marked for a future date.' });
  if (!Array.isArray(records) || !records.length) return res.status(400).json({ message: 'No attendance records provided.' });

  for (const r of records) {
    if (!Number.isInteger(Number(r.student_id)) || Number(r.student_id) < 1) {
      return res.status(400).json({ message: 'Invalid student id in records.' });
    }
    if (!STATUSES.includes(r.status)) {
      return res.status(400).json({ message: 'Status must be present, absent or leave.' });
    }
  }

  const ids = [...new Set(records.map((r) => Number(r.student_id)))];
  const [found] = await db.query('SELECT id FROM students WHERE id IN (?)', [ids]);
  if (found.length !== ids.length) return res.status(400).json({ message: 'One or more students do not exist.' });

  const values = records.map((r) => [Number(r.student_id), date, r.status, req.user.id]);
  await db.query(
    `INSERT INTO attendance (student_id, attendance_date, status, marked_by)
     VALUES ?
     ON DUPLICATE KEY UPDATE status = VALUES(status), marked_by = VALUES(marked_by)`,
    [values]
  );
  res.status(201).json({ message: `Attendance saved for ${records.length} student(s).` });
};

// GET /api/attendance?date=&from=&to=&student_id=&status=   (teacher)
exports.list = async (req, res) => {
  const { date, from, to, student_id, status } = req.query;
  const where = [];
  const params = [];

  if (date) {
    if (!isValidDate(date)) return res.status(400).json({ message: 'Invalid date.' });
    where.push('a.attendance_date = ?'); params.push(date);
  }
  if (from) {
    if (!isValidDate(from)) return res.status(400).json({ message: 'Invalid "from" date.' });
    where.push('a.attendance_date >= ?'); params.push(from);
  }
  if (to) {
    if (!isValidDate(to)) return res.status(400).json({ message: 'Invalid "to" date.' });
    where.push('a.attendance_date <= ?'); params.push(to);
  }
  if (student_id) {
    if (!/^\d+$/.test(student_id)) return res.status(400).json({ message: 'Invalid student id.' });
    where.push('a.student_id = ?'); params.push(Number(student_id));
  }
  if (status) {
    if (!STATUSES.includes(status)) return res.status(400).json({ message: 'Invalid status.' });
    where.push('a.status = ?'); params.push(status);
  }

  const [records] = await db.query(
    `SELECT a.id, a.student_id, a.attendance_date, a.status,
            s.student_roll_number, s.class_name, u.name
       FROM attendance a
       JOIN students s ON s.id = a.student_id
       JOIN users u ON u.id = s.user_id
       ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
      ORDER BY a.attendance_date DESC, u.name
      LIMIT 2000`,
    params
  );
  res.json({ records });
};

// GET /api/attendance/summary?date=   (teacher)
exports.summary = async (req, res) => {
  const date = req.query.date || todayStr();
  if (!isValidDate(date)) return res.status(400).json({ message: 'Invalid date.' });

  const [[tot]] = await db.query('SELECT COUNT(*) AS c FROM students');
  const [byStatus] = await db.query('SELECT status, COUNT(*) AS c FROM attendance WHERE attendance_date = ? GROUP BY status', [date]);
  const [[overall]] = await db.query(
    `SELECT COUNT(*) AS total, COALESCE(SUM(status = 'present'), 0) AS present
       FROM attendance WHERE attendance_date <= CURDATE()`
  );
  const [[pending]] = await db.query("SELECT COUNT(*) AS c FROM leave_applications WHERE status = 'pending'");
  const [trend] = await db.query(
    `SELECT attendance_date AS date, SUM(status = 'present') AS present
       FROM attendance WHERE attendance_date <= CURDATE()
      GROUP BY attendance_date ORDER BY attendance_date DESC LIMIT 7`
  );

  const counts = { present: 0, absent: 0, leave: 0 };
  byStatus.forEach((r) => { counts[r.status] = Number(r.c); });
  const marked = counts.present + counts.absent + counts.leave;
  const total = Number(overall.total);

  res.json({
    date,
    totalStudents: Number(tot.c),
    present: counts.present,
    absent: counts.absent,
    leave: counts.leave,
    unmarked: Math.max(Number(tot.c) - marked, 0),
    overallPct: total ? Math.round((Number(overall.present) / total) * 1000) / 10 : 0,
    pendingLeaves: Number(pending.c),
    trend: trend.map((t) => ({ date: t.date, present: Number(t.present) })).reverse()
  });
};

// GET /api/attendance/:studentId   (teacher: any, student: only own)
exports.forStudent = async (req, res) => {
  const sid = Number(req.params.studentId);
  if (!Number.isInteger(sid) || sid < 1) return res.status(400).json({ message: 'Invalid student id.' });
  if (req.user.role === 'student' && sid !== req.user.studentId) {
    return res.status(403).json({ message: 'You can only view your own attendance.' });
  }

  const [st] = await db.query(
    `SELECT s.id, s.student_roll_number, s.class_name, u.name, u.email
       FROM students s JOIN users u ON u.id = s.user_id WHERE s.id = ?`, [sid]
  );
  if (!st.length) return res.status(404).json({ message: 'Student not found.' });

  const { from, to } = req.query;
  const where = ['student_id = ?'];
  const params = [sid];
  if (from) { if (!isValidDate(from)) return res.status(400).json({ message: 'Invalid "from" date.' }); where.push('attendance_date >= ?'); params.push(from); }
  if (to) { if (!isValidDate(to)) return res.status(400).json({ message: 'Invalid "to" date.' }); where.push('attendance_date <= ?'); params.push(to); }

  const [records] = await db.query(
    `SELECT id, attendance_date, status FROM attendance WHERE ${where.join(' AND ')} ORDER BY attendance_date DESC`,
    params
  );
  res.json({ student: st[0], stats: statsFrom(records), records });
};
