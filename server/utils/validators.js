/**
 * Custom application error carrying an HTTP status code and optional field details.
 */
export class AppError extends Error {
  constructor(message, statusCode = 400, details = null) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.details = details;
  }
}

/**
 * Pick only allowlisted keys that exist on the source object.
 * @param {Record<string, unknown>} source
 * @param {string[]} allowedKeys
 * @returns {Record<string, unknown>}
 */
export function pickAllowedFields(source, allowedKeys) {
  if (!source || typeof source !== 'object' || Array.isArray(source)) {
    return {};
  }

  const result = {};
  for (const key of allowedKeys) {
    if (Object.prototype.hasOwnProperty.call(source, key) && source[key] !== undefined) {
      result[key] = source[key];
    }
  }
  return result;
}

/**
 * Validate that an optional URL string uses http or https protocol.
 * @param {string} value
 * @returns {boolean}
 */
export function isSafeHttpUrl(value) {
  if (value === undefined || value === null || String(value).trim() === '') {
    return true;
  }

  try {
    const parsed = new URL(String(value).trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Escape special regular expression characters for safe server-side search queries.
 * @param {string} value
 * @returns {string}
 */
export function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Require a non-empty trimmed string within length bounds.
 * @param {unknown} value
 * @param {string} fieldLabel
 * @param {{ min?: number, max?: number }} [bounds]
 * @returns {string}
 */
export function requireNonEmptyString(value, fieldLabel, { min = 1, max = 5000 } = {}) {
  if (typeof value !== 'string') {
    throw new AppError(`${fieldLabel} is required and must be a string.`, 400);
  }
  const trimmed = value.trim();
  if (trimmed.length < min) {
    throw new AppError(
      min === 1
        ? `${fieldLabel} cannot be empty.`
        : `${fieldLabel} must be at least ${min} characters long.`,
      400
    );
  }
  if (trimmed.length > max) {
    throw new AppError(`${fieldLabel} must not exceed ${max} characters.`, 400);
  }
  return trimmed;
}
