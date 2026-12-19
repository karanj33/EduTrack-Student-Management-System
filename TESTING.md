# EduTrack — Testing Documentation

## How the tests were run

The backend is covered by an automated integration test suite that exercises the
**real Express application over HTTP** against `mongodb-memory-server` (an ephemeral, local MongoDB-compatible server; not MongoDB Atlas)
(in-memory, via `mongodb-memory-server`). No mocks are used for the database,
authentication, or business logic.

- **Test file:** `server/tests/api.test.js`
- **Run command:** `cd server && npm test`
- **Last executed run:** 2026-12-19 (Node.js v22.19.0)
- **Result:** **30 / 30 tests passed** (the assessment workflow suite plus
  attendance, security and validation coverage)

Each test below records the test case, the expected result, the actual result
observed during the run, and the verdict. Raw machine-readable results are
written to `server/tests/results.json` on every run.

---

## Required assessment tests (TEST 1–23)

### TEST 1 — Teacher can log in with valid credentials
- **Test case:** `POST /api/auth/login` with the seeded teacher email/password.
- **Expected:** HTTP 200, a JWT token, and `user.role === "teacher"`.
- **Actual:** `200 + token=true + role=teacher`
- **Result:** ✅ PASS

### TEST 28 — Late and Leave statuses are saved without duplicates
- **Test case:** Save Late and Leave for two students on the same date.
- **Expected:** HTTP 200 and exactly two records for the date.
- **Actual:** `saved=2 + records=2`
- **Result:** ✅ PASS

### TEST 29 — Teacher can edit previously saved attendance
- **Test case:** Update an existing attendance record from Late to Absent.
- **Expected:** HTTP 200 with Absent persisted.
- **Actual:** `200 + status=Absent`
- **Result:** ✅ PASS

### TEST 30 — Invalid statuses are rejected and student attendance is isolated
- **Test case:** Submit an unknown status and call `/api/student/attendance`.
- **Expected:** HTTP 400 for the unknown status; student receives only own records.
- **Actual:** `invalidStatus=400 + ownRecords=true`
- **Result:** ✅ PASS

### TEST 2 — Invalid login credentials are rejected
- **Test case:** `POST /api/auth/login` with a wrong password.
- **Expected:** HTTP 401 with a generic "Invalid email or password" message.
- **Actual:** `401`
- **Result:** ✅ PASS

### TEST 3 — Teacher can create a branch
- **Test case:** `POST /api/branches` with name, code and description.
- **Expected:** HTTP 201 and the branch stored in MongoDB.
- **Actual:** `201 + id=<ObjectId>`
- **Result:** ✅ PASS

### TEST 4 — Teacher can edit a branch
- **Test case:** `PUT /api/branches/:id` changing the description.
- **Expected:** HTTP 200 with the updated description persisted.
- **Actual:** `200 + "Updated description"`
- **Result:** ✅ PASS

### TEST 5 — Teacher cannot delete a branch with assigned active students
- **Test case:** Create a student in the branch, then `DELETE /api/branches/:id`.
- **Expected:** HTTP 400 with a clear error naming the branch and student count.
- **Actual:** `400 + "Cannot delete branch "Computer Science Engineering" because 1 active student(s) are assigned to it…"`
- **Result:** ✅ PASS

### TEST 6 — Teacher can create a student
- **Test case:** `POST /api/students` with all required fields.
- **Expected:** HTTP 201, a student record, a linked login account, and a
  one-time temporary password in the response.
- **Actual:** `201 + tempPassword=true`
- **Result:** ✅ PASS

### TEST 7 — Duplicate roll numbers are rejected
- **Test case:** Create a second student with an existing roll number.
- **Expected:** HTTP 400 mentioning the roll number.
- **Actual:** `400 + "Roll number "CS101" is already in use"`
- **Result:** ✅ PASS

### TEST 8 — Duplicate student emails are rejected
- **Test case:** Create a second student with an existing email.
- **Expected:** HTTP 400 mentioning the email.
- **Actual:** `400 + "A student with this email already exists"`
- **Result:** ✅ PASS

