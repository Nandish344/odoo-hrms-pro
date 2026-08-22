const express = require('express');
const router = express.Router();
const attendanceController = require('../controllers/attendance.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');

router.use(authenticate);

router.get('/today', attendanceController.getTodayStatus);
router.post('/punch-in', attendanceController.punchIn);
router.post('/punch-out', attendanceController.punchOut);
router.get('/my-history', attendanceController.getMyAttendance);
router.get('/all', authorize('ADMIN', 'HR', 'MANAGER'), attendanceController.getAllAttendance);
router.post('/manual-mark', authorize('ADMIN', 'HR'), attendanceController.markAttendanceManual);

module.exports = router;
