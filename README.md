# BugFlow AI – Intelligent Bug Tracking and Management System

A full-stack **MERN** web application combining structured issue tracking, role-based project collaboration, database-backed analytics, an interactive Kanban board, and AI-assisted debugging.

Developed for the **Frigga Cloud Software Developer Intern** technical assessment.

---

## Problem Statement

Software teams frequently lose time because bugs are scattered across emails, chats, and spreadsheets, duplicate tickets clutter backlogs, reports lack stack traces or reproduction steps, prioritization is inconsistent, and teams have limited visibility into workload and resolution metrics.

## Proposed Solution

BugFlow AI centralizes bug reporting, triage, developer assignment, verification, collaboration, and analytics inside a single role-secured platform — enhanced with duplicate similarity checks, rule-based priority recommendations, and optional server-side AI debugging analysis.

---

## Features

- **Authentication & RBAC:** JWT auth, `bcryptjs` hashing, public registration restricted to `developer` and `tester` roles, env-seeded `admin` account, profile & password management, and Admin Team Management.
- **Projects & Membership Security:** Multi-project management with live aggregated bug stats (`totalBugs`, `resolvedBugs`, `openBugs`, `progress`). Non-members receive `403` on project/bug routes.
- **Bug Reporting & Protected Uploads:** Atomic sequential IDs (`BUG-001`, `BUG-002`, …), 13 bug categories, severity/priority/environment fields, reproduction steps, stack traces, code snippets, and Multer screenshot uploads validated by extension, MIME type, size limit, and **magic bytes**, served only to project members.
- **Strict Bug Lifecycle & Activity History:** Server-enforced state machine (`Open → Assigned → In Progress → Under Testing → Resolved → Closed`, plus `Reopened`, `Duplicate`, `Rejected`) with complete `ActivityLog` audit trails.
- **Interactive Kanban Board:** Drag-and-drop columns built with `@dnd-kit/core`, toggleable secondary statuses (`Reopened`, `Duplicate`, `Rejected`), filters, and server-validated drops with modals for required notes/resolution details.
- **Dashboard & Analytics:** All KPIs and 7 Recharts visualizations computed directly from MongoDB aggregation pipelines, with transparent documented formulas.
- **AI Bug Analyzer:** Configurable server-side LLM integration (`AI_PROVIDER`, `AI_MODEL`, `AI_API_KEY`, `AI_TIMEOUT_MS`) with Zod-validated structured JSON output, copy-code button, timeout/rate-limit handling, and full graceful fallback when no key is set.
- **Duplicate Bug Detection & Priority Recommendation:** Project-scoped Cosine (65%) + Jaccard (35%) similarity checks before submission, plus deterministic rule-based priority suggestions.
- **Comments & Notifications:** Threaded comments, technical notes, tester feedback, notification center (`/notifications`), and topbar unread bell dropdown.
- **Error Log Analyzer & API Health Monitor (Phase 8):** Text-only log parsing/grouping/stack-trace extraction (never executes uploads) and SSRF-protected API endpoint health monitoring (`localhost`, private CIDRs, cloud metadata, and unsafe redirects blocked).

---

## User Roles

| Role | Summary |
| --- | --- |
| **Admin / Project Manager** | Manages users, projects, team membership, developer assignments, priorities, and all bugs. Provisioned via `npm run seed:admin`. |
| **Developer** | Views member projects and assigned bugs, adds technical notes, updates resolution details, moves assigned bugs through `In Progress` → `Under Testing`, and uses AI/log tools. |
| **Tester / QA Engineer** | Reports bugs with screenshots, checks duplicates, verifies fixes (`Under Testing` → `Resolved` / `Closed` / `Reopened`), and adds tester feedback. |

---

## Application Architecture

```text
React 18 + Vite 6 SPA (client/)
  ├── Lazy-loaded routes + Tailwind CSS (Light / Dark mode)
  ├── Axios (JWT Bearer interceptor)
  └── Recharts + @dnd-kit/core + React Hook Form
            │
            ▼  /api/* (REST)
Express.js Backend (server/)
  ├── Helmet, CORS, Rate Limiting, Zod Validation
  ├── Auth (JWT) + RBAC + Project Membership Guards
  ├── Controllers & Services (Lifecycle, Similarity, AI Adapter,
  │                           Analytics Aggregations, SSRF Guard)
  ├── Private Upload Storage (server/uploads/ — magic-byte verified)
  └── Mongoose ODM
            ├── MongoDB (bugflow_ai)
            └── MongoDB (bugflow_ai_test — Vitest + Supertest)
```

