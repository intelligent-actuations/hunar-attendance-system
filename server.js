
const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Import routes
const authRoutes = require('./routes/auth');
const attendanceRoutes = require('./routes/attendance');

// Connect routes
app.use('/api', authRoutes);
app.use('/api/attendance', attendanceRoutes);

// API not found
app.use('/api', (req, res) => {
  res.status(404).json({
    error: 'API route not found'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`Attendance server running at http://localhost:${PORT}`);
});
