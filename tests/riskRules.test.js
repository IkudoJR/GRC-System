const test = require('node:test');
const assert = require('node:assert/strict');
const { validateRisk, withRatings, parseDueDate, parsePriority } = require('../src/lib/riskRules');

const base = {
  name: 'Extended outage',
  description: 'If a full restore is needed, then recovery may take too long.',
  inherentLikelihood: 'HIGH',
  inherentImpact: 'HIGH',
  residualLikelihood: 'MODERATE',
  residualImpact: 'HIGH',
  treatment: 'MITIGATE',
  status: 'OPEN'
};
const high = { ...base, residualLikelihood: 'HIGH', owner: 'VP Engineering', treatmentPlan: 'Patch it', dueDate: new Date() };

test('levels are calculated and a level sent by the client is ignored', () => {
  const rated = withRatings({ ...base, inherentRisk: 'VERY_LOW', residualRisk: 'VERY_LOW' });
  assert.equal(rated.inherentRisk, 'HIGH');
  assert.equal(rated.residualRisk, 'MODERATE');
});

test('a normal risk is valid', () => assert.doesNotThrow(() => validateRisk(base)));

test('residual cannot be higher than inherent', () => {
  assert.throws(() => validateRisk({ ...base, residualImpact: 'VERY_HIGH' }), /cannot be higher/);
  assert.throws(() => validateRisk({ ...base, inherentLikelihood: 'LOW' }), /cannot be higher/);
});

test('a High risk needs an owner, a plan and a due date', () => {
  assert.doesNotThrow(() => validateRisk(high));
  assert.throws(() => validateRisk({ ...high, owner: ' ' }), /needs an owner/);
  assert.throws(() => validateRisk({ ...high, treatmentPlan: '' }), /needs a treatment plan/);
  assert.throws(() => validateRisk({ ...high, dueDate: null }), /needs a due date/);
});

test('accepting a risk needs a reason, and an administrator if it is High', () => {
  const accepted = { ...base, treatment: 'ACCEPT', status: 'ACCEPTED' };
  assert.throws(() => validateRisk(accepted), /reason for accepting/);
  assert.doesNotThrow(() => validateRisk({ ...accepted, treatmentPlan: 'Within tolerance' }));

  const highAccepted = { ...high, treatment: 'ACCEPT' };
  assert.throws(() => validateRisk(highAccepted), /Only an administrator/);
  assert.doesNotThrow(() => validateRisk(highAccepted, { isAdmin: true }));
});

test('status Accepted needs the treatment Accept', () => {
  assert.throws(() => validateRisk({ ...base, status: 'ACCEPTED' }), /treatment is Accept/);
});

test('unknown values are refused', () => {
  assert.throws(() => validateRisk({ ...base, treatment: 'IGNORE' }), /valid treatment/);
  assert.throws(() => validateRisk({ ...base, status: 'DONE' }), /valid status/);
  assert.throws(() => validateRisk({ ...base, inherentImpact: '5' }), /valid level/);
});

test('priority is a whole number from 1, or empty', () => {
  assert.equal(parsePriority('3'), 3);
  assert.equal(parsePriority(''), null);
  for (const bad of ['0', '-1', '1.5', 'first']) assert.throws(() => parsePriority(bad), /whole number/);
});

test('due dates', () => {
  assert.equal(parseDueDate(''), null);
  assert.equal(parseDueDate(undefined), undefined);
  assert.equal(parseDueDate('2026-10-31').toISOString().slice(0, 10), '2026-10-31');
  assert.throws(() => parseDueDate('soon'), /not a valid date/);
});
