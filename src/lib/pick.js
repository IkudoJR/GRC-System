/**
 * Copies only the allowed fields from a request body.
 * Without this, a user could set fields that the form never shows,
 * such as id, createdAt or isHidden.
 */
function pick(source, allowed) {
  const result = {};
  for (const field of allowed) {
    if (source && source[field] !== undefined) result[field] = source[field];
  }
  return result;
}

module.exports = pick;
