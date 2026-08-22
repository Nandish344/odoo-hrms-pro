const express = require('express');
const router = express.Router();
const payrollController = require('../controllers/payroll.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');

router.use(authenticate);

router.get('/structures', authorize('ADMIN', 'HR'), payrollController.getSalaryStructures);
router.put('/structures/:userId', authorize('ADMIN', 'HR'), payrollController.updateSalaryStructure);
router.post('/run-monthly', authorize('ADMIN', 'HR'), payrollController.runMonthlyPayroll);
router.get('/payslips', payrollController.getPayslips);

module.exports = router;
