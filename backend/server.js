// Attendance Management System - Express server
require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const db = require('./config/db');
const { errorHandler } = require('./middleware/errorHandler');

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is missing. Please set it in backend/.env');
  process.exit(1);
}

const app = express();

app.use(cors());
app.use(express.json());

// REST API routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/students', require('./routes/studentRoutes'));
app.use('/api/attendance', require('./routes/attendanceRoutes'));
app.use('/api/leaves', require('./routes/leaveRoutes'));

// Unknown API route
app.use('/api', (req, res) => res.status(404).json({ message: 'API route not found.' }));

// Serve the frontend files (so the site opens at http://localhost:5000)
app.use(express.static(path.join(__dirname, '..', 'frontend')));

app.use(errorHandler);

const PORT = process.env.PORT || 5000;

(async () => {
  try {
    await db.query('SELECT 1'); // test the MySQL connection before starting
    console.log('MySQL connected successfully.');
  } catch (err) {
    console.error('Could not connect to MySQL:', err.message);
    console.error('Check DB_USER, DB_PASSWORD and DB_NAME in backend/.env and make sure MySQL is running.');
    process.exit(1);
  }
  app.listen(PORT, () => console.log(`Server running: http://localhost:${PORT}`));
})();
