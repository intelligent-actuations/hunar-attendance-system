# 📋 Attendance System — Project README (Roman Urdu)

## 🎯 Project ke baare mein

Yeh ek **Student Attendance System** hai jismein students apni daily attendance mark kar sakte hain. Project ko **3 hisson** mein banaya gaya hai:

- **Frontend** — HTML, CSS, JavaScript (browser mein chalta hai)
- **Backend** — Node.js + Express (APIs handle karta hai)
- **Database** — SQLite (data store karta hai)

Jab student app kholta hai, woh register ya login karta hai. Login ke baad usay **"Mark Attendance"** ka button dikhta hai. Button dabane par backend API call hoti hai aur us din ki attendance database mein save ho jati hai.

---

## 📁 Project Structure

```
attendance-app/
├── server.js            → Express backend + saari APIs
├── database.js          → SQLite connection aur helper functions
├── package.json         → Dependencies ki list
├── attendance.db        → Database file (khud ban jati hai)
└── public/
    └── index.html       → Frontend (login/register/dashboard)
```

---

## ⚙️ Zaroori cheezein (Requirements)

Aapke system par yeh install hona chahiye:

- **Node.js** (version 16 ya usse upar)
- **npm** (Node ke saath aa jata hai)

Check karne ke liye terminal mein likhein:

```bash
node -v
npm -v
```

---

## 🚀 Project ko chalane ka tareeqa

### Step 1 — Folder banayein

```bash
mkdir attendance-app
cd attendance-app
mkdir public
```

### Step 2 — Files banayein

Upar diye gaye structure ke mutabiq in files ko banayein aur un mein code paste karein:

- `package.json`
- `database.js`
- `server.js`
- `public/index.html` (frontend ka code)
- `public/style.css`
- `public/script.js`

### Step 3 — Dependencies install karein

```bash
npm install
```

Yeh command `express`, `sqlite3`, aur `bcryptjs` ko install kar degi.

### Step 4 — Server start karein

```bash
npm start
```

Agar sab theek hua to terminal mein yeh message aayega:

```
✅ Attendance server running at http://localhost:3000
```

### Step 5 — Browser mein kholain

Browser mein jaayein aur yeh address kholain:

```
http://localhost:3000
```

Ab aap app use kar sakte hain!

---

## 🗄️ Database ka structure

Database file (`attendance.db`) pehli baar server chalane par **khud-ba-khud** ban jati hai. Is mein **2 tables** hain:

### 1️⃣ `students` table — students ki maloomat

| Column | Type | Kaam |
|--------|------|------|
| `id` | INTEGER | Primary key (khud barhta hai) |
| `name` | TEXT | Student ka poora naam |
| `email` | TEXT | Email (unique — ek email sirf ek baar) |
| `password_hash` | TEXT | Password ka encrypted (hashed) version |
| `created_at` | TEXT | Account kab bana |

### 2️⃣ `attendance` table — attendance ke records

| Column | Type | Kaam |
|--------|------|------|
| `id` | INTEGER | Primary key |
| `student_id` | INTEGER | Kis student ki attendance hai (students table se link) |
| `date` | TEXT | Kis din ki attendance (YYYY-MM-DD format) |
| `marked_at` | TEXT | Kis waqt mark hui |

> **⚠️ Ahem baat:** `UNIQUE(student_id, date)` ka rule lagaya gaya hai. Iska matlab **ek student ek din mein sirf ek baar** attendance mark kar sakta hai. Agar dobara koshish karega to database khud rok dega.

---

## 🔌 APIs ki list

Backend mein yeh 4 APIs banayi gayi hain:

| Method | Endpoint | Body | Kaam |
|--------|----------|------|------|
| **POST** | `/api/register` | `{name, email, password}` | Naya account banata hai |
| **POST** | `/api/login` | `{email, password}` | Login karata hai, user ki info wapas deta hai |
| **POST** | `/api/attendance` | `{userId}` | Aaj ki attendance mark karta hai |
| **GET** | `/api/attendance/:userId` | — | Student ki poori attendance history deta hai |

