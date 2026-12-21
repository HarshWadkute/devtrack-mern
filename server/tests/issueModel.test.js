import test from 'node:test';
import assert from 'node:assert/strict';
import Issue from '../models/Issue.js';

function createIssue(overrides = {}) {
  return new Issue({
    title: 'Issue title',
    description: 'A sufficiently detailed issue description.',
    category: 'Bug',
    reporterName: 'Reporter Name',
    ...overrides
  });
}

test('embedded resolution, verification, and comment dates default to now', () => {
  const issue = createIssue({
    resolutions: [
      {
        resolverName: 'Resolver Name',
        rootCause: 'The root cause is explained.',
        solutionExplanation: 'The solution is explained.',
        verification: {
          verifierName: 'Verifier Name',
          verificationNotes: 'The fix has been verified.'
        }
      }
    ],
    comments: [{ authorName: 'Comment Author', text: 'A useful comment.' }]
  });

  assert.ok(issue.resolutions[0].resolvedAt instanceof Date);
  assert.ok(issue.resolutions[0].verification.verifiedAt instanceof Date);
  assert.ok(issue.comments[0].createdAt instanceof Date);
  assert.equal(issue.validateSync(), undefined);
});

test('embedded resolution, verification, and comment dates cannot be null', () => {
  const issue = createIssue({
    resolutions: [
      {
        resolverName: 'Resolver Name',
        rootCause: 'The root cause is explained.',
        solutionExplanation: 'The solution is explained.',
        resolvedAt: null,
        verification: {
          verifierName: 'Verifier Name',
          verificationNotes: 'The fix has been verified.',
          verifiedAt: null
        }
      }
    ],
    comments: [{ authorName: 'Comment Author', text: 'A useful comment.', createdAt: null }]
  });

  const validationError = issue.validateSync();

  assert.ok(validationError.errors['resolutions.0.resolvedAt']);
  assert.ok(validationError.errors['resolutions.0.verification.verifiedAt']);
  assert.ok(validationError.errors['comments.0.createdAt']);
});
