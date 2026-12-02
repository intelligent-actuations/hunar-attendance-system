// Shared logic for creating a student account (used by register and by the teacher's "Add Student")
const bcrypt = require('bcrypt');
const db = require('../config/db');
const { isEmail } = require('./helpers');

// Returns an error message, or null when the data is valid
function validateStudent(body, passwordRequired) {
  const { name, email, password, student_roll_number, class_name } = body;
  if (!name || String(name).trim().length < 2) return 'Name must be at least 2 characters.';
  if (String(name).trim().length > 100) return 'Name is too long.';
  if (!email || !isEmail(email)) return 'Please enter a valid email address.';
  if (!student_roll_number || !String(student_roll_number).trim()) return 'Roll number is required.';
  if (String(student_roll_number).trim().length > 30) return 'Roll number is too long (max 30).';
  if (!class_name || !String(class_name).trim()) return 'Class name is required.';
  if (String(class_name).trim().length > 50) return 'Class name is too long (max 50).';
  if (passwordRequired || password) {
    if (!password || String(password).length < 6) return 'Password must be at least 6 characters.';
  }
  return null;
}

// Creates a user + student row inside one transaction
async function createStudentAccount(body) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const email = String(body.email).trim().toLowerCase();
    const roll = String(body.student_roll_number).trim();

    const [e] = await conn.query('SELECT id FROM users WHERE email = ?', [email]);
    if (e.length) { await conn.rollback(); return { ok: false, status: 409, message: 'This email is already registered.' }; }

    const [r] = await conn.query('SELECT id FROM students WHERE student_roll_number = ?', [roll]);
    if (r.length) { await conn.rollback(); return { ok: false, status: 409, message: 'This roll number is already used.' }; }

    const hash = await bcrypt.hash(String(body.password), 10);
    const [u] = await conn.query(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
      [String(body.name).trim(), email, hash, 'student']
    );
    const [s] = await conn.query(
      'INSERT INTO students (user_id, student_roll_number, class_name) VALUES (?, ?, ?)',
      [u.insertId, roll, String(body.class_name).trim()]
    );
    await conn.commit();
    return {
      ok: true,
      student: { id: s.insertId, user_id: u.insertId, name: String(body.name).trim(), email, student_roll_number: roll, class_name: String(body.class_name).trim() }
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

module.exports = { validateStudent, createStudentAccount };