---

## 🔄 App kaise kaam karta hai (Flow)

1. **Student app kholta hai** → Browser mein login page dikhta hai
2. **Register ya Login karta hai:**
   - Naya user → Register button dabata hai → `/api/register` call hoti hai
   - Purana user → Login button dabata hai → `/api/login` call hoti hai
3. **Password secure hota hai** → Backend `bcryptjs` se password ko hash karta hai (plain text mein save nahi hota)
4. **Login ke baad dashboard** → Student ko "Mark Attendance" ka button dikhta hai
5. **Attendance mark hoti hai:**
   - Button dabane par `/api/attendance` call hoti hai
   - Backend aaj ki date (YYYY-MM-DD) nikalta hai
   - Check karta hai ke aaj pehle se mark hai ya nahi
   - Agar nahi, to `attendance` table mein record save ho jata hai
6. **Message dikhta hai** → "Attendance marked for today!" ya "Already marked"

---

## ✨ Features (Khusoosiyat)

- ✅ **Secure passwords** — bcrypt se hashed, plain text save nahi hoti
- ✅ **Duplicate rok** — Ek din mein ek hi baar attendance
- ✅ **Database-level protection** — UNIQUE constraint se duplicate records impossible
- ✅ **Clean UI** — Simple aur mobile-friendly design
- ✅ **Error handling** — Galat email, kamzor password, duplicate email — sab par sahi message
- ✅ **Auto database** — Pehli baar chalane par tables khud ban jati hain

---

## 🧪 Testing kaise karein

Server chalne ke baad yeh steps follow karein:

1. **Register karein** — Naam, email (jaise `test@student.com`), aur password (kam az kam 4 characters) daal kar Register dabayein
2. **Dashboard aayega** — "Hello, [naam]" likha hoga
3. **Attendance mark karein** — Green button dabayein → success message aayega
4. **Dobara dabayein** — "Already marked" ka error aayega (yeh sahi behaviour hai)
5. **Logout karein** — Login page par wapas aa jayenge
6. **Wapas login karein** — Usi email/password se → dashboard par wapas aa jayenge

Database check karne ke liye:

```bash
sqlite3 attendance.db "SELECT * FROM students;"
sqlite3 attendance.db "SELECT * FROM attendance;"
```

---

## 🛠️ Common masail (Troubleshooting)

| Masla | Hal |
|-------|-----|
| `npm install` fail ho raha hai | Internet connection check karein, ya `npm cache clean --force` chalayein |
| Port 3000 already busy hai | `server.js` mein `PORT` ko 3001 ya kisi aur number par badal dein |
| Database nahi ban rahi | Folder ki permissions check karein (writing allowed honi chahiye) |
| Frontend nahi dikh raha | Yaqeen karein `public/index.html` mojood hai |
| Login ke baad kuch nahi hota | Browser console (F12) khol kar error dekhein |

---

## 🔮 Aage kya add kar sakte hain

Yeh project abhi complete hai, lekin agar aage badhana ho to:

- **JWT tokens** — abhi `userId` directly bhej rahe hain, asli app mein token se verify karna chahiye
- **Admin panel** — teacher ke liye, jo poori class ki attendance dekh sake
- **Attendance history page** — student apni purani attendance dekh sake
- **Date selection** — sirf aaj ki nahi, purani dates bhi mark ho sakein
- **Password reset** — bhoolne par reset ka option
- **Session persistence** — page refresh karne par login bana rahe

---

## 📝 Notes

- `attendance.db` file **automatically** ban jati hai jab pehli baar server chalta hai
- `node_modules` folder `npm install` ke baad banti hai — isay version control (git) mein add nahi karte
- Password kabhi bhi plain text mein save nahi hota — sirf hash save hota hai
- Server ki local date use hoti hai attendance ke liye

---

**Banaya gaya:** Node.js + Express + SQLite + Vanilla JavaScript
**Maksad:** Simple, secure, aur complete attendance system
**Chalane ka tareeqa:** `npm install` phir `npm start` — bas! 🎉