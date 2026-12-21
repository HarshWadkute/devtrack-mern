# DevTrack — Software Issue Tracking and Resolution Management System

DevTrack is a full-stack MERN (MongoDB, Express.js, React.js, Node.js) application built to help software engineering teams report, investigate, discuss, resolve, verify, and reopen software issues while building a searchable Knowledge Base of verified solutions.

---

## Problem Statement

Software teams often lose valuable debugging context when bug fixes are tracked only as status changes in spreadsheets or chat threads. Once an issue is reopened, previous root-cause analyses and workarounds are frequently overwritten or forgotten.

DevTrack solves this by:
- Enforcing a strict, server-validated issue lifecycle so issues cannot skip investigation or verification steps.
- Preserving every submitted resolution and verification record in an embedded resolution history when an issue is reopened.
- Surfacing only currently `Closed` issues with verified solutions in a dedicated, searchable Knowledge Base.

---

## Features and Functionality

- **Real-Time Dashboard:** Live MongoDB aggregations for Total, Open, In Progress, Resolved, Closed, Reopened, and Critical Priority counts, category distribution bars, and recent issues.
- **Full Issue CRUD & Triage:** Create, view, edit, and delete (with confirmation) issues with title, description, category (`Bug`, `Feature`, `Improvement`), priority (`Low`, `Medium`, `High`, `Critical`), reporter, assignee, steps to reproduce, expected behaviour, and actual behaviour.
- **Server-Side Search, Filtering & Sorting:** Search across title, description, reporter, and assignee; filter by status, priority, and category; sort by newest or oldest creation date.
- **Enforced Issue Lifecycle:** Backend workflow state machine rejecting invalid transitions with HTTP `409 Conflict` and blocking direct `status` edits on generic `PATCH /api/issues/:id`.
- **Resolution History Preservation:** Embedded array of resolutions storing resolver name, root cause, detailed solution explanation, plain-text preserved code snippets, and safe HTTP/HTTPS reference URLs.
- **Verification & Reopening:** Closing requires verifier name and verification notes; reopening requires actor name and reason while preserving all prior resolutions and verifications.
- **Comments & Activity Timeline:** Discussion comments (empty comments rejected) and automatic backend-generated activity history (`CREATED`, `UPDATED`, `ASSIGNED`, `INVESTIGATION_STARTED`, `COMMENT_ADDED`, `RESOLUTION_SUBMITTED`, `VERIFIED_AND_CLOSED`, `REOPENED`).
- **Verified Knowledge Base:** Dedicated searchable page for currently `Closed` issues with verified resolutions. Reopened issues are automatically excluded until verified and closed again.

---

## Technology Stack

- **Frontend:** React.js (Vite), Plain CSS, Native Fetch API
- **Backend:** Node.js, Express.js, Mongoose, `dotenv`, `cors`
- **Database:** MongoDB Atlas
- **Testing:** Node.js built-in test runner (`node --test`)
- **Version Control:** Git & GitHub

---

## Application Architecture

```mermaid
flowchart LR
  User["Developer Browser (React + Vite)"] -->|"HTTP / JSON (Native Fetch)"| API["Express.js REST API"]
  API -->|"Validation & Workflow Guard"| Ctrl["Issue Controller & Workflow Utils"]
  Ctrl -->|"Mongoose ODM"| DB[("MongoDB Atlas (issues collection)")]
```

---

## Issue Lifecycle

```mermaid
stateDiagram-v2
  [*] --> Open: Issue Reported
  Open --> InProgress: Start Investigation
  InProgress --> Resolved: Submit Resolution
  Resolved --> Closed: Verify & Close
  Resolved --> Reopened: Reopen Issue
  Closed --> Reopened: Reopen Issue
  Reopened --> InProgress: Start Investigation
```

---

## Database Design

DevTrack uses a single `issues` collection in MongoDB with embedded subdocuments:

- **Top-level fields:** `title`, `description`, `category`, `priority`, `status` (defaults to `Open`), `reporterName`, `assignedTo`, `stepsToReproduce`, `expectedBehaviour`, `actualBehaviour`, `createdAt`, `updatedAt`.
- **`resolutions[]`:** `resolverName`, `rootCause`, `solutionExplanation`, `codeSnippet`, `referenceUrl`, `resolvedAt`, and optional `verification` (`verifierName`, `verificationNotes`, `verifiedAt`).
- **`comments[]`:** `authorName`, `text`, `createdAt`.
- **`activityHistory[]`:** `actionType`, `actorName`, `details`, `createdAt`.

---

## Project Structure

```text
devtrack/
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Badges.jsx
│   │   │   ├── DashboardView.jsx
│   │   │   ├── IssueDetailsView.jsx
│   │   │   ├── IssueForm.jsx
│   │   │   ├── IssueListView.jsx
│   │   │   ├── KnowledgeBaseView.jsx
│   │   │   ├── ReportIssueView.jsx
│   │   │   └── Sidebar.jsx
│   │   ├── api.js
│   │   ├── App.css
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── server/
│   ├── config/
│   │   ├── db.js
│   │   └── seed.js
│   ├── controllers/
│   │   └── issueController.js
│   ├── middleware/
│   │   └── errorHandler.js
│   ├── models/
│   │   └── Issue.js
│   ├── routes/
│   │   └── issueRoutes.js
│   ├── tests/
│   │   ├── issues.test.js
│   │   └── workflow.test.js
│   ├── utils/
│   │   ├── validators.js
│   │   └── workflow.js
│   ├── .env.example
│   ├── app.js
│   ├── package.json
│   └── server.js
├── docs/
│   ├── code0/
│   ├── screenshots/
│   ├── AI_USAGE.md
│   └── TESTING.md
├── .gitignore
└── README.md
```

