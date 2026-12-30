const complianceService = require('../services/compliance.service');
const actor = require('../lib/actor');

class ComplianceController {
  async getFrameworks(req, res) {
    try {
      res.json(await complianceService.findFrameworks());
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async getAll(req, res) {
    try {
      const { search } = req.query;
      const isAdmin = req.session.user?.role === 'ADMIN';
      const items = await complianceService.findAll(search, isAdmin);
      res.json(items);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async getById(req, res) {
    try {
      const isAdmin = req.session.user?.role === 'ADMIN';
      const item = await complianceService.findById(req.params.id, isAdmin);
      res.json(item);
    } catch (error) {
      res.status(404).json({ error: error.message });
    }
  }

  async create(req, res) {
    try {
      const item = await complianceService.create(req.body, actor(req));
      res.status(201).json(item);
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }

  async update(req, res) {
    try {
      const item = await complianceService.update(req.params.id, req.body, actor(req));
      res.json(item);
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }

  async delete(req, res) {
    try {
      await complianceService.delete(req.params.id, actor(req));
      res.json({ message: 'Compliance requirement deleted successfully' });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
}

module.exports = new ComplianceController();
