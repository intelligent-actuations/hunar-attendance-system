const db = require('../config/db');
const { todayStr, isValidDate, isWeekend, datesBetween } = require('../utils/helpers');

const LEAVE_SELECT = `
  SELECT l.id, l.student_id, l.start_date, l.end_date, l.reason, l.status, l.reviewed_by, l.created_at,
         u.name, s.student_roll_number, r.name AS reviewed_by_name
    FROM leave_applications l
    JOIN students s ON s.id = l.student_id
    JOIN users u ON u.id = s.user_id
    LEFT JOIN users r ON r.id = l.reviewed_by`;

// POST /api/leaves   (student)
exports.apply = async (req, res) => {
  if (!req.user.studentId) return res.status(403).json({ message: 'Only students can apply for leave.' });
  const { start_date, end_date } = req.body;
  const reason = (req.body.reason || '').trim();

  if (!isValidDate(start_date) || !isValidDate(end_date)) return res.status(400).json({ message: 'Valid start and end dates are required.' });
  if (start_date < todayStr()) return res.status(400).json({ message: 'Start date cannot be in the past.' });
  if (end_date < start_date) return res.status(400).json({ message: 'End date cannot be before the start date.' });
  if (datesBetween(start_date, end_date).length > 30) return res.status(400).json({ message: 'Leave cannot be longer than 30 days.' });
  if (reason.length < 10) return res.status(400).json({ message: 'Reason must be at least 10 characters.' });
  if (reason.length > 500) return res.status(400).json({ message: 'Reason is too long (max 500 characters).' });

  const [clash] = await db.query(
    `SELECT id FROM leave_applications
      WHERE student_id = ? AND status IN ('pending','approved') AND start_date <= ? AND end_date >= ?`,
    [req.user.studentId, end_date, start_date]
  );
  if (clash.length) return res.status(409).json({ message: 'You already have a pending or approved leave in these dates.' });

  const [r] = await db.query(
    'INSERT INTO leave_applications (student_id, start_date, end_date, reason) VALUES (?, ?, ?, ?)',
    [req.user.studentId, start_date, end_date, reason]
  );
  res.status(201).json({ message: 'Leave application submitted.', id: r.insertId });
};

// GET /api/leaves?status=&student_id=   (teacher)
exports.list = async (req, res) => {
  const { status, student_id } = req.query;
  const where = [];
  const params = [];
  if (status) {
    if (!['pending', 'approved', 'rejected'].includes(status)) return res.status(400).json({ message: 'Invalid status.' });
    where.push('l.status = ?'); params.push(status);
  }
  if (student_id) {
    if (!/^\d+$/.test(student_id)) return res.status(400).json({ message: 'Invalid student id.' });
    where.push('l.student_id = ?'); params.push(Number(student_id));
  }
  const [leaves] = await db.query(
    `${LEAVE_SELECT} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY l.created_at DESC, l.id DESC`,
    params
  );
  res.json({ leaves });
};

// GET /api/leaves/my   (student) - only the logged-in student's applications
exports.mine = async (req, res) => {
  if (!req.user.studentId) return res.status(403).json({ message: 'Only students have leave applications.' });
  const [leaves] = await db.query(
    `${LEAVE_SELECT} WHERE l.student_id = ? ORDER BY l.created_at DESC, l.id DESC`,
    [req.user.studentId]
  );
  res.json({ leaves });
};

// PUT /api/leaves/:id/status   (teacher)   Body: { status: 'approved' | 'rejected' }
exports.decide = async (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body;
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ message: 'Invalid leave id.' });
  if (!['approved', 'rejected'].includes(status)) return res.status(400).json({ message: 'Status must be approved or rejected.' });

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.query('SELECT * FROM leave_applications WHERE id = ? FOR UPDATE', [id]);
    if (!rows.length) { await conn.rollback(); return res.status(404).json({ message: 'Leave application not found.' }); }
    const leave = rows[0];
    if (leave.status !== 'pending') { await conn.rollback(); return res.status(409).json({ message: `This application is already ${leave.status}.` }); }

    await conn.query('UPDATE leave_applications SET status = ?, reviewed_by = ? WHERE id = ?', [status, req.user.id, id]);

    // Approved leave becomes "leave" attendance on weekdays
    if (status === 'approved') {
      const days = datesBetween(leave.start_date, leave.end_date).filter((d) => !isWeekend(d));
      if (days.length) {
        const values = days.map((d) => [leave.student_id, d, 'leave', req.user.id]);
        await conn.query(
          `INSERT INTO attendance (student_id, attendance_date, status, marked_by)
           VALUES ? ON DUPLICATE KEY UPDATE status = 'leave', marked_by = VALUES(marked_by)`,
          [values]
        );
      }
    }
    await conn.commit();
    res.json({ message: `Leave application ${status}.` });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
};
