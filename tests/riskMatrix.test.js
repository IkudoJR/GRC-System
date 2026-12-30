const test = require('node:test');
const assert = require('node:assert/strict');
const { LEVELS, rate, rank } = require('../src/lib/riskMatrix');

// Copied by hand from NIST SP 800-30 Rev. 1, Table I-2, so that a typing
// mistake in the code cannot hide in the test.
const TABLE_I2 = `
VERY_HIGH  VERY_LOW LOW      MODERATE HIGH     VERY_HIGH
HIGH       VERY_LOW LOW      MODERATE HIGH     VERY_HIGH
MODERATE   VERY_LOW LOW      MODERATE MODERATE HIGH
LOW        VERY_LOW LOW      LOW      LOW      MODERATE
VERY_LOW   VERY_LOW VERY_LOW VERY_LOW LOW      LOW
`.trim().split('\n').map((line) => line.trim().split(/\s+/));

test('all 25 cells match NIST SP 800-30 Table I-2', () => {
  let checked = 0;
  for (const [likelihood, ...row] of TABLE_I2) {
    row.forEach((expected, i) => {
      assert.equal(rate(likelihood, LEVELS[i]), expected, `${likelihood} x ${LEVELS[i]}`);
      checked += 1;
    });
  }
  assert.equal(checked, 25);
});

test('more likelihood or more impact never lowers the risk', () => {
  for (let l = 0; l < 5; l += 1) {
    for (let i = 0; i < 5; i += 1) {
      const here = rank(rate(LEVELS[l], LEVELS[i]));
      if (l < 4) assert.ok(rank(rate(LEVELS[l + 1], LEVELS[i])) >= here);
      if (i < 4) assert.ok(rank(rate(LEVELS[l], LEVELS[i + 1])) >= here);
    }
  }
});

test('an unknown level is refused', () => {
  assert.throws(() => rate('CRITICAL', 'HIGH'), /Unknown level/);
  assert.throws(() => rate('HIGH', undefined), /Unknown level/);
  assert.throws(() => rate('constructor', 'HIGH'), /Unknown level/);
});
