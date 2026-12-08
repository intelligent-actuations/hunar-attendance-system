(function() {
  // CONFIG
  const API_BASE = '/api';

  // STATE
  let currentUser = null;

  // DOM ELEMENTS
  const loginSection = document.getElementById('loginSection');
  const registerSection = document.getElementById('registerSection');
  const dashboardSection = document.getElementById('dashboardSection');
  const globalMessage = document.getElementById('globalMessage');

  // LOGIN
  const loginEmail = document.getElementById('loginEmail');
  const loginPassword = document.getElementById('loginPassword');
  const loginBtn = document.getElementById('loginBtn');

  // REGISTER
  const regName = document.getElementById('regName');
  const regEmail = document.getElementById('regEmail');
  const regPassword = document.getElementById('regPassword');
  const registerBtn = document.getElementById('registerBtn');

  // DASHBOARD
  const welcomeName = document.getElementById('welcomeName');
  const todayDate = document.getElementById('todayDate');
  const markAttendanceBtn = document.getElementById('markAttendanceBtn');
  const logoutBtn = document.getElementById('logoutBtn');

  // LINKS
  const showRegisterLink = document.getElementById('showRegisterLink');
  const showLoginLink = document.getElementById('showLoginLink');

  // SHOW / HIDE PASSWORD
  document.querySelectorAll('.password-toggle').forEach(button => {
    button.addEventListener('click', function() {
      const passwordInput = document.getElementById(this.dataset.target);
      if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        this.textContent = '🙈';
        this.setAttribute('aria-label', 'Hide password');
      } else {
        passwordInput.type = 'password';
        this.textContent = '👁️';
        this.setAttribute('aria-label', 'Show password');
      }
    });
  });

  // PASSWORD VALIDATION: 8+ chars, letter, number, special symbol
  function validatePassword(password) {
    if (password.length < 8) {
      return 'Password must be at least 8 characters long.';
    }
    if (!/[A-Za-z]/.test(password)) {
      return 'Password must contain at least 1 alphabet (A-Z).';
    }
    if (!/[0-9]/.test(password)) {
      return 'Password must contain at least 1 number (0-9).';
    }
    if (!/[^A-Za-z0-9]/.test(password)) {
      return 'Password must contain at least 1 special symbol (@, #, $, ! etc.).';
    }
    return '';
  }

  // MESSAGE
  function showMessage(text, type = 'error') {
    globalMessage.textContent = text;
    globalMessage.className = `message ${type}`;
    globalMessage.classList.remove('hidden');
    clearTimeout(window.messageTimeout);
    window.messageTimeout = setTimeout(() => {
      globalMessage.classList.add('hidden');
    }, 4000);
  }

  function clearMessage() {
    globalMessage.classList.add('hidden');
    globalMessage.textContent = '';
  }

  // SHOW LOGIN
  function showLogin() {
    loginSection.classList.remove('hidden');
    registerSection.classList.add('hidden');
    dashboardSection.classList.add('hidden');
    clearMessage();
  }

  // SHOW REGISTER
  function showRegister() {
    loginSection.classList.add('hidden');
    registerSection.classList.remove('hidden');
    dashboardSection.classList.add('hidden');
    clearMessage();
  }

  // SHOW DASHBOARD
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

  // API LOGIN
  async function apiLogin(email, password) {
    const res = await fetch(`${API_BASE}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Login failed');
    return data;
  }

  // API REGISTER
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

  // API ATTENDANCE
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

  // LOGIN BUTTON
  loginBtn.addEventListener('click', async () => {
    const email = loginEmail.value.trim();
    const password = loginPassword.value;
    if (!email || !password) {
      showMessage('Please enter email and password', 'error');
      return;
    }

    loginBtn.disabled = true;
    try {
      const user = await apiLogin(email, password);
      showDashboard(user);
      loginEmail.value = '';
      loginPassword.value = '';
    } catch (err) {
      showMessage(err.message, 'error');
    } finally {
      loginBtn.disabled = false;
    }
  });

  // REGISTER BUTTON
  registerBtn.addEventListener('click', async () => {
    const name = regName.value.trim();
    const email = regEmail.value.trim();
    const password = regPassword.value;

    if (!name || !email || !password) {
      showMessage('All fields are required', 'error');
      return;
    }

    const passwordError = validatePassword(password);
    if (passwordError) {
      showMessage(passwordError, 'error');
      regPassword.focus();
      return;
    }

    registerBtn.disabled = true;
    try {
      const user = await apiRegister(name, email, password);
      showDashboard(user);
      regName.value = '';
      regEmail.value = '';
      regPassword.value = '';
    } catch (err) {
      showMessage(err.message, 'error');
    } finally {
      registerBtn.disabled = false;
    }
  });

  // MARK ATTENDANCE
  markAttendanceBtn.addEventListener('click', async () => {
    if (!currentUser) {
      showMessage('You are not logged in', 'error');
      showLogin();
      return;
    }

    markAttendanceBtn.disabled = true;
    try {
      const result = await apiMarkAttendance(currentUser.id);
      showMessage(result.message || 'Attendance marked successfully!', 'success');
    } catch (err) {
      showMessage(err.message, 'error');
    } finally {
      markAttendanceBtn.disabled = false;
    }
  });

  // LOGOUT
  logoutBtn.addEventListener('click', () => {
    currentUser = null;
    showLogin();
    clearMessage();
  });

  // SWITCH TO REGISTER
  showRegisterLink.addEventListener('click', (e) => {
    e.preventDefault();
    showRegister();
  });

  // SWITCH TO LOGIN
  showLoginLink.addEventListener('click', (e) => {
    e.preventDefault();
    showLogin();
  });

  // ENTER KEY LOGIN
  [loginEmail, loginPassword].forEach(el => {
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') loginBtn.click();
    });
  });

  // ENTER KEY REGISTER
  [regName, regEmail, regPassword].forEach(el => {
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') registerBtn.click();
    });
  });

  // INITIALIZE
  showLogin();
})();
