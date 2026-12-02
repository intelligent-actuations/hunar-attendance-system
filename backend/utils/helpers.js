// Small helper functions used by several controllers

const pad = (n) => String(n).padStart(2, '0');

// Today's date as 'YYYY-MM-DD' (server local time)
function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// True only for real calendar dates written as YYYY-MM-DD
function isValidDate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + 'T00:00:00Z');
  return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

function isWeekend(s) {
  const g = new Date(s + 'T00:00:00Z').getUTCDay();
  return g === 0 || g === 6;
}

// All dates from a to b (inclusive)
function datesBetween(a, b) {
  const out = [];
  let d = new Date(a + 'T00:00:00Z');
  const end = new Date(b + 'T00:00:00Z');
  while (d <= end) {
    out.push(d.toISOString().slice(0, 10));
    d = new Date(d.getTime() + 86400000);
  }
  return out;
}

function isEmail(s) {
  return typeof s === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.trim());
}

// Count present / absent / leave. Future dates are ignored.
function statsFrom(records) {
  const today = todayStr();
  const s = { present: 0, absent: 0, leave: 0, total: 0, pct: 0 };
  records.forEach((r) => {
    if (r.attendance_date > today) return;
    s[r.status] += 1;
    s.total += 1;
  });
  s.pct = s.total ? Math.round((s.present / s.total) * 1000) / 10 : 0;
  return s;
}

module.exports = { todayStr, isValidDate, isWeekend, datesBetween, isEmail, statsFrom };