---

## API Endpoint Documentation

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Health check and MongoDB connection status |
| `GET` | `/api/issues` | List issues with optional `search`, `status`, `priority`, `category`, `sort` (`newest`/`oldest`) |
| `GET` | `/api/issues/stats` | Real-time counts by status, critical count, category distribution, and 5 recent issues |
| `GET` | `/api/issues/knowledge-base` | Closed issues with verified solutions (`search`, `category`) |
| `GET` | `/api/issues/:id` | Get full issue details, resolutions, comments, and activity timeline |
| `POST` | `/api/issues` | Create a new issue (status forced to `Open`) |
| `PATCH` | `/api/issues/:id` | Update issue details (rejects direct `status` updates) |
| `DELETE` | `/api/issues/:id` | Permanently delete an issue |
| `PATCH` | `/api/issues/:id/start` | Transition `Open` or `Reopened` -> `In Progress` |
| `POST` | `/api/issues/:id/resolve` | Transition `In Progress` -> `Resolved` and append resolution |
| `PATCH` | `/api/issues/:id/close` | Transition `Resolved` -> `Closed` with verification details |
| `PATCH` | `/api/issues/:id/reopen` | Transition `Resolved` or `Closed` -> `Reopened` |
| `POST` | `/api/issues/:id/comments` | Add a non-empty comment and record activity |

---

## Prerequisites

- Node.js v18+ (tested on Node v26.5.0)
- npm v9+
- A MongoDB Atlas cluster (or MongoDB connection string)

---

## Installation and Setup

1. Clone the repository:

```bash
git clone https://github.com/HarshWadkute/devtrack-mern.git
cd devtrack-mern
```

2. Install backend and frontend dependencies:

```bash
cd server && npm install
cd ../client && npm install
```

3. Configure environment variables:

Copy the example files and fill in your MongoDB Atlas connection strings:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

**`server/.env`:**

```env
PORT=5001
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/devtrack?retryWrites=true&w=majority
MONGODB_TEST_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/devtrack_test?retryWrites=true&w=majority
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

**`client/.env`:**

```env
VITE_API_BASE_URL=http://localhost:5001/api
```

---

## Running the Application

Start the backend API server (from `server/`):

```bash
npm run dev
```

Start the frontend Vite dev server (from `client/`):

```bash
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Sample Data

Populate the development database with 10 realistic software issues across all statuses and priorities:

```bash
cd server
npm run seed
```

By default, the seed script refuses to overwrite existing data. To clear existing issues and re-seed:

```bash
node config/seed.js --confirm-reset
```

---

## Testing

Run the automated backend unit and integration tests (uses `MONGODB_TEST_URI` / `devtrack_test`):

```bash
cd server
npm test
```

Latest observed results: **11/11 tests passing** in ~3.55s, and `client` production build (`npm run build`) succeeded in 474ms. See [TESTING.md](docs/TESTING.md) for full details, including browser testing status.

---

## Application Screenshots

Screenshots are stored in `docs/screenshots/`. (Capture and add the following screenshots from the running app: `dashboard.png`, `all-issues.png`, `report-issue.png`, `issue-details.png`, `resolution-submission.png`, `resolution-history.png`, `knowledge-base.png`, `mobile-layout.png`.)

---

## AI Development Experience

The **Code0 VS Code extension** activity documentation is **pending completion by the developer**. Once completed, the 5 structured Code0 review activities and screenshots will be documented in [AI_USAGE.md](docs/AI_USAGE.md).

---

## Deployment Guide

### Backend on Render

1. Create a new **Web Service** on Render connected to this repository.
2. Set **Root Directory** to `server`.
3. **Build Command:** `npm install`
4. **Start Command:** `npm start`
5. Set environment variables: `MONGODB_URI`, `CLIENT_URL` (your Vercel URL), `NODE_ENV=production`.

### Frontend on Vercel

1. Import this repository into Vercel.
2. Set **Root Directory** to `client`.
3. **Build Command:** `npm run build`
4. **Output Directory:** `dist`
5. Set environment variable: `VITE_API_BASE_URL` = `https://<your-render-service>.onrender.com/api`.

> **Public Demo Note:** Because this application intentionally has no authentication, do not store private or sensitive data in a publicly deployed instance.

---

## Known Limitations & Scope

- **No Authentication / Authorization:** Deliberately omitted per assessment scope; actor, reporter, and verifier names are provided via form inputs.
- **No File Uploads:** Deliberately omitted per assessment scope; resolutions support formatted code snippets and validated HTTP/HTTPS reference URLs.

---

## Future Improvements

- JWT-based developer authentication and role-based verification permissions
- Pagination and server-side cursor support for large issue backlogs
- Markdown preview for issue descriptions and resolution notes

---

## Author

**Harsh Wadkute**
