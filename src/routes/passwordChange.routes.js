const express = require('express');
const router = express.Router();
const passwordChangeController = require('../controllers/passwordChange.controller');
const { requireAuth, requireAdmin } = require('../middleware/auth');

// Any authenticated user can submit a change request
router.post('/', requireAuth, (req, res) => passwordChangeController.request(req, res));

// Admin-only routes
router.get('/', requireAdmin, (req, res) => passwordChangeController.list(req, res));
router.get('/pending', requireAdmin, (req, res) => passwordChangeController.listPending(req, res));
router.get('/:id', requireAdmin, (req, res) => passwordChangeController.getById(req, res));
router.post('/:id/approve', requireAdmin, (req, res) => passwordChangeController.approve(req, res));
router.post('/:id/reject', requireAdmin, (req, res) => passwordChangeController.reject(req, res));

module.exports = router;
