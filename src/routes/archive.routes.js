const express = require('express');
const router = express.Router();
const archiveController = require('../controllers/archive.controller');
const { requireAdmin } = require('../middleware/auth');

// Only administrators can use the archive
router.use(requireAdmin);

router.get('/', archiveController.list);
router.get('/:id', archiveController.getById);
router.post('/:id/restore', archiveController.restore);
router.delete('/:id', archiveController.delete);

module.exports = router;
