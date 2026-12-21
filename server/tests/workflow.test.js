import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALLOWED_TRANSITIONS,
  assertValidTransition,
  canTransition
} from '../utils/workflow.js';
import { isSafeHttpUrl, pickAllowedFields } from '../utils/validators.js';

test('workflow allows all required status transitions', () => {
  assert.equal(canTransition('Open', 'In Progress'), true);
  assert.equal(canTransition('In Progress', 'Resolved'), true);
  assert.equal(canTransition('Resolved', 'Closed'), true);
  assert.equal(canTransition('Resolved', 'Reopened'), true);
  assert.equal(canTransition('Closed', 'Reopened'), true);
  assert.equal(canTransition('Reopened', 'In Progress'), true);
});

test('workflow rejects invalid status transitions with 409 AppError', () => {
  const invalidPairs = [
    ['Open', 'Resolved'],
    ['Open', 'Closed'],
    ['Open', 'Reopened'],
    ['In Progress', 'Closed'],
    ['In Progress', 'Open'],
    ['Resolved', 'In Progress'],
    ['Closed', 'Resolved'],
    ['Closed', 'In Progress'],
    ['Reopened', 'Closed'],
    ['Reopened', 'Resolved']
  ];

  for (const [from, to] of invalidPairs) {
    assert.equal(canTransition(from, to), false, `Expected ${from} -> ${to} to be invalid`);
    assert.throws(
      () => assertValidTransition(from, to),
      (err) => err.statusCode === 409
    );
  }

  assert.ok(ALLOWED_TRANSITIONS.Open.includes('In Progress'));
});

test('workflow rejects unknown and inherited statuses with 409 AppError', () => {
  for (const status of ['Unknown', 'constructor', 'toString', '__proto__']) {
    assert.equal(canTransition(status, 'In Progress'), false);
    assert.throws(
      () => assertValidTransition(status, 'In Progress'),
      (err) => err.statusCode === 409
    );
  }
});

test('allowed transition lists cannot be mutated', () => {
  assert.throws(() => ALLOWED_TRANSITIONS.Open.push('Closed'), TypeError);
});

test('isSafeHttpUrl accepts http/https/empty and rejects unsafe schemes', () => {
  assert.equal(isSafeHttpUrl(''), true);
  assert.equal(isSafeHttpUrl('https://github.com/org/repo/pull/42'), true);
  assert.equal(isSafeHttpUrl('http://localhost:3000/docs'), true);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeHttpUrl('not-a-url'), false);
});

test('pickAllowedFields strips disallowed properties', () => {
  const picked = pickAllowedFields(
    { title: 'Bug', status: 'Closed', _id: '123', priority: 'High' },
    ['title', 'priority']
  );
  assert.deepEqual(picked, { title: 'Bug', priority: 'High' });
});
