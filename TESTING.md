# EduTrack — Testing Documentation

## Latest verification

Commands were run on the current worktree with Node.js 22.19.0:

| Check | Result |
|---|---|
| `cd server && npm test` | Passed: 31/31 API integration tests; teacher seed-safety test passed |
| `cd client && npm run build` | Passed: Vite production build, 141 modules transformed |
| `npm audit` in `server/` and `client/` | Passed: 0 known vulnerabilities in both dependency trees |
| `http://localhost:5000/api/health` | Passed: API returned its health response |
| `http://localhost:5174/` and `/api/health` | Passed: frontend returned HTTP 200 and its API proxy responded |

The API and seed tests use `mongodb-memory-server`; they do not write to the
configured production database. The health endpoint confirms the running
process responds, but does not verify database integrity, student credentials,
or production persistence. No live Atlas write test or full browser E2E test
was performed as part of this verification.

## Read-only database check

A separate read-only check of the configured database counted 201 user
accounts (1 teacher and 200 students), 200 student profiles, 5 branches,
70 attendance records, no examinations or results, and 1 draft notice.
Student-to-user and student-to-branch references, attendance references, and
the student/date attendance uniqueness check had no orphan or duplicate
findings. No records were changed. These counts are a snapshot and can change
as teachers use the application.

## Coverage

`server/tests/api.test.js` exercises authentication, branch and student
management, attendance, examinations and results, notice targeting, role
access, first-login password changes, validation, and data persistence across
the test's in-memory backend restart. `server/tests/seedTeacher.test.js`
verifies that teacher seeding does not overwrite existing accounts or academic
records.

## Re-run

```powershell
Set-Location server
npm test

Set-Location ..\client
npm run build
```

No Atlas credentials are required for these checks.
