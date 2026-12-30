/**
 * Checks that use the links between risks, controls and requirements to
 * find ratings that the evidence does not support. They warn, they never block.
 */
const { rank } = require('./riskMatrix');

const isImplemented = (control) => control.status === 'IMPLEMENTED';
const isActive = (risk) => risk.status !== 'CLOSED';

/** A risk is overdue when it is still active after its due date. */
function isOverdue(risk, today = new Date()) {
  if (!risk.dueDate || !isActive(risk) || risk.status === 'MITIGATED' || risk.status === 'ACCEPTED') return false;
  const endOfDueDay = new Date(risk.dueDate);
  endOfDueDay.setUTCHours(23, 59, 59, 999);
  return endOfDueDay < today;
}

function riskWarnings(risk, controls = []) {
  const warnings = [];
  const wasLowered =
    rank(risk.residualLikelihood) < rank(risk.inherentLikelihood) ||
    rank(risk.residualImpact) < rank(risk.inherentImpact);

  if (wasLowered && !controls.some(isImplemented)) {
    warnings.push('The residual rating is lower than the inherent rating, but no linked control is implemented.');
  }
  if (risk.status === 'MITIGATED' && controls.some((c) => !isImplemented(c))) {
    warnings.push('The risk is marked as mitigated, but a linked control is not implemented yet.');
  }
  return warnings;
}

function complianceWarnings(requirement, controls = []) {
  if (requirement.status !== 'COMPLIANT') return [];
  if (controls.length === 0) return ['Marked as compliant, but no control is linked to prove it.'];
  if (controls.some((c) => !isImplemented(c))) {
    return ['Marked as compliant, but a linked control is not implemented yet.'];
  }
  return [];
}

module.exports = { isOverdue, riskWarnings, complianceWarnings };
