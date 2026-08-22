const express = require('express');
const router = express.Router();
const onboardingController = require('../controllers/onboarding.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');

router.use(authenticate);

// Tasks
router.get('/tasks', onboardingController.getOnboardingTasks);
router.put('/tasks/:id/toggle', onboardingController.toggleTask);
router.post('/tasks', authorize('ADMIN', 'HR', 'MANAGER'), onboardingController.createTask);

// Exit / Offboarding Clearances
router.get('/clearances', onboardingController.getExitClearances);
router.post('/resign', onboardingController.submitResignation);
router.put('/clearances/:id', authorize('ADMIN', 'HR'), onboardingController.updateClearanceStep);

module.exports = router;
