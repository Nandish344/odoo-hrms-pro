const { query, isMySQL, memoryDb } = require('../config/db');
const { sendSuccess, sendError, calculateWorkingDays } = require('../utils/helpers');
const { logAudit } = require('../middleware/audit.middleware');

// 1. Get All Leave Types
const getLeaveTypes = async (req, res) => {
  try {
    if (isMySQL()) {
      const types = await query('SELECT * FROM leave_types ORDER BY id ASC');
      return sendSuccess(res, 'Leave types retrieved.', { leaveTypes: types });
    } else {
      return sendSuccess(res, 'Leave types retrieved.', { leaveTypes: memoryDb.get('leave_types') });
    }
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// 2. Get My Leave Balances
const getMyBalances = async (req, res) => {
  try {
    const userId = req.user.id;
    const year = parseInt(req.query.year || new Date().getFullYear(), 10);

    if (isMySQL()) {
      const balances = await query(
        `SELECT lb.*, lt.name as leave_name, lt.code as leave_code, lt.color_code, lt.is_paid, lt.max_days_per_year
         FROM leave_balances lb
         JOIN leave_types lt ON lb.leave_type_id = lt.id
         WHERE lb.user_id = ? AND lb.year = ?`,
        [userId, year]
      );
      return sendSuccess(res, 'Leave balances retrieved.', { balances });
    } else {
      const balances = memoryDb.get('leave_balances')
        .filter(lb => lb.user_id === userId && lb.year === year)
        .map(lb => {
          const lt = memoryDb.get('leave_types').find(t => t.id === lb.leave_type_id);
          return {
            ...lb,
            leave_name: lt ? lt.name : 'Leave',
            leave_code: lt ? lt.code : 'LV',
            color_code: lt ? lt.color_code : '#3B82F6',
            is_paid: lt ? lt.is_paid : true,
            max_days_per_year: lt ? lt.max_days_per_year : 12
          };
        });
      return sendSuccess(res, 'Leave balances retrieved.', { balances });
    }
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// 3. Apply for Leave
const applyLeave = async (req, res) => {
  try {
    const userId = req.user.id;
    const { leave_type_id, start_date, end_date, is_half_day = false, reason } = req.body;

    if (!leave_type_id || !start_date || !end_date || !reason) {
      return sendError(res, 'Leave type, start date, end_date, and reason are required.', 400);
    }

    if (new Date(start_date) > new Date(end_date)) {
      return sendError(res, 'Start date cannot be after end date.', 400);
    }

    // Fetch holidays to skip them
    let holidayDates = [];
    if (isMySQL()) {
      const hols = await query('SELECT date FROM holidays');
      holidayDates = hols.map(h => h.date);
    } else {
      holidayDates = memoryDb.get('holidays').map(h => h.date);
    }

    // Calculate effective working days
    let totalDays = is_half_day ? 0.5 : calculateWorkingDays(start_date, end_date, holidayDates);
    if (totalDays <= 0) {
      return sendError(res, 'Selected date range falls entirely on weekends or official company holidays.', 400);
    }

    const currentYear = new Date(start_date).getFullYear();

    // Check Balance
    let balance = null;
    if (isMySQL()) {
      const rows = await query('SELECT * FROM leave_balances WHERE user_id = ? AND leave_type_id = ? AND year = ?', [userId, leave_type_id, currentYear]);
      balance = rows[0];
    } else {
      balance = memoryDb.get('leave_balances').find(lb => lb.user_id === userId && lb.leave_type_id === parseInt(leave_type_id, 10) && lb.year === currentYear);
    }

    if (balance && balance.remaining_days < totalDays) {
      return sendError(res, `Insufficient leave balance. You have ${balance.remaining_days} days remaining, but requested ${totalDays} days.`, 400);
    }

    let createdLeave = null;
    const approverId = req.user.reporting_manager_id || null;

    if (isMySQL()) {
      const result = await query(
        `INSERT INTO leave_requests (user_id, leave_type_id, start_date, end_date, total_days, is_half_day, reason, status, approver_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'PENDING', ?)`,
        [userId, leave_type_id, start_date, end_date, totalDays, is_half_day ? 1 : 0, reason, approverId]
      );
      createdLeave = (await query('SELECT * FROM leave_requests WHERE id = ?', [result.insertId]))[0];

      // Notify Approver / HR
      if (approverId) {
        await query(
          'INSERT INTO notifications (user_id, title, message, type, link) VALUES (?, ?, ?, "LEAVE", "/leaves")',
          [approverId, 'New Leave Request', `${req.user.first_name} ${req.user.last_name} submitted a leave request for ${totalDays} day(s).`]
        );
      }
    } else {
      createdLeave = memoryDb.insert('leave_requests', {
        user_id: userId,
        leave_type_id: parseInt(leave_type_id, 10),
        start_date,
        end_date,
        total_days: totalDays,
        is_half_day: Boolean(is_half_day),
        reason,
        status: 'PENDING',
        approver_id: approverId,
        approver_comments: null,
        approved_at: null
      });

      if (approverId) {
        memoryDb.insert('notifications', {
          user_id: approverId,
          title: 'New Leave Request',
          message: `${req.user.first_name} ${req.user.last_name} submitted a leave request for ${totalDays} day(s).`,
          type: 'LEAVE',
          is_read: false,
          link: '/leaves'
        });
      }
    }

    await logAudit(req, 'LEAVE_APPLIED', 'LEAVE_REQUEST', createdLeave.id, `Applied for ${totalDays} day(s) leave from ${start_date} to ${end_date}`);
    return sendSuccess(res, 'Leave application submitted successfully.', { leave: createdLeave }, 201);
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// 4. Get My Leave Requests
const getMyLeaves = async (req, res) => {
  try {
    const userId = req.user.id;

    if (isMySQL()) {
      const leaves = await query(
        `SELECT lr.*, lt.name as leave_name, lt.code as leave_code, lt.color_code,
                CONCAT(u.first_name, ' ', u.last_name) as approver_name
         FROM leave_requests lr
         JOIN leave_types lt ON lr.leave_type_id = lt.id
         LEFT JOIN users u ON lr.approver_id = u.id
         WHERE lr.user_id = ?
         ORDER BY lr.created_at DESC`,
        [userId]
      );
      return sendSuccess(res, 'My leaves retrieved.', { leaves });
    } else {
      const list = memoryDb.get('leave_requests')
        .filter(lr => lr.user_id === userId)
        .map(lr => {
          const lt = memoryDb.get('leave_types').find(t => t.id === lr.leave_type_id);
          const appr = memoryDb.get('users').find(u => u.id === lr.approver_id);
          return {
            ...lr,
            leave_name: lt ? lt.name : 'Leave',
            leave_code: lt ? lt.code : 'LV',
            color_code: lt ? lt.color_code : '#3B82F6',
            approver_name: appr ? `${appr.first_name} ${appr.last_name}` : null
          };
        })
        .sort((a, b) => new Date(b.created_at || b.start_date) - new Date(a.created_at || a.start_date));

      return sendSuccess(res, 'My leaves retrieved.', { leaves: list });
    }
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// 5. Get Approvals / All Leaves (Admin / HR / Manager)
const getPendingApprovals = async (req, res) => {
  try {
    const { status } = req.query;
    const isHrOrAdmin = ['ADMIN', 'HR'].includes(req.user.role);
    const userId = req.user.id;

    if (isMySQL()) {
      let sql = `
        SELECT lr.*, lt.name as leave_name, lt.code as leave_code, lt.color_code,
               u.employee_id, u.first_name, u.last_name, u.avatar_url,
               d.name as department_name,
               CONCAT(m.first_name, ' ', m.last_name) as approver_name
        FROM leave_requests lr
        JOIN leave_types lt ON lr.leave_type_id = lt.id
        JOIN users u ON lr.user_id = u.id
        LEFT JOIN departments d ON u.department_id = d.id
        LEFT JOIN users m ON lr.approver_id = m.id
        WHERE 1=1
      `;
      const params = [];

      // Filter by approver if manager
      if (!isHrOrAdmin) {
        sql += ` AND (lr.approver_id = ? OR u.reporting_manager_id = ?)`;
        params.push(userId, userId);
      }

      if (status) {
        sql += ` AND lr.status = ?`;
        params.push(status);
      }

      sql += ` ORDER BY lr.created_at DESC`;

      const leaves = await query(sql, params);
      return sendSuccess(res, 'Leave approvals retrieved.', { leaves });
    } else {
      let list = memoryDb.get('leave_requests').map(lr => {
        const lt = memoryDb.get('leave_types').find(t => t.id === lr.leave_type_id);
        const u = memoryDb.get('users').find(x => x.id === lr.user_id);
        const d = u ? memoryDb.get('departments').find(dept => dept.id === u.department_id) : null;
        const appr = memoryDb.get('users').find(m => m.id === lr.approver_id);
        return {
          ...lr,
          leave_name: lt ? lt.name : 'Leave',
          leave_code: lt ? lt.code : 'LV',
          color_code: lt ? lt.color_code : '#3B82F6',
          employee_id: u ? u.employee_id : 'N/A',
          first_name: u ? u.first_name : 'Unknown',
          last_name: u ? u.last_name : '',
          avatar_url: u ? u.avatar_url : null,
          department_name: d ? d.name : 'N/A',
          reporting_manager_id: u ? u.reporting_manager_id : null,
          approver_name: appr ? `${appr.first_name} ${appr.last_name}` : null
        };
      });

      if (!isHrOrAdmin) {
        list = list.filter(lr => lr.approver_id === userId || lr.reporting_manager_id === userId);
      }

      if (status) {
        list = list.filter(lr => lr.status === status);
      }

      list.sort((a, b) => new Date(b.created_at || b.start_date) - new Date(a.created_at || a.start_date));
      return sendSuccess(res, 'Leave approvals retrieved.', { leaves: list });
    }
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// 6. Approve / Reject Leave Request
const updateLeaveStatus = async (req, res) => {
  try {
    const leaveId = parseInt(req.params.id, 10);
    const { status, comments } = req.body;

    if (!['APPROVED', 'REJECTED'].includes(status)) {
      return sendError(res, 'Invalid status. Must be APPROVED or REJECTED.', 400);
    }

    let leave = null;

    if (isMySQL()) {
      const rows = await query('SELECT * FROM leave_requests WHERE id = ?', [leaveId]);
      if (!rows || rows.length === 0) return sendError(res, 'Leave request not found.', 404);
      leave = rows[0];

      if (leave.status !== 'PENDING') {
        return sendError(res, `This leave request is already ${leave.status}.`, 400);
      }

      await query(
        `UPDATE leave_requests 
         SET status = ?, approver_id = ?, approver_comments = ?, approved_at = NOW() 
         WHERE id = ?`,
        [status, req.user.id, comments || null, leaveId]
      );

      // If APPROVED, deduct from leave balance
      if (status === 'APPROVED') {
        const year = new Date(leave.start_date).getFullYear();
        await query(
          `UPDATE leave_balances 
           SET used_days = used_days + ?, remaining_days = remaining_days - ? 
           WHERE user_id = ? AND leave_type_id = ? AND year = ?`,
          [leave.total_days, leave.total_days, leave.user_id, leave.leave_type_id, year]
        );
      }

      // Send in-app notification to employee
      await query(
        `INSERT INTO notifications (user_id, title, message, type, link)
         VALUES (?, ?, ?, 'LEAVE', '/leaves')`,
        [
          leave.user_id,
          `Leave Request ${status}`,
          `Your leave request for ${leave.total_days} day(s) was ${status.toLowerCase()} by ${req.user.first_name} ${req.user.last_name}.${comments ? ' Remarks: ' + comments : ''}`
        ]
      );

      leave = (await query('SELECT * FROM leave_requests WHERE id = ?', [leaveId]))[0];
    } else {
      leave = memoryDb.get('leave_requests').find(l => l.id === leaveId);
      if (!leave) return sendError(res, 'Leave request not found.', 404);

      if (leave.status !== 'PENDING') {
        return sendError(res, `This leave request is already ${leave.status}.`, 400);
      }

      leave = memoryDb.update('leave_requests', leaveId, {
        status,
        approver_id: req.user.id,
        approver_comments: comments || null,
        approved_at: new Date().toISOString()
      });

      if (status === 'APPROVED') {
        const year = new Date(leave.start_date).getFullYear();
        const bal = memoryDb.get('leave_balances').find(lb => lb.user_id === leave.user_id && lb.leave_type_id === leave.leave_type_id && lb.year === year);
        if (bal) {
          memoryDb.update('leave_balances', bal.id, {
            used_days: bal.used_days + leave.total_days,
            remaining_days: Math.max(0, bal.remaining_days - leave.total_days)
          });
        }
      }

      memoryDb.insert('notifications', {
        user_id: leave.user_id,
        title: `Leave Request ${status}`,
        message: `Your leave request for ${leave.total_days} day(s) was ${status.toLowerCase()} by ${req.user.first_name} ${req.user.last_name}.${comments ? ' Remarks: ' + comments : ''}`,
        type: 'LEAVE',
        is_read: false,
        link: '/leaves'
      });
    }

    await logAudit(req, `LEAVE_${status}`, 'LEAVE_REQUEST', leaveId, `${status} leave for user ID ${leave.user_id}`);
    return sendSuccess(res, `Leave request has been ${status.toLowerCase()}.`, { leave });
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

module.exports = {
  getLeaveTypes,
  getMyBalances,
  applyLeave,
  getMyLeaves,
  getPendingApprovals,
  updateLeaveStatus
};