---

## Database Collections

- **Users:** `name`, `email` (unique), `passwordHash` (`select: false`), `role`, `avatar`, `jobTitle`, `isActive`, `lastLoginAt`
- **Projects:** `name`, `description`, `category`, `status`, `owner`, `members[]`, `repositoryUrl`, `startDate`, `dueDate`
- **Counters:** atomic sequence for `BUG-xxx` IDs
- **Bugs:** `bugId` (unique), `title`, `description`, `project`, `reporter`, `assignedTo`, `category`, `severity`, `priority`, `aiRecommendedPriority`, `aiPriorityReason`, `status`, `stepsToReproduce`, `expectedBehavior`, `actualBehavior`, `errorMessage`, `codeSnippet`, `browserOrOs`, `environment`, `attachments[]`, `dueDate`, `resolutionDetails`, `resolvedAt`, `closedAt`, `duplicateOf`
- **Comments:** `bug`, `user`, `body`, `type`, `editedAt`
- **ActivityLogs:** `bug`, `project`, `user`, `action`, `field`, `previousValue`, `newValue`, `note`, `createdAt`
- **Notifications:** `user`, `type`, `title`, `message`, `bug`, `project`, `isRead`, `readAt`
- **AIAnalyses:** `bug` (optional), `project`, `user`, `input`, `result`, `provider`, `model`, `status`
- **Monitors & MonitorLogs:** endpoint config, status, latency, failure count, check logs

---

## Analytics Calculation Formulas

| Metric | Formula |
| --- | --- |
| `totalProjects` | Count of projects accessible to the current user |
| `totalBugs` | Count of bugs inside accessible projects |
| `openBugs` | Bugs with status `Open` or `Reopened` |
| `resolvedBugs` | Bugs with status `Resolved` or `Closed` |
| `criticalBugs` | Bugs with priority `Critical` |
| `overdueBugs` | `dueDate < now` and status not in `[Resolved, Closed, Duplicate, Rejected]` |
| `resolutionRate` | `totalBugs > 0 ? round((resolvedBugs / totalBugs) * 100, 1) : 0` |
| `avgResolutionTimeHours` | Mean of `(resolvedAt - createdAt)` in hours for bugs with `resolvedAt` |

---

## Key API Endpoints

| Group | Endpoints |
| --- | --- |
| Health | `GET /api/health` |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `PATCH /api/auth/me`, `PATCH /api/auth/me/password` |
| Users (Admin) | `GET /api/users`, `GET /api/users/project-candidates`, `PATCH /api/users/:id/role`, `PATCH /api/users/:id/status` |
| Projects | `GET /api/projects`, `POST /api/projects`, `GET /api/projects/:id`, `PATCH /api/projects/:id`, `DELETE /api/projects/:id`, `POST /api/projects/:id/members`, `DELETE /api/projects/:id/members/:userId` |
| Bugs | `GET /api/bugs`, `POST /api/bugs`, `GET /api/bugs/my-assigned`, `GET /api/bugs/my-reported`, `GET /api/bugs/:id`, `PATCH /api/bugs/:id`, `DELETE /api/bugs/:id`, `PATCH /api/bugs/:id/assign`, `PATCH /api/bugs/:id/status`, `GET /api/bugs/:id/activity`, `POST /api/bugs/check-duplicates`, `POST /api/bugs/recommend-priority` |
| Attachments | `POST /api/bugs/:id/attachments`, `GET /api/bugs/:id/attachments/:filename`, `DELETE /api/bugs/:id/attachments/:filename` |
| Comments | `GET /api/bugs/:id/comments`, `POST /api/bugs/:id/comments`, `PATCH /api/bugs/:id/comments/:commentId`, `DELETE /api/bugs/:id/comments/:commentId` |
| Notifications | `GET /api/notifications`, `GET /api/notifications/unread-count`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all` |
| Analytics | `GET /api/analytics/overview`, `GET /api/analytics/charts` |
| AI | `GET /api/ai/status`, `POST /api/ai/analyze`, `GET /api/ai/history`, `GET /api/ai/bugs/:bugId` |
| Logs & Monitors | `POST /api/logs/analyze`, `GET /api/monitors`, `POST /api/monitors`, `POST /api/monitors/:id/check`, `GET /api/monitors/:id/logs`, `DELETE /api/monitors/:id` |

---

## Folder Structure

```text
bugflow-ai/
├── .env.example
├── .gitignore
├── README.md
├── TESTING.md
├── CODE0_EXPERIENCE.md
├── server/
│   ├── config/          # env validation & MongoDB connection
│   ├── controllers/     # HTTP handlers
│   ├── middleware/      # auth, authorize, projectAccess, upload, validate, errorHandler
│   ├── models/          # Mongoose schemas
│   ├── routes/          # Express routers
│   ├── scripts/         # seedAdmin.js
│   ├── services/        # lifecycle, similarity, priority, AI, analytics, notifications, log parser
│   ├── tests/           # Vitest + Supertest suites (9 files)
│   ├── uploads/         # private git-ignored screenshot storage
│   ├── utils/           # AppError, asyncHandler, generateBugId, logger, ssrfGuard
│   ├── validators/      # Zod schemas
│   ├── app.js
│   └── server.js
└── client/
    └── src/
        ├── components/  # ui/, bugs/, ai/
        ├── context/     # AuthContext, ThemeContext
        ├── layouts/     # PublicLayout, DashboardLayout
        ├── pages/       # public/ & app/
        ├── services/    # api.js (Axios + JWT interceptor)
        ├── utils/       # constants.js
        └── App.jsx
