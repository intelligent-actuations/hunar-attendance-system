// Creates sample teacher, students, attendance and leave data.
// Run once with:  npm run seed
// It is safe to run again: existing emails are skipped.
require('dotenv').config();
const bcrypt = require('bcrypt');
const db = require('./config/db');
const { todayStr, isWeekend, datesBetween } = require('./utils/helpers');

const addDays = (s, n) => {
  const d = new Date(s + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

(async () => {
  try {
    // 1. Teacher
    let [t] = await db.query('SELECT id FROM users WHERE email = ?', ['teacher@school.edu']);
    let teacherId;
    if (t.length) {
      teacherId = t[0].id;
    } else {
      const hash = await bcrypt.hash('teacher123', 10);
      const [r] = await db.query('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)', ['Mr. Ahmed Khan', 'teacher@school.edu', hash, 'teacher']);
      teacherId = r.insertId;
      console.log('Teacher created: teacher@school.edu / teacher123');
    }

    // 2. Students
    const list = [
      ['Ali Raza', 'ali'], ['Fatima Noor', 'fatima'], ['Hassan Ahmed', 'hassan'],
      ['Ayesha Malik', 'ayesha'], ['Usman Tariq', 'usman'], ['Zainab Ali', 'zainab']
    ];
    const ids = {};
    for (let i = 0; i < list.length; i++) {
      const [name, key] = list[i];
      const email = `${key}@school.edu`;
      const [ex] = await db.query('SELECT s.id FROM users u JOIN students s ON s.user_id = u.id WHERE u.email = ?', [email]);
      if (ex.length) { ids[key] = ex[0].id; continue; }
      const hash = await bcrypt.hash(`${key}123`, 10);
      const [u] = await db.query('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)', [name, email, hash, 'student']);
      const [s] = await db.query('INSERT INTO students (user_id, student_roll_number, class_name) VALUES (?, ?, ?)', [u.insertId, `CS-${101 + i}`, 'Class 10-A']);
      ids[key] = s.insertId;
      console.log(`Student created: ${email} / ${key}123`);
    }

    // 3. Attendance for the last 15 weekdays (today is left unmarked)
    let seedNum = 11;
    const rnd = () => { seedNum = (seedNum * 9301 + 49297) % 233280; return seedNum / 233280; };
    const today = todayStr();
    const values = [];
    let d = addDays(today, -1), count = 0;
    while (count < 15) {
      if (!isWeekend(d)) {
        Object.values(ids).forEach((sid) => {
          const r = rnd();
          values.push([sid, d, r < 0.8 ? 'present' : (r < 0.93 ? 'absent' : 'leave'), teacherId]);
        });
        count++;
      }
      d = addDays(d, -1);
    }
    await db.query(
      'INSERT IGNORE INTO attendance (student_id, attendance_date, status, marked_by) VALUES ?',
      [values]
    );

    // 4. Sample leave applications (only if none exist yet)
    const [[lc]] = await db.query('SELECT COUNT(*) AS c FROM leave_applications');
    if (lc.c === 0) {
      await db.query(
        `INSERT INTO leave_applications (student_id, start_date, end_date, reason, status, reviewed_by) VALUES ?`,
        [[
          [ids.ali, addDays(today, 2), addDays(today, 3), 'Family function out of town.', 'pending', null],
          [ids.fatima, addDays(today, -6), addDays(today, -5), 'Medical appointment and rest.', 'approved', teacherId],
          [ids.hassan, addDays(today, -12), addDays(today, -12), 'Personal work at home.', 'rejected', teacherId]
        ]]
      );
      const lv = datesBetween(addDays(today, -6), addDays(today, -5)).filter((x) => !isWeekend(x));
      if (lv.length) {
        await db.query(
          `INSERT INTO attendance (student_id, attendance_date, status, marked_by) VALUES ?
           ON DUPLICATE KEY UPDATE status = 'leave'`,
          [lv.map((x) => [ids.fatima, x, 'leave', teacherId])]
        );
      }
      console.log('Sample leave applications created.');
    }

    console.log('Seeding finished.');
  } catch (err) {
    console.error('Seeding failed:', err.message);
    process.exitCode = 1;
  } finally {
    await db.end();
  }
})();
