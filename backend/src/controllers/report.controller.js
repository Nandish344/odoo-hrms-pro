const { query, isMySQL, memoryDb } = require('../config/db');
const { sendSuccess, sendError } = require('../utils/helpers');

// 1. Dashboard Metrics / Statistics
const getDashboardStats = async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const isHrOrAdmin = ['ADMIN', 'HR'].includes(req.user.role);
    const userId = req.user.id;

    if (isMySQL()) {
      if (isHrOrAdmin) {
        // Admin / HR high-level overview
        const [empCount] = await query('SELECT COUNT(*) as total FROM users WHERE is_active = 1');
        const [todayPresent] = await query('SELECT COUNT(*) as present FROM attendance WHERE date = ? AND status = "PRESENT"', [today]);
        const [pendingLeaves] = await query('SELECT COUNT(*) as pending FROM leave_requests WHERE status = "PENDING"');
        const [payrollSum] = await query('SELECT SUM(net_salary) as total_payroll FROM salary_structures s JOIN users u ON s.user_id = u.id WHERE u.is_active = 1');
        
        // Department distribution
        const deptDistribution = await query(`
          SELECT d.name, COUNT(u.id) as count 
          FROM departments d
          LEFT JOIN users u ON d.id = u.department_id AND u.is_active = 1
          GROUP BY d.id
        `);

        // Recent 5 audit events
        const recentActivity = await query('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 5');

        return sendSuccess(res, 'Admin stats retrieved.', {
          stats: {
            totalEmployees: empCount.total,
            presentToday: todayPresent.present,
            pendingLeaves: pendingLeaves.pending,
            totalMonthlyPayroll: payrollSum.total_payroll || 0,
            deptDistribution,
            recentActivity
          }
        });
      } else {
        // Employee Dashboard Overview
        const [todayAttendance] = await query('SELECT * FROM attendance WHERE user_id = ? AND date = ?', [userId, today]);
        const leaveBalances = await query(
          'SELECT lb.*, lt.name as leave_name, lt.color_code FROM leave_balances lb JOIN leave_types lt ON lb.leave_type_id = lt.id WHERE lb.user_id = ? AND lb.year = ?',
          [userId, new Date().getFullYear()]
        );
        const [latestPayslip] = await query('SELECT * FROM payroll_records WHERE user_id = ? ORDER BY year DESC, month DESC LIMIT 1', [userId]);
        const upcomingHolidays = await query('SELECT * FROM holidays WHERE date >= ? ORDER BY date ASC LIMIT 3', [today]);
        const onboardingTasks = await query('SELECT * FROM onboarding_tasks WHERE user_id = ?', [userId]);

        return sendSuccess(res, 'Employee stats retrieved.', {
          stats: {
            todayAttendance: todayAttendance || null,
            leaveBalances,
            latestPayslip: latestPayslip || null,
            upcomingHolidays,
            onboardingProgress: {
              total: onboardingTasks.length,
              completed: onboardingTasks.filter(t => t.is_completed).length
            }
          }
        });
      }
    } else {
      if (isHrOrAdmin) {
        const totalEmployees = memoryDb.get('users').filter(u => u.is_active).length;
        const presentToday = memoryDb.get('attendance').filter(a => a.date === today && a.status === 'PRESENT').length;
        const pendingLeaves = memoryDb.get('leave_requests').filter(l => l.status === 'PENDING').length;
        const totalMonthlyPayroll = memoryDb.get('salary_structures').reduce((acc, s) => acc + (s.net_salary || 0), 0);

        const deptDistribution = memoryDb.get('departments').map(d => {
          const count = memoryDb.get('users').filter(u => u.department_id === d.id && u.is_active).length;
          return { name: d.name, count };
        });

        const recentActivity = memoryDb.get('audit_logs').slice(-5).reverse();

        return sendSuccess(res, 'Admin stats retrieved.', {
          stats: {
            totalEmployees,
            presentToday,
            pendingLeaves,
            totalMonthlyPayroll,
            deptDistribution,
            recentActivity
          }
        });
      } else {
        const todayAttendance = memoryDb.get('attendance').find(a => a.user_id === userId && a.date === today) || null;
        const leaveBalances = memoryDb.get('leave_balances')
          .filter(lb => lb.user_id === userId && lb.year === new Date().getFullYear())
          .map(lb => {
            const lt = memoryDb.get('leave_types').find(t => t.id === lb.leave_type_id);
            return { ...lb, leave_name: lt ? lt.name : 'Leave', color_code: lt ? lt.color_code : '#3B82F6' };
          });
        const latestPayslip = memoryDb.get('payroll_records').filter(p => p.user_id === userId).slice(-1)[0] || null;
        const upcomingHolidays = memoryDb.get('holidays').filter(h => h.date >= today).slice(0, 3);
        const tasks = memoryDb.get('onboarding_tasks').filter(t => t.user_id === userId);

        return sendSuccess(res, 'Employee stats retrieved.', {
          stats: {
            todayAttendance,
            leaveBalances,
            latestPayslip,
            upcomingHolidays,
            onboardingProgress: {
              total: tasks.length,
              completed: tasks.filter(t => t.is_completed).length
            }
          }
        });
      }
    }
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// 2. Export Report as CSV (Attendance, Leaves, Payroll)
const exportReportCSV = async (req, res) => {
  try {
    const { type = 'attendance', month, year } = req.query;

    let headers = '';
    let rows = [];

    if (type === 'attendance') {
      headers = 'Employee ID,Name,Date,Check In,Check Out,Total Hours,Status,Notes\n';
      let data = [];
      if (isMySQL()) {
        data = await query(`
          SELECT a.*, u.employee_id, u.first_name, u.last_name 
          FROM attendance a JOIN users u ON a.user_id = u.id 
          ORDER BY a.date DESC
        `);
      } else {
        data = memoryDb.get('attendance').map(a => {
          const u = memoryDb.get('users').find(x => x.id === a.user_id) || {};
          return { ...a, employee_id: u.employee_id, first_name: u.first_name, last_name: u.last_name };
        });
      }
      rows = data.map(d => `"${d.employee_id}","${d.first_name} ${d.last_name}","${d.date}","${d.check_in || ''}","${d.check_out || ''}","${d.total_hours}","${d.status}","${d.notes || ''}"`);
    } else if (type === 'payroll') {
      headers = 'Employee ID,Name,Month,Year,Basic,HRA,Allowances,PF Deduction,Tax Deduction,Net Salary,Status\n';
      let data = [];
      if (isMySQL()) {
        data = await query(`
          SELECT p.*, u.employee_id, u.first_name, u.last_name 
          FROM payroll_records p JOIN users u ON p.user_id = u.id 
          ORDER BY p.year DESC, p.month DESC
        `);
      } else {
        data = memoryDb.get('payroll_records').map(p => {
          const u = memoryDb.get('users').find(x => x.id === p.user_id) || {};
          return { ...p, employee_id: u.employee_id, first_name: u.first_name, last_name: u.last_name };
        });
      }
      rows = data.map(d => `"${d.employee_id}","${d.first_name} ${d.last_name}","${d.month}","${d.year}","${d.basic_salary}","${d.hra}","${d.allowances}","${d.pf_deduction}","${d.tax_deduction}","${d.net_salary}","${d.payment_status}"`);
    } else if (type === 'leaves') {
      headers = 'Employee ID,Name,Leave Type,Start Date,End Date,Days,Reason,Status,Approved At\n';
      let data = [];
      if (isMySQL()) {
        data = await query(`
          SELECT l.*, u.employee_id, u.first_name, u.last_name, lt.name as leave_name
          FROM leave_requests l 
          JOIN users u ON l.user_id = u.id 
          JOIN leave_types lt ON l.leave_type_id = lt.id
          ORDER BY l.created_at DESC
        `);
      } else {
        data = memoryDb.get('leave_requests').map(l => {
          const u = memoryDb.get('users').find(x => x.id === l.user_id) || {};
          const lt = memoryDb.get('leave_types').find(t => t.id === l.leave_type_id) || {};
          return { ...l, employee_id: u.employee_id, first_name: u.first_name, last_name: u.last_name, leave_name: lt.name };
        });
      }
      rows = data.map(d => `"${d.employee_id}","${d.first_name} ${d.last_name}","${d.leave_name}","${d.start_date}","${d.end_date}","${d.total_days}","${(d.reason || '').replace(/"/g, '""')}","${d.status}","${d.approved_at || ''}"`);
    }

    const csvContent = headers + rows.join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="odoo_hrms_${type}_report_${Date.now()}.csv"`);
    return res.status(200).send(csvContent);
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

module.exports = {
  getDashboardStats,
  exportReportCSV
};
