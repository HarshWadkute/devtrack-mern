# AI Usage & Code0 Activity Log

This document records the five **Code0 VS Code extension** activities completed by **Harsh Wadkute** on dedicated branches (`code0/*`) and integrated into `main`.

---

## 1. Database Schema Validation (`code0/require-issue-embedded-dates`)

- **Objective:** Review the Mongoose `Issue` schema for missing validation, incorrect defaults, and invalid-data risks in embedded resolution, verification, and comment subdocuments.
- **Prompt Used:** *"Review the Issue Mongoose schema for missing validation, incorrect defaults, invalid-data risks, and problems with embedded resolution/comment documents; implement minimal improvements and explain them."*
- **Code0 Assistance:** Identified that embedded `verifiedAt`, `resolvedAt`, and comment `createdAt` fields had `default: Date.now` but lacked `required: true`, allowing callers to explicitly pass `null` and persist incomplete embedded events.
- **Changes Made:**
  - Updated [Issue.js](file:///Users/harshwadkute/dev/devtrack/server/models/Issue.js) to add `required: true` on `verificationSchema.verifiedAt`, `resolutionSchema.resolvedAt`, and `commentSchema.createdAt` while preserving `default: Date.now`.
  - Added [issueModel.test.js](file:///Users/harshwadkute/dev/devtrack/server/tests/issueModel.test.js) covering default timestamp population and rejection of explicit `null` timestamps.
- **Independent Verification:** Ran `cd server && node --test tests/issueModel.test.js` (`2 passed, 0 failed`) and full `cd server && npm test` (`17 passed, 0 failed`).
- **Outcome:** Integrated into `main`; embedded event timestamps are enforced at the schema level without breaking default behavior.
- **Screenshot:**

![Activity 1 - Schema Validation](code0/activity-1-schema-validation.png)

---

## 2. Hardening Issue Status Transitions (`code0/harden-issue-status-transitions`)

- **Objective:** Audit the workflow transition utility and controllers for transition bypasses, preservation of prior resolutions, and API error handling.
- **Prompt Used:** *"Review the issue workflow controllers and status transition utility for transition bypasses, preservation of earlier resolutions, and API error handling; implement necessary minimal fixes with tests."*
- **Code0 Assistance:** Identified that `ALLOWED_TRANSITIONS[currentStatus]` could match inherited `Object.prototype` keys (such as `toString`) and that nested transition arrays were not frozen against runtime mutation. Confirmed controllers already enforced atomic status preconditions and preserved earlier resolutions.
- **Changes Made:**
  - Updated [workflow.js](file:///Users/harshwadkute/dev/devtrack/server/utils/workflow.js) to freeze each transition array with `Object.freeze([...])` and guard lookups with `Object.hasOwn(ALLOWED_TRANSITIONS, currentStatus)`.
  - Added regression tests in [workflow.test.js](file:///Users/harshwadkute/dev/devtrack/server/tests/workflow.test.js) for unknown/inherited statuses and immutability of transition lists.
- **Independent Verification:** Ran `cd server && node --test tests/workflow.test.js` (`6 passed, 0 failed`) and full `cd server && npm test` (`17 passed, 0 failed`).
- **Outcome:** Integrated into `main`; status transition rules are hardened against prototype-key lookups and runtime mutation.
- **Screenshot:**

![Activity 2 - Status Transitions](code0/activity-2-status-transitions.png)

---

## 3. Preventing Duplicate Form Submissions (`code0/prevent-duplicate-issue-form-submissions`)

- **Objective:** Prevent duplicate API requests when a developer double-clicks or submits the issue reporting or resolution forms rapidly before React re-renders the disabled button state.
- **Prompt Used:** *"Review the React issue reporting and resolution forms for validation, loading states, duplicate submission handling, and API errors; implement a small practical improvement without dependencies."*
- **Code0 Assistance:** Observed that button `disabled` props only take effect after React's next render, leaving a brief window for duplicate submissions on rapid clicks.
- **Changes Made:**
  - Added synchronous `useRef(false)` submission locks (`submissionLock` in [ReportIssueView.jsx](file:///Users/harshwadkute/dev/devtrack/client/src/components/ReportIssueView.jsx) and `resolutionSubmissionLock` in [IssueDetailsView.jsx](file:///Users/harshwadkute/dev/devtrack/client/src/components/IssueDetailsView.jsx)) released in `finally` blocks.
- **Independent Verification:** Verified `cd client && npm run build` succeeded (`438ms`, 0 errors). *(Manual rapid-submit stress testing in the browser was skipped during the Code0 session.)*
- **Outcome:** Integrated into `main` and preserved alongside Activity 5's `runIssueAction` refactoring.
- **Screenshot:**

![Activity 3 - Duplicate Submissions](code0/activity-3-duplicate-submissions.png)

---

## 4. Testing Workflow Edge Cases (`code0/cover-issue-workflow-edge-cases`)

- **Objective:** Expand integration test coverage for invalid status transitions, empty/invalid comments, unsafe/overlong reference URLs, and preservation of earlier resolutions after reopening.
- **Prompt Used:** *"Review the existing automated tests and add meaningful missing cases for invalid status transitions, empty comments, invalid reference links, and preservation of previous resolutions."*
- **Code0 Assistance:** Highlighted edge cases where happy-path counts could miss state-mutation bugs on rejected requests or incomplete resolution history checks.
- **Changes Made:**
  - Added integration tests in [issues.test.js](file:///Users/harshwadkute/dev/devtrack/server/tests/issues.test.js) verifying that rejected `resolve` (unsafe `javascript:` or overlong URLs) and `reopen` (before resolution) requests leave issue state unchanged, non-string/whitespace comments are rejected, and Resolution #1 + its verification remain intact after reopening and submitting Resolution #2.
- **Independent Verification:** Ran `cd server && npm test` (`13 passed, 0 failed` on branch; `17 passed, 0 failed` after merging all five branches into `main`).
- **Outcome:** Integrated into `main`; workflow edge cases are covered by automated integration tests.
- **Screenshot:**

![Activity 4 - Workflow Edge Cases](code0/activity-4-workflow-edge-cases.png)

---

## 5. Refactoring Issue Action Handling (`code0/refactor-issue-action-handling`)

- **Objective:** Reduce duplicated loading/error-handling boilerplate across issue detail action handlers without adding new dependencies.
- **Prompt Used:** *"Review the MERN application for maintainability, duplication, naming consistency, complexity, and error handling; choose and implement one small meaningful refactoring without new dependencies."*
- **Code0 Assistance:** Identified repeated `setSubmitting` / `setActionError` / `try-catch-finally` blocks across edit, delete, start investigation, resolve, verify & close, and reopen handlers in `IssueDetailsView.jsx`.
- **Changes Made:**
  - Extracted a shared `runIssueAction(action, fallbackMessage, onSuccess)` helper in [IssueDetailsView.jsx](file:///Users/harshwadkute/dev/devtrack/client/src/components/IssueDetailsView.jsx) while keeping comment submission separate (as it has its own loading/error state).
  - During the merge into `main`, combined `runIssueAction` with Activity 3's `resolutionSubmissionLock.current` guard in `handleResolveSubmit`.
- **Independent Verification:** Verified `cd client && npm run build` succeeded (`438ms`, 0 errors) after resolving the merge conflict.
- **Outcome:** Integrated into `main`; cleaner, DRY action handling with duplicate-submission protection intact.
- **Screenshot:**

![Activity 5 - Action Refactoring](code0/activity-5-action-refactoring.png)
