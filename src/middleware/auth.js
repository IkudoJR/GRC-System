const prisma = require('../lib/db');

/**
 * Checks that the user is logged in.
 * The user is read from the database each time, so a deleted account or a
 * changed role takes effect at once and not when the session ends.
 */
async function requireAuth(req, res, next) {
  const id = req.session?.userId;
  const user = id && await prisma.user.findUnique({
    where: { id },
    select: { id: true, username: true, role: true }
  });
  if (!user) return res.status(401).json({ error: 'Authentication required' });

  req.session.user = user;
  next();
}

/** Use after requireAuth. */
function onlyAdmin(req, res, next) {
  if (req.session.user.role !== 'ADMIN') return res.status(403).json({ error: 'Admin access required' });
  next();
}

const requireAdmin = [requireAuth, onlyAdmin];

module.exports = { requireAuth, requireAdmin };
