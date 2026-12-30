const prisma = require('../lib/db');
const pick = require('../lib/pick');
const { rank } = require('../lib/riskMatrix');
const { RATING_FIELDS, withRatings, validateRisk, parseDueDate, parsePriority } = require('../lib/riskRules');
const { isOverdue, riskWarnings } = require('../lib/checks');

// The only fields a client may set. The risk levels are missing on purpose.
const FIELDS = [
  'name', 'description', 'evidence', 'uncertainty',
  ...RATING_FIELDS,
  'priority', 'treatment', 'treatmentPlan', 'owner', 'dueDate', 'status'
];

const DEFAULTS = {
  inherentLikelihood: 'MODERATE',
  inherentImpact: 'MODERATE',
  residualLikelihood: 'MODERATE',
  residualImpact: 'MODERATE',
  treatment: 'MITIGATE',
  status: 'OPEN'
};

// Users who are not administrators must not see hidden records through a link.
const visible = (relation, isAdmin) => (isAdmin ? {} : { where: { [relation]: { isHidden: false } } });

// They cannot see hidden links, so saving a form must not remove those.
const onlyVisible = (relation, isAdmin) => (isAdmin ? {} : { [relation]: { isHidden: false } });

const linked = (isAdmin) => ({
  assets: { ...visible('asset', isAdmin), include: { asset: true } },
  controls: { ...visible('control', isAdmin), include: { control: true } }
});

/** Adds what is worked out from the data: overdue and warnings. */
function describe(risk) {
  const controls = (risk.controls || []).map((link) => link.control);
  return { ...risk, overdue: isOverdue(risk), warnings: riskWarnings(risk, controls) };
}

class RiskService {
  /** Keeps the allowed fields and leaves "hidden" to administrators. */
  readInput(data, isAdmin) {
    const input = pick(data, isAdmin ? [...FIELDS, 'isHidden'] : FIELDS);
    if ('dueDate' in input) input.dueDate = parseDueDate(input.dueDate);
    if ('priority' in input) input.priority = parsePriority(input.priority);
    return input;
  }

  async findAll(search = '', isAdmin = false) {
    const where = {};
    if (search) {
      where.OR = ['ref', 'name', 'description', 'owner'].map((field) => ({
        [field]: { contains: search, mode: 'insensitive' }
      }));
    }
    if (!isAdmin) where.isHidden = false;

    const risks = await prisma.risk.findMany({ where, include: linked(isAdmin), orderBy: { ref: 'asc' } });
    return risks.map(describe);
  }

  /** Highest residual risk first. Inside a level, the order that the analyst decided, then the closest due date. */
  sortByPriority(risks) {
    const due = (risk) => (risk.dueDate ? new Date(risk.dueDate).getTime() : Infinity);
    return [...risks].sort((a, b) =>
      rank(b.residualRisk) - rank(a.residualRisk) ||
      (a.priority || Infinity) - (b.priority || Infinity) ||
      (due(a) === due(b) ? 0 : due(a) - due(b)));
  }

  async findById(id, isAdmin = false) {
    const risk = await prisma.risk.findUnique({
      where: { id: parseInt(id) },
      include: {
        ...linked(isAdmin),
        controls: {
          ...visible('control', isAdmin),
          include: {
            control: {
              include: {
                compliances: {
                  ...visible('compliance', isAdmin),
                  include: { compliance: { include: { framework: true } } }
                }
              }
            }
          }
        }
      }
    });

    if (!risk || (!isAdmin && risk.isHidden)) throw new Error('Risk not found');
    return describe(risk);
  }

  async nextRef() {
    const refs = await prisma.risk.findMany({ select: { ref: true } });
    const highest = refs.reduce((max, { ref }) => Math.max(max, parseInt(ref.replace(/\D/g, '')) || 0), 0);
    return `R-${String(highest + 1).padStart(3, '0')}`;
  }

  async create(data, { isAdmin = false } = {}) {
    const risk = { ...DEFAULTS, ...this.readInput(data, isAdmin) };
    validateRisk(risk, { isAdmin });

    const created = await prisma.risk.create({
      data: {
        ...withRatings(risk),
        ref: await this.nextRef(),
        assets: { create: (data.assetIds || []).map((assetId) => ({ assetId })) },
        controls: { create: (data.controlIds || []).map((controlId) => ({ controlId })) }
      },
      include: linked(isAdmin)
    });
    return describe(created);
  }

  async update(id, data, { username = 'System', isAdmin = false } = {}) {
    const riskId = parseInt(id);
    const existing = await this.findById(id, isAdmin);

    // Check the whole risk as it will be after the change, not only the changed fields.
    const changes = this.readInput(data, isAdmin);
    const merged = { ...existing, ...changes };
    validateRisk(merged, { isAdmin });
    const { inherentRisk, residualRisk } = withRatings(merged);

    return prisma.$transaction(async (tx) => {
      await tx.archive.create({ data: this.snapshot(existing, 'UPDATE', username) });

      if (data.assetIds !== undefined) {
        await tx.assetRisk.deleteMany({ where: { riskId, ...onlyVisible('asset', isAdmin) } });
        await tx.assetRisk.createMany({ data: data.assetIds.map((assetId) => ({ assetId, riskId })) });
      }
      if (data.controlIds !== undefined) {
        await tx.riskControl.deleteMany({ where: { riskId, ...onlyVisible('control', isAdmin) } });
        await tx.riskControl.createMany({ data: data.controlIds.map((controlId) => ({ controlId, riskId })) });
      }

      const updated = await tx.risk.update({
        where: { id: riskId },
        data: { ...changes, inherentRisk, residualRisk },
        include: linked(isAdmin)
      });
      return describe(updated);
    });
  }

  async delete(id, { username = 'System', isAdmin = false } = {}) {
    const existing = await this.findById(id, isAdmin);
    return prisma.$transaction(async (tx) => {
      await tx.archive.create({ data: this.snapshot(existing, 'DELETE', username) });
      return tx.risk.delete({ where: { id: existing.id } });
    });
  }

  snapshot(risk, action, username) {
    return {
      entityType: 'RISK',
      action,
      entityId: risk.id,
      entityName: `${risk.ref} ${risk.name}`,
      changedBy: username,
      originalData: risk
    };
  }

  /** Turns an archived copy back into data that can be saved. */
  fromArchive(copy) {
    const risk = { ...DEFAULTS, ...this.readInput(copy, true) };
    return { ...withRatings(risk), ref: copy.ref };
  }
}

module.exports = new RiskService();
