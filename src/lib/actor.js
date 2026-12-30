/** Who is making the change. Used for the archive and for administrator-only rules. */
module.exports = (req) => ({
  username: req.session.user.username,
  isAdmin: req.session.user.role === 'ADMIN'
});
