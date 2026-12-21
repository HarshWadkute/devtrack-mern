# Testing Documentation — DevTrack

## 1. Automated Backend Tests (Node.js Built-in Test Runner)

### How to Run

1. Ensure `server/.env` has `MONGODB_TEST_URI` configured pointing to a **separate test database** (e.g., `devtrack_test`), never your development or production database.
2. Run:

```bash
cd server
npm test
```

### Actual Test Results

Executed `npm test` (`node --test tests/*.test.js`) against MongoDB Atlas (`devtrack_test` database):

- **Total tests:** 11
- **Passed:** 11
- **Failed:** 0
- **Skipped:** 0
- **Duration:** ~3.55s

#### Covered Test Cases

| Test Suite / Case | Status | What Was Verified |
| --- | --- | --- |
| `workflow.test.js` — valid transitions | Pass | All 6 allowed transitions (`Open -> In Progress`, `In Progress -> Resolved`, `Resolved -> Closed`, `Resolved -> Reopened`, `Closed -> Reopened`, `Reopened -> In Progress`) |
| `workflow.test.js` — invalid transitions | Pass | 10 invalid status transitions rejected with `409` `AppError` |
| `workflow.test.js` — `isSafeHttpUrl` | Pass | Accepts `http://`, `https://`, and empty string; rejects `javascript:`, `data:`, and malformed URLs |
| `workflow.test.js` — `pickAllowedFields` | Pass | Strips disallowed properties from request payloads |
| `issues.test.js` — `GET /api/health` | Pass | Returns `200` with `status: "ok"` and `database: "connected"` |
| `issues.test.js` — `POST /api/issues` | Pass | Forces `status: "Open"` even if client sends `Closed`, records `CREATED` activity, rejects invalid payloads with `400` |
| `issues.test.js` — CRUD & bypass guard | Pass | Read by ID, `PATCH` detail update with `UPDATED`/`ASSIGNED` activity, rejects `status` in generic `PATCH` with `400`, `DELETE` removes issue and subsequent `GET` returns `404` |
| `issues.test.js` — ID & 404 handling | Pass | Invalid MongoDB ObjectId returns `400`; valid nonexistent ObjectId returns `404` |
| `issues.test.js` — Full lifecycle & KB | Pass | Enforces transition rules (`409` on invalid), submits Resolution #1, verifies & closes, confirms Knowledge Base inclusion, reopens (removes from KB while preserving Resolution #1 & verification), restarts, submits Resolution #2, closes again, confirms both resolutions preserved and searchable in KB |
| `issues.test.js` — Comments | Pass | Rejects whitespace-only comments (`400`), appends valid comment (`201`) and records `COMMENT_ADDED` activity |
| `issues.test.js` — Search, filters & stats | Pass | Server-side search, status/category filtering, and real database aggregation in `GET /api/issues/stats` |

---

## 2. Frontend Production Build Verification

Executed:

```bash
cd client
npm run build
```

- **Result:** Passed (`vite v6.4.6 building for production... 38 modules transformed`, built in `474ms`).
- **Output:** `client/dist/index.html`, `client/dist/assets/index-*.css`, `client/dist/assets/index-*.js`.

---

## 3. Live Server Smoke Verification

- Backend server (`node server.js` on `http://localhost:5001`): Connected to MongoDB Atlas (`devtrack` database) and `GET /api/health` returned `200 OK` (`{"status":"ok","database":"connected"}`).
- Frontend dev server (`npm run dev` on `http://localhost:5173`): Returned `200 OK`.

---

## 4. Browser End-to-End UI Tests (Not Executed Automatically)

Automated browser E2E verification and screenshot capture could **not** be executed because Chrome remote debugging (`DevToolsActivePort`) was not active in the local environment (`ENOENT` on `/Users/harshwadkute/Library/Application Support/Google/Chrome/DevToolsActivePort`).

### Manual Browser Verification Checklist

Run both servers (`cd server && npm run dev` and `cd client && npm run dev`), open `http://localhost:5173`, and verify:

1. **Dashboard:** Confirm real statistics cards, category distribution bars, and recent issues load.
2. **All Issues:** Test search, status/priority/category filters, sort order, and clear filters.
3. **Report Issue:** Submit a new issue and confirm it is created with `Open` status.
4. **Issue Details & Lifecycle:** Test `Start Investigation` -> `Submit Resolution` -> `Add Comment` -> `Verify & Close`.
5. **Knowledge Base:** Confirm the closed issue appears and is searchable by title/root cause/solution.
6. **Reopen & Resolution Preservation:** Reopen the closed issue, confirm it leaves the Knowledge Base, investigate and resolve again, and verify both Resolution #1 and Resolution #2 are preserved.
7. **Edit & Delete:** Edit issue details, verify `UPDATED` activity, then delete a test issue using the confirmation banner.
8. **Mobile Layout:** Test at `375px` width and verify the hamburger drawer and responsive tables/cards.

---

## 5. Bugs & Edge Cases Identified and Fixed During Development

1. **macOS Port 5000 Conflict:** macOS ControlCenter (AirPlay Receiver) commonly binds to port `5000`, which can cause `EADDRINUSE` or unexpected 403 responses. Configured the backend default port to `5001` in `.env.example` and `server.js`.
2. **Regex Search Injection / Crash:** Passing raw user search strings like `(auth)` to `new RegExp()` throws a syntax error. Added `escapeRegex()` in `server/utils/validators.js` and applied it in both `getIssues` and `getKnowledgeBase`.
3. **Concurrent Status Transition Race Condition:** Using `findById()` followed by `save()` could allow two simultaneous workflow requests to overwrite each other. Replaced workflow state mutations with atomic `findOneAndUpdate({ _id, status: expectedStatus }, ...)` returning `409 Conflict` if the status changed concurrently.
4. **Unmounted Component Fetch Warning:** Rapid route switching on Dashboard could resolve a stale `fetchStats()` call after unmount. Added `AbortController` cleanup in `DashboardView.jsx`.

---

## 6. Known Limitations

- No authentication or role-based access control (deliberate scope limitation; actor/reporter names are entered manually).
- No binary file/image upload support (deliberate scope limitation; code snippets and safe HTTP/HTTPS reference URLs are supported instead).
- Automated browser UI tests require Chrome remote debugging or manual execution.
