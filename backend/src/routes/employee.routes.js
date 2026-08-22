const express = require('express');
const router = express.Router();
const employeeController = require('../controllers/employee.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');

router.use(authenticate);

router.get('/', employeeController.getEmployees);
router.get('/:id', employeeController.getEmployeeById);
router.post('/', authorize('ADMIN', 'HR'), employeeController.createEmployee);
router.put('/:id', employeeController.updateEmployee);
router.delete('/:id', authorize('ADMIN', 'HR'), employeeController.deleteEmployee);

module.exports = router;
