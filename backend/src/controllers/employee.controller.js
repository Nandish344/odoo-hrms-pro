const bcrypt = require('bcryptjs');
const { query, isMySQL, memoryDb } = require('../config/db');
const { sendSuccess, sendError } = require('../utils/helpers');
const { logAudit } = require('../middleware/audit.middleware');

// 1. Get All Employees (with filters & search)
const getEmployees = async (req, res) => {
  try {
    const { search, department_id, role, status } = req.query;

    if (isMySQL()) {
      let sql = `
        SELECT u.id, u.employee_id, u.first_name, u.last_name, u.email, u.role, 
               u.department_id, u.designation_id, u.reporting_manager_id, u.phone,
               u.joining_date, u.employment_status, u.avatar_url, u.is_active,
               d.name as department_name, des.title as designation_title,
               CONCAT(m.first_name, ' ', m.last_name) as manager_name,
               s.net_salary
        FROM users u
        LEFT JOIN departments d ON u.department_id = d.id
        LEFT JOIN designations des ON u.designation_id = des.id
        LEFT JOIN users m ON u.reporting_manager_id = m.id
        LEFT JOIN salary_structures s ON u.id = s.user_id
        WHERE 1=1
      `;
      const params = [];

      if (search) {
        sql += ` AND (u.first_name LIKE ? OR u.last_name LIKE ? OR u.email LIKE ? OR u.employee_id LIKE ?)`;
        const s = `%${search}%`;
        params.push(s, s, s, s);
      }

      if (department_id) {
        sql += ` AND u.department_id = ?`;
        params.push(department_id);
      }

      if (role) {
        sql += ` AND u.role = ?`;
        params.push(role);
      }

      if (status) {
        sql += ` AND u.employment_status = ?`;
        params.push(status);
      }

      sql += ` ORDER BY u.id ASC`;

      const employees = await query(sql, params);
      return sendSuccess(res, 'Employees retrieved successfully.', { employees });
    } else {
      let list = memoryDb.get('users').map(u => {
        const dept = memoryDb.get('departments').find(d => d.id === u.department_id);
        const des = memoryDb.get('designations').find(d => d.id === u.designation_id);
        const mgr = memoryDb.get('users').find(m => m.id === u.reporting_manager_id);
        const sal = memoryDb.get('salary_structures').find(s => s.user_id === u.id);
        const { password_hash, verification_token, ...safeUser } = u;
        return {
          ...safeUser,
          department_name: dept ? dept.name : null,
          designation_title: des ? des.title : null,
          manager_name: mgr ? `${mgr.first_name} ${mgr.last_name}` : null,
          net_salary: sal ? sal.net_salary : 0
        };
      });

      if (search) {
        const s = search.toLowerCase();
        list = list.filter(u =>
          u.first_name.toLowerCase().includes(s) ||
          u.last_name.toLowerCase().includes(s) ||
          u.email.toLowerCase().includes(s) ||
          u.employee_id.toLowerCase().includes(s)
        );
      }

      if (department_id) {
        list = list.filter(u => u.department_id === parseInt(department_id, 10));
      }

      if (role) {
        list = list.filter(u => u.role === role);
      }

      if (status) {
        list = list.filter(u => u.employment_status === status);
      }

      return sendSuccess(res, 'Employees retrieved successfully.', { employees: list });
    }
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// 2. Get Employee Details by ID (with full profile, salary, leaves)
const getEmployeeById = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);

    // Permission check: regular employees can only view own or team if manager
    const isOwner = req.user.id === id;
    const isHrOrAdmin = ['ADMIN', 'HR'].includes(req.user.role);
    const isManager = req.user.role === 'MANAGER';

    if (!isOwner && !isHrOrAdmin && !isManager) {
      return sendError(res, 'You do not have permission to view this profile.', 403);
    }

    let employee = null;
    let salary = null;
    let leaveBalances = [];
    let recentAttendance = [];
    let documents = [];

    if (isMySQL()) {
      const userRows = await query(
        `SELECT u.*, d.name as department_name, des.title as designation_title,
                CONCAT(m.first_name, ' ', m.last_name) as manager_name
         FROM users u
         LEFT JOIN departments d ON u.department_id = d.id
         LEFT JOIN designations des ON u.designation_id = des.id
         LEFT JOIN users m ON u.reporting_manager_id = m.id
         WHERE u.id = ?`,
        [id]
      );

      if (!userRows || userRows.length === 0) {
        return sendError(res, 'Employee not found.', 404);
      }

      employee = userRows[0];
      delete employee.password_hash;
      delete employee.verification_token;

      // Salary Structure
      if (isOwner || isHrOrAdmin) {
        const salRows = await query('SELECT * FROM salary_structures WHERE user_id = ?', [id]);
        salary = salRows[0] || null;
      }

      // Leave Balances
      leaveBalances = await query(
        `SELECT lb.*, lt.name as leave_name, lt.code as leave_code, lt.color_code
         FROM leave_balances lb
         JOIN leave_types lt ON lb.leave_type_id = lt.id
         WHERE lb.user_id = ?`,
        [id]
      );

      // Recent Attendance
      recentAttendance = await query(
        'SELECT * FROM attendance WHERE user_id = ? ORDER BY date DESC LIMIT 10',
        [id]
      );

      // Documents
      documents = await query(
        'SELECT * FROM documents WHERE user_id = ? ORDER BY uploaded_at DESC',
        [id]
      );
    } else {
      const found = memoryDb.get('users').find(u => u.id === id);
      if (!found) return sendError(res, 'Employee not found.', 404);

      const dept = memoryDb.get('departments').find(d => d.id === found.department_id);
      const des = memoryDb.get('designations').find(d => d.id === found.designation_id);
      const mgr = memoryDb.get('users').find(m => m.id === found.reporting_manager_id);
      const { password_hash, verification_token, ...safeUser } = found;

      employee = {
        ...safeUser,
        department_name: dept ? dept.name : null,
        designation_title: des ? des.title : null,
        manager_name: mgr ? `${mgr.first_name} ${mgr.last_name}` : null
      };

      if (isOwner || isHrOrAdmin) {
        salary = memoryDb.get('salary_structures').find(s => s.user_id === id) || null;
      }

      leaveBalances = memoryDb.get('leave_balances')
        .filter(lb => lb.user_id === id)
        .map(lb => {
          const lt = memoryDb.get('leave_types').find(t => t.id === lb.leave_type_id);
          return {
            ...lb,
            leave_name: lt ? lt.name : 'Leave',
            leave_code: lt ? lt.code : 'LV',
            color_code: lt ? lt.color_code : '#3B82F6'
          };
        });

      recentAttendance = memoryDb.get('attendance')
        .filter(a => a.user_id === id)
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 10);

      documents = memoryDb.get('documents').filter(d => d.user_id === id);
    }

    return sendSuccess(res, 'Employee details retrieved.', {
      employee,
      salary,
      leaveBalances,
      recentAttendance,
      documents
    });
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// 3. Create Employee (Admin / HR)
const createEmployee = async (req, res) => {
  try {
    const {
      employee_id,
      first_name,
      last_name,
      email,
      password = 'Password123!',
      role = 'EMPLOYEE',
      department_id = null,
      designation_id = null,
      reporting_manager_id = null,
      phone = null,
      joining_date = new Date().toISOString().split('T')[0],
      employment_status = 'FULL_TIME',
      address = null,
      emergency_contact = null,
      basic_salary = 50000,
      hra = 15000,
      allowances = 10000,
      pf_deduction = 4000,
      tax_deduction = 5000
    } = req.body;

    if (!employee_id || !first_name || !last_name || !email) {
      return sendError(res, 'Employee ID, first name, last name, and email are required.', 400);
    }

    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password, salt);
    const net_salary = (Number(basic_salary) + Number(hra) + Number(allowances)) - (Number(pf_deduction) + Number(tax_deduction));

    let createdUser = null;

    if (isMySQL()) {
      const result = await query(
        `INSERT INTO users (employee_id, first_name, last_name, email, password_hash, role, department_id, designation_id, reporting_manager_id, phone, joining_date, employment_status, address, emergency_contact, email_verified, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1)`,
        [employee_id, first_name, last_name, email.toLowerCase(), password_hash, role.toUpperCase(), department_id, designation_id, reporting_manager_id, phone, joining_date, employment_status, address, emergency_contact]
      );
      const newId = result.insertId;

      // Salary
      await query(
        `INSERT INTO salary_structures (user_id, basic_salary, hra, allowances, pf_deduction, tax_deduction, net_salary, effective_date)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [newId, basic_salary, hra, allowances, pf_deduction, tax_deduction, net_salary, joining_date]
      );

      // Default Leave Balances
      const leaveTypes = await query('SELECT id, max_days_per_year FROM leave_types');
      const curYear = new Date().getFullYear();
      for (const lt of leaveTypes) {
        await query(
          'INSERT INTO leave_balances (user_id, leave_type_id, year, accrued_days, used_days, remaining_days) VALUES (?, ?, ?, ?, 0, ?)',
          [newId, lt.id, curYear, lt.max_days_per_year, lt.max_days_per_year]
        );
      }

      // Default Onboarding tasks
      const defaultTasks = [
        { title: 'Submit signed Offer Letter & KYC Documents', category: 'DOCUMENTATION' },
        { title: 'Configure Corporate Email & Software Accounts', category: 'IT_SETUP' },
        { title: 'Attend HR Orientation & Culture Session', category: 'HR_ORIENTATION' },
        { title: 'Setup Development / Team Environment', category: 'IT_SETUP' },
        { title: 'First 30-Day Goal Alignment with Manager', category: 'MANAGER_MEET' }
      ];
      for (const t of defaultTasks) {
        await query(
          'INSERT INTO onboarding_tasks (user_id, title, category, assigned_by) VALUES (?, ?, ?, ?)',
          [newId, t.title, t.category, req.user.id]
        );
      }

      const users = await query('SELECT * FROM users WHERE id = ?', [newId]);
      createdUser = users[0];
    } else {
      createdUser = memoryDb.insert('users', {
        employee_id,
        first_name,
        last_name,
        email: email.toLowerCase(),
        password_hash,
        role: role.toUpperCase(),
        department_id: department_id ? parseInt(department_id, 10) : null,
        designation_id: designation_id ? parseInt(designation_id, 10) : null,
        reporting_manager_id: reporting_manager_id ? parseInt(reporting_manager_id, 10) : null,
        phone,
        joining_date,
        employment_status,
        address,
        emergency_contact,
        email_verified: true,
        is_active: true,
        avatar_url: `https://api.dicebear.com/7.x/avataaars/svg?seed=${first_name}`
      });

      // Salary
      memoryDb.insert('salary_structures', {
        user_id: createdUser.id,
        basic_salary: Number(basic_salary),
        hra: Number(hra),
        allowances: Number(allowances),
        pf_deduction: Number(pf_deduction),
        tax_deduction: Number(tax_deduction),
        net_salary,
        effective_date: joining_date
      });

      // Balances
      const leaveTypes = memoryDb.get('leave_types');
      const curYear = new Date().getFullYear();
      leaveTypes.forEach(lt => {
        memoryDb.insert('leave_balances', {
          user_id: createdUser.id,
          leave_type_id: lt.id,
          year: curYear,
          accrued_days: lt.max_days_per_year,
          used_days: 0,
          remaining_days: lt.max_days_per_year
        });
      });

      // Onboarding tasks
      const defaultTasks = [
        { title: 'Submit signed Offer Letter & KYC Documents', category: 'DOCUMENTATION' },
        { title: 'Configure Corporate Email & Software Accounts', category: 'IT_SETUP' },
        { title: 'Attend HR Orientation & Culture Session', category: 'HR_ORIENTATION' },
        { title: 'Setup Development / Team Environment', category: 'IT_SETUP' },
        { title: 'First 30-Day Goal Alignment with Manager', category: 'MANAGER_MEET' }
      ];
      defaultTasks.forEach(t => {
        memoryDb.insert('onboarding_tasks', {
          user_id: createdUser.id,
          title: t.title,
          category: t.category,
          is_completed: false,
          assigned_by: req.user.id
        });
      });
    }

    await logAudit(req, 'EMPLOYEE_CREATED', 'USER', createdUser.id, `Created employee ${createdUser.first_name} ${createdUser.last_name} (${createdUser.employee_id})`);

    return sendSuccess(res, 'Employee created successfully.', { employee: createdUser }, 201);
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// 4. Update Employee
const updateEmployee = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const isOwner = req.user.id === id;
    const isHrOrAdmin = ['ADMIN', 'HR'].includes(req.user.role);

    if (!isOwner && !isHrOrAdmin) {
      return sendError(res, 'Permission denied to edit this profile.', 403);
    }

    const {
      first_name,
      last_name,
      phone,
      address,
      emergency_contact,
      avatar_url,
      // Admin/HR only fields:
      role,
      department_id,
      designation_id,
      reporting_manager_id,
      employment_status,
      is_active,
      joining_date
    } = req.body;

    if (isMySQL()) {
      let sql = 'UPDATE users SET ';
      const updates = [];
      const params = [];

      // Allowed for all (self or admin)
      if (first_name) { updates.push('first_name = ?'); params.push(first_name); }
      if (last_name) { updates.push('last_name = ?'); params.push(last_name); }
      if (phone !== undefined) { updates.push('phone = ?'); params.push(phone); }
      if (address !== undefined) { updates.push('address = ?'); params.push(address); }
      if (emergency_contact !== undefined) { updates.push('emergency_contact = ?'); params.push(emergency_contact); }
      if (avatar_url !== undefined) { updates.push('avatar_url = ?'); params.push(avatar_url); }

      // Admin/HR only
      if (isHrOrAdmin) {
        if (role) { updates.push('role = ?'); params.push(role.toUpperCase()); }
        if (department_id !== undefined) { updates.push('department_id = ?'); params.push(department_id); }
        if (designation_id !== undefined) { updates.push('designation_id = ?'); params.push(designation_id); }
        if (reporting_manager_id !== undefined) { updates.push('reporting_manager_id = ?'); params.push(reporting_manager_id); }
        if (employment_status) { updates.push('employment_status = ?'); params.push(employment_status); }
        if (is_active !== undefined) { updates.push('is_active = ?'); params.push(is_active ? 1 : 0); }
        if (joining_date) { updates.push('joining_date = ?'); params.push(joining_date); }
      }

      if (updates.length === 0) {
        return sendError(res, 'No update parameters provided.', 400);
      }

      sql += updates.join(', ') + ' WHERE id = ?';
      params.push(id);

      await query(sql, params);
      const updatedUser = (await query('SELECT * FROM users WHERE id = ?', [id]))[0];
      delete updatedUser.password_hash;

      await logAudit(req, 'EMPLOYEE_UPDATED', 'USER', id, `Updated profile fields for user ID ${id}`);
      return sendSuccess(res, 'Employee updated successfully.', { employee: updatedUser });
    } else {
      const updates = {};
      if (first_name) updates.first_name = first_name;
      if (last_name) updates.last_name = last_name;
      if (phone !== undefined) updates.phone = phone;
      if (address !== undefined) updates.address = address;
      if (emergency_contact !== undefined) updates.emergency_contact = emergency_contact;
      if (avatar_url !== undefined) updates.avatar_url = avatar_url;

      if (isHrOrAdmin) {
        if (role) updates.role = role.toUpperCase();
        if (department_id !== undefined) updates.department_id = department_id ? parseInt(department_id, 10) : null;
        if (designation_id !== undefined) updates.designation_id = designation_id ? parseInt(designation_id, 10) : null;
        if (reporting_manager_id !== undefined) updates.reporting_manager_id = reporting_manager_id ? parseInt(reporting_manager_id, 10) : null;
        if (employment_status) updates.employment_status = employment_status;
        if (is_active !== undefined) updates.is_active = Boolean(is_active);
        if (joining_date) updates.joining_date = joining_date;
      }

      const updated = memoryDb.update('users', id, updates);
      if (!updated) return sendError(res, 'Employee not found.', 404);

      await logAudit(req, 'EMPLOYEE_UPDATED', 'USER', id, `Updated profile fields for user ID ${id}`);
      return sendSuccess(res, 'Employee updated successfully.', { employee: updated });
    }
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// 5. Delete / Deactivate Employee
const deleteEmployee = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);

    if (isMySQL()) {
      await query('UPDATE users SET is_active = 0, employment_status = "TERMINATED" WHERE id = ?', [id]);
    } else {
      memoryDb.update('users', id, { is_active: false, employment_status: 'TERMINATED' });
    }

    await logAudit(req, 'EMPLOYEE_DEACTIVATED', 'USER', id, `Deactivated employee ID ${id}`);
    return sendSuccess(res, 'Employee deactivated successfully.');
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

module.exports = {
  getEmployees,
  getEmployeeById,
  createEmployee,
  updateEmployee,
  deleteEmployee
};
