const prisma = require('../lib/db');
const pick = require('../lib/pick');
const { complianceWarnings } = require('../lib/checks');

const FIELDS = ['frameworkId', 'reference', 'requirement', 'description', 'status', 'justification'];
const STATUSES = ['COMPLIANT', 'PARTIAL', 'NON_COMPLIANT', 'NOT_ASSESSED', 'NOT_APPLICABLE'];

const isBlank = (value) => !value || !String(value).trim();
const visible = (relation, isAdmin) => (isAdmin ? {} : { where: { [relation]: { isHidden: false } } });

function describe(item) {
  const controls = (item.controls || []).map((link) => link.control);
  return { ...item, warnings: complianceWarnings(item, controls) };
}

function validate(item) {
  if (!item.frameworkId) throw new Error('Choose a framework');
  if (isBlank(item.reference) || isBlank(item.requirement) || isBlank(item.description)) {
    throw new Error('Reference, requirement and description are required');
  }
  if (!STATUSES.includes(item.status)) throw new Error('Choose a valid status');
  // ISO 27001 asks for the same thing in the Statement of Applicability.
  if (item.status === 'NOT_APPLICABLE' && isBlank(item.justification)) {
    throw new Error('Write why this requirement is not applicable');
  }
}

class ComplianceService {
  readInput(data, isAdmin) {
    const input = pick(data, isAdmin ? [...FIELDS, 'isHidden'] : FIELDS);
    if ('frameworkId' in input) input.frameworkId = parseInt(input.frameworkId) || null;
    return input;
  }

  async findAll(search = '', isAdmin = false) {
    const where = {};
    if (search) {
      where.OR = ['reference', 'requirement', 'description'].map((field) => ({
        [field]: { contains: search, mode: 'insensitive' }
      }));
    }
    if (!isAdmin) where.isHidden = false;

    const items = await prisma.compliance.findMany({
      where,
      include: { framework: true, controls: { ...visible('control', isAdmin), include: { control: true } } },
      orderBy: [{ frameworkId: 'asc' }, { reference: 'asc' }]
    });
    return items.map(describe);
  }

  async findFrameworks() {
    return prisma.framework.findMany({ orderBy: { id: 'asc' } });
  }

  async findById(id, isAdmin = false) {
    const item = await prisma.compliance.findUnique({
      where: { id: parseInt(id) },
      include: {
        framework: true,
        controls: {
          ...visible('control', isAdmin),
          include: {
            control: {
              include: {
                risks: {
                  ...visible('risk', isAdmin),
                  include: {
                    risk: { include: { assets: { ...visible('asset', isAdmin), include: { asset: true } } } }
                  }
                }
              }
            }
          }
        }
      }
    });

    if (!item || (!isAdmin && item.isHidden)) throw new Error('Compliance requirement not found');
    return describe(item);
  }

  async create(data, { isAdmin = false } = {}) {
    const item = { status: 'NOT_ASSESSED', ...this.readInput(data, isAdmin) };
    validate(item);
    return prisma.compliance.create({
      data: { ...item, controls: { create: (data.controlIds || []).map((controlId) => ({ controlId })) } },
      include: { framework: true, controls: { include: { control: true } } }
    });
  }

  async update(id, data, { username = 'System', isAdmin = false } = {}) {
    const complianceId = parseInt(id);
    const existing = await this.findById(id, isAdmin);
    const changes = this.readInput(data, isAdmin);
    validate({ ...existing, ...changes });

    return prisma.$transaction(async (tx) => {
      await tx.archive.create({ data: this.snapshot(existing, 'UPDATE', username) });
      if (data.controlIds !== undefined) {
        await tx.controlCompliance.deleteMany({ where: { complianceId, ...(isAdmin ? {} : { control: { isHidden: false } }) } });
        await tx.controlCompliance.createMany({
          data: data.controlIds.map((controlId) => ({ controlId, complianceId }))
        });
      }
      return tx.compliance.update({
        where: { id: complianceId },
        data: changes,
        include: { framework: true, controls: { include: { control: true } } }
      });
    });
  }

  async delete(id, { username = 'System', isAdmin = false } = {}) {
    const existing = await this.findById(id, isAdmin);
    return prisma.$transaction(async (tx) => {
      await tx.archive.create({ data: this.snapshot(existing, 'DELETE', username) });
      return tx.compliance.delete({ where: { id: existing.id } });
    });
  }

  snapshot(item, action, username) {
    return {
      entityType: 'COMPLIANCE',
      action,
      entityId: item.id,
      entityName: `${item.framework.name} ${item.reference}`,
      changedBy: username,
      originalData: item
    };
  }

  fromArchive(copy) {
    return this.readInput(copy, true);
  }
}

module.exports = new ComplianceService();
