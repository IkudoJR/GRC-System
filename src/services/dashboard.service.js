const prisma = require('../lib/db');
const riskService = require('./risk.service');

const countBy = (items, field) =>
  items.reduce((counts, item) => ({ ...counts, [item[field]]: (counts[item[field]] || 0) + 1 }), {});

class DashboardService {
  /**
   * Every block is loaded only if the user may read that kind of record,
   * so the dashboard cannot show more than the pages do.
   */
  async getStats(user) {
    const isAdmin = user.role === 'ADMIN';
    const permissions = isAdmin ? [] : await prisma.permission.findMany({ where: { userId: user.id } });
    const canRead = (entity) => isAdmin || permissions.some((p) => p.entity === entity && p.canRead);
    const where = isAdmin ? {} : { isHidden: false };

    const stats = { counts: {} };

    if (canRead('ASSET')) stats.counts.assets = await prisma.asset.count({ where });
    if (isAdmin) stats.counts.users = await prisma.user.count();

    if (canRead('CONTROL')) {
      const controls = await prisma.securityControl.findMany({ where, select: { status: true } });
      stats.counts.controls = controls.length;
      stats.controlsByStatus = countBy(controls, 'status');
    }

    if (canRead('RISK')) {
      const risks = await riskService.findAll('', isAdmin);
      const active = risks.filter((risk) => risk.status !== 'CLOSED');
      stats.counts.risks = risks.length;
      stats.risksByLevel = countBy(active, 'residualRisk');
      stats.overdueRisks = active.filter((risk) => risk.overdue).length;
      stats.topRisks = riskService.sortByPriority(active).slice(0, 5).map((risk) => ({
        id: risk.id,
        ref: risk.ref,
        name: risk.name,
        owner: risk.owner,
        dueDate: risk.dueDate,
        overdue: risk.overdue,
        residualRisk: risk.residualRisk
      }));
    }

    if (canRead('COMPLIANCE')) {
      const items = await prisma.compliance.findMany({ where, include: { framework: true } });
      stats.counts.compliance = items.length;
      stats.frameworks = this.coverage(items);
    }

    return stats;
  }

  /** Requirements per framework. "Not applicable" ones do not count against the result. */
  coverage(items) {
    const frameworks = new Map();
    for (const { framework, status } of items) {
      const row = frameworks.get(framework.id) ||
        { id: framework.id, name: framework.name, version: framework.version, applicable: 0, notApplicable: 0, byStatus: {} };
      if (status === 'NOT_APPLICABLE') row.notApplicable += 1;
      else {
        row.applicable += 1;
        row.byStatus[status] = (row.byStatus[status] || 0) + 1;
      }
      frameworks.set(framework.id, row);
    }
    return [...frameworks.values()].sort((a, b) => a.id - b.id);
  }
}

module.exports = new DashboardService();
