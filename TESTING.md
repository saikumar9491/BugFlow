# BugFlow AI – Testing Report

All automated tests run against the separate test database (`MONGODB_TEST_URI`, default `bugflow_ai_test`).
Vitest runs test files sequentially (`fileParallelism: false` in `server/vitest.config.js`) to prevent shared-collection races.

---

## Automated Test Results (Executed)

Command:
```powershell
cd server
npm test
```

Latest run result: **9 test files passed, 32 tests passed (0 failed)**.

| Test File | Tests | Scope Verified |
| --- | :---: | --- |
| `tests/health.test.js` | 3 | `/api/health` response & no secret leakage, 404 JSON, malformed JSON 400 |
| `tests/auth.test.js` | 9 | Dev/tester signup, admin self-registration rejection, duplicate email 409, login valid/invalid, protected `/auth/me`, profile/password update, non-admin 403 on `/api/users`, admin role/status management & self-demotion guard |
| `tests/projects-bugs.test.js` | 3 | Admin-only project creation, membership 403 scoping, sequential `BUG-001`/`BUG-002`, tester `assignedTo` ignored, PNG magic-byte check rejecting spoofed files, member-only screenshot downloads |
| `tests/lifecycle.test.js` | 2 | Full status transition chain, invalid jump 400, non-member assignee 400, unauthorized role 403, required resolution/note checks, `resolvedAt`/`closedAt` updates & clears on reopen, `Duplicate`/`Rejected`, ActivityLog trail |
| `tests/analytics.test.js` | 1 | Exact KPI math, resolution rate (`33.3%` global vs `50%` scoped), avg resolution time, overdue count, developer workload, outsider 403 |
| `tests/ai-similarity.test.js` | 4 | Project-scoped duplicate detection, Critical/High/Medium/Low rule-based priority recommendations, clean 503 when AI key unset, mocked structured AI JSON + 429 rate limit + invalid JSON handling |
| `tests/comments-notifications.test.js` | 1 | Comment CRUD, member 403, author-only edit 403, assignment/comment notifications, user notification isolation 404, mark-all-read → unreadCount 0 |
| `tests/phase8.test.js` | 4 | Log error/warning/timestamp/stack trace grouping (including unit suffixes like `5000ms`), unsupported `.sh` upload rejection, SSRF blocks (`localhost`, private CIDRs, cloud metadata, `file://`), API rejects localhost monitor |
| `tests/security.test.js` | 5 | NoSQL operator query sanitization, path traversal 404 on attachment download, invalid ObjectId 400, Helmet headers, unauthenticated 401 across all 8 protected API groups |

Frontend build check:
```powershell
cd client
npm run build
```
Latest run result: **Passed** (0 errors, 0 chunk-size warnings, initial chunk `364.58 kB` / `116.54 kB` gzip).

---

## Bugs Identified & Fixed During Development

1. **Vitest Mongoose model overwrite (`OverwriteModelError`):** Updated model exports to use `mongoose.models.<Name> || mongoose.model(...)`.
2. **Relative import path in `generateBugId.js`:** Corrected `./Counter.js` to `../models/Counter.js`.
3. **Parallel test DB contention:** Added `server/vitest.config.js` with `fileParallelism: false` so integration suites sharing `bugflow_ai_test` run cleanly.
4. **Error log grouping boundary bug:** Updated `normalizeSignature` in `logParserService.js` from `/\b\d+\b/g` to `/\d+/g` so numbers with unit suffixes (e.g., `5000ms` vs `5012ms`) group into the same error signature.
5. **NoSQL query parameter hardening:** Sanitized string query params (`status`, `priority`, `severity`, `category`, `search`, `assignedTo`, `reporter`) in `bugController.js` and `projectController.js` to ignore operator objects.
6. **Mobile navigation accessibility:** Added `aria-expanded={mobileOpen}` to the mobile menu toggle in `PublicLayout.jsx` after live QA check.

---

## Manual QA Checklist (Status)

- [x] Seed initial Admin via `npm run seed:admin` with real local `.env` credentials (`admin@bugflow.local` seeded to Atlas `bugflow_ai`; password subsequently rotated).
- [x] Verify `/register` displays ONLY `Developer` and `Tester / QA` role options (Admin role unavailable) and `/login` password show/hide toggle works.
- [x] Verify public routes (`/`, `/features`, `/how-it-works`, `/about`, `/login`, `/register`) render with zero console errors.
- [x] Test light/dark mode and mobile responsiveness (`390×844`, no horizontal overflow, mobile menu drawer works; added `aria-expanded` on mobile menu button).
- [ ] Create a project as Admin, add Developer and Tester members.
- [ ] Report a bug with a screenshot as Tester; verify live duplicate check banner and priority suggestion.
- [ ] Assign the bug to the Developer as Admin; verify Developer receives notification bell alert.
- [ ] Move bug across Kanban board columns as Developer and Tester; verify invalid drags show error toast and snap back.
- [ ] Add comments / technical notes / tester feedback and verify Activity History updates.
- [ ] Verify Dashboard KPIs and Analytics charts match actual MongoDB records.
- [ ] Test Error Log Analyzer with a real `.log` or `.txt` file.
- [ ] Verify API Health Monitor blocks `http://localhost:5000` and probes an authorized public HTTPS URL.
- [ ] Optionally configure a real `AI_PROVIDER`, `AI_MODEL`, and `AI_API_KEY` in `server/.env` and verify live AI Bug Analyzer output.
