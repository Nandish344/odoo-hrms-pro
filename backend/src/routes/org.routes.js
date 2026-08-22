const express = require('express');
const router = express.Router();
const orgController = require('../controllers/org.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');

router.use(authenticate);

router.get('/departments', orgController.getDepartments);
router.post('/departments', authorize('ADMIN', 'HR'), orgController.createDepartment);
router.get('/designations', orgController.getDesignations);
router.post('/designations', authorize('ADMIN', 'HR'), orgController.createDesignation);
router.get('/chart', orgController.getOrgChart);

module.exports = router;
