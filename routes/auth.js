
const express = require('express');
const bcrypt = require('bcryptjs');
const { run, get } = require('../database');

const router = express.Router();

// Register
router.post('/register', async (req, res) => {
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

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
      return res.status(400).json({
        error: 'Invalid email format'
      });
    }

    const cleanEmail = email.trim().toLowerCase();

    const existing = await get(
      'SELECT id FROM students WHERE email = ?',
      [cleanEmail]
    );

    if (existing) {
      return res.status(409).json({
        error: 'Email already registered'
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(password, salt);

    const result = await run(
      'INSERT INTO students (name, email, password_hash) VALUES (?, ?, ?)',
      [name.trim(), cleanEmail, hash]
    );

    res.status(201).json({
      id: result.lastID,
      name: name.trim(),
      email: cleanEmail
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({
      error: 'Server error during registration'
    });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        error: 'Email and password are required'
      });
    }

    const student = await get(
      'SELECT id, name, email, password_hash FROM students WHERE email = ?',
      [email.trim().toLowerCase()]
    );

    if (!student) {
      return res.status(401).json({
        error: 'Invalid email or password'
      });
    }

    const match = await bcrypt.compare(
      password,
      student.password_hash
    );

    if (!match) {
      return res.status(401).json({
        error: 'Invalid email or password'
      });
    }

    res.json({
      id: student.id,
      name: student.name,
      email: student.email
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({
      error: 'Server error during login'
    });
  }
});

module.exports = router;
