/** Helpers that keep linked records inside the read permissions of a user. */

// How each kind of record appears in an answer and in a request.
const RELATIONS = { assets: 'ASSET', risks: 'RISK', controls: 'CONTROL', compliances: 'COMPLIANCE' };
const LINK_FIELDS = { assetIds: 'ASSET', riskIds: 'RISK', controlIds: 'CONTROL', complianceIds: 'COMPLIANCE' };

/** Returns a copy where the lists that the user may not read are empty. */
function hideUnreadable(value, canRead) {
  if (Array.isArray(value)) return value.map((item) => hideUnreadable(item, canRead));
  if (!value || typeof value !== 'object' || value instanceof Date) return value;

  const copy = {};
  for (const [key, child] of Object.entries(value)) {
    const kind = RELATIONS[key];
    copy[key] = kind && Array.isArray(child) && !canRead(kind) ? [] : hideUnreadable(child, canRead);
  }
  return copy;
}

/**
 * Removes the link fields that the user may not read from a request.
 * Their form shows these lists as empty, so saving it would delete the links.
 */
function dropUnreadableLinks(body, canRead) {
  for (const [field, kind] of Object.entries(LINK_FIELDS)) {
    if (field in body && !canRead(kind)) delete body[field];
  }
}

module.exports = { hideUnreadable, dropUnreadableLinks };
