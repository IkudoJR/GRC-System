const dashboardService = require('../services/dashboard.service');

class DashboardController {
  async getStats(req, res) {
    try {
      const stats = await dashboardService.getStats(req.session.user);
      res.json(stats);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'The dashboard could not be loaded' });
    }
  }
}

module.exports = new DashboardController();
