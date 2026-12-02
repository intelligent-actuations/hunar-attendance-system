const bcrypt = require('bcrypt');
const db = require('../config/db');
const { isEmail } = require('../utils/helpers');
const { validateStudent, createStudentAccount } = require('../utils/accounts');

const BASE_SELECT = `
  SELECT s.id, s.user_id, s.student_roll_number, s.class_name, s.created_at, u.name, u.email
    FROM students s
    JOIN users u ON u.id = s.user_id`;

// GET /api/students?search=   (teacher) - list with attendance percentage
exports.list = async (req, res) => {
  const search = (req.query.search || '').trim();
  const params = [];
  let where = '';
  if (search) {
    where = 'WHERE (u.name LIKE ? OR s.student_roll_number LIKE ? OR s.id = ?)';
    params.push(`%${search}%`, `%${search}%`, /^\d+$/.test(search) ? Number(search) : 0);
  }

  const [rows] = await db.query(
    `SELECT s.id, s.user_id, s.student_roll_number, s.class_name, u.name, u.email,
            COUNT(a.id) AS total,
            COALESCE(SUM(a.status = 'present'), 0) AS present,
            COALESCE(SUM(a.status = 'absent'), 0) AS absent,
            COALESCE(SUM(a.status = 'leave'), 0) AS leave_days
       FROM students s
       JOIN users u ON u.id = s.user_id
       LEFT JOIN attendance a ON a.student_id = s.id AND a.attendance_date <= CURDATE()
       ${where}
      GROUP BY s.id, s.user_id, s.student_roll_number, s.class_name, u.name, u.email
      ORDER BY u.name`,
    params
  );

  const students = rows.map((r) => {
    const total = Number(r.total), present = Number(r.present);
    return {
      id: r.id, user_id: r.user_id, name: r.name, email: r.email,
      student_roll_number: r.student_roll_number, class_name: r.class_name,
      total, present, absent: Number(r.absent), leave: Number(r.leave_days),
      pct: total ? Math.round((present / total) * 1000) / 10 : 0
    };
  });
  res.json({ students });
};

// POST /api/students   (teacher)
exports.create = async (req, res) => {
  const err = validateStudent(req.body, true);
  if (err) return res.status(400).json({ message: err });
  const result = await createStudentAccount(req.body);
  if (!result.ok) return res.status(result.status).json({ message: result.message });
  res.status(201).json({ message: 'Student added successfully.', student: result.student });
};

// GET /api/students/:id   (teacher: any student, student: only own record)
exports.getOne = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ message: 'Invalid student id.' });
  if (req.user.role === 'student' && id !== req.user.studentId) {
    return res.status(403).json({ message: 'You can only view your own profile.' });
  }
  const [rows] = await db.query(`${BASE_SELECT} WHERE s.id = ?`, [id]);
  if (!rows.length) return res.status(404).json({ message: 'Student not found.' });
  res.json({ student: rows[0] });
};

// PUT /api/students/:id   (teacher)
exports.update = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ message: 'Invalid student id.' });
  const err = validateStudent(req.body, false);
  if (err) return res.status(400).json({ message: err });

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const [found] = await conn.query('SELECT id, user_id FROM students WHERE id = ?', [id]);
    if (!found.length) { await conn.rollback(); return res.status(404).json({ message: 'Student not found.' }); }
    const userId = found[0].user_id;

    const email = String(req.body.email).trim().toLowerCase();
    const roll = String(req.body.student_roll_number).trim();

    const [e] = await conn.query('SELECT id FROM users WHERE email = ? AND id <> ?', [email, userId]);
    if (e.length) { await conn.rollback(); return res.status(409).json({ message: 'This email is already registered.' }); }
    const [r] = await conn.query('SELECT id FROM students WHERE student_roll_number = ? AND id <> ?', [roll, id]);
    if (r.length) { await conn.rollback(); return res.status(409).json({ message: 'This roll number is already used.' }); }

    await conn.query('UPDATE users SET name = ?, email = ? WHERE id = ?', [String(req.body.name).trim(), email, userId]);
    if (req.body.password) {
      const hash = await bcrypt.hash(String(req.body.password), 10);
      await conn.query('UPDATE users SET password = ? WHERE id = ?', [hash, userId]);
    }
    await conn.query('UPDATE students SET student_roll_number = ?, class_name = ? WHERE id = ?', [roll, String(req.body.class_name).trim(), id]);
    await conn.commit();
    res.json({ message: 'Student updated successfully.' });
  } catch (err2) {
    await conn.rollback();
    throw err2;
  } finally {
    conn.release();
  }
};

// DELETE /api/students/:id   (teacher) - removes the login account, attendance and leaves too
exports.remove = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ message: 'Invalid student id.' });
  const [found] = await db.query('SELECT user_id FROM students WHERE id = ?', [id]);
  if (!found.length) return res.status(404).json({ message: 'Student not found.' });
  await db.query('DELETE FROM users WHERE id = ?', [found[0].user_id]); // cascades to students, attendance, leaves
  res.json({ message: 'Student deleted successfully.' });
};

// keep isEmail import used for future validators
void isEmail;
