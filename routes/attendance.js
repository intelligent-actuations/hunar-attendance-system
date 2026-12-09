

const express = require('express');
const { run, get, all } = require('../database');

const router = express.Router();

// Today's date
function getTodayDate() {
  const now = new Date();

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

// POST /api/attendance
// Mark attendance
router.post('/', async (req, res) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({
        error: 'userId is required'
      });
    }

    // Check student
    const student = await get(
      'SELECT id, name FROM students WHERE id = ?',
      [userId]
    );

    if (!student) {
      return res.status(404).json({
        error: 'Student not found'
      });
    }

    const today = getTodayDate();

    // Check existing attendance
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

    // Insert attendance
    const result = await run(
      'INSERT INTO attendance (student_id, date) VALUES (?, ?)',
      [userId, today]
    );

    res.status(201).json({
      message: `Attendance marked for ${today}!`,
      attendanceId: result.lastID,
      date: today
    });

  } catch (err) {
    console.error('Attendance error:', err);

    res.status(500).json({
      error: 'Server error while marking attendance'
    });
  }
});

// GET /api/attendance/:userId
// Attendance history
router.get('/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    const rows = await all(
      'SELECT id, date, marked_at FROM attendance WHERE student_id = ? ORDER BY date DESC',
      [userId]
    );

    res.json({
      records: rows,
      count: rows.length
    });

  } catch (err) {
    console.error('Fetch attendance error:', err);

    res.status(500).json({
      error: 'Server error'
    });
  }
});

module.exports = router;
