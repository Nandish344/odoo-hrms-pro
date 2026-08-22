const express = require('express');
const router = express.Router();
const auditController = require('../controllers/audit.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');

router.use(authenticate);
router.get('/', authorize('ADMIN', 'HR'), auditController.getAuditLogs);

module.exports = router;
