# EduTrack — Student Management System

A teacher-centric student management platform built with the **MERN stack**
(MongoDB, Express, React, Node.js). Teachers manage branches, students,
attendance, examinations, results and notices from one dashboard; students get
a clean, read-only view of their own academic information.

> Developed for the Software Developer Intern technical assessment at
> **Frigga Cloud Labs**.

---

## 1. Project description

EduTrack centralizes the day-to-day academic administration of an educational
institution. A teacher logs in once and can manage every academic record —
students, branches, daily attendance, examinations, subject-wise marks and
notices — while students log in to view their profile, attendance percentage,
published results and relevant notices. All data is persisted in MongoDB
Atlas and every operation goes through a secured Express REST API.

## 2. Problem statement

Institutions often track student records across spreadsheets and disconnected
tools, which leads to duplicate entries, inconsistent attendance, lost result
history and no reliable way for students to see their own information. EduTrack
solves this with a single role-based system: teachers have full administrative
control, students have safe read-only access to exactly their own records, and
every number shown in the UI is computed from live database data.

## 3. Main features

- JWT authentication with bcrypt password hashing and role-based access control (token is held in tab-scoped `sessionStorage`, restored and verified with the API after refresh; no `localStorage` data persistence)
- Teacher dashboard with live statistics and 4 charts (Recharts)
- Branch management with duplicate-code protection and safe deletion
- Student management with linked login accounts, one-time temporary passwords
  and soft-delete archiving
- Attendance management with cohort selection, bulk marking, history and
  automatic percentage calculation; supported statuses are Present, Absent,
  Late and Leave
- Examination management with subjects, marks entry grid, totals, percentages
  and grades (A+ … F)
- Draft/Published workflow — students only ever see published results
- Notice management with priority levels and cohort targeting
- Student portal: profile, attendance, results and notices (read-only)
- Full validation, centralized error handling, rate limiting, Helmet + CORS

## 4. Teacher functionality

- Dashboard: total students/branches/teachers, present/absent today, overall
  attendance %, branch distribution, monthly attendance, present-vs-absent,
  enrollment overview, recent activity
- Branches: create, edit, delete (blocked while active students are assigned),
  search by name/code
- Students: create (auto-creates a login account + temporary password shown
  once), edit, archive (soft delete), search/filter by branch/year/section/
  status, view full academic summary
- Attendance: mark by branch/year/section/date, mark all present/absent,
  mark individual Late/Leave statuses, confirm before saving, edit saved
  attendance, and review exact-date/date-range history with student search
- Examinations: create with subjects + max marks, edit, delete, publish/
  unpublish; marks entry grid with live totals and grades; results overview
  with ranks
- Notices: create with priority and audience targeting, edit, delete,
  publish/unpublish, view details
- Profile: change password, create additional teacher accounts, list teachers

## 5. Student functionality

- Dashboard: welcome message, roll number, branch, year, section, attendance
  percentage, latest published result, latest relevant notices
- My Profile: full personal and academic details (read-only)
- My Attendance: present/absent/total days, percentage, date-wise history
- My Results: published examinations with subject-wise marks, totals,
  percentage and grade
- Notices: only notices targeted at them (all students, their branch, year,
  section, or their exact cohort), excluding expired ones
- First login with a temporary password forces a password change

Students **cannot** modify any academic record, access teacher APIs, or view
another student's information. The backend always resolves the student from
the authenticated token. There is no public signup/registration page or endpoint: the initial teacher must be seeded from environment configuration, and student accounts are created by an authenticated teacher.

## 6. Technology stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, JavaScript, Tailwind CSS, React Router DOM, Axios, Recharts, React Context API |
| Backend | Node.js, Express.js, JavaScript, REST APIs, JWT, bcryptjs, Helmet, CORS, express-rate-limit |
| Database | MongoDB Atlas, Mongoose ODM |
| Tooling | VS Code, Git, GitHub, npm, nodemon |

No Firebase, Supabase, Bolt Database or localStorage-based data storage is
used. All persistent data lives in MongoDB.

## 7. Architecture diagram

```
┌─────────────────────────────┐        ┌──────────────────────────────┐
│  React + Vite (client/)     │  HTTP  │  Express API (server/)       │
│  - Pages (teacher/student)  │ ─────► │  - Routes (protected)        │
│  - Services (axios)         │  JWT   │  - Controllers (MVC)         │
│  - AuthContext / Toast      │ ◄───── │  - Middleware (auth, role,   │
│  - Recharts dashboards      │  JSON  │    validation, errors)       │
└─────────────────────────────┘        │  - Mongoose models           │
                                       └──────────────┬───────────────┘
                                                      │ Mongoose
                                       ┌──────────────▼───────────────┐
                                       │  MongoDB Atlas (7 collections)│
                                       └──────────────────────────────┘
```

Request flow: React page → service module → axios (JWT attached) → Express
route → `protect` → `authorize(role)` → controller → Mongoose → MongoDB →
JSON response → UI update + toast.

## 8. Folder structure