```

---

## Installation & Setup

### Prerequisites
- Node.js 20+ (developed on Node v22.20.0)
- MongoDB running locally (`mongodb://127.0.0.1:27017`) or MongoDB Atlas

### 1. Configure environment variables
Copy `server/.env.example` to `server/.env` and set your own secrets:
- `MONGODB_URI` and `MONGODB_TEST_URI`
- `JWT_SECRET` (long random string)
- `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`
- Optional AI config: `AI_PROVIDER` (`gemini` or `openai`), `AI_MODEL`, `AI_API_KEY`, `AI_TIMEOUT_MS`

> Never commit `server/.env` or any credentials to Git.

### 2. Install dependencies
```powershell
cd bugflow-ai/server
npm install

cd ../client
npm install
```

### 3. Seed the first Admin user
```powershell
cd bugflow-ai/server
npm run seed:admin
```

### 4. Run the application
Terminal 1 (Backend on `http://localhost:5000`):
```powershell
cd bugflow-ai/server
npm run dev
```
Terminal 2 (Frontend on `http://localhost:5173`):
```powershell
cd bugflow-ai/client
npm run dev
```

---

## Running Tests & Build

```powershell
# Backend integration & security tests (uses MONGODB_TEST_URI)
cd bugflow-ai/server
npm test

# Frontend production build
cd bugflow-ai/client
npm run build
```

See [TESTING.md](./TESTING.md) for executed test results and manual verification checklists.

---

## AI Development Experience (Code0)

Required tool: [Code0 VS Code Extension (`frigga.code0`)](https://marketplace.visualstudio.com/items?itemName=frigga.code0)

Planned & documented tasks in [CODE0_EXPERIENCE.md](./CODE0_EXPERIENCE.md) *(results intentionally left blank until completed genuinely in VS Code with Code0)*:

1. Project architecture analysis
2. MongoDB schema and API development
3. Authentication and authorization review
4. React component development and refactoring
5. Testing, debugging and error handling

---

## Screenshots & Demo Video

### Mobile Dark Mode — Landing Page (Verified at 390×844)
![BugFlow AI Mobile Dark Mode](./docs/screenshots/mobile-dark-home.png)

*(Add desktop dashboard, Kanban board, analytics, and AI analyzer screenshots after completing the remaining authenticated manual QA checks.)*

- **Demo Video Link:** [Watch BugFlow AI Demo (Google Drive)](https://drive.google.com/drive/folders/1_UkWeDkmWJPSTSrBYsTCuXgDXexH-Adx?usp=sharing)

---

## Known Limitations

- Notifications currently use lightweight 30-second polling rather than Socket.IO push events.
- JWT is stored in `localStorage` for straightforward SPA/API usage.
- API Health Monitor checks run on-demand (`POST /api/monitors/:id/check`) rather than via a background cron daemon.
- Live external LLM API requests were verified via mocked `fetch` tests rather than a live API key.

## Future Enhancements

- Real-time Socket.IO push notifications and live Kanban updates.
- `HttpOnly` refresh-token cookies and password reset emails.
- Scheduled background health checks with configurable alert channels.
- CSV/PDF export for analytics reports.
