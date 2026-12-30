/**
 * Risk matrix from NIST SP 800-30 Rev. 1, Appendix I, Table I-2.
 *
 * Likelihood and impact are labels in an order, not numbers.
 * The risk level is therefore looked up in the table, never multiplied.
 */
const LEVELS = ['VERY_LOW', 'LOW', 'MODERATE', 'HIGH', 'VERY_HIGH'];

// Row = likelihood. Columns = impact, from VERY_LOW to VERY_HIGH.
const MATRIX = {
  VERY_HIGH: ['VERY_LOW', 'LOW', 'MODERATE', 'HIGH', 'VERY_HIGH'],
  HIGH:      ['VERY_LOW', 'LOW', 'MODERATE', 'HIGH', 'VERY_HIGH'],
  MODERATE:  ['VERY_LOW', 'LOW', 'MODERATE', 'MODERATE', 'HIGH'],
  LOW:       ['VERY_LOW', 'LOW', 'LOW', 'LOW', 'MODERATE'],
  VERY_LOW:  ['VERY_LOW', 'VERY_LOW', 'VERY_LOW', 'LOW', 'LOW']
};

/** Position of a level in the order, so that two levels can be compared. */
function rank(level) {
  const position = LEVELS.indexOf(level);
  if (position === -1) throw new Error(`Unknown level: ${level}`);
  return position;
}

/** Risk level for a likelihood and an impact. */
function rate(likelihood, impact) {
  rank(likelihood);
  return MATRIX[likelihood][rank(impact)];
}

module.exports = { LEVELS, MATRIX, rank, rate };
