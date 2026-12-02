/* =====================================================
   AttendPro - Frontend (talks to the Node.js REST API)
   One file used by all three pages:
     index.html              -> data-page="login"
     teacher-dashboard.html  -> data-page="teacher"
     student-dashboard.html  -> data-page="student"
   All data comes from MySQL through fetch() calls.
   Only the login token is kept in the browser (localStorage).
   ===================================================== */
(function () {
  'use strict';

  var PAGE = document.body.getAttribute('data-page');
  // Works when opened through the Node server (http://localhost:5000)
  var API = location.protocol === 'file:' ? 'http://localhost:5000/api' : '/api';
  var TOKEN_KEY = 'ams_token';
  var $ = function (id) { return document.getElementById(id); };

  /* ---------------------------------------------------
     1. HELPERS
     --------------------------------------------------- */
  function toISO(d) {
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }
  function todayISO() { return toISO(new Date()); }
  function parseISO(s) { var p = s.slice(0, 10).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); }
  function fmtDate(s) { return parseISO(s).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }); }
  function dayName(s) { return parseISO(s).toLocaleDateString('en-GB', { weekday: 'long' }); }
  function addDays(s, n) { var d = parseISO(s); d.setDate(d.getDate() + n); return toISO(d); }
  function daysCount(a, b) { return Math.round((parseISO(b) - parseISO(a)) / 86400000) + 1; }
  function isWeekend(s) { var g = parseISO(s).getDay(); return g === 0 || g === 6; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function initials(name) { return String(name).split(' ').map(function (w) { return w[0]; }).slice(0, 2).join('').toUpperCase(); }
  function goDashboard(role) { window.location.href = role === 'teacher' ? 'teacher-dashboard.html' : 'student-dashboard.html'; }

  function toast(msg, type) {
    var box = $('toastBox');
    if (!box) return;
    var t = document.createElement('div');
    t.className = 'toast ' + (type || 'info');
    t.textContent = msg;
    box.appendChild(t);
    setTimeout(function () { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; }, 2800);
    setTimeout(function () { t.remove(); }, 3200);
  }

  /* ---------------------------------------------------
     2. API HELPER (fetch + JWT token)
     --------------------------------------------------- */
  async function api(path, opts) {
    opts = opts || {};
    var headers = { 'Content-Type': 'application/json' };
    var token = localStorage.getItem(TOKEN_KEY);
    if (token) headers.Authorization = 'Bearer ' + token;

    var res;
    try {
      res = await fetch(API + path, {
        method: opts.method || 'GET',
        headers: headers,
        body: opts.body ? JSON.stringify(opts.body) : undefined
      });
    } catch (e) {
      throw new Error('Cannot connect to the server. Make sure the backend is running (npm start).');
    }

    var data = {};
    try { data = await res.json(); } catch (e) { /* no JSON body */ }

    // Token expired or invalid -> back to login (not on the login page itself)
    if (res.status === 401 && PAGE !== 'login') {
      localStorage.removeItem(TOKEN_KEY);
      window.location.href = 'index.html';
      throw new Error(data.message || 'Session expired.');
    }
    if (!res.ok) throw new Error(data.message || 'Request failed (' + res.status + ').');
    return data;
  }

  /* ---------------------------------------------------
     3. ICONS & SMALL UI PIECES
     --------------------------------------------------- */
  var ICONS = {
    dashboard: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    check: '<polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
    user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
    menu: '<line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/>',
    tick: '<polyline points="20 6 9 17 4 12"/>',
    x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    percent: '<line x1="19" y1="5" x2="5" y2="19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
    send: '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
    alert: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>'
  };
  function icon(n) {
    return '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (ICONS[n] || '') + '</svg>';
  }
  var LABELS = { present: 'Present', absent: 'Absent', leave: 'Leave', pending: 'Pending', approved: 'Approved', rejected: 'Rejected', none: 'Not Marked' };
  function badge(s) { return '<span class="badge ' + s + '">' + LABELS[s] + '</span>'; }
  function avatar(name, small) { return '<div class="avatar ' + (small ? 'sm' : '') + '">' + esc(initials(name)) + '</div>'; }
  function pageHead(title, sub, right) {
    return '<div class="page-head"><div><h2>' + title + '</h2>' + (sub ? '<span class="muted">' + sub + '</span>' : '') + '</div>' + (right || '') + '</div>';
  }
  function statCard(label, value, ic, tone) {
    return '<div class="stat-card"><div class="stat-icon tone-' + tone + '">' + icon(ic) + '</div><div class="stat-info"><strong>' + value + '</strong><span>' + label + '</span></div></div>';
  }
  function pctBar(p) { return '<div class="mini-pct"><b>' + p + '%</b><div class="progress"><span style="width:' + p + '%"></span></div></div>'; }
  function emptyRow(cols, msg) { return '<tr><td class="empty" colspan="' + cols + '">' + msg + '</td></tr>'; }

  /* ===================================================
     PART A: LOGIN PAGE
     =================================================== */
  function initLogin() {
    var role = 'teacher';

    // Already logged in? go straight to the dashboard
    if (localStorage.getItem(TOKEN_KEY)) {
      api('/auth/me').then(function (d) { goDashboard(d.user.role); })
        .catch(function () { localStorage.removeItem(TOKEN_KEY); });
    }

    function setRole(r) {
      role = r;
      document.querySelectorAll('.role-btn').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-role') === r); });
    }
    function clearErrors() {
      $('errEmail').textContent = ''; $('errPass').textContent = '';
      $('loginEmail').parentNode.classList.remove('invalid');
      $('loginPass').parentNode.classList.remove('invalid');
      $('loginError').classList.remove('show');
    }
    function showErr(id, msg) { var e = $(id); e.textContent = msg; e.classList.add('show'); }

    document.querySelectorAll('.role-btn').forEach(function (b) {
      b.addEventListener('click', function () { setRole(b.getAttribute('data-role')); clearErrors(); });
    });
    document.querySelectorAll('.demo-chip').forEach(function (b) {
      b.addEventListener('click', function () {
        setRole(b.getAttribute('data-role'));
        $('loginEmail').value = b.getAttribute('data-user');
        $('loginPass').value = b.getAttribute('data-pass');
        clearErrors();
      });
    });
    $('loginEmail').addEventListener('input', clearErrors);
    $('loginPass').addEventListener('input', clearErrors);

    $('showRegister').addEventListener('click', function () { $('loginForm').classList.add('hidden'); $('registerForm').classList.remove('hidden'); });
    $('showLogin').addEventListener('click', function () { $('registerForm').classList.add('hidden'); $('loginForm').classList.remove('hidden'); });

    // ---- Login ----
    $('loginForm').addEventListener('submit', async function (e) {
      e.preventDefault();
      clearErrors();
      var email = $('loginEmail').value.trim(), pass = $('loginPass').value, ok = true;
      if (!email) { $('errEmail').textContent = 'Email is required.'; $('loginEmail').parentNode.classList.add('invalid'); ok = false; }
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { $('errEmail').textContent = 'Enter a valid email address.'; $('loginEmail').parentNode.classList.add('invalid'); ok = false; }
      if (!pass) { $('errPass').textContent = 'Password is required.'; $('loginPass').parentNode.classList.add('invalid'); ok = false; }
      if (!ok) return;

      var btn = $('loginBtn');
      btn.disabled = true; btn.textContent = 'Signing in...';
      try {
        var d = await api('/auth/login', { method: 'POST', body: { email: email, password: pass, role: role } });
        localStorage.setItem(TOKEN_KEY, d.token);
        goDashboard(d.user.role);
      } catch (err) {
        showErr('loginError', err.message);
        btn.disabled = false; btn.textContent = 'Sign In';
      }
    });

    // ---- Student registration ----
    $('registerForm').addEventListener('submit', async function (e) {
      e.preventDefault();
      $('registerError').classList.remove('show');
      var body = {
        role: 'student',
        name: $('regName').value.trim(), email: $('regEmail').value.trim(),
        student_roll_number: $('regRoll').value.trim(), class_name: $('regClass').value.trim(),
        password: $('regPass').value
      };
      var msg = '';
      if (body.name.length < 2) msg = 'Name must be at least 2 characters.';
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(body.email)) msg = 'Enter a valid email address.';
      else if (!body.student_roll_number) msg = 'Roll number is required.';
      else if (!body.class_name) msg = 'Class is required.';
      else if (body.password.length < 6) msg = 'Password must be at least 6 characters.';
      if (msg) return showErr('registerError', msg);

      var btn = $('registerBtn');
      btn.disabled = true; btn.textContent = 'Creating...';
      try {
        await api('/auth/register', { method: 'POST', body: body });
        toast('Account created. Please sign in.', 'success');
        setRole('student');
        $('loginEmail').value = body.email; $('loginPass').value = '';
        $('registerForm').reset();
        $('registerForm').classList.add('hidden'); $('loginForm').classList.remove('hidden');
      } catch (err) {
        showErr('registerError', err.message);
      }
      btn.disabled = false; btn.textContent = 'Create Account';
    });
  }

  /* ===================================================
     PART B: DASHBOARDS (teacher + student)
     =================================================== */
  var me = null;          // logged-in user  { id, name, email, role }
  var meStudent = null;   // student profile { id, student_roll_number, class_name } (students only)
  var renderId = 0;
  var lastHistory = [];

  var NAV = {
    teacher: [
      ['dashboard', 'Dashboard', 'dashboard'], ['students', 'Students', 'users'], ['mark', 'Mark Attendance', 'check'],
      ['leaves', 'Leave Requests', 'file'], ['daily', 'Daily Records', 'calendar'], ['history', 'Attendance History', 'clock'],
      ['report', 'Student Report', 'user']
    ],
    student: [
      ['dashboard', 'Dashboard', 'dashboard'], ['profile', 'My Profile', 'user'], ['attendance', 'My Attendance', 'calendar'],
      ['apply', 'Apply for Leave', 'send'], ['myleaves', 'My Leave Status', 'file']
    ]
  };

  var state = {
    page: 'dashboard',
    markDate: todayISO(), dailyDate: todayISO(),
    histFrom: addDays(todayISO(), -30), histTo: todayISO(), histStudent: 'all', histStatus: 'all',
    reportStudent: '', studentSearch: '', leaveFilter: 'all',
    myStatus: 'all', myMonth: ''
  };

  function navigate(page) {
    state.page = NAV[PAGE].some(function (n) { return n[0] === page; }) ? page : 'dashboard';
    $('sidebar').classList.remove('open'); $('overlay').classList.remove('show');
    renderApp();
    window.scrollTo(0, 0);
  }

  /* ---------- TEACHER VIEWS ---------- */
  async function vTeacherDashboard() {
    var today = todayISO();
    var r = await Promise.all([
      api('/attendance/summary?date=' + today),
      api('/leaves?status=pending'),
      api('/students'),
      api('/attendance?date=' + today)
    ]);
    var sum = r[0], pending = r[1].leaves, students = r[2].students, todayMap = {};
    r[3].records.forEach(function (a) { todayMap[a.student_id] = a.status; });

    var maxV = Math.max(sum.totalStudents, 1);
    var bars = sum.trend.map(function (t) {
      return '<div class="bar-col"><span class="bar-val">' + t.present + '</span><div class="bar" style="height:' + Math.round((t.present / maxV) * 100) + '%"></div><span class="bar-lbl">' +
        parseISO(t.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }) + '</span></div>';
    }).join('') || '<p class="muted">No attendance data yet.</p>';

    var pendingList = pending.slice(0, 5).map(function (l) {
      return '<div class="list-item"><div><strong>' + esc(l.name) + '</strong><small>' + fmtDate(l.start_date) + ' to ' + fmtDate(l.end_date) + '</small></div>' +
        '<div class="actions"><button class="btn btn-success btn-sm" data-action="approve" data-id="' + l.id + '">Approve</button>' +
        '<button class="btn btn-danger btn-sm" data-action="reject" data-id="' + l.id + '">Reject</button></div></div>';
    }).join('') || '<p class="muted">No pending leave requests.</p>';

    var rows = students.map(function (s) {
      return '<tr><td><div class="person">' + avatar(s.name, true) + esc(s.name) + '</div></td><td>' + esc(s.student_roll_number) + '</td><td>' + badge(todayMap[s.id] || 'none') + '</td></tr>';
    }).join('') || emptyRow(3, 'No students registered yet.');

    return pageHead('Teacher Dashboard', dayName(today) + ', ' + fmtDate(today),
      '<button class="btn btn-primary" data-action="goto" data-page="mark">' + icon('check') + ' Mark Today\'s Attendance</button>') +
      '<div class="grid-cards">' +
      statCard('Total Students', sum.totalStudents, 'users', 'navy') + statCard('Present Today', sum.present, 'tick', 'green') +
      statCard('Absent Today', sum.absent, 'x', 'red') + statCard('On Leave Today', sum.leave, 'calendar', 'blue') +
      statCard('Not Marked Today', sum.unmarked, 'alert', 'amber') + statCard('Pending Leaves', sum.pendingLeaves, 'file', 'amber') +
      statCard('Overall Attendance', sum.overallPct + '%', 'percent', 'blue') + '</div>' +
      '<div class="two-col"><div class="card"><div class="card-head"><h4>Attendance Trend (Present, last 7 days)</h4></div><div class="card-body"><div class="bars">' + bars + '</div></div></div>' +
      '<div class="card"><div class="card-head"><h4>Pending Leave Requests</h4><button class="btn btn-outline btn-sm" data-action="goto" data-page="leaves">View All</button></div><div class="card-body">' + pendingList + '</div></div></div>' +
      '<div class="card"><div class="card-head"><h4>Today\'s Status</h4></div><div class="table-wrap"><table><thead><tr><th>Student</th><th>Roll No</th><th>Status</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
  }

  function studentRows(list) {
    return list.map(function (s) {
      return '<tr><td><div class="person">' + avatar(s.name, true) + esc(s.name) + '</div></td><td>' + esc(s.student_roll_number) + '</td><td>' + esc(s.class_name) + '</td><td>' + esc(s.email) +
        '</td><td>' + pctBar(s.pct) + '</td><td><div class="row-actions">' +
        '<button class="btn btn-outline btn-sm" data-action="viewStudent" data-id="' + s.id + '">Report</button>' +
        '<button class="btn btn-outline btn-sm" data-action="editStudent" data-id="' + s.id + '">Edit</button>' +
        '<button class="btn btn-danger btn-sm" data-action="deleteStudent" data-id="' + s.id + '" data-name="' + esc(s.name) + '">Delete</button></div></td></tr>';
    }).join('') || emptyRow(6, 'No students found.');
  }

  async function vStudents() {
    var d = await api('/students?search=' + encodeURIComponent(state.studentSearch));
    return pageHead('Registered Students', 'Add, edit or remove students',
      '<button class="btn btn-primary" data-action="addStudent">' + icon('plus') + ' Add Student</button>') +
      '<div class="card"><div class="toolbar"><div class="tool grow"><label for="searchStudent">Search</label>' +
      '<input id="searchStudent" data-input="studentSearch" type="text" placeholder="Search by name, roll number or ID" value="' + esc(state.studentSearch) + '"></div></div>' +
      '<div class="table-wrap"><table><thead><tr><th>Name</th><th>Roll No</th><th>Class</th><th>Email</th><th>Attendance</th><th>Actions</th></tr></thead><tbody id="studentsBody">' + studentRows(d.students) + '</tbody></table></div></div>';
  }

  async function vMark() {
    var date = state.markDate;
    var r = await Promise.all([api('/students'), api('/attendance?date=' + date)]);
    var map = {};
    r[1].records.forEach(function (a) { map[a.student_id] = a.status; });

    var rows = r[0].students.map(function (s, i) {
      var cur = map[s.id] || 'none';
      return '<tr><td>' + (i + 1) + '</td><td>' + esc(s.student_roll_number) + '</td><td><div class="person">' + avatar(s.name, true) + esc(s.name) + '</div></td><td>' + badge(cur) + '</td><td><div class="actions">' +
        '<button class="btn-chip p ' + (cur === 'present' ? 'active' : '') + '" data-action="mark" data-id="' + s.id + '" data-status="present">Present</button>' +
        '<button class="btn-chip a ' + (cur === 'absent' ? 'active' : '') + '" data-action="mark" data-id="' + s.id + '" data-status="absent">Absent</button>' +
        '<button class="btn-chip l ' + (cur === 'leave' ? 'active' : '') + '" data-action="mark" data-id="' + s.id + '" data-status="leave">Leave</button></div></td></tr>';
    }).join('') || emptyRow(5, 'No students registered yet.');

    return pageHead('Mark Attendance', 'Choose a date and mark each student. Changes are saved to the database instantly.') +
      (isWeekend(date) ? '<div class="notice warn">' + dayName(date) + ' is a weekend. You can still mark attendance if needed.</div>' : '') +
      '<div class="card"><div class="toolbar"><div class="tool"><label for="markDate">Date</label><input type="date" id="markDate" data-bind="markDate" max="' + todayISO() + '" value="' + date + '"></div>' +
      '<div class="tool" style="flex:0 0 auto"><label>&nbsp;</label><div class="actions">' +
      '<button class="btn btn-success btn-sm" data-action="markAll" data-status="present">Mark All Present</button>' +
      '<button class="btn btn-danger btn-sm" data-action="markAll" data-status="absent">Mark All Absent</button></div></div></div>' +
      '<div class="table-wrap"><table><thead><tr><th>#</th><th>Roll No</th><th>Student</th><th>Current</th><th>Mark As</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
  }

  async function vLeaves() {
    var f = state.leaveFilter;
    var d = await api('/leaves' + (f !== 'all' ? '?status=' + f : ''));
    var chips = ['all', 'pending', 'approved', 'rejected'].map(function (k) {
      return '<button class="chip ' + (f === k ? 'active' : '') + '" data-action="leaveFilter" data-filter="' + k + '">' + (k === 'all' ? 'All' : LABELS[k]) + '</button>';
    }).join('');
    var rows = d.leaves.map(function (l) {
      var acts = l.status === 'pending'
        ? '<div class="actions"><button class="btn btn-success btn-sm" data-action="approve" data-id="' + l.id + '">Approve</button><button class="btn btn-danger btn-sm" data-action="reject" data-id="' + l.id + '">Reject</button></div>'
        : '<span class="muted">' + (l.reviewed_by_name ? 'By ' + esc(l.reviewed_by_name) : '-') + '</span>';
      return '<tr><td><div class="person">' + avatar(l.name, true) + esc(l.name) + '</div></td><td>' + fmtDate(l.start_date) + ' to ' + fmtDate(l.end_date) +
        '</td><td class="reason-cell">' + esc(l.reason) + '</td><td>' + fmtDate(l.created_at) + '</td><td>' + badge(l.status) + '</td><td>' + acts + '</td></tr>';
    }).join('') || emptyRow(6, 'No leave requests found.');

    return pageHead('Leave Requests', 'Approve or reject student leave applications') +
      '<div class="card"><div class="toolbar"><div class="chips">' + chips + '</div></div>' +
      '<div class="table-wrap"><table><thead><tr><th>Student</th><th>Leave Dates</th><th>Reason</th><th>Applied On</th><th>Status</th><th>Action</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
  }

  async function vDaily() {
    var date = state.dailyDate;
    var r = await Promise.all([api('/students'), api('/attendance?date=' + date)]);
    var map = {}, c = { present: 0, absent: 0, leave: 0, none: 0 };
    r[1].records.forEach(function (a) { map[a.student_id] = a.status; });
    var rows = r[0].students.map(function (s, i) {
      var st = map[s.id] || 'none';
      c[st]++;
      return '<tr><td>' + (i + 1) + '</td><td>' + esc(s.student_roll_number) + '</td><td><div class="person">' + avatar(s.name, true) + esc(s.name) + '</div></td><td>' + badge(st) + '</td></tr>';
    }).join('') || emptyRow(4, 'No students registered yet.');

    return pageHead('Daily Attendance Records', dayName(date) + ', ' + fmtDate(date)) +
      '<div class="grid-cards">' + statCard('Present', c.present, 'tick', 'green') + statCard('Absent', c.absent, 'x', 'red') +
      statCard('Leave', c.leave, 'calendar', 'blue') + statCard('Not Marked', c.none, 'alert', 'amber') + '</div>' +
      '<div class="card"><div class="toolbar"><div class="tool"><label for="dailyDate">Select Date</label><input type="date" id="dailyDate" data-bind="dailyDate" value="' + date + '"></div></div>' +
      '<div class="table-wrap"><table><thead><tr><th>#</th><th>Roll No</th><th>Student</th><th>Status</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
  }

  async function vHistory() {
    var q = '?from=' + state.histFrom + '&to=' + state.histTo;
    if (state.histStudent !== 'all') q += '&student_id=' + state.histStudent;
    if (state.histStatus !== 'all') q += '&status=' + state.histStatus;
    var r = await Promise.all([api('/students'), api('/attendance' + q)]);
    lastHistory = r[1].records;

    var opts = '<option value="all">All Students</option>' + r[0].students.map(function (s) {
      return '<option value="' + s.id + '"' + (String(state.histStudent) === String(s.id) ? ' selected' : '') + '>' + esc(s.name) + '</option>';
    }).join('');
    var sopts = ['all', 'present', 'absent', 'leave'].map(function (k) {
      return '<option value="' + k + '"' + (state.histStatus === k ? ' selected' : '') + '>' + (k === 'all' ? 'All Status' : LABELS[k]) + '</option>';
    }).join('');
    var rows = lastHistory.map(function (a) {
      return '<tr><td>' + fmtDate(a.attendance_date) + '</td><td>' + dayName(a.attendance_date) + '</td><td><div class="person">' + avatar(a.name, true) + esc(a.name) + '</div></td><td>' + esc(a.student_roll_number) + '</td><td>' + badge(a.status) + '</td></tr>';
    }).join('') || emptyRow(5, 'No records match the selected filters.');

    return pageHead('Attendance History', lastHistory.length + ' records found',
      '<button class="btn btn-outline" data-action="exportCSV">' + icon('download') + ' Download CSV</button>') +
      '<div class="card"><div class="toolbar">' +
      '<div class="tool"><label for="hFrom">From</label><input type="date" id="hFrom" data-bind="histFrom" value="' + state.histFrom + '"></div>' +
      '<div class="tool"><label for="hTo">To</label><input type="date" id="hTo" data-bind="histTo" value="' + state.histTo + '"></div>' +
      '<div class="tool"><label for="hStu">Student</label><select id="hStu" data-bind="histStudent">' + opts + '</select></div>' +
      '<div class="tool"><label for="hSt">Status</label><select id="hSt" data-bind="histStatus">' + sopts + '</select></div></div>' +
      '<div class="table-wrap"><table><thead><tr><th>Date</th><th>Day</th><th>Student</th><th>Roll No</th><th>Status</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
  }

  async function vReport() {
    var d = await api('/students');
    var students = d.students;
    if (!students.length) return pageHead('Student Report', '') + '<div class="notice info">No students available.</div>';
    var chosen = students.find(function (s) { return String(s.id) === String(state.reportStudent); });
    if (!chosen) { chosen = students[0]; state.reportStudent = chosen.id; }

    var r = await Promise.all([api('/attendance/' + chosen.id), api('/leaves?student_id=' + chosen.id)]);
    var st = r[0].stats, recs = r[0].records, leaves = r[1].leaves;

    var opts = students.map(function (s) {
      return '<option value="' + s.id + '"' + (s.id === chosen.id ? ' selected' : '') + '>' + esc(s.name) + ' (' + esc(s.student_roll_number) + ')</option>';
    }).join('');
    var rows = recs.slice(0, 60).map(function (a) {
      return '<tr><td>' + fmtDate(a.attendance_date) + '</td><td>' + dayName(a.attendance_date) + '</td><td>' + badge(a.status) + '</td></tr>';
    }).join('') || emptyRow(3, 'No attendance recorded yet.');

    return pageHead('Student Report', 'Individual attendance details') +
      '<div class="card"><div class="toolbar"><div class="tool grow"><label for="repStu">Select Student</label><select id="repStu" data-bind="reportStudent">' + opts + '</select></div></div></div>' +
      '<div class="card"><div class="card-body"><div class="profile-box">' + avatar(chosen.name) +
      '<div><h4>' + esc(chosen.name) + '</h4><span class="muted">Roll No: ' + esc(chosen.student_roll_number) + ' | ' + esc(chosen.class_name) + ' | ' + esc(chosen.email) + '</span></div></div></div></div>' +
      '<div class="grid-cards">' + statCard('Present Days', st.present, 'tick', 'green') + statCard('Absent Days', st.absent, 'x', 'red') +
      statCard('Leave Days', st.leave, 'calendar', 'blue') + statCard('Attendance %', st.pct + '%', 'percent', 'navy') + '</div>' +
      (st.total && st.pct < 75 ? '<div class="notice danger">Attendance of this student is below 75%.</div>' : '') +
      '<div class="two-col"><div class="card"><div class="card-head"><h4>Attendance Records (latest 60)</h4></div><div class="table-wrap"><table><thead><tr><th>Date</th><th>Day</th><th>Status</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>' +
      '<div class="card"><div class="card-head"><h4>Leave Applications</h4></div><div class="card-body">' +
      (leaves.map(function (l) {
        return '<div class="list-item"><div><strong>' + fmtDate(l.start_date) + ' to ' + fmtDate(l.end_date) + '</strong><small>' + esc(l.reason) + '</small></div>' + badge(l.status) + '</div>';
      }).join('') || '<p class="muted">No leave applications.</p>') + '</div></div></div>';
  }

  /* ---------- STUDENT VIEWS (API only returns the logged-in student's own data) ---------- */
  async function vStudentDashboard() {
    var r = await Promise.all([api('/attendance/' + meStudent.id), api('/leaves/my')]);
    var st = r[0].stats, recs = r[0].records.filter(function (a) { return a.attendance_date <= todayISO(); }), leaves = r[1].leaves;
    var recent = recs.slice(0, 7).map(function (a) {
      return '<tr><td>' + fmtDate(a.attendance_date) + '</td><td>' + dayName(a.attendance_date) + '</td><td>' + badge(a.status) + '</td></tr>';
    }).join('') || emptyRow(3, 'No attendance recorded yet.');
    var last = leaves[0];

    return pageHead('Welcome, ' + esc(me.name.split(' ')[0]), 'Roll No: ' + esc(meStudent.student_roll_number) + ' | ' + esc(meStudent.class_name),
      '<button class="btn btn-primary" data-action="goto" data-page="apply">' + icon('send') + ' Apply for Leave</button>') +
      (st.total && st.pct < 75 ? '<div class="notice danger">Your attendance is below 75%. Please attend classes regularly.</div>' : '') +
      '<div class="grid-cards">' + statCard('Present Days', st.present, 'tick', 'green') + statCard('Absent Days', st.absent, 'x', 'red') +
      statCard('Leave Days', st.leave, 'calendar', 'blue') + statCard('Total Days', st.total, 'clock', 'navy') + '</div>' +
      '<div class="two-col"><div class="card"><div class="card-head"><h4>Attendance Percentage</h4></div><div class="card-body"><div class="ring-wrap">' +
      '<div class="ring" style="--p:' + st.pct + '"><div class="ring-inner"><strong>' + st.pct + '%</strong><span>Attendance</span></div></div>' +
      '<div><p><strong>' + st.present + '</strong> present out of <strong>' + st.total + '</strong> days.</p><p class="muted">Formula: (Present Days / Total Days) x 100</p></div></div></div></div>' +
      '<div class="card"><div class="card-head"><h4>Latest Leave Request</h4></div><div class="card-body">' +
      (last ? '<div class="list-item"><div><strong>' + fmtDate(last.start_date) + ' to ' + fmtDate(last.end_date) + '</strong><small>' + esc(last.reason) + '</small></div>' + badge(last.status) + '</div>'
        : '<p class="muted">You have not applied for any leave yet.</p>') + '</div></div></div>' +
      '<div class="card"><div class="card-head"><h4>Recent Attendance</h4><button class="btn btn-outline btn-sm" data-action="goto" data-page="attendance">View All</button></div>' +
      '<div class="table-wrap"><table><thead><tr><th>Date</th><th>Day</th><th>Status</th></tr></thead><tbody>' + recent + '</tbody></table></div></div>';
  }

  async function vProfile() {
    var st = (await api('/attendance/' + meStudent.id)).stats;
    function row(k, v) { return '<div class="list-item"><span class="muted">' + k + '</span><strong>' + esc(v) + '</strong></div>'; }
    return pageHead('My Profile', 'Your personal details') +
      '<div class="card form-card"><div class="card-body"><div class="profile-box" style="margin-bottom:14px">' + avatar(me.name) +
      '<div><h4>' + esc(me.name) + '</h4><span class="muted">Student</span></div></div>' +
      row('Email', me.email) + row('Roll Number', meStudent.student_roll_number) + row('Class', meStudent.class_name) +
      row('Registered On', fmtDate(meStudent.created_at)) + row('Attendance', st.pct + '%') + '</div></div>';
  }

  async function vMyAttendance() {
    var q = '';
    var d = await api('/attendance/' + meStudent.id + q);
    var today = todayISO();
    var all = d.records.filter(function (a) { return a.attendance_date <= today; });
    var list = all.filter(function (a) {
      return (state.myStatus === 'all' || a.status === state.myStatus) && (!state.myMonth || a.attendance_date.slice(0, 7) === state.myMonth);
    });
    var rows = list.map(function (a) {
      return '<tr><td>' + fmtDate(a.attendance_date) + '</td><td>' + dayName(a.attendance_date) + '</td><td>' + badge(a.status) + '</td></tr>';
    }).join('') || emptyRow(3, 'No records found for the selected filters.');
    var sopts = ['all', 'present', 'absent', 'leave'].map(function (k) {
      return '<option value="' + k + '"' + (state.myStatus === k ? ' selected' : '') + '>' + (k === 'all' ? 'All Status' : LABELS[k]) + '</option>';
    }).join('');
    var st = d.stats;

    return pageHead('My Attendance', 'Your date-wise attendance history') +
      '<div class="grid-cards">' + statCard('Present', st.present, 'tick', 'green') + statCard('Absent', st.absent, 'x', 'red') +
      statCard('Leave', st.leave, 'calendar', 'blue') + statCard('Attendance %', st.pct + '%', 'percent', 'navy') + '</div>' +
      '<div class="card"><div class="toolbar">' +
      '<div class="tool"><label for="mStatus">Status</label><select id="mStatus" data-bind="myStatus">' + sopts + '</select></div>' +
      '<div class="tool"><label for="mMonth">Month</label><input type="month" id="mMonth" data-bind="myMonth" value="' + state.myMonth + '"></div>' +
      '<div class="tool" style="flex:0 0 auto"><label>&nbsp;</label><button class="btn btn-outline" data-action="clearMyFilters">Clear</button></div></div>' +
      '<div class="table-wrap"><table><thead><tr><th>Date</th><th>Day</th><th>Status</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
  }

  async function vApply() {
    var t = todayISO();
    return pageHead('Apply for Leave', 'Submit a leave application to your teacher') +
      '<div class="card form-card"><div class="card-body"><form id="leaveForm" novalidate>' +
      '<div class="form-row">' +
      '<div class="field"><label for="lvFrom">From Date</label><input type="date" id="lvFrom" min="' + t + '"><small class="field-error" data-err="from"></small></div>' +
      '<div class="field"><label for="lvTo">To Date</label><input type="date" id="lvTo" min="' + t + '"><small class="field-error" data-err="to"></small></div></div>' +
      '<div class="field"><label for="lvReason">Reason for Leave</label><textarea id="lvReason" maxlength="500" placeholder="Write the reason for your leave (at least 10 characters)"></textarea><small class="field-error" data-err="reason"></small></div>' +
      '<button type="submit" class="btn btn-primary" id="leaveBtn">' + icon('send') + ' Submit Application</button></form></div></div>';
  }

  async function vMyLeaves() {
    var list = (await api('/leaves/my')).leaves;
    var c = { pending: 0, approved: 0, rejected: 0 };
    list.forEach(function (l) { c[l.status]++; });
    var rows = list.map(function (l) {
      return '<tr><td>' + fmtDate(l.created_at) + '</td><td>' + fmtDate(l.start_date) + ' to ' + fmtDate(l.end_date) + '</td><td>' + daysCount(l.start_date, l.end_date) +
        '</td><td class="reason-cell">' + esc(l.reason) + '</td><td>' + badge(l.status) + '</td><td>' + (l.reviewed_by_name ? esc(l.reviewed_by_name) : '-') + '</td></tr>';
    }).join('') || emptyRow(6, 'You have not submitted any leave applications.');

    return pageHead('My Leave Status', 'Track your leave applications',
      '<button class="btn btn-primary" data-action="goto" data-page="apply">' + icon('send') + ' New Application</button>') +
      '<div class="grid-cards">' + statCard('Pending', c.pending, 'clock', 'amber') + statCard('Approved', c.approved, 'tick', 'green') + statCard('Rejected', c.rejected, 'x', 'red') + '</div>' +
      '<div class="card"><div class="table-wrap"><table><thead><tr><th>Applied On</th><th>Leave Dates</th><th>Days</th><th>Reason</th><th>Status</th><th>Reviewed By</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
  }

  var VIEWS = {
    teacher: { dashboard: vTeacherDashboard, students: vStudents, mark: vMark, leaves: vLeaves, daily: vDaily, history: vHistory, report: vReport },
    student: { dashboard: vStudentDashboard, profile: vProfile, attendance: vMyAttendance, apply: vApply, myleaves: vMyLeaves }
  };

  async function renderApp() {
    var mine = ++renderId;
    $('nav').innerHTML = NAV[PAGE].map(function (n) {
      return '<button type="button" class="nav-item ' + (state.page === n[0] ? 'active' : '') + '" data-page="' + n[0] + '">' + icon(n[2]) + '<span>' + n[1] + '</span></button>';
    }).join('');
    var item = NAV[PAGE].find(function (n) { return n[0] === state.page; });
    $('pageTitle').textContent = item ? item[1] : 'Dashboard';

    var box = $('content');
    box.innerHTML = '<div class="loading"><div class="spinner"></div></div>';
    try {
      var html = await VIEWS[PAGE][state.page]();
      if (mine !== renderId) return;   // user already moved to another page
      box.innerHTML = html;
    } catch (err) {
      if (mine !== renderId) return;
      box.innerHTML = '<div class="notice danger">' + esc(err.message) + '</div>';
    }
  }

  /* ---------- Student add / edit popup (teacher) ---------- */
  function fld(id, label, type, val, ph) {
    return '<div class="field"><label for="' + id + '">' + label + '</label><input type="' + type + '" id="' + id + '" value="' + esc(val || '') + '" placeholder="' + esc(ph || '') + '"></div>';
  }
  function openStudentModal(s) {
    var edit = !!s;
    $('modalTitle').textContent = edit ? 'Edit Student' : 'Add New Student';
    $('modalBody').innerHTML =
      '<form id="studentForm" novalidate data-id="' + (edit ? s.id : '') + '"><div class="form-error" id="sfError"></div>' +
      fld('sfName', 'Full Name', 'text', edit ? s.name : '', 'Student full name') +
      fld('sfEmail', 'Email', 'email', edit ? s.email : '', 'student@example.com') +
      '<div class="form-row">' + fld('sfRoll', 'Roll Number', 'text', edit ? s.student_roll_number : '', 'e.g. CS-110') +
      fld('sfClass', 'Class', 'text', edit ? s.class_name : '', 'e.g. Class 10-A') + '</div>' +
      fld('sfPass', edit ? 'New Password (leave empty to keep old)' : 'Password', 'password', '', edit ? 'Optional' : 'At least 6 characters') +
      '<div class="modal-actions"><button type="button" class="btn btn-outline" data-action="closeModal">Cancel</button>' +
      '<button type="submit" class="btn btn-primary" id="sfBtn">' + (edit ? 'Save Changes' : 'Add Student') + '</button></div></form>';
    $('modal').classList.remove('hidden');
  }
  function closeModal() { $('modal').classList.add('hidden'); $('modalBody').innerHTML = ''; }

  async function submitStudentForm(e) {
    e.preventDefault();
    var form = e.target, id = form.getAttribute('data-id'), err = $('sfError');
    err.classList.remove('show');
    var body = {
      name: $('sfName').value.trim(), email: $('sfEmail').value.trim(),
      student_roll_number: $('sfRoll').value.trim(), class_name: $('sfClass').value.trim(),
      password: $('sfPass').value
    };
    var msg = '';
    if (body.name.length < 2) msg = 'Name must be at least 2 characters.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(body.email)) msg = 'Enter a valid email address.';
    else if (!body.student_roll_number) msg = 'Roll number is required.';
    else if (!body.class_name) msg = 'Class is required.';
    else if (!id && body.password.length < 6) msg = 'Password must be at least 6 characters.';
    else if (id && body.password && body.password.length < 6) msg = 'New password must be at least 6 characters.';
    if (msg) { err.textContent = msg; err.classList.add('show'); return; }

    var btn = $('sfBtn'); btn.disabled = true;
    try {
      if (id) {
        if (!body.password) delete body.password;
        await api('/students/' + id, { method: 'PUT', body: body });
        toast('Student updated.', 'success');
      } else {
        await api('/students', { method: 'POST', body: body });
        toast('Student added.', 'success');
      }
      closeModal();
      renderApp();
    } catch (er) {
      err.textContent = er.message; err.classList.add('show');
      btn.disabled = false;
    }
  }

  /* ---------- Leave form (student) ---------- */
  function setErr(name, msg) {
    var el = document.querySelector('[data-err="' + name + '"]');
    if (!el) return;
    el.textContent = msg;
    el.parentNode.classList.toggle('invalid', !!msg);
  }
  async function submitLeaveForm(e) {
    e.preventDefault();
    var from = $('lvFrom').value, to = $('lvTo').value, reason = $('lvReason').value.trim(), today = todayISO(), ok = true;
    ['from', 'to', 'reason'].forEach(function (n) { setErr(n, ''); });

    if (!from) { setErr('from', 'Please select the start date.'); ok = false; }
    else if (from < today) { setErr('from', 'Start date cannot be in the past.'); ok = false; }
    if (!to) { setErr('to', 'Please select the end date.'); ok = false; }
    else if (from && to < from) { setErr('to', 'End date cannot be before the start date.'); ok = false; }
    if (!reason) { setErr('reason', 'Please enter the reason for leave.'); ok = false; }
    else if (reason.length < 10) { setErr('reason', 'Reason must be at least 10 characters.'); ok = false; }
    if (!ok) return toast('Please fix the errors in the form.', 'error');

    var btn = $('leaveBtn'); btn.disabled = true;
    try {
      await api('/leaves', { method: 'POST', body: { start_date: from, end_date: to, reason: reason } });
      toast('Leave application submitted.', 'success');
      navigate('myleaves');
    } catch (err) {
      setErr('from', err.message);
      toast(err.message, 'error');
      btn.disabled = false;
    }
  }

  /* ---------- CSV export ---------- */
  function exportCSV() {
    if (!lastHistory.length) return toast('No records to export.', 'error');
    var lines = ['Date,Day,Student,Roll No,Status'];
    lastHistory.forEach(function (a) {
      lines.push([a.attendance_date, dayName(a.attendance_date), '"' + String(a.name).replace(/"/g, '""') + '"', a.student_roll_number, LABELS[a.status]].join(','));
    });
    var blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'attendance-history.csv';
    document.body.appendChild(a); a.click(); a.remove();
    toast('CSV file downloaded.', 'success');
  }

  /* ---------- Event handlers ---------- */
  async function onContentClick(e) {
    var el = e.target.closest('[data-action]');
    if (!el) return;
    var action = el.getAttribute('data-action'), id = el.getAttribute('data-id');

    try {
      if (action === 'goto') return navigate(el.getAttribute('data-page'));
      if (action === 'clearMyFilters') { state.myStatus = 'all'; state.myMonth = ''; return renderApp(); }
      if (PAGE !== 'teacher') return;

      if (action === 'mark') {
        await api('/attendance', { method: 'POST', body: { date: state.markDate, records: [{ student_id: Number(id), status: el.getAttribute('data-status') }] } });
        toast('Attendance saved.', 'success'); renderApp();
      } else if (action === 'markAll') {
        var status = el.getAttribute('data-status');
        var studs = (await api('/students')).students;
        if (!studs.length) return toast('No students to mark.', 'error');
        await api('/attendance', { method: 'POST', body: { date: state.markDate, records: studs.map(function (s) { return { student_id: s.id, status: status }; }) } });
        toast('All students marked ' + LABELS[status] + '.', 'success'); renderApp();
      } else if (action === 'approve' || action === 'reject') {
        var st = action === 'approve' ? 'approved' : 'rejected';
        await api('/leaves/' + id + '/status', { method: 'PUT', body: { status: st } });
        toast('Leave request ' + st + '.', action === 'approve' ? 'success' : 'info'); renderApp();
      } else if (action === 'leaveFilter') {
        state.leaveFilter = el.getAttribute('data-filter'); renderApp();
      } else if (action === 'viewStudent') {
        state.reportStudent = id; navigate('report');
      } else if (action === 'addStudent') {
        openStudentModal(null);
      } else if (action === 'editStudent') {
        var one = (await api('/students/' + id)).student;
        openStudentModal(one);
      } else if (action === 'deleteStudent') {
        if (window.confirm('Delete ' + el.getAttribute('data-name') + '? Their attendance and leave records will also be deleted.')) {
          await api('/students/' + id, { method: 'DELETE' });
          toast('Student deleted.', 'success'); renderApp();
        }
      } else if (action === 'exportCSV') {
        exportCSV();
      }
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  function onContentChange(e) {
    var key = e.target.getAttribute('data-bind');
    if (!key) return;
    var val = e.target.value;
    if (key === 'markDate') {
      if (!val) { toast('Please select a date.', 'error'); return renderApp(); }
      if (val > todayISO()) { toast('Attendance cannot be marked for a future date.', 'error'); return renderApp(); }
    }
    if ((key === 'histFrom' || key === 'histTo' || key === 'dailyDate') && !val) return renderApp();
    state[key] = val;
    if ((key === 'histFrom' && state.histFrom > state.histTo) || (key === 'histTo' && state.histTo < state.histFrom)) {
      toast('"From" date cannot be after "To" date.', 'error');
      if (key === 'histFrom') state.histTo = state.histFrom; else state.histFrom = state.histTo;
    }
    renderApp();
  }

  var searchTimer = null;
  function onContentInput(e) {
    if (e.target.getAttribute('data-input') !== 'studentSearch') return;
    state.studentSearch = e.target.value;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(async function () {
      try {
        var d = await api('/students?search=' + encodeURIComponent(state.studentSearch));
        var body = $('studentsBody');
        if (body) body.innerHTML = studentRows(d.students);
      } catch (err) { toast(err.message, 'error'); }
    }, 300);
  }

  async function logout() {
    try { await api('/auth/logout', { method: 'POST' }); } catch (e) { /* ignore */ }
    localStorage.removeItem(TOKEN_KEY);
    window.location.href = 'index.html';
  }

  async function initDashboard() {
    if (!localStorage.getItem(TOKEN_KEY)) { window.location.href = 'index.html'; return; }

    var d;
    try { d = await api('/auth/me'); } catch (err) { return; }   // 401 already redirects
    me = d.user; meStudent = d.student;
    if (me.role !== PAGE) return goDashboard(me.role);          // wrong portal -> send to the correct one

    $('userName').textContent = me.name;
    $('userAvatar').textContent = initials(me.name);
    $('todayText').textContent = dayName(todayISO()) + ', ' + fmtDate(todayISO());
    $('logoutBtn').innerHTML = icon('logout') + '<span>Logout</span>';
    $('menuBtn').innerHTML = icon('menu');

    $('nav').addEventListener('click', function (e) { var b = e.target.closest('[data-page]'); if (b) navigate(b.getAttribute('data-page')); });
    $('logoutBtn').addEventListener('click', logout);
    $('menuBtn').addEventListener('click', function () { $('sidebar').classList.add('open'); $('overlay').classList.add('show'); });
    $('overlay').addEventListener('click', function () { $('sidebar').classList.remove('open'); $('overlay').classList.remove('show'); });

    var content = $('content');
    content.addEventListener('click', onContentClick);
    content.addEventListener('change', onContentChange);
    content.addEventListener('input', onContentInput);
    content.addEventListener('submit', function (e) { if (e.target.id === 'leaveForm') submitLeaveForm(e); });

    if ($('modal')) {
      $('modalClose').addEventListener('click', closeModal);
      $('modal').addEventListener('click', function (e) {
        if (e.target === $('modal')) closeModal();
        var a = e.target.closest('[data-action="closeModal"]');
        if (a) closeModal();
      });
      $('modal').addEventListener('submit', function (e) { if (e.target.id === 'studentForm') submitStudentForm(e); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });
    }

    renderApp();
  }

  /* ---------------------------------------------------
     START
     --------------------------------------------------- */
  document.addEventListener('DOMContentLoaded', function () {
    if (PAGE === 'login') initLogin(); else initDashboard();
  });
})();
