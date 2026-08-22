const { query, isMySQL, memoryDb } = require('../config/db');
const { sendSuccess, sendError } = require('../utils/helpers');
const { logAudit } = require('../middleware/audit.middleware');
const { generatePayslipPDF } = require('../utils/pdfGenerator');

// 1. Get Salary Structures
const getSalaryStructures = async (req, res) => {
  try {
    if (isMySQL()) {
      const structures = await query(`
        SELECT s.*, u.employee_id, u.first_name, u.last_name, u.email,
               d.name as department_name, des.title as designation_title
        FROM salary_structures s
        JOIN users u ON s.user_id = u.id
        LEFT JOIN departments d ON u.department_id = d.id
        LEFT JOIN designations des ON u.designation_id = des.id
        WHERE u.is_active = 1
        ORDER BY u.id ASC
      `);
      return sendSuccess(res, 'Salary structures retrieved.', { structures });
    } else {
      const list = memoryDb.get('salary_structures').map(s => {
        const u = memoryDb.get('users').find(x => x.id === s.user_id);
        const d = u ? memoryDb.get('departments').find(dept => dept.id === u.department_id) : null;
        const des = u ? memoryDb.get('designations').find(deg => deg.id === u.designation_id) : null;
        return {
          ...s,
          employee_id: u ? u.employee_id : 'N/A',
          first_name: u ? u.first_name : 'Unknown',
          last_name: u ? u.last_name : '',
          email: u ? u.email : '',
          department_name: d ? d.name : 'N/A',
          designation_title: des ? des.title : 'N/A'
        };
      });
      return sendSuccess(res, 'Salary structures retrieved.', { structures: list });
    }
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// 2. Update Salary Structure (Admin / HR)
const updateSalaryStructure = async (req, res) => {
  try {
    const userId = parseInt(req.params.userId, 10);
    const { basic_salary, hra = 0, allowances = 0, pf_deduction = 0, tax_deduction = 0, effective_date = new Date().toISOString().split('T')[0] } = req.body;

    const net_salary = (Number(basic_salary) + Number(hra) + Number(allowances)) - (Number(pf_deduction) + Number(tax_deduction));

    let updatedStructure = null;

    if (isMySQL()) {
      const existing = await query('SELECT id FROM salary_structures WHERE user_id = ?', [userId]);
      if (existing && existing.length > 0) {
        await query(
          `UPDATE salary_structures 
           SET basic_salary = ?, hra = ?, allowances = ?, pf_deduction = ?, tax_deduction = ?, net_salary = ?, effective_date = ? 
           WHERE user_id = ?`,
          [basic_salary, hra, allowances, pf_deduction, tax_deduction, net_salary, effective_date, userId]
        );
        updatedStructure = (await query('SELECT * FROM salary_structures WHERE user_id = ?', [userId]))[0];
      } else {
        const result = await query(
          `INSERT INTO salary_structures (user_id, basic_salary, hra, allowances, pf_deduction, tax_deduction, net_salary, effective_date)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [userId, basic_salary, hra, allowances, pf_deduction, tax_deduction, net_salary, effective_date]
        );
        updatedStructure = (await query('SELECT * FROM salary_structures WHERE id = ?', [result.insertId]))[0];
      }
    } else {
      const existing = memoryDb.get('salary_structures').find(s => s.user_id === userId);
      if (existing) {
        updatedStructure = memoryDb.update('salary_structures', existing.id, {
          basic_salary: Number(basic_salary),
          hra: Number(hra),
          allowances: Number(allowances),
          pf_deduction: Number(pf_deduction),
          tax_deduction: Number(tax_deduction),
          net_salary,
          effective_date
        });
      } else {
        updatedStructure = memoryDb.insert('salary_structures', {
          user_id: userId,
          basic_salary: Number(basic_salary),
          hra: Number(hra),
          allowances: Number(allowances),
          pf_deduction: Number(pf_deduction),
          tax_deduction: Number(tax_deduction),
          net_salary,
          effective_date
        });
      }
    }

    await logAudit(req, 'SALARY_STRUCTURE_UPDATED', 'SALARY', userId, `Updated salary for user ID ${userId} to Net ₹${net_salary}`);
    return sendSuccess(res, 'Salary structure updated successfully.', { structure: updatedStructure });
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// 3. Run Monthly Payroll (Admin / HR)
const runMonthlyPayroll = async (req, res) => {
  try {
    const { month = new Date().getMonth() + 1, year = new Date().getFullYear() } = req.body;

    let activeUsers = [];
    let count = 0;

    if (isMySQL()) {
      activeUsers = await query(`
        SELECT u.*, s.basic_salary, s.hra, s.allowances, s.pf_deduction, s.tax_deduction, s.net_salary,
               d.name as department_name, des.title as designation_title
        FROM users u
        JOIN salary_structures s ON u.id = s.user_id
        LEFT JOIN departments d ON u.department_id = d.id
        LEFT JOIN designations des ON u.designation_id = des.id
        WHERE u.is_active = 1
      `);

      for (const u of activeUsers) {
        const existing = await query(
          'SELECT id FROM payroll_records WHERE user_id = ? AND month = ? AND year = ?',
          [u.id, month, year]
        );

        if (!existing || existing.length === 0) {
          // Generate PDF
          const payrollData = {
            month,
            year,
            basic_salary: u.basic_salary,
            hra: u.hra,
            allowances: u.allowances,
            pf_deduction: u.pf_deduction,
            tax_deduction: u.tax_deduction,
            other_deductions: 0,
            net_salary: u.net_salary,
            payment_status: 'PAID'
          };

          const pdfMeta = await generatePayslipPDF(payrollData, u);

          await query(
            `INSERT INTO payroll_records (user_id, month, year, basic_salary, hra, allowances, pf_deduction, tax_deduction, other_deductions, net_salary, payment_status, payment_date, payslip_file_url, generated_by)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, 'PAID', CURDATE(), ?, ?)`,
            [u.id, month, year, u.basic_salary, u.hra, u.allowances, u.pf_deduction, u.tax_deduction, u.net_salary, pdfMeta.relativeUrl, req.user.id]
          );

          // Notification to employee
          await query(
            'INSERT INTO notifications (user_id, title, message, type, link) VALUES (?, ?, ?, "PAYROLL", "/payroll")',
            [u.id, `Payslip Generated (${month}/${year})`, `Your salary payslip for ${month}/${year} has been processed and is ready.`]
          );

          count++;
        }
      }
    } else {
      activeUsers = memoryDb.get('users').filter(u => u.is_active).map(u => {
        const sal = memoryDb.get('salary_structures').find(s => s.user_id === u.id);
        const dept = memoryDb.get('departments').find(d => d.id === u.department_id);
        const des = memoryDb.get('designations').find(d => d.id === u.designation_id);
        return {
          ...u,
          basic_salary: sal ? sal.basic_salary : 50000,
          hra: sal ? sal.hra : 15000,
          allowances: sal ? sal.allowances : 10000,
          pf_deduction: sal ? sal.pf_deduction : 4000,
          tax_deduction: sal ? sal.tax_deduction : 5000,
          net_salary: sal ? sal.net_salary : 66000,
          department_name: dept ? dept.name : 'Engineering',
          designation_title: des ? des.title : 'Engineer'
        };
      });

      for (const u of activeUsers) {
        const existing = memoryDb.get('payroll_records').find(p => p.user_id === u.id && p.month === parseInt(month, 10) && p.year === parseInt(year, 10));
        if (!existing) {
          const payrollData = {
            month: parseInt(month, 10),
            year: parseInt(year, 10),
            basic_salary: u.basic_salary,
            hra: u.hra,
            allowances: u.allowances,
            pf_deduction: u.pf_deduction,
            tax_deduction: u.tax_deduction,
            other_deductions: 0,
            net_salary: u.net_salary,
            payment_status: 'PAID'
          };

          const pdfMeta = await generatePayslipPDF(payrollData, u);

          memoryDb.insert('payroll_records', {
            user_id: u.id,
            month: parseInt(month, 10),
            year: parseInt(year, 10),
            basic_salary: u.basic_salary,
            hra: u.hra,
            allowances: u.allowances,
            pf_deduction: u.pf_deduction,
            tax_deduction: u.tax_deduction,
            other_deductions: 0,
            net_salary: u.net_salary,
            working_days: 22,
            days_present: 22,
            payment_status: 'PAID',
            payment_date: new Date().toISOString().split('T')[0],
            payslip_file_url: pdfMeta.relativeUrl,
            generated_by: req.user.id
          });

          memoryDb.insert('notifications', {
            user_id: u.id,
            title: `Payslip Generated (${month}/${year})`,
            message: `Your salary payslip for ${month}/${year} has been processed and is ready.`,
            type: 'PAYROLL',
            is_read: false,
            link: '/payroll'
          });

          count++;
        }
      }
    }

    await logAudit(req, 'PAYROLL_EXECUTED', 'PAYROLL', null, `Batch payroll processed for ${month}/${year}. Records generated: ${count}`);
    return sendSuccess(res, `Payroll cycle processed for ${month}/${year}. ${count} new payslips generated.`, { generatedCount: count });
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// 4. Get Payslips (Self or All for HR)
const getPayslips = async (req, res) => {
  try {
    const isHrOrAdmin = ['ADMIN', 'HR'].includes(req.user.role);
    const userId = req.user.id;
    const { month, year, user_id } = req.query;

    if (isMySQL()) {
      let sql = `
        SELECT p.*, u.employee_id, u.first_name, u.last_name, u.email,
               d.name as department_name, des.title as designation_title
        FROM payroll_records p
        JOIN users u ON p.user_id = u.id
        LEFT JOIN departments d ON u.department_id = d.id
        LEFT JOIN designations des ON u.designation_id = des.id
        WHERE 1=1
      `;
      const params = [];

      if (!isHrOrAdmin) {
        sql += ' AND p.user_id = ?';
        params.push(userId);
      } else if (user_id) {
        sql += ' AND p.user_id = ?';
        params.push(user_id);
      }

      if (month) {
        sql += ' AND p.month = ?';
        params.push(month);
      }

      if (year) {
        sql += ' AND p.year = ?';
        params.push(year);
      }

      sql += ' ORDER BY p.year DESC, p.month DESC, u.id ASC';

      const payslips = await query(sql, params);
      return sendSuccess(res, 'Payslips retrieved.', { payslips });
    } else {
      let list = memoryDb.get('payroll_records').map(p => {
        const u = memoryDb.get('users').find(x => x.id === p.user_id);
        const d = u ? memoryDb.get('departments').find(dept => dept.id === u.department_id) : null;
        const des = u ? memoryDb.get('designations').find(deg => deg.id === u.designation_id) : null;
        return {
          ...p,
          employee_id: u ? u.employee_id : 'N/A',
          first_name: u ? u.first_name : 'Unknown',
          last_name: u ? u.last_name : '',
          email: u ? u.email : '',
          department_name: d ? d.name : 'N/A',
          designation_title: des ? des.title : 'N/A'
        };
      });

      if (!isHrOrAdmin) {
        list = list.filter(p => p.user_id === userId);
      } else if (user_id) {
        list = list.filter(p => p.user_id === parseInt(user_id, 10));
      }

      if (month) list = list.filter(p => p.month === parseInt(month, 10));
      if (year) list = list.filter(p => p.year === parseInt(year, 10));

      list.sort((a, b) => (b.year - a.year) || (b.month - a.month));
      return sendSuccess(res, 'Payslips retrieved.', { payslips: list });
    }
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

module.exports = {
  getSalaryStructures,
  updateSalaryStructure,
  runMonthlyPayroll,
  getPayslips
};
