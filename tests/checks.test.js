const test = require('node:test');
const assert = require('node:assert/strict');
const { isOverdue, riskWarnings, complianceWarnings } = require('../src/lib/checks');

const done = { status: 'IMPLEMENTED' };
const planned = { status: 'PLANNED' };
const lowered = {
  status: 'OPEN',
  inherentLikelihood: 'HIGH', inherentImpact: 'HIGH',
  residualLikelihood: 'LOW', residualImpact: 'HIGH'
};

test('a lower residual rating needs an implemented control', () => {
  assert.equal(riskWarnings(lowered, [planned]).length, 1);
  assert.equal(riskWarnings(lowered, []).length, 1);
  assert.equal(riskWarnings(lowered, [planned, done]).length, 0);
  assert.equal(riskWarnings({ ...lowered, residualLikelihood: 'HIGH' }, []).length, 0);
});

test('mitigated with an open control is questioned', () => {
  assert.match(riskWarnings({ ...lowered, status: 'MITIGATED' }, [done, planned])[0], /not implemented yet/);
});

test('compliant needs proof', () => {
  assert.match(complianceWarnings({ status: 'COMPLIANT' }, [])[0], /no control is linked/);
  assert.match(complianceWarnings({ status: 'COMPLIANT' }, [done, planned])[0], /not implemented yet/);
  assert.deepEqual(complianceWarnings({ status: 'COMPLIANT' }, [done]), []);
  assert.deepEqual(complianceWarnings({ status: 'PARTIAL' }, [planned]), []);
});

test('overdue', () => {
  const today = new Date('2026-11-01T08:00:00Z');
  const due = (d, status = 'OPEN') => ({ dueDate: new Date(d), status });
  assert.equal(isOverdue(due('2026-10-31'), today), true);
  assert.equal(isOverdue(due('2026-11-01'), today), false); // due today is not late
  assert.equal(isOverdue(due('2026-10-31', 'CLOSED'), today), false);
  assert.equal(isOverdue({ status: 'OPEN' }, today), false);
});
