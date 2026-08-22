const express = require('express');
const router = express.Router();
const reportController = require('../controllers/report.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');

router.use(authenticate);

router.get('/dashboard-stats', reportController.getDashboardStats);
router.get('/export-csv', authorize('ADMIN', 'HR'), reportController.exportReportCSV);

module.exports = router;