```
edutrack/
├── client/                      # React + Vite frontend
│   ├── index.html
│   ├── vite.config.js           # /api proxy to http://localhost:5000
│   ├── tailwind.config.js
│   └── src/
│       ├── main.jsx             # entry point
│       ├── App.jsx              # route definitions
│       ├── index.css            # Tailwind + shared component classes
│       ├── context/             # AuthContext, ToastContext
│       ├── services/            # api.js + one service per resource
│       ├── layouts/             # TeacherLayout, StudentLayout, AuthLayout
│       ├── components/
│       │   ├── common/          # Modal, ConfirmDialog, Spinner, Badge…
│       │   └── charts/          # Recharts dashboard charts
│       ├── pages/
│       │   ├── Login.jsx, ChangePassword.jsx
│       │   ├── teacher/         # 9 teacher pages
│       │   └── student/         # 5 student pages
│       └── utils/               # constants (grading scale), formatters
└── server/                      # Express backend
    ├── server.js                # app setup, routes, error handling
    ├── config/db.js             # MongoDB connection
    ├── controllers/             # auth, teacher, branch, student,
    │                            # attendance, examination, result,
    │                            # notice, dashboard, studentSelf
    ├── middleware/              # auth, role, validation, error
    ├── models/                  # User, Student, Branch, Attendance,
    │                            # Examination, Result, Notice
    ├── routes/                  # one router per resource
    ├── utils/                   # JWT, attendance/grade calculators,
    │                            # validation helpers, notice targeting
    ├── scripts/                 # seedTeacher.js
    └── tests/                   # API and seed safety integration tests
```

## 9. Database collections

| Collection | Purpose | Key constraints |
|---|---|---|
| `users` | Login accounts (teacher + student) | unique email; bcrypt `passwordHash`; role enum |
| `students` | Academic profiles | unique rollNumber, email, userId; refs Branch + User |
| `branches` | Academic departments | unique uppercase branchCode |
| `attendance` | Daily attendance | unique `{ studentId, attendanceDate }` |
| `examinations` | Exams with subjects | subjects subdocuments with max marks; Draft/Published |
| `results` | Subject-wise marks | unique `{ examinationId, studentId, subjectName }` |
| `notices` | Announcements | targetType enum; Published/Draft; optional expiry |

Grading scale (single source of truth in `server/utils/calculateGrade.js`):
90–100 A+ · 80–89 A · 70–79 B · 60–69 C · 50–59 D · below 50 F.
Attendance percentage = Present ÷ (Present + Absent) × 100 (0 when no days
recorded). Result percentage = Total Obtained ÷ Total Maximum × 100.

## 10. Installation instructions

**Prerequisites:** Node.js 20.19.x or 22.12+, npm, a free MongoDB Atlas
account.

```bash
git clone https://github.com/karanj33/EduTrack-Student-Management-System.git
cd EduTrack-Student-Management-System
```

### Backend

```bash
cd server
npm install
cp .env.example .env        # then fill in your values (see Section 12)
npm run seed:teacher        # creates the teacher only if the account is missing
npm run dev                 # API on http://localhost:5000
```

### Frontend

```bash
cd client
npm install
npm run dev                 # app on http://localhost:5173
```

`seed:teacher` is non-destructive: it never resets branches, students,
attendance, examinations, results, notices, or an existing teacher account.
Open http://localhost:5173 and log in with the teacher account configured in
`server/.env`.

Teachers create student accounts in the application. Temporary student
credentials are displayed once when the account is created and should be
shared privately; do not put real student passwords in this README.

## 11. MongoDB Atlas configuration

1. Go to https://www.mongodb.com/cloud/atlas and create a free account.
2. Create a new cluster (free tier "M0" is enough) and wait until it is ready.
3. **Database Access:** create a database user (username + password).
4. **Network Access:** add your IP address (or `0.0.0.0/0` for local dev).
5. **Connect → Drivers → Node.js** and copy the connection string, e.g.
   `mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority`.
6. Paste it into `server/.env` as `MONGODB_URI` (use database name `edutrack`).

This workspace is configured for the `Cluster0` cluster and `edutrack`
database. The local `server/.env` is the only place containing the real Atlas
password and must never be committed. URL-encode special characters in the
password before placing it in a MongoDB connection URI.

## 12. Environment variables

`server/.env` (template: `server/.env.example` — never commit the real file):

| Variable | Purpose |
|---|---|
| `PORT` | API port (default 5000) |
| `MONGODB_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | Secret used to sign JWT tokens |
| `JWT_EXPIRE` | Token lifetime (default `7d`) |
| `CLIENT_URL` | Frontend origin allowed by CORS |
| `SEED_TEACHER_NAME` | Name for the initial teacher account |
| `SEED_TEACHER_EMAIL` | Email for the initial teacher account |
| `SEED_TEACHER_PASSWORD` | Password for the initial teacher account |

The frontend needs no environment variables in development (Vite proxies
`/api` to the backend). For production builds, set `VITE_API_URL` at build
time if the API is hosted elsewhere.

## 13. Startup commands

| What | Command |
|---|---|
| Backend (dev) | `cd server && npm run dev` |
| Backend (prod) | `cd server && npm start` |
| Seed teacher | `cd server && npm run seed:teacher` |
| Frontend (dev) | `cd client && npm run dev` |
| Frontend (build) | `cd client && npm run build` |
| Run tests | `cd server && npm test` |

## 14. API documentation

Base URL: `http://localhost:5000/api`. All endpoints except login require
`Authorization: Bearer <token>`. Errors return `{ success: false, message }`
with the appropriate HTTP status (400 validation, 401 unauthenticated,
403 forbidden role, 404 not found).

