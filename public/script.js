 
    (function() {
      // ---------- CONFIG ----------
      const API_BASE = '/api';

      // ---------- STATE ----------
      let currentUser = null;      // { id, name, email }

      // ---------- DOM ELEMENTS ----------
      const loginSection = document.getElementById('loginSection');
      const registerSection = document.getElementById('registerSection');
      const dashboardSection = document.getElementById('dashboardSection');
      const globalMessage = document.getElementById('globalMessage');

      // Login type selection
const roleSelection = document.getElementById('roleSelection');
const studentChoiceBtn = document.getElementById('studentChoiceBtn');
const teacherChoiceBtn = document.getElementById('teacherChoiceBtn');

      // Login fields
      const loginEmail = document.getElementById('loginEmail');
      const loginPassword = document.getElementById('loginPassword');
      const loginBtn = document.getElementById('loginBtn');

      // Register fields
      const regName = document.getElementById('regName');
      const regEmail = document.getElementById('regEmail');
      const regPassword = document.getElementById('regPassword');
      const registerBtn = document.getElementById('registerBtn');

      // Dashboard
      const welcomeName = document.getElementById('welcomeName');
      const todayDate = document.getElementById('todayDate');
      const markAttendanceBtn = document.getElementById('markAttendanceBtn');
      const logoutBtn = document.getElementById('logoutBtn');

      // Toggle links
      const showRegisterLink = document.getElementById('showRegisterLink');
      const showLoginLink = document.getElementById('showLoginLink');

      // ---------- HELPERS ----------
      function showMessage(text, type = 'error') {
        globalMessage.textContent = text;
        globalMessage.className = `message ${type}`;
        globalMessage.classList.remove('hidden');
        // auto hide after 4 seconds
        clearTimeout(window.messageTimeout);
        window.messageTimeout = setTimeout(() => {
          globalMessage.classList.add('hidden');
        }, 4000);
      }

      function clearMessage() {
        globalMessage.classList.add('hidden');
        globalMessage.textContent = '';
      }

      function showLogin() {
    roleSelection.classList.add('hidden');
    loginSection.classList.remove('hidden');
    registerSection.classList.add('hidden');
    dashboardSection.classList.add('hidden');
    clearMessage();
}

      function showRegister() {
        loginSection.classList.add('hidden');
        registerSection.classList.remove('hidden');
        dashboardSection.classList.add('hidden');
        clearMessage();
      }

      function showDashboard(user) {
        currentUser = user;
        loginSection.classList.add('hidden');
        registerSection.classList.add('hidden');
        dashboardSection.classList.remove('hidden');
        welcomeName.textContent = `Hello, ${user.name}`;
        const now = new Date();
        todayDate.textContent = now.toLocaleDateString('en-US', {
          weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
        });
        clearMessage();
      }

      // ---------- API CALLS ----------
      async function apiLogin(email, password) {
        const res = await fetch(`${API_BASE}/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Login failed');
        return data; // { id, name, email }
      }

      async function apiRegister(name, email, password) {
        const res = await fetch(`${API_BASE}/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, password })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Registration failed');
        return data;
      }

      async function apiMarkAttendance(userId) {
        const res = await fetch(`${API_BASE}/attendance`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not mark attendance');
        return data;
      }

      // ---------- EVENT HANDLERS ----------

      // ---------- ROLE SELECTION ----------

// Student Login button
studentChoiceBtn.addEventListener('click', () => {
    showLogin();
});

// Teacher Login button
teacherChoiceBtn.addEventListener('click', () => {
    showMessage('Teacher login is coming next!', 'success');
});
      // Login
      loginBtn.addEventListener('click', async () => {
        const email = loginEmail.value.trim();
        const password = loginPassword.value;
        if (!email || !password) {
          showMessage('Please enter email and password', 'error');
          return;
        }
        try {
          const user = await apiLogin(email, password);
          showDashboard(user);
          // clear login fields
          loginEmail.value = '';
          loginPassword.value = '';
        } catch (err) {
          showMessage(err.message, 'error');
        }
      });

      // Register
      registerBtn.addEventListener('click', async () => {
        const name = regName.value.trim();
        const email = regEmail.value.trim();
        const password = regPassword.value;

        if (!name || !email || !password) {
          showMessage('All fields are required', 'error');
          return;
        }
        if (password.length < 4) {
          showMessage('Password must be at least 4 characters', 'error');
          return;
        }
        try {
          const user = await apiRegister(name, email, password);
          showDashboard(user);
          // clear register fields
          regName.value = '';
          regEmail.value = '';
          regPassword.value = '';
        } catch (err) {
          showMessage(err.message, 'error');
        }
      });

      // Mark attendance
      markAttendanceBtn.addEventListener('click', async () => {
        if (!currentUser) {
          showMessage('You are not logged in', 'error');
          showLogin();
          return;
        }
        try {
          const result = await apiMarkAttendance(currentUser.id);
          showMessage(result.message || 'Attendance marked successfully!', 'success');
        } catch (err) {
          showMessage(err.message, 'error');
        }
      });

      // Logout
      logoutBtn.addEventListener('click', () => {
        currentUser = null;
        showLogin();
        // optionally clear any stored session
        clearMessage();
      });

      // Toggle between login/register
      showRegisterLink.addEventListener('click', (e) => {
        e.preventDefault();
        showRegister();
      });

      showLoginLink.addEventListener('click', (e) => {
        e.preventDefault();
        showLogin();
      });

      // ---------- INIT ----------
     // Show role selection by default
roleSelection.classList.remove('hidden');
loginSection.classList.add('hidden');
registerSection.classList.add('hidden');
dashboardSection.classList.add('hidden');

      // Pressing Enter on login fields triggers login
      [loginEmail, loginPassword].forEach(el => {
        el.addEventListener('keypress', (e) => {
          if (e.key === 'Enter') loginBtn.click();
        });
      });
      [regName, regEmail, regPassword].forEach(el => {
        el.addEventListener('keypress', (e) => {
          if (e.key === 'Enter') registerBtn.click();
        });
      });

      // Optional: prefill demo credentials for easier testing (remove in production)
      // loginEmail.value = 'demo@student.com';
      // loginPassword.value = 'demo123';
    })();
  