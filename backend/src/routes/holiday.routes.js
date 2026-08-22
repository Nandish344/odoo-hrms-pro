const express = require('express');
const router = express.Router();
const holidayController = require('../controllers/holiday.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');

router.use(authenticate);

router.get('/', holidayController.getHolidays);
router.post('/', authorize('ADMIN', 'HR'), holidayController.createHoliday);
router.delete('/:id', authorize('ADMIN', 'HR'), holidayController.deleteHoliday);

module.exports = router;
