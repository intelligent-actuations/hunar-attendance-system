const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { isEmail } = require('../utils/helpers');
const { validateStudent, createStudentAccount } = require('../utils/accounts');

const signToken = (user) =>
  jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d'
  });

// POST /api/auth/register
exports.register = async (req, res) => {
  const role = req.body.role || 'student';
  if (!['student', 'teacher'].includes(role)) {
    return res.status(400).json({ message: 'Role must be student or teacher.' });
  }

  if (role === 'student') {
    const err = validateStudent(req.body, true);
    if (err) return res.status(400).json({ message: err });
    const result = await createStudentAccount(req.body);
    if (!result.ok) return res.status(result.status).json({ message: result.message });
    return res.status(201).json({ message: 'Account created successfully. You can log in now.', user: result.student });
  }

  // Teacher accounts need the secret signup code from .env
  const { name, email, password, teacher_code } = req.body;
  if (!name || String(name).trim().length < 2) return res.status(400).json({ message: 'Name must be at least 2 characters.' });
  if (!email || !isEmail(email)) return res.status(400).json({ message: 'Please enter a valid email address.' });
  if (!password || String(password).length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters.' });
  if (!process.env.TEACHER_SIGNUP_CODE || teacher_code !== process.env.TEACHER_SIGNUP_CODE) {
    return res.status(403).json({ message: 'Invalid teacher signup code.' });
  }
  const em = String(email).trim().toLowerCase();
  const [dup] = await db.query('SELECT id FROM users WHERE email = ?', [em]);
  if (dup.length) return res.status(409).json({ message: 'This email is already registered.' });

  const hash = await bcrypt.hash(String(password), 10);
  const [r] = await db.query('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)', [String(name).trim(), em, hash, 'teacher']);
  res.status(201).json({ message: 'Teacher account created.', user: { id: r.insertId, name: String(name).trim(), email: em, role: 'teacher' } });
};

// POST /api/auth/login
exports.login = async (req, res) => {
  const { email, password, role } = req.body;
  if (!email || !password) return res.status(400).json({ message: 'Email and password are required.' });
  if (!isEmail(email)) return res.status(400).json({ message: 'Please enter a valid email address.' });

  const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [String(email).trim().toLowerCase()]);
  const user = rows[0];
  const ok = user && (await bcrypt.compare(String(password), user.password));
  if (!ok) return res.status(401).json({ message: 'Invalid email or password.' });

  if (role && role !== user.role) {
    return res.status(403).json({ message: `This account is not a ${role} account.` });
  }

  res.json({
    message: 'Login successful.',
    token: signToken(user),
    user: { id: user.id, name: user.name, email: user.email, role: user.role }
  });
};

// POST /api/auth/logout  (JWT is stateless, so the browser deletes the token)
exports.logout = async (req, res) => {
  res.json({ message: 'Logged out successfully.' });
};

// GET /api/auth/me
exports.me = async (req, res) => {
  const [rows] = await db.query('SELECT id, name, email, role, created_at FROM users WHERE id = ?', [req.user.id]);
  let student = null;
  if (req.user.role === 'student') {
    const [s] = await db.query('SELECT id, student_roll_number, class_name, created_at FROM students WHERE user_id = ?', [req.user.id]);
    student = s[0] || null;
  }
  res.json({ user: rows[0], student });
};
