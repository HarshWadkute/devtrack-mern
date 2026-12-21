# Testing Documentation — DevTrack

## 1. Automated Backend Tests (Node.js Built-in Test Runner)

### How to Run

1. Ensure `server/.env` has `MONGODB_TEST_URI` configured pointing to a **separate test database** (`devtrack_test`), never your development or production database.
2. Run:

```bash
cd server
npm test
```

### Actual Test Results

Executed `npm test` (`node --test tests/*.test.js`) against MongoDB Atlas (`devtrack_test` database) after integrating all five Code0 branches into `main`:

- **Total tests:** 17
- **Passed:** 17
- **Failed:** 0
- **Skipped:** 0
- **Duration:** ~4.24s

#### Covered Test Cases

| Test File & Case | Status | What Was Verified |
| --- | --- | --- |
| `issueModel.test.js` — default embedded dates | Pass | Embedded `resolutions[].resolvedAt`, `verification.verifiedAt`, and `comments[].createdAt` default to `Date` instances |
| `issueModel.test.js` — reject null embedded dates | Pass | Explicit `null` values on embedded timestamps fail Mongoose validation |
| `workflow.test.js` — valid transitions | Pass | All 6 allowed transitions (`Open -> In Progress`, `In Progress -> Resolved`, `Resolved -> Closed`, `Resolved -> Reopened`, `Closed -> Reopened`, `Reopened -> In Progress`) |
| `workflow.test.js` — invalid transitions | Pass | 10 invalid status transitions rejected with `409` `AppError` |
| `workflow.test.js` — unknown & inherited statuses | Pass | Unknown and prototype-inherited keys (`toString`, `__proto__`, etc.) rejected with `409` `AppError` |
| `workflow.test.js` — immutable transition lists | Pass | `ALLOWED_TRANSITIONS` and its nested arrays are frozen |
| `workflow.test.js` — `isSafeHttpUrl` | Pass | Accepts `http://`, `https://`, and empty string; rejects `javascript:`, `data:`, and malformed URLs |
| `workflow.test.js` — `pickAllowedFields` | Pass | Strips disallowed properties from request payloads |
| `issues.test.js` — `GET /api/health` | Pass | Returns `200` with `status: "ok"` and `database: "connected"` |
| `issues.test.js` — `POST /api/issues` | Pass | Forces `status: "Open"` even if client sends `Closed`, records `CREATED` activity, rejects invalid payloads with `400` |
| `issues.test.js` — CRUD & bypass guard | Pass | Read by ID, `PATCH` detail update with `UPDATED`/`ASSIGNED` activity, rejects `status` in generic `PATCH` with `400`, `DELETE` removes issue (`404` on subsequent `GET`) |
| `issues.test.js` — ID & 404 handling | Pass | Invalid MongoDB ObjectId returns `400`; valid nonexistent ObjectId returns `404` |
| `issues.test.js` — Full lifecycle & KB | Pass | Enforces transition rules (`409`), submits Resolution #1, verifies & closes, confirms Knowledge Base inclusion, reopens (removes from KB while preserving Resolution #1 & verification), restarts, submits Resolution #2, closes again, confirms both resolutions preserved and searchable in KB |
| `issues.test.js` — Comments | Pass | Rejects whitespace/non-string comments (`400`), appends valid comment (`201`) and records `COMMENT_ADDED` activity |
| `issues.test.js` — Unsafe resolution links | Pass | Rejects `javascript:` and overlong reference URLs without mutating issue status or pushing resolution |
| `issues.test.js` — Reopen before resolution | Pass | Rejects reopening an `In Progress` issue (`409`) without mutating state |
| `issues.test.js` — Search, filters & stats | Pass | Server-side search, status/category filtering, and real database aggregation in `GET /api/issues/stats` |

---

## 2. Frontend Production Build Verification

Executed:

```bash
cd client
npm run build
```

- **Result:** Passed (`vite v6.4.6 building for production... 38 modules transformed`, built in `438ms`).
- **Output:** `client/dist/index.html`, `client/dist/assets/index-B5qPglNM.css`, `client/dist/assets/index-DgoF6zOJ.js`.

---

## 3. Manual Browser Verification & Screenshots

Verified live in Google Chrome at `http://localhost:5173` connected to `http://localhost:5001/api` and MongoDB Atlas (`devtrack` database), with screenshots captured in `docs/screenshots/`:

- **Dashboard (`dashboard.png`):** Verified real database counts (Total, Open, In Progress, Resolved, Closed, Reopened, Critical Priority), category distribution bars, and recent issues.
- **All Issues (`all-issues.png`):** Verified issue table, search bar, status/priority/category filters, and date sorting.
- **Report Issue (`report-issue.png`):** Verified controlled form fields and validation.
- **Issue Details & Workflow (`issue-details.png`):** Verified status/priority/category badges, workflow action buttons, comments section, and activity timeline.
- **Edit Issue (`edit-issue.png`):** Verified editing issue details and activity tracking.
- **Reopen & Resolution History (`reopen-and-resolution-history.png`):** Verified reopening a Closed issue and preserving Resolution #1.
- **Knowledge Base (`knowledge-base.png`):** Verified closed issues with verified solutions, root causes, and formatted code snippets.
- **Mobile Responsive Layout (`mobile-layout.png`):** Verified responsive layout at `375 x 852` viewport with collapsible mobile navigation header.

---

## 4. Bugs & Edge Cases Identified and Fixed

1. **macOS Port 5000 Conflict:** macOS ControlCenter (AirPlay Receiver) commonly binds to port `5000`. Configured the backend default port to `5001` in `.env.example` and `server.js`.
2. **Regex Search Crash:** Passing raw user search strings like `(auth)` to `new RegExp()` threw a syntax error. Added `escapeRegex()` in `server/utils/validators.js` and applied it in `getIssues` and `getKnowledgeBase`.
3. **Concurrent Status Transition Race:** Replaced `findById` + `save` in workflow transitions with atomic `findOneAndUpdate({ _id, status: expectedStatus }, ...)` returning `409 Conflict` on concurrent updates.
4. **Embedded Timestamp Nullability:** Added `required: true` to embedded `verifiedAt`, `resolvedAt`, and `createdAt` fields in `server/models/Issue.js`.
5. **Prototype-Key & Mutation Guard in Workflow Map:** Hardened `server/utils/workflow.js` with `Object.hasOwn` and nested `Object.freeze`.
6. **Merge Conflict in `IssueDetailsView.jsx`:** Resolved conflict between `resolutionSubmissionLock` (duplicate-submit guard) and `runIssueAction` (refactored action helper) by combining both cleanly.

---

## 5. Known Limitations

- No authentication or role-based access control (deliberate scope limitation; actor/reporter names are entered manually).
- No binary file/image upload support (deliberate scope limitation; code snippets and safe HTTP/HTTPS reference URLs are supported instead).
- Rapid double-click stress testing on forms was not separately automated in the browser (guarded synchronously via `useRef` locks and verified via production build).
