const { query, isMySQL, memoryDb } = require('../config/db');
const { sendSuccess, sendError } = require('../utils/helpers');
const { logAudit } = require('../middleware/audit.middleware');

// 1. Get Onboarding Tasks
const getOnboardingTasks = async (req, res) => {
  try {
    const isHrOrAdmin = ['ADMIN', 'HR'].includes(req.user.role);
    const userId = req.query.user_id ? parseInt(req.query.user_id, 10) : req.user.id;

    if (!isHrOrAdmin && userId !== req.user.id) {
      return sendError(res, 'Permission denied.', 403);
    }

    if (isMySQL()) {
      const tasks = await query(
        `SELECT t.*, u.first_name, u.last_name, u.employee_id
         FROM onboarding_tasks t
         JOIN users u ON t.user_id = u.id
         WHERE t.user_id = ?
         ORDER BY t.is_completed ASC, t.id ASC`,
        [userId]
      );
      return sendSuccess(res, 'Onboarding tasks retrieved.', { tasks });
    } else {
      const list = memoryDb.get('onboarding_tasks')
        .filter(t => t.user_id === userId)
        .map(t => {
          const u = memoryDb.get('users').find(x => x.id === t.user_id);
          return {
            ...t,
            first_name: u ? u.first_name : '',
            last_name: u ? u.last_name : '',
            employee_id: u ? u.employee_id : ''
          };
        });
      return sendSuccess(res, 'Onboarding tasks retrieved.', { tasks: list });
    }
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// 2. Toggle Task Status
const toggleTask = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { is_completed } = req.body;

    let task = null;
    const completedAt = is_completed ? new Date().toISOString().slice(0, 19).replace('T', ' ') : null;

    if (isMySQL()) {
      await query(
        'UPDATE onboarding_tasks SET is_completed = ?, completed_at = ? WHERE id = ?',
        [is_completed ? 1 : 0, completedAt, id]
      );
      task = (await query('SELECT * FROM onboarding_tasks WHERE id = ?', [id]))[0];
    } else {
      task = memoryDb.update('onboarding_tasks', id, {
        is_completed: Boolean(is_completed),
        completed_at: is_completed ? new Date().toISOString() : null
      });
    }

    await logAudit(req, 'ONBOARDING_TASK_UPDATED', 'TASK', id, `Marked task ID ${id} as ${is_completed ? 'completed' : 'incomplete'}`);
    return sendSuccess(res, 'Task updated.', { task });
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// 3. Create Task (Admin / HR / Manager)
const createTask = async (req, res) => {
  try {
    const { user_id, title, category = 'DOCUMENTATION', due_date } = req.body;
    if (!user_id || !title) {
      return sendError(res, 'User ID and task title are required.', 400);
    }

    let task = null;
    if (isMySQL()) {
      const result = await query(
        'INSERT INTO onboarding_tasks (user_id, title, category, due_date, assigned_by) VALUES (?, ?, ?, ?, ?)',
        [user_id, title, category, due_date || null, req.user.id]
      );
      task = (await query('SELECT * FROM onboarding_tasks WHERE id = ?', [result.insertId]))[0];
    } else {
      task = memoryDb.insert('onboarding_tasks', {
        user_id: parseInt(user_id, 10),
        title,
        category,
        is_completed: false,
        due_date: due_date || null,
        assigned_by: req.user.id
      });
    }

    await logAudit(req, 'ONBOARDING_TASK_CREATED', 'TASK', task.id, `Created onboarding task: ${title}`);
    return sendSuccess(res, 'Task created successfully.', { task }, 201);
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// 4. Get Exit Clearances
const getExitClearances = async (req, res) => {
  try {
    const isHrOrAdmin = ['ADMIN', 'HR'].includes(req.user.role);
    const userId = req.user.id;

    if (isMySQL()) {
      let sql = `
        SELECT ec.*, u.employee_id, u.first_name, u.last_name, u.email,
               d.name as department_name, des.title as designation_title
        FROM exit_clearances ec
        JOIN users u ON ec.user_id = u.id
        LEFT JOIN departments d ON u.department_id = d.id
        LEFT JOIN designations des ON u.designation_id = des.id
      `;
      const params = [];

      if (!isHrOrAdmin) {
        sql += ' WHERE ec.user_id = ?';
        params.push(userId);
      }

      sql += ' ORDER BY ec.created_at DESC';

      const clearances = await query(sql, params);
      return sendSuccess(res, 'Exit clearances retrieved.', { clearances });
    } else {
      let list = memoryDb.get('exit_clearances').map(ec => {
        const u = memoryDb.get('users').find(x => x.id === ec.user_id);
        const d = u ? memoryDb.get('departments').find(dept => dept.id === u.department_id) : null;
        const des = u ? memoryDb.get('designations').find(deg => deg.id === u.designation_id) : null;
        return {
          ...ec,
          employee_id: u ? u.employee_id : 'N/A',
          first_name: u ? u.first_name : 'Unknown',
          last_name: u ? u.last_name : '',
          email: u ? u.email : '',
          department_name: d ? d.name : 'N/A',
          designation_title: des ? des.title : 'N/A'
        };
      });

      if (!isHrOrAdmin) {
        list = list.filter(ec => ec.user_id === userId);
      }

      return sendSuccess(res, 'Exit clearances retrieved.', { clearances: list });
    }
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// 5. Submit Resignation / Exit Request
const submitResignation = async (req, res) => {
  try {
    const userId = req.user.id;
    const { resignation_date = new Date().toISOString().split('T')[0], last_working_date, reason } = req.body;

    if (!last_working_date || !reason) {
      return sendError(res, 'Last working date and reason are required.', 400);
    }

    let clearance = null;

    if (isMySQL()) {
      const existing = await query('SELECT id FROM exit_clearances WHERE user_id = ?', [userId]);
      if (existing && existing.length > 0) {
        return sendError(res, 'An exit clearance request is already registered for your account.', 400);
      }

      const result = await query(
        `INSERT INTO exit_clearances (user_id, resignation_date, last_working_date, reason, status)
         VALUES (?, ?, ?, ?, 'INITIATED')`,
        [userId, resignation_date, last_working_date, reason]
      );
      clearance = (await query('SELECT * FROM exit_clearances WHERE id = ?', [result.insertId]))[0];

      // Notify HR
      const hrUsers = await query('SELECT id FROM users WHERE role IN ("ADMIN", "HR")');
      for (const hr of hrUsers) {
        await query(
          'INSERT INTO notifications (user_id, title, message, type, link) VALUES (?, ?, ?, "ONBOARDING", "/onboarding")',
          [hr.id, 'Resignation Submitted', `${req.user.first_name} ${req.user.last_name} submitted resignation (LWD: ${last_working_date}).`]
        );
      }
    } else {
      const existing = memoryDb.get('exit_clearances').find(e => e.user_id === userId);
      if (existing) {
        return sendError(res, 'An exit clearance request is already registered for your account.', 400);
      }

      clearance = memoryDb.insert('exit_clearances', {
        user_id: userId,
        resignation_date,
        last_working_date,
        reason,
        it_clearance: false,
        hr_clearance: false,
        finance_clearance: false,
        department_clearance: false,
        status: 'INITIATED',
        remarks: null
      });

      const hrUsers = memoryDb.get('users').filter(u => ['ADMIN', 'HR'].includes(u.role));
      hrUsers.forEach(hr => {
        memoryDb.insert('notifications', {
          user_id: hr.id,
          title: 'Resignation Submitted',
          message: `${req.user.first_name} ${req.user.last_name} submitted resignation (LWD: ${last_working_date}).`,
          type: 'ONBOARDING',
          is_read: false,
          link: '/onboarding'
        });
      });
    }

    await logAudit(req, 'RESIGNATION_SUBMITTED', 'EXIT_CLEARANCE', clearance.id, `Submitted resignation. LWD: ${last_working_date}`);
    return sendSuccess(res, 'Resignation submitted successfully.', { clearance }, 201);
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// 6. Update Clearance Step (Admin / HR)
const updateClearanceStep = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { it_clearance, hr_clearance, finance_clearance, department_clearance, status, remarks } = req.body;

    let clearance = null;

    if (isMySQL()) {
      const updates = [];
      const params = [];

      if (it_clearance !== undefined) { updates.push('it_clearance = ?'); params.push(it_clearance ? 1 : 0); }
      if (hr_clearance !== undefined) { updates.push('hr_clearance = ?'); params.push(hr_clearance ? 1 : 0); }
      if (finance_clearance !== undefined) { updates.push('finance_clearance = ?'); params.push(finance_clearance ? 1 : 0); }
      if (department_clearance !== undefined) { updates.push('department_clearance = ?'); params.push(department_clearance ? 1 : 0); }
      if (status) { updates.push('status = ?'); params.push(status); }
      if (remarks !== undefined) { updates.push('remarks = ?'); params.push(remarks); }

      if (updates.length > 0) {
        params.push(id);
        await query(`UPDATE exit_clearances SET ${updates.join(', ')} WHERE id = ?`, params);
      }

      clearance = (await query('SELECT * FROM exit_clearances WHERE id = ?', [id]))[0];

      if (status === 'COMPLETED' && clearance) {
        await query('UPDATE users SET employment_status = "RESIGNED", is_active = 0 WHERE id = ?', [clearance.user_id]);
      }
    } else {
      const updates = {};
      if (it_clearance !== undefined) updates.it_clearance = Boolean(it_clearance);
      if (hr_clearance !== undefined) updates.hr_clearance = Boolean(hr_clearance);
      if (finance_clearance !== undefined) updates.finance_clearance = Boolean(finance_clearance);
      if (department_clearance !== undefined) updates.department_clearance = Boolean(department_clearance);
      if (status) updates.status = status;
      if (remarks !== undefined) updates.remarks = remarks;

      clearance = memoryDb.update('exit_clearances', id, updates);

      if (status === 'COMPLETED' && clearance) {
        memoryDb.update('users', clearance.user_id, { employment_status: 'RESIGNED', is_active: false });
      }
    }

    await logAudit(req, 'CLEARANCE_UPDATED', 'EXIT_CLEARANCE', id, `Updated clearance step for ID ${id}`);
    return sendSuccess(res, 'Clearance status updated.', { clearance });
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

module.exports = {
  getOnboardingTasks,
  toggleTask,
  createTask,
  getExitClearances,
  submitResignation,
  updateClearanceStep
};
