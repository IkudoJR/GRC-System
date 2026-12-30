/**
 * Rules that every risk must follow. These are pure functions with no
 * database access, so they can be tested on their own.
 */
const { LEVELS, rank, rate } = require('./riskMatrix');

const TREATMENTS = ['MITIGATE', 'TRANSFER', 'ACCEPT', 'AVOID'];
const STATUSES = ['OPEN', 'IN_TREATMENT', 'MITIGATED', 'ACCEPTED', 'CLOSED'];

const RATING_FIELDS = ['inherentLikelihood', 'inherentImpact', 'residualLikelihood', 'residualImpact'];

const isBlank = (value) => !value || !String(value).trim();

/** Adds the two risk levels. They are always calculated here, never taken from the client. */
function withRatings(risk) {
  return {
    ...risk,
    inherentRisk: rate(risk.inherentLikelihood, risk.inherentImpact),
    residualRisk: rate(risk.residualLikelihood, risk.residualImpact)
  };
}

/** Throws an error with a clear message if the risk breaks a rule. */
function validateRisk(risk, { isAdmin = false } = {}) {
  if (isBlank(risk.name) || isBlank(risk.description)) {
    throw new Error('Name and risk statement are required');
  }
  for (const field of RATING_FIELDS) {
    if (!LEVELS.includes(risk[field])) throw new Error(`Choose a valid level for ${field}`);
  }
  if (!TREATMENTS.includes(risk.treatment)) throw new Error('Choose a valid treatment');
  if (!STATUSES.includes(risk.status)) throw new Error('Choose a valid status');

  // Controls can lower a risk. They cannot raise it.
  if (rank(risk.residualLikelihood) > rank(risk.inherentLikelihood) ||
      rank(risk.residualImpact) > rank(risk.inherentImpact)) {
    throw new Error('Residual likelihood and impact cannot be higher than the inherent ones');
  }

  const { residualRisk } = withRatings(risk);
  const isHigh = rank(residualRisk) >= rank('HIGH');

  if (risk.status === 'ACCEPTED' && risk.treatment !== 'ACCEPT') {
    throw new Error('A risk can only have the status Accepted if its treatment is Accept');
  }
  if (risk.treatment === 'ACCEPT') {
    if (isBlank(risk.treatmentPlan)) throw new Error('Write the reason for accepting this risk');
    if (isHigh && !isAdmin) throw new Error('Only an administrator can accept a High or Very High risk');
  }
  if (isHigh && risk.status !== 'CLOSED') {
    if (isBlank(risk.owner)) throw new Error('A High or Very High risk needs an owner');
    if (isBlank(risk.treatmentPlan)) throw new Error('A High or Very High risk needs a treatment plan');
    if (!risk.dueDate) throw new Error('A High or Very High risk needs a due date');
  }
}

/** Accepts YYYY-MM-DD, a full date or an empty value. */
function parseDueDate(value) {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new Error('The due date is not a valid date');
  return date;
}

/** Accepts 1, 2, 3 ... or an empty value. */
function parsePriority(value) {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  const number = Number(value);
  if (!Number.isInteger(number) || number < 1 || number > 9999) throw new Error('The priority must be a whole number from 1');
  return number;
}

module.exports = { TREATMENTS, STATUSES, RATING_FIELDS, withRatings, validateRisk, parseDueDate, parsePriority };