### TEST 9 — Teacher can edit a student
- **Test case:** `PUT /api/students/:id` changing the phone number.
- **Expected:** HTTP 200 with the change persisted.
- **Actual:** `200 + phone=9000000000`
- **Result:** ✅ PASS

### TEST 10 — Teacher can archive a student
- **Test case:** `DELETE /api/students/:id`, then verify the student is absent
  from the active list and can no longer log in.
- **Expected:** HTTP 200; student hidden from `status=active` list; login returns 401.
- **Actual:** `200 + inActiveList=false + loginStatus=401`
- **Result:** ✅ PASS

### TEST 11 — Teacher can mark attendance
- **Test case:** `POST /api/attendance/bulk` for two students on today's date.
- **Expected:** HTTP 200 with `saved=2`.
- **Actual:** `200 + saved=2`
- **Result:** ✅ PASS

### TEST 12 — Existing attendance updates instead of creating duplicates
- **Test case:** Re-save attendance for the same date with flipped statuses,
  then count records for that date in MongoDB.
- **Expected:** Still exactly 2 records (upsert, enforced by the unique
  `{ studentId, attendanceDate }` index).
- **Actual:** `saved=2 + totalRecords=2`
- **Result:** ✅ PASS

### TEST 13 — Attendance percentage is calculated correctly
- **Test case:** Student with 2 Present + 1 Absent days; read
  `GET /api/students/:id/academic-summary`.
- **Expected:** `presentDays=2, absentDays=1, percentage=66.67`.
- **Actual:** `present=2 absent=1 pct=66.67`
- **Result:** ✅ PASS

### TEST 14 — Teacher can create an examination
- **Test case:** `POST /api/examinations` with two subjects.
- **Expected:** HTTP 201 with `status="Draft"`.
- **Actual:** `201 + status=Draft`
- **Result:** ✅ PASS

### TEST 15 — Teacher can enter examination marks
- **Test case:** `POST /api/results/bulk` with 4 subject marks.
- **Expected:** HTTP 200 with `saved=4`.
- **Actual:** `200 + saved=4`
- **Result:** ✅ PASS

### TEST 16 — Invalid marks are rejected
- **Test case:** Marks above the subject maximum (150/100) and negative marks (−5).
- **Expected:** HTTP 400 for both.
- **Actual:** `400 + 400`
- **Result:** ✅ PASS

### TEST 17 — Teacher can publish examination results
- **Test case:** `PATCH /api/examinations/:id/publish` with `status=Published`.
- **Expected:** HTTP 200 with `status="Published"` and a `publishedAt` timestamp.
- **Actual:** `200 + status=Published`
- **Result:** ✅ PASS

### TEST 18 — Student can only see published results
- **Test case:** Student logs in with the temporary password (verified
  `mustChangePassword=true`), changes it, then calls `GET /api/student/results`
  while a second examination remains in Draft with marks entered.
- **Expected:** The published exam is visible; the Draft exam is not.
- **Actual:** `visible=[Unit Test 1]` (Draft exam absent)
- **Result:** ✅ PASS

### TEST 19 — Teacher can create and publish notices
- **Test case:** `POST /api/notices` then `PATCH /api/notices/:id/publish`.
- **Expected:** HTTP 201 then HTTP 200 with `status="Published"`.
- **Actual:** `200 + status=Published`
- **Result:** ✅ PASS

### TEST 20 — Students see only notices relevant to them
- **Test case:** Publish a notice targeted at a different branch, then call
  `GET /api/student/notices` as the student.
- **Expected:** The "all students" notice is visible; the other-branch notice is not.
- **Actual:** `visible=[Welcome to EduTrack]` (other-branch notice absent)
- **Result:** ✅ PASS

### TEST 21 — Students cannot access teacher APIs
- **Test case:** Student token calls `/api/branches`, `/api/students`,
  `/api/dashboard/teacher`, `/api/examinations`, `/api/notices`.
