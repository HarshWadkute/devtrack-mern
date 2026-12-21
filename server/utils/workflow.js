import { AppError } from './validators.js';

export const ISSUE_CATEGORIES = ['Bug', 'Feature', 'Improvement'];
export const ISSUE_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
export const ISSUE_STATUSES = ['Open', 'In Progress', 'Resolved', 'Closed', 'Reopened'];

/**
 * Enforced issue status transition map.
 */
export const ALLOWED_TRANSITIONS = Object.freeze({
  Open: Object.freeze(['In Progress']),
  'In Progress': Object.freeze(['Resolved']),
  Resolved: Object.freeze(['Closed', 'Reopened']),
  Closed: Object.freeze(['Reopened']),
  Reopened: Object.freeze(['In Progress'])
});

/**
 * Check whether transitioning from currentStatus to targetStatus is permitted.
 * @param {string} currentStatus
 * @param {string} targetStatus
 * @returns {boolean}
 */
export function canTransition(currentStatus, targetStatus) {
  if (!Object.hasOwn(ALLOWED_TRANSITIONS, currentStatus)) {
    return false;
  }

  const allowed = ALLOWED_TRANSITIONS[currentStatus];
  return allowed.includes(targetStatus);
}

/**
 * Assert that a status transition is valid, throwing 409 Conflict otherwise.
 * @param {string} currentStatus
 * @param {string} targetStatus
 */
export function assertValidTransition(currentStatus, targetStatus) {
  if (!canTransition(currentStatus, targetStatus)) {
    throw new AppError(
      `Invalid status transition from "${currentStatus}" to "${targetStatus}".`,
      409
    );
  }
}