**Auth:** `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`,
`PUT /auth/change-password`

**Teachers (teacher-only):** `POST /teachers`, `GET /teachers`

**Students (teacher-only):** `GET /students` (search/filter/pagination),
`GET /students/:id`, `POST /students` (returns one-time credentials),
`PUT /students/:id`, `DELETE /students/:id` (archive),
`GET /students/:id/academic-summary`

**Branches (teacher-only):** `GET /branches`, `GET /branches/:id`,
`POST /branches`, `PUT /branches/:id`, `DELETE /branches/:id`

**Attendance (teacher-only):** `GET /attendance`, `GET /attendance/students`,
`GET /attendance/history`, `POST /attendance/bulk`, `PUT /attendance/:id`

**Examinations (teacher-only):** `GET /examinations`, `GET /examinations/:id`,
`POST /examinations`, `PUT /examinations/:id`, `DELETE /examinations/:id`,
`PATCH /examinations/:id/publish`

**Results (teacher-only):** `GET /results`, `GET /results/:id`,
`POST /results/bulk`, `PUT /results/:id`

**Notices (teacher-only):** `GET /notices`, `GET /notices/:id`,
`POST /notices`, `PUT /notices/:id`, `DELETE /notices/:id`,
`PATCH /notices/:id/publish`

**Dashboards:** `GET /dashboard/teacher` (teacher-only),
`GET /dashboard/student` (student-only)

**Student self-service (student-only, always scoped to the token's user):**
`GET /student/profile`, `GET /student/attendance`, `GET /student/results`,
`GET /student/notices`

## 15. Test instructions

```bash
cd server
npm test
```

The API suite (`server/tests/api.test.js`) runs the Express app against
`mongodb-memory-server` (an ephemeral MongoDB instance, not Atlas) and covers
31 scenarios. A second test verifies that teacher seeding preserves existing
accounts and academic records. Neither suite writes to Atlas. See
[TESTING.md](./TESTING.md) for the latest verified results.

## 16. AI development experience — Code0

Code0 was used as an AI development and review assistant for EduTrack. Specific
tasks included:

1. **Safe GitHub preparation:** reviewed Git history, ignored files, tracked
   files and environment configuration before uploading the project.
2. **Secret and environment review:** confirmed that MongoDB credentials and
   JWT configuration were kept out of Git and documented with placeholder
   `.env.example` files.
3. **Documentation and repository review:** prepared and improved `README.md`,
   `TESTING.md` and `CODE0_USAGE.md` for assessment submission.
4. **UI cleanup:** identified and removed the demo-access notice from the login
   page.
5. **Testing and verification:** ran frontend build checks and backend health
   checks, and helped verify the final repository contents and application
   screenshots.

See [CODE0_USAGE.md](./CODE0_USAGE.md) for the complete usage record.

## 17. Screenshots

### Login

![EduTrack login page](./screenshots/login.png)

### Teacher dashboard

![EduTrack teacher dashboard](./screenshots/teacher-dashboard.png)

The screenshot was captured from the running application with the seeded
teacher account. It is illustrative and does not verify the current
production database contents.

### Attendance management

![EduTrack attendance management](./screenshots/attendance-management.png)

### Student dashboard

![EduTrack student dashboard](./screenshots/student-dashboard.png)

### Student profile

![EduTrack student profile](./screenshots/student-profile.png)

## 18. Known limitations

- JWT logout is stateless (the client discards the token); there is no server
  token blacklist. Tokens expire after `JWT_EXPIRE` (default 7 days).
- Deleting an examination also deletes its results (documented behavior to
  avoid orphaned marks). There is no per-result delete endpoint.
- Notice targeting supports one audience type per notice (all / branch /
  year / section / combined branch+year+section).
- The teacher seed script creates a missing teacher account only. It does not
  create or reset branches, students, attendance, examinations, results or
  notices. Existing records remain in the configured database.
- No email sending: student temporary passwords are shown to the teacher once
  (with a copy button) instead of being emailed.
- No automated screenshot capture or browser visual regression suite is
  included.

## 19. Current verification status

The current worktree passes 31 backend API integration tests, the teacher
seed-safety test, and the frontend production build. The running API health
endpoint and Vite proxy also respond. These checks do not verify production
database contents or live student credentials; see [TESTING.md](./TESTING.md).

## 20. Repository contents

- `README.md` — this file
- `TESTING.md` — latest verified test and runtime checks
- `CODE0_USAGE.md` — development review activities and Code0 prompts
- `.gitignore` — excludes `node_modules`, `.env`, build output, test results
- `server/.env.example` — environment variable template (no real secrets)