- **Expected:** HTTP 403 on every teacher endpoint.
- **Actual:** `allForbidden=true`
- **Result:** ✅ PASS

### TEST 22 — Student cannot retrieve another student's academic information
- **Test case:** `GET /api/student/profile` returns the caller's own record;
  `GET /api/students/:otherId` with a student token is rejected.
- **Expected:** Own profile only; teacher endpoint returns 403.
- **Actual:** `ownProfile=true + otherApi=403`
- **Result:** ✅ PASS

### TEST 23 — Records remain available after reconnecting to the same database
- **Test case:** Disconnect Mongoose, reconnect to the same `mongodb-memory-server` URI, and recount branches and students.
- **Expected:** Counts unchanged after reconnecting to that same database instance.
- **Actual:** `branches 2->2, students 3->3`
- **Result:** ✅ PASS for in-memory database reconnect. A separate live Atlas restart check was also performed and is documented below.

---

## Additional tests (beyond the required 23)

### TEST 24 — Unauthenticated requests are rejected
- **Test case:** `GET /api/branches` with no token.
- **Expected:** HTTP 401. **Actual:** `401` — ✅ PASS

### TEST 25 — Future attendance dates are rejected
- **Test case:** Bulk attendance dated 7 days in the future.
- **Expected:** HTTP 400 mentioning future dates. **Actual:** `400 + "Attendance cannot be marked for a future date"` — ✅ PASS

### TEST 26 — Duplicate branch codes are rejected (case-insensitive)
- **Test case:** Create a branch with code `cse` when `CSE` exists.
- **Expected:** HTTP 400. **Actual:** `400 + "Branch code "CSE" already exists"` — ✅ PASS

### TEST 27 — Teacher dashboard returns live statistics
- **Test case:** `GET /api/dashboard/teacher` after seeding data.
- **Expected:** HTTP 200 with real counts (students ≥ 2, branches ≥ 2).
- **Actual:** `200 + students=2 branches=2` (at test time) — ✅ PASS

---

## Frontend verification

- `npm run build` in `client/` completes successfully (Vite production build,
  735 modules transformed, no errors).
- Live Atlas smoke verification performed on 2026-12-19:
  teacher login passed; a test student, attendance record, examination,
  marks result and published status were created in database `edutrack`;
  the records were re-read successfully after restarting the backend.

## MongoDB Atlas persistence verification

- Backend connected to Atlas cluster `Cluster0` and database `edutrack`.
- Initial teacher account and six sample branches were seeded successfully.
- A test student named `Atlas Persistence Student 20261219204151` was created
  and re-read by ID.
- Live attendance, examination, marks and published-exam records were re-read
  after a backend restart.
- Live Present/Late/Leave/Absent API behavior and the `/attendance/report`
  endpoint were verified against Atlas. A Late record was edited to Leave,
  then remained Leave after a backend restart.
- Automatic integration tests remain isolated from Atlas and use
  `mongodb-memory-server`.

## Bugs found and fixed during testing

1. **Vite preview host rejection** — the dev server initially returned HTTP 403
   for the hosted preview domain. Fixed by adding `allowedHosts: true` and
   `host: '0.0.0.0'` to `client/vite.config.js`.
2. **React key warning in ResultsManagement** — a fragment inside `map()` lacked
   a key. Fixed by using `<Fragment key={...}>`.
3. **Undefined attendance report route handler** — startup failed because
   `/attendance/report` referenced a non-exported controller. The unused route
   was removed.
4. **ObjectId validation** — validation now requires canonical 24-character
   hexadecimal ObjectIds rather than accepting broader Mongoose casts.
5. **Student/User synchronization** — student updates now synchronize name and
   email to the linked login account with rollback of the student profile on
   linked-account update failure.

## Re-running the tests

```bash
cd server
npm install   # first time only
npm test
```

The suite starts its own in-memory MongoDB, so no Atlas account or local
MongoDB installation is required to run it.
