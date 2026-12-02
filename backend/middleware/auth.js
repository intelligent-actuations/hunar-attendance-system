// Authentication (who are you?) and authorization (are you allowed?)
const jwt = require('jsonwebtoken');
const db = require('../config/db');

// Reads "Authorization: Bearer <token>", verifies it and loads the user from MySQL
async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return res.status(401).json({ message: 'Authentication required. Please log in.' });

    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET);
    } catch (e) {
      return res.status(401).json({ message: 'Session expired or invalid. Please log in again.' });
    }

    const [rows] = await db.query(
      `SELECT u.id, u.name, u.email, u.role, s.id AS student_id
         FROM users u
         LEFT JOIN students s ON s.user_id = u.id
        WHERE u.id = ?`,
      [payload.id]
    );
    if (!rows.length) return res.status(401).json({ message: 'Account no longer exists.' });

    req.user = {
      id: rows[0].id,
      name: rows[0].name,
      email: rows[0].email,
      role: rows[0].role,
      studentId: rows[0].student_id
    };
    next();
  } catch (err) {
    next(err);
  }
}

// Allows only the listed roles, e.g. authorize('teacher')
function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'You do not have permission to do this.' });
    }
    next();
  };
}

module.exports = { authenticate, authorize };
