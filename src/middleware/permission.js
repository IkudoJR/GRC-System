const prisma = require('../lib/db');
const { hideUnreadable, dropUnreadableLinks } = require('../lib/readable');

const FIELD = { create: 'canCreate', read: 'canRead', update: 'canUpdate', delete: 'canDelete' };

/**
 * Checks that the user may do this action on this kind of record.
 *
 * Records are linked to each other, so a permission check on the page is not
 * enough: an asset also carries its risks. Links to a kind of record that the
 * user may not read are removed from the answer, and ignored in the request.
 *
 * @param {'ASSET'|'RISK'|'CONTROL'|'COMPLIANCE'} entity
 * @param {'create'|'read'|'update'|'delete'} action
 */
function requirePermission(entity, action) {
  return async (req, res, next) => {
    try {
      const { user } = req.session;
      if (user.role === 'ADMIN') return next();

      const permissions = await prisma.permission.findMany({ where: { userId: user.id } });
      const permission = permissions.find((p) => p.entity === entity);
      if (!permission?.[FIELD[action]]) {
        return res.status(403).json({ error: `You do not have permission to ${action} this kind of record` });
      }

      const canRead = (kind) => permissions.some((p) => p.entity === kind && p.canRead);
      if (req.body) dropUnreadableLinks(req.body, canRead);

      const sendJson = res.json.bind(res);
      res.json = (body) => sendJson(hideUnreadable(body, canRead));

      next();
    } catch (error) {
      console.error('Permission check failed:', error);
      res.status(500).json({ error: 'Permission check failed' });
    }
  };
}

module.exports = { requirePermission };
