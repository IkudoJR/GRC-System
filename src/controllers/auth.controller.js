const authService = require('../services/auth.service');

class AuthController {
  async login(req, res) {
    const { username, password } = req.body || {};
    if (typeof username !== 'string' || typeof password !== 'string' || !username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }

    let user;
    try {
      user = await authService.login(username, password);
    } catch {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // A new session id after login, so an id that was planted before it is useless.
    req.session.regenerate((err) => {
      if (err) return res.status(500).json({ error: 'Login failed' });
      req.session.userId = user.id;
      req.session.save((saveErr) => {
        if (saveErr) return res.status(500).json({ error: 'Login failed' });
        res.json({ user });
      });
    });
  }

  async logout(req, res) {
    req.session.destroy((err) => {
      if (err) return res.status(500).json({ error: 'Logout failed' });
      res.clearCookie('grc.sid');
      res.json({ message: 'Logged out successfully' });
    });
  }

  async me(req, res) {
    try {
      const user = await authService.getCurrentUser(req.session.user.id);
      res.json({ user });
    } catch (error) {
      res.status(401).json({ error: error.message });
    }
  }
}

module.exports = new AuthController();
