const prisma = require('../lib/db');
const pick = require('../lib/pick');

const FIELDS = ['name', 'description', 'classification', 'status'];
const readInput = (data, isAdmin) => pick(data, isAdmin ? [...FIELDS, 'isHidden'] : FIELDS);
const visible = (relation, isAdmin) => (isAdmin ? {} : { where: { [relation]: { isHidden: false } } });

class AssetService {
  async findAll(search = '', isAdmin = false) {
    const where = search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { description: { contains: search, mode: 'insensitive' } }
          ]
        }
      : {};

    if (!isAdmin) where.isHidden = false;

    return prisma.asset.findMany({
      where,
      include: {
        risks: {
          ...visible('risk', isAdmin),
          include: {
            risk: {
              include: {
                controls: {
                  ...visible('control', isAdmin),
                  include: {
                    control: true
                  }
                }
              }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
  }

  async findById(id, isAdmin = false) {
    const asset = await prisma.asset.findUnique({
      where: { id: parseInt(id) },
      include: {
        risks: {
          ...visible('risk', isAdmin),
          include: {
            risk: {
              include: {
                controls: {
                  ...visible('control', isAdmin),
                  include: {
                    control: {
                      include: {
                        compliances: {
                          ...visible('compliance', isAdmin),
                          include: {
                            compliance: true
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    });

    if (!asset || (!isAdmin && asset.isHidden)) throw new Error('Asset not found');
    return asset;
  }

  async create(data, { isAdmin = false } = {}) {
    if (!data.name || !data.name.trim() || !data.description || !data.description.trim()) {
      throw new Error('Name and description are required');
    }
    const { riskIds } = data;
    const assetData = readInput(data, isAdmin);
    return prisma.asset.create({
      data: {
        ...assetData,
        risks: riskIds?.length
          ? { create: riskIds.map(riskId => ({ riskId })) }
          : undefined
      },
      include: { risks: { include: { risk: true } } }
    });
  }

  async update(id, data, { username = 'System', isAdmin = false } = {}) {
    if (data.name !== undefined && (!data.name || !data.name.trim())) throw new Error('Name cannot be empty');
    if (data.description !== undefined && (!data.description || !data.description.trim())) throw new Error('Description cannot be empty');
    
    const existing = await this.findById(id, isAdmin);
    const { riskIds } = data;
    const assetData = readInput(data, isAdmin);

    // Update asset and relations in a transaction
    return prisma.$transaction(async (tx) => {
      await tx.archive.create({ data: { entityType: 'ASSET', action: 'UPDATE', entityId: existing.id, entityName: existing.name, changedBy: username, originalData: existing } });
      if (riskIds !== undefined) {
        await tx.assetRisk.deleteMany({ where: { assetId: parseInt(id), ...(isAdmin ? {} : { risk: { isHidden: false } }) } });
        if (riskIds.length > 0) {
          await tx.assetRisk.createMany({
            data: riskIds.map(riskId => ({ assetId: parseInt(id), riskId }))
          });
        }
      }

      return tx.asset.update({
        where: { id: parseInt(id) },
        data: assetData,
        include: { risks: { include: { risk: true } } }
      });
    });
  }

  async delete(id, { username = 'System', isAdmin = false } = {}) {
    const existing = await this.findById(id, isAdmin);
    return prisma.$transaction(async (tx) => {
      await tx.archive.create({ data: { entityType: 'ASSET', action: 'DELETE', entityId: existing.id, entityName: existing.name, changedBy: username, originalData: existing } });
      return tx.asset.delete({ where: { id: existing.id } });
    });
  }
}

module.exports = new AssetService();
