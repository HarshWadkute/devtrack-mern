import test, { after, before, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import dotenv from 'dotenv';
import app from '../app.js';
import { connectDB, disconnectDB } from '../config/db.js';
import Issue from '../models/Issue.js';

dotenv.config();

const testDbUri = process.env.MONGODB_TEST_URI;
if (!testDbUri) {
  throw new Error('MONGODB_TEST_URI must be set in .env to run integration tests safely.');
}

let server;
let baseUrl;

async function apiRequest(path, options = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  });
  const data = await res.json();
  return { status: res.status, data };
}

async function createSampleIssue(overrides = {}) {
  return apiRequest('/api/issues', {
    method: 'POST',
    body: JSON.stringify({
      title: 'API returns 500 on empty filter',
      description: 'Sending an empty query parameter causes an unhandled validation exception.',
      category: 'Bug',
      priority: 'High',
      reporterName: 'Harsh Wadkute',
      assignedTo: 'Priya Nair',
      stepsToReproduce: '1. Call GET /api/issues\n2. Observe response',
      expectedBehaviour: 'Returns 200 with all issues.',
      actualBehaviour: 'Returns 500 internal server error.',
      ...overrides
    })
  });
}

before(async () => {
  process.env.NODE_ENV = 'test';
  await connectDB(testDbUri);
  // Safety check: ensure we are never running against the development database
  assert.notEqual(
    Issue.db.name,
    'devtrack',
    'Refusing to run destructive test cleanup against devtrack database'
  );

  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

beforeEach(async () => {
  await Issue.deleteMany({});
});

after(async () => {
  await Issue.deleteMany({});
  await disconnectDB();
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('GET /api/health returns connected status', async () => {
  const { status, data } = await apiRequest('/api/health');
  assert.equal(status, 200);
  assert.equal(data.status, 'ok');
  assert.equal(data.database, 'connected');
});

test('POST /api/issues creates issue with forced Open status and rejects invalid payloads', async () => {
  // Valid creation (even if client tries to send status: Closed)
  const created = await createSampleIssue({ status: 'Closed' });
  assert.equal(created.status, 201);
  assert.equal(created.data.issue.status, 'Open');
  assert.equal(created.data.issue.activityHistory.length, 2);
  assert.equal(created.data.issue.activityHistory[0].actionType, 'CREATED');

  // Invalid creation: missing title & short description
  const invalid = await apiRequest('/api/issues', {
    method: 'POST',
    body: JSON.stringify({
      title: 'Hi',
      description: 'Short',
      category: 'InvalidCategory',
      reporterName: 'A'
    })
  });
  assert.equal(invalid.status, 400);
  assert.ok(invalid.data.error);
});

test('CRUD operations: read, update details, reject status bypass, and delete', async () => {
  const { data: createdData } = await createSampleIssue();
  const id = createdData.issue._id;

  // Read by ID
  const fetched = await apiRequest(`/api/issues/${id}`);
  assert.equal(fetched.status, 200);
  assert.equal(fetched.data.issue.title, 'API returns 500 on empty filter');

  // Reject status update via generic PATCH
  const bypassAttempt = await apiRequest(`/api/issues/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status: 'Closed' })
  });
  assert.equal(bypassAttempt.status, 400);

  // Valid detail update + assignment change
  const updated = await apiRequest(`/api/issues/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({
      priority: 'Critical',
      assignedTo: 'Rohan Deshmukh',
      actorName: 'Harsh Wadkute'
    })
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.data.issue.priority, 'Critical');
  assert.equal(updated.data.issue.assignedTo, 'Rohan Deshmukh');
  assert.ok(updated.data.issue.activityHistory.some((a) => a.actionType === 'ASSIGNED'));
  assert.ok(updated.data.issue.activityHistory.some((a) => a.actionType === 'UPDATED'));

  // Delete
  const deleted = await apiRequest(`/api/issues/${id}`, { method: 'DELETE' });
  assert.equal(deleted.status, 200);

  const afterDelete = await apiRequest(`/api/issues/${id}`);
  assert.equal(afterDelete.status, 404);
});

test('Invalid MongoDB IDs and nonexistent issues return 400 and 404', async () => {
  const badId = await apiRequest('/api/issues/not-a-valid-object-id');
  assert.equal(badId.status, 400);

  const nonexistent = await apiRequest('/api/issues/507f1f77bcf86cd799439011');
  assert.equal(nonexistent.status, 404);
});

test('Complete lifecycle, invalid transitions, resolution preservation, and knowledge base eligibility', async () => {
  const { data: created } = await createSampleIssue();
  const id = created.issue._id;

  // Invalid: cannot resolve directly from Open
  const invalidResolve = await apiRequest(`/api/issues/${id}/resolve`, {
    method: 'POST',
    body: JSON.stringify({
      resolverName: 'Priya Nair',
      rootCause: 'Skipped investigation',
      solutionExplanation: 'Should fail with 409.'
    })
  });
  assert.equal(invalidResolve.status, 409);

  // Invalid: cannot close directly from Open
  const invalidClose = await apiRequest(`/api/issues/${id}/close`, {
    method: 'PATCH',
    body: JSON.stringify({
      verifierName: 'Harsh',
      verificationNotes: 'Should fail.'
    })
  });
  assert.equal(invalidClose.status, 409);

  // 1. Start investigation: Open -> In Progress
  const started = await apiRequest(`/api/issues/${id}/start`, {
    method: 'PATCH',
    body: JSON.stringify({ actorName: 'Priya Nair' })
  });
  assert.equal(started.status, 200);
  assert.equal(started.data.issue.status, 'In Progress');

  // 2. Resolve #1: In Progress -> Resolved
  const resolved1 = await apiRequest(`/api/issues/${id}/resolve`, {
    method: 'POST',
    body: JSON.stringify({
      resolverName: 'Priya Nair',
      rootCause: 'Empty query string was parsed as invalid filter.',
      solutionExplanation: 'Added trim check before building regex filter.',
      codeSnippet: 'if (search && search.trim()) { ... }',
      referenceUrl: 'https://github.com/example/devtrack/pull/1'
    })
  });
  assert.equal(resolved1.status, 200);
  assert.equal(resolved1.data.issue.status, 'Resolved');
  assert.equal(resolved1.data.issue.resolutions.length, 1);
  assert.equal(resolved1.data.issue.resolutions[0].rootCause, 'Empty query string was parsed as invalid filter.');
  assert.equal(resolved1.data.issue.resolutions[0].solutionExplanation, 'Added trim check before building regex filter.');
  assert.equal(resolved1.data.issue.resolutions[0].codeSnippet, 'if (search && search.trim()) { ... }');
  assert.equal(
    resolved1.data.issue.resolutions[0].referenceUrl,
    'https://github.com/example/devtrack/pull/1'
  );

  // Not yet in Knowledge Base because status is Resolved, not Closed
  const kbBeforeClose = await apiRequest('/api/issues/knowledge-base');
  assert.equal(kbBeforeClose.status, 200);
  assert.equal(kbBeforeClose.data.total, 0);

  // 3. Verify and Close: Resolved -> Closed
  const closed = await apiRequest(`/api/issues/${id}/close`, {
    method: 'PATCH',
    body: JSON.stringify({
      verifierName: 'Harsh Wadkute',
      verificationNotes: 'Verified with empty and whitespace query strings.'
    })
  });
  assert.equal(closed.status, 200);
  assert.equal(closed.data.issue.status, 'Closed');
  assert.equal(closed.data.issue.resolutions[0].verification.verifierName, 'Harsh Wadkute');

  // Now eligible in Knowledge Base
  const kbAfterClose = await apiRequest('/api/issues/knowledge-base?search=trim+check');
  assert.equal(kbAfterClose.status, 200);
  assert.equal(kbAfterClose.data.total, 1);

  // 4. Reopen: Closed -> Reopened (must leave Knowledge Base & preserve Resolution #1)
  const reopened = await apiRequest(`/api/issues/${id}/reopen`, {
    method: 'PATCH',
    body: JSON.stringify({
      reopenedBy: 'Sneha Kulkarni',
      reason: 'Special regex characters like (auth) still throw 500.'
    })
  });
  assert.equal(reopened.status, 200);
  assert.equal(reopened.data.issue.status, 'Reopened');
  assert.equal(reopened.data.issue.resolutions.length, 1);
  assert.equal(
    reopened.data.issue.resolutions[0].rootCause,
    'Empty query string was parsed as invalid filter.'
  );
  assert.equal(
    reopened.data.issue.resolutions[0].solutionExplanation,
    'Added trim check before building regex filter.'
  );
  assert.equal(
    reopened.data.issue.resolutions[0].codeSnippet,
    'if (search && search.trim()) { ... }'
  );
  assert.equal(
    reopened.data.issue.resolutions[0].referenceUrl,
    'https://github.com/example/devtrack/pull/1'
  );
  assert.equal(reopened.data.issue.resolutions[0].verification.verifierName, 'Harsh Wadkute');

  const kbAfterReopen = await apiRequest('/api/issues/knowledge-base');
  assert.equal(kbAfterReopen.data.total, 0);

  // 5. Reopened -> In Progress -> Resolved #2 -> Closed
  const restarted = await apiRequest(`/api/issues/${id}/start`, {
    method: 'PATCH',
    body: JSON.stringify({ actorName: 'Priya Nair' })
  });
  assert.equal(restarted.status, 200);
  assert.equal(restarted.data.issue.status, 'In Progress');

  const resolved2 = await apiRequest(`/api/issues/${id}/resolve`, {
    method: 'POST',
    body: JSON.stringify({
      resolverName: 'Priya Nair',
      rootCause: 'Regex metacharacters were not escaped.',
      solutionExplanation: 'Applied escapeRegex helper before creating RegExp.'
    })
  });
  assert.equal(resolved2.status, 200);
  assert.equal(resolved2.data.issue.resolutions.length, 2);
  assert.equal(
    resolved2.data.issue.resolutions[0].rootCause,
    'Empty query string was parsed as invalid filter.'
  );
  assert.equal(
    resolved2.data.issue.resolutions[0].solutionExplanation,
    'Added trim check before building regex filter.'
  );
  assert.equal(
    resolved2.data.issue.resolutions[0].codeSnippet,
    'if (search && search.trim()) { ... }'
  );
  assert.equal(
    resolved2.data.issue.resolutions[0].referenceUrl,
    'https://github.com/example/devtrack/pull/1'
  );
  assert.equal(resolved2.data.issue.resolutions[0].verification.verifierName, 'Harsh Wadkute');

  const invalidResolveAgain = await apiRequest(`/api/issues/${id}/resolve`, {
    method: 'POST',
    body: JSON.stringify({
      resolverName: 'Priya Nair',
      rootCause: 'This resolution must not be added.',
      solutionExplanation: 'Resolving twice without reopening must fail.'
    })
  });
  assert.equal(invalidResolveAgain.status, 409);
  const unchangedAfterInvalidResolve = await apiRequest(`/api/issues/${id}`);
  assert.equal(unchangedAfterInvalidResolve.data.issue.status, 'Resolved');
  assert.equal(unchangedAfterInvalidResolve.data.issue.resolutions.length, 2);

  const closed2 = await apiRequest(`/api/issues/${id}/close`, {
    method: 'PATCH',
    body: JSON.stringify({
      verifierName: 'Sneha Kulkarni',
      verificationNotes: 'Verified special characters no longer crash.'
    })
  });
  assert.equal(closed2.status, 200);
  assert.equal(closed2.data.issue.status, 'Closed');
  assert.equal(closed2.data.issue.resolutions.length, 2);
  assert.equal(
    closed2.data.issue.resolutions[0].rootCause,
    'Empty query string was parsed as invalid filter.'
  );
  assert.equal(closed2.data.issue.resolutions[0].verification.verifierName, 'Harsh Wadkute');
  assert.equal(closed2.data.issue.resolutions[1].verification.verifierName, 'Sneha Kulkarni');

  const kbFinal = await apiRequest('/api/issues/knowledge-base?search=escapeRegex');
  assert.equal(kbFinal.data.total, 1);
});

test('Comments reject empty text and append valid comments with activity history', async () => {
  const { data: created } = await createSampleIssue();
  const id = created.issue._id;

  const invalidComments = [
    { authorName: 'Harsh', text: '' },
    { authorName: 'Harsh', text: '   ' },
    { authorName: '   ', text: 'A valid comment body.' },
    { authorName: 'Harsh', text: null },
    { authorName: 'Harsh' }
  ];

  for (const comment of invalidComments) {
    const response = await apiRequest(`/api/issues/${id}/comments`, {
      method: 'POST',
      body: JSON.stringify(comment)
    });
    assert.equal(response.status, 400);
  }

  const afterInvalidComments = await apiRequest(`/api/issues/${id}`);
  assert.equal(afterInvalidComments.data.issue.comments.length, 0);
  assert.equal(
    afterInvalidComments.data.issue.activityHistory.some((a) => a.actionType === 'COMMENT_ADDED'),
    false
  );

  const validComment = await apiRequest(`/api/issues/${id}/comments`, {
    method: 'POST',
    body: JSON.stringify({ authorName: 'Harsh Wadkute', text: 'Reproduced on Node 26.' })
  });
  assert.equal(validComment.status, 201);
  assert.equal(validComment.data.issue.comments.length, 1);
  assert.ok(validComment.data.issue.activityHistory.some((a) => a.actionType === 'COMMENT_ADDED'));
});

test('Resolution rejects unsafe reference links without changing issue state', async () => {
  const { data: created } = await createSampleIssue();
  const id = created.issue._id;

  await apiRequest(`/api/issues/${id}/start`, {
    method: 'PATCH',
    body: JSON.stringify({ actorName: 'Priya Nair' })
  });

  const invalidLinks = [
    'javascript:alert(1)',
    'data:text/html,invalid',
    'not-a-url',
    `https://example.com/${'a'.repeat(500)}`
  ];

  for (const referenceUrl of invalidLinks) {
    const response = await apiRequest(`/api/issues/${id}/resolve`, {
      method: 'POST',
      body: JSON.stringify({
        resolverName: 'Priya Nair',
        rootCause: 'The root cause is adequately explained.',
        solutionExplanation: 'The solution is adequately described.',
        referenceUrl
      })
    });
    assert.equal(response.status, 400);
  }

  const unchanged = await apiRequest(`/api/issues/${id}`);
  assert.equal(unchanged.status, 200);
  assert.equal(unchanged.data.issue.status, 'In Progress');
  assert.equal(unchanged.data.issue.resolutions.length, 0);
});

test('Reopening an issue before resolution is rejected without changing its state', async () => {
  const { data: created } = await createSampleIssue();
  const id = created.issue._id;

  const reopenOpenIssue = await apiRequest(`/api/issues/${id}/reopen`, {
    method: 'PATCH',
    body: JSON.stringify({
      reopenedBy: 'Harsh Wadkute',
      reason: 'Cannot reopen an issue that is still open.'
    })
  });
  assert.equal(reopenOpenIssue.status, 409);

  const unchanged = await apiRequest(`/api/issues/${id}`);
  assert.equal(unchanged.data.issue.status, 'Open');
  assert.equal(unchanged.data.issue.resolutions.length, 0);
  assert.equal(
    unchanged.data.issue.activityHistory.some((a) => a.actionType === 'REOPENED'),
    false
  );
});

test('Search, filtering, sorting, and dashboard statistics reflect real database state', async () => {
  await createSampleIssue({
    title: 'Critical auth crash',
    category: 'Bug',
    priority: 'Critical',
    reporterName: 'Alice'
  });
  const second = await createSampleIssue({
    title: 'Add dark mode toggle',
    category: 'Feature',
    priority: 'Low',
    reporterName: 'Bob'
  });
  await apiRequest(`/api/issues/${second.data.issue._id}/start`, {
    method: 'PATCH',
    body: JSON.stringify({ actorName: 'Bob' })
  });

  // Search
  const searchRes = await apiRequest('/api/issues?search=auth');
  assert.equal(searchRes.status, 200);
  assert.equal(searchRes.data.total, 1);

  // Filter by status & category
  const filterRes = await apiRequest('/api/issues?status=In+Progress&category=Feature');
  assert.equal(filterRes.status, 200);
  assert.equal(filterRes.data.total, 1);
  assert.equal(filterRes.data.issues[0].title, 'Add dark mode toggle');

  // Stats
  const statsRes = await apiRequest('/api/issues/stats');
  assert.equal(statsRes.status, 200);
  assert.equal(statsRes.data.totalIssues, 2);
  assert.equal(statsRes.data.openIssues, 1);
  assert.equal(statsRes.data.inProgressIssues, 1);
  assert.equal(statsRes.data.criticalIssues, 1);
  assert.equal(statsRes.data.categoryDistribution.Bug, 1);
  assert.equal(statsRes.data.categoryDistribution.Feature, 1);
  assert.equal(statsRes.data.categoryDistribution.Improvement, 0);
  assert.equal(statsRes.data.recentIssues.length, 2);
});
