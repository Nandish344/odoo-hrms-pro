const express = require('express');
const router = express.Router();
const leaveController = require('../controllers/leave.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');

router.use(authenticate);

router.get('/types', leaveController.getLeaveTypes);
router.get('/my-balances', leaveController.getMyBalances);
router.post('/apply', leaveController.applyLeave);
router.get('/my-requests', leaveController.getMyLeaves);
router.get('/approvals', authorize('ADMIN', 'HR', 'MANAGER'), leaveController.getPendingApprovals);
router.put('/:id/status', authorize('ADMIN', 'HR', 'MANAGER'), leaveController.updateLeaveStatus);

module.exports = router;
