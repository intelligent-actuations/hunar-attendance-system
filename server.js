const express = require('express');
const path = require('path');
const bcrypt = require('bcryptjs');
const { run, get } = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Helper: today's date in YYYY-MM-DD (local server time)
function getTodayDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// =========================================================
// POST /api/register  — create a new student account
// body: { name, email, password }
// =========================================================
app.post('/api/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Validation
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email and password are required' });
    }
    if (password.length < 4) {
      return res.status(400).json({ error: 'Password must be at least 4 characters' });
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }

    // Check for existing user
    const existing = await get('SELECT id FROM students WHERE email = ?', [email]);
    if (existing) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(password, salt);

    // Insert
    const result = await run(
      'INSERT INTO students (name, email, password_hash) VALUES (?, ?, ?)',
      [name.trim(), email.trim().toLowerCase(), hash]
    );

    return res.status(201).json({
      id: result.lastID,
      name: name.trim(),
      email: email.trim().toLowerCase()
    });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ error: 'Server error during registration' });
  }
});

// =========================================================

// =========================================================
// POST /api/teacher/register
// Create a new teacher account
// =========================================================

app.post('/api/teacher/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        error: 'Name, email and password are required'
      });
    }

    if (password.length < 4) {
      return res.status(400).json({
        error: 'Password must be at least 4 characters'
      });
    }

    const cleanEmail = email.trim().toLowerCase();

    const existing = await get(
      'SELECT id FROM teachers WHERE email = ?',
      [cleanEmail]
    );

    if (existing) {
      return res.status(409).json({
        error: 'Teacher email already registered'
      });
    }

    const hash = await bcrypt.hash(password, 10);

    const result = await run(
      'INSERT INTO teachers (name, email, password_hash) VALUES (?, ?, ?)',
      [name.trim(), cleanEmail, hash]
    );

    return res.status(201).json({
      id: result.lastID,
      name: name.trim(),
      email: cleanEmail,
      message: 'Teacher account created successfully'
    });

  } catch (err) {
    console.error('Teacher registration error:', err);

    return res.status(500).json({
      error: 'Server error during teacher registration'
    });
  }
});

// POST /api/login  — authenticate a student
// body: { email, password }
// =========================================================
app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const student = await get(
      'SELECT id, name, email, password_hash FROM students WHERE email = ?',
      [email.trim().toLowerCase()]
    );

    if (!student) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const match = await bcrypt.compare(password, student.password_hash);
    if (!match) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    return res.json({
      id: student.id,
      name: student.name,
      email: student.email
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Server error during login' });
  }
});

// =========================================================
// =========================================================
// POST /api/teacher/login
// Teacher Login
// =========================================================

app.post('/api/teacher/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        error: 'Email and password are required'
      });
    }

    const teacher = await get(
      'SELECT id, name, email, password_hash FROM teachers WHERE email = ?',
      [email.trim().toLowerCase()]
    );

    if (!teacher) {
      return res.status(401).json({
        error: 'Invalid email or password'
      });
    }

    const match = await bcrypt.compare(
      password,
      teacher.password_hash
    );

    if (!match) {
      return res.status(401).json({
        error: 'Invalid email or password'
      });
    }

    return res.json({
      id: teacher.id,
      name: teacher.name,
      email: teacher.email,
      role: 'teacher'
    });

  } catch (err) {
    console.error('Teacher login error:', err);

    return res.status(500).json({
      error: 'Server error during teacher login'
    });
  }
});
// POST /api/attendance  — mark attendance for today
// body: { userId }
// =========================================================
app.post('/api/attendance', async (req, res) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ error: 'userId is required' });
    }

    // Verify user exists
    const student = await get('SELECT id, name FROM students WHERE id = ?', [userId]);
    if (!student) {
      return res.status(404).json({ error: 'Student not found' });
    }

    const today = getTodayDate();

    // Check if already marked today
    const existing = await get(
      'SELECT id FROM attendance WHERE student_id = ? AND date = ?',
      [userId, today]
    );

    if (existing) {
      return res.status(409).json({
        error: `Attendance already marked for ${today}`,
        alreadyMarked: true
      });
    }

    // Insert attendance record
    const result = await run(
      'INSERT INTO attendance (student_id, date) VALUES (?, ?)',
      [userId, today]
    );

    return res.status(201).json({
      message: `Attendance marked for ${today}!`,
      attendanceId: result.lastID,
      date: today
    });
  } catch (err) {
    console.error('Attendance error:', err);
    return res.status(500).json({ error: 'Server error while marking attendance' });
  }
});

// =========================================================

// =========================================================
// GET /api/teacher/today-attendance
// Show students who are present today
// =========================================================

app.get('/api/teacher/today-attendance', async (req, res) => {
  try {
    const today = getTodayDate();

    const rows = await require('./database').all(
      `SELECT
        students.id,
        students.name,
        students.email,
        attendance.date,
        attendance.marked_at
       FROM attendance
       INNER JOIN students
       ON attendance.student_id = students.id
       WHERE attendance.date = ?
       ORDER BY attendance.marked_at DESC`,
      [today]
    );

    return res.json({
      date: today,
      count: rows.length,
      students: rows
    });

  } catch (err) {
    console.error('Today attendance error:', err);

    return res.status(500).json({
      error: 'Could not fetch today attendance'
    });
  }
});

// GET /api/attendance/:userId  — (optional) view history
// =========================================================
app.get('/api/attendance/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const rows = await require('./database').all(
      'SELECT id, date, marked_at FROM attendance WHERE student_id = ? ORDER BY date DESC',
      [userId]
    );
    return res.json({ records: rows, count: rows.length });
  } catch (err) {
    console.error('Fetch attendance error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

// Fallback: serve index.html for any non-API route
app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'API route not found' });
  }
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
app.listen(PORT, () => {
  console.log(`✅ Attendance server running at http://localhost:${PORT}`);
});