const { query, isMySQL, memoryDb } = require('../config/db');
const { sendSuccess, sendError } = require('../utils/helpers');
const { logAudit } = require('../middleware/audit.middleware');

// Helper to format time HH:MM:SS
const getFormattedTime = (date = new Date()) => {
  return date.toTimeString().split(' ')[0];
};

const getTodayDateStr = () => {
  return new Date().toISOString().split('T')[0];
};

// 1. Get Today's Status
const getTodayStatus = async (req, res) => {
  try {
    const userId = req.user.id;
    const today = getTodayDateStr();

    let record = null;
    if (isMySQL()) {
      const rows = await query('SELECT * FROM attendance WHERE user_id = ? AND date = ?', [userId, today]);
      record = rows[0] || null;
    } else {
      record = memoryDb.get('attendance').find(a => a.user_id === userId && a.date === today) || null;
    }

    return sendSuccess(res, 'Today attendance status retrieved.', { attendance: record });
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// 2. Punch In (Check-in)
const punchIn = async (req, res) => {
  try {
    const userId = req.user.id;
    const today = getTodayDateStr();
    const currentTime = getFormattedTime();
    const notes = req.body.notes || 'Web Portal Check-in';
    const ipAddress = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';

    let record = null;

    if (isMySQL()) {
      const existing = await query('SELECT * FROM attendance WHERE user_id = ? AND date = ?', [userId, today]);
      if (existing && existing.length > 0) {
        if (existing[0].check_in) {
          return sendError(res, 'You have already punched in for today.', 400);
        }
        await query('UPDATE attendance SET check_in = ?, status = "PRESENT", notes = ?, ip_address = ? WHERE id = ?', [currentTime, notes, ipAddress, existing[0].id]);
        record = (await query('SELECT * FROM attendance WHERE id = ?', [existing[0].id]))[0];
      } else {
        const result = await query(
          'INSERT INTO attendance (user_id, date, check_in, status, notes, ip_address) VALUES (?, ?, ?, "PRESENT", ?, ?)',
          [userId, today, currentTime, notes, ipAddress]
        );
        record = (await query('SELECT * FROM attendance WHERE id = ?', [result.insertId]))[0];
      }
    } else {
      const existing = memoryDb.get('attendance').find(a => a.user_id === userId && a.date === today);
      if (existing) {
        if (existing.check_in) {
          return sendError(res, 'You have already punched in for today.', 400);
        }
        record = memoryDb.update('attendance', existing.id, { check_in: currentTime, status: 'PRESENT', notes, ip_address: ipAddress });
      } else {
        record = memoryDb.insert('attendance', {
          user_id: userId,
          date: today,
          check_in: currentTime,
          check_out: null,
          total_hours: 0,
          status: 'PRESENT',
          notes,
          ip_address: ipAddress
        });
      }
    }

    await logAudit(req, 'ATTENDANCE_PUNCH_IN', 'ATTENDANCE', record.id, `Checked in at ${currentTime}`);
    return sendSuccess(res, 'Punched in successfully.', { attendance: record });
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// 3. Punch Out (Check-out)
const punchOut = async (req, res) => {
  try {
    const userId = req.user.id;
    const today = getTodayDateStr();
    const currentTime = getFormattedTime();

    let record = null;

    if (isMySQL()) {
      const existing = await query('SELECT * FROM attendance WHERE user_id = ? AND date = ?', [userId, today]);
      if (!existing || existing.length === 0 || !existing[0].check_in) {
        return sendError(res, 'You must punch in first before punching out.', 400);
      }

      const rec = existing[0];
      // Calculate total hours
      const checkInParts = rec.check_in.split(':');
      const checkOutParts = currentTime.split(':');
      const inMinutes = parseInt(checkInParts[0], 10) * 60 + parseInt(checkInParts[1], 10);
      const outMinutes = parseInt(checkOutParts[0], 10) * 60 + parseInt(checkOutParts[1], 10);
      const totalHours = Math.max(0, ((outMinutes - inMinutes) / 60)).toFixed(2);
      const status = totalHours < 5 ? 'HALF_DAY' : 'PRESENT';

      await query(
        'UPDATE attendance SET check_out = ?, total_hours = ?, status = ? WHERE id = ?',
        [currentTime, totalHours, status, rec.id]
      );
      record = (await query('SELECT * FROM attendance WHERE id = ?', [rec.id]))[0];
    } else {
      const rec = memoryDb.get('attendance').find(a => a.user_id === userId && a.date === today);
      if (!rec || !rec.check_in) {
        return sendError(res, 'You must punch in first before punching out.', 400);
      }

      const checkInParts = rec.check_in.split(':');
      const checkOutParts = currentTime.split(':');
      const inMinutes = parseInt(checkInParts[0], 10) * 60 + parseInt(checkInParts[1], 10);
      const outMinutes = parseInt(checkOutParts[0], 10) * 60 + parseInt(checkOutParts[1], 10);
      const totalHours = parseFloat(Math.max(0, ((outMinutes - inMinutes) / 60)).toFixed(2));
      const status = totalHours < 5 ? 'HALF_DAY' : 'PRESENT';

      record = memoryDb.update('attendance', rec.id, {
        check_out: currentTime,
        total_hours: totalHours,
        status
      });
    }

    await logAudit(req, 'ATTENDANCE_PUNCH_OUT', 'ATTENDANCE', record.id, `Checked out at ${currentTime}. Total hours: ${record.total_hours}`);
    return sendSuccess(res, 'Punched out successfully.', { attendance: record });
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// 4. Get My Attendance History
const getMyAttendance = async (req, res) => {
  try {
    const userId = req.user.id;
    const { month, year } = req.query;

    if (isMySQL()) {
      let sql = 'SELECT * FROM attendance WHERE user_id = ?';
      const params = [userId];

      if (month && year) {
        sql += ' AND MONTH(date) = ? AND YEAR(date) = ?';
        params.push(month, year);
      }

      sql += ' ORDER BY date DESC';
      const attendance = await query(sql, params);
      return sendSuccess(res, 'Attendance history retrieved.', { attendance });
    } else {
      let list = memoryDb.get('attendance').filter(a => a.user_id === userId);
      if (month && year) {
        list = list.filter(a => {
          const d = new Date(a.date);
          return (d.getMonth() + 1) === parseInt(month, 10) && d.getFullYear() === parseInt(year, 10);
        });
      }
      list.sort((a, b) => new Date(b.date) - new Date(a.date));
      return sendSuccess(res, 'Attendance history retrieved.', { attendance: list });
    }
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// 5. Get All Attendance (Admin / HR / Manager)
const getAllAttendance = async (req, res) => {
  try {
    const { date, user_id, department_id, status } = req.query;

    if (isMySQL()) {
      let sql = `
        SELECT a.*, u.employee_id, u.first_name, u.last_name, u.avatar_url,
               d.name as department_name
        FROM attendance a
        JOIN users u ON a.user_id = u.id
        LEFT JOIN departments d ON u.department_id = d.id
        WHERE 1=1
      `;
      const params = [];

      if (date) {
        sql += ' AND a.date = ?';
        params.push(date);
      }
      if (user_id) {
        sql += ' AND a.user_id = ?';
        params.push(user_id);
      }
      if (department_id) {
        sql += ' AND u.department_id = ?';
        params.push(department_id);
      }
      if (status) {
        sql += ' AND a.status = ?';
        params.push(status);
      }

      sql += ' ORDER BY a.date DESC, a.check_in DESC';
      const attendance = await query(sql, params);
      return sendSuccess(res, 'All attendance logs retrieved.', { attendance });
    } else {
      let list = memoryDb.get('attendance').map(a => {
        const u = memoryDb.get('users').find(x => x.id === a.user_id);
        const d = u ? memoryDb.get('departments').find(dept => dept.id === u.department_id) : null;
        return {
          ...a,
          employee_id: u ? u.employee_id : 'N/A',
          first_name: u ? u.first_name : 'Unknown',
          last_name: u ? u.last_name : '',
          avatar_url: u ? u.avatar_url : null,
          department_name: d ? d.name : 'N/A'
        };
      });

      if (date) list = list.filter(a => a.date === date);
      if (user_id) list = list.filter(a => a.user_id === parseInt(user_id, 10));
      if (department_id) {
        list = list.filter(a => {
          const u = memoryDb.get('users').find(x => x.id === a.user_id);
          return u && u.department_id === parseInt(department_id, 10);
        });
      }
      if (status) list = list.filter(a => a.status === status);

      list.sort((a, b) => new Date(b.date) - new Date(a.date));
      return sendSuccess(res, 'All attendance logs retrieved.', { attendance: list });
    }
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// 6. Manual Attendance Mark/Override (Admin / HR)
const markAttendanceManual = async (req, res) => {
  try {
    const { user_id, date, check_in, check_out, status = 'PRESENT', notes } = req.body;

    if (!user_id || !date) {
      return sendError(res, 'User ID and date are required.', 400);
    }

    let totalHours = 0;
    if (check_in && check_out) {
      const inParts = check_in.split(':');
      const outParts = check_out.split(':');
      const inMin = parseInt(inParts[0], 10) * 60 + parseInt(inParts[1], 10);
      const outMin = parseInt(outParts[0], 10) * 60 + parseInt(outParts[1], 10);
      totalHours = parseFloat(Math.max(0, (outMin - inMin) / 60).toFixed(2));
    }

    let record = null;

    if (isMySQL()) {
      const existing = await query('SELECT id FROM attendance WHERE user_id = ? AND date = ?', [user_id, date]);
      if (existing && existing.length > 0) {
        await query(
          'UPDATE attendance SET check_in = ?, check_out = ?, total_hours = ?, status = ?, notes = ? WHERE id = ?',
          [check_in, check_out, totalHours, status, notes || 'Manual Override by HR', existing[0].id]
        );
        record = (await query('SELECT * FROM attendance WHERE id = ?', [existing[0].id]))[0];
      } else {
        const result = await query(
          'INSERT INTO attendance (user_id, date, check_in, check_out, total_hours, status, notes) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [user_id, date, check_in, check_out, totalHours, status, notes || 'Manual Entry by HR']
        );
        record = (await query('SELECT * FROM attendance WHERE id = ?', [result.insertId]))[0];
      }
    } else {
      const existing = memoryDb.get('attendance').find(a => a.user_id === parseInt(user_id, 10) && a.date === date);
      if (existing) {
        record = memoryDb.update('attendance', existing.id, {
          check_in,
          check_out,
          total_hours: totalHours,
          status,
          notes: notes || 'Manual Override by HR'
        });
      } else {
        record = memoryDb.insert('attendance', {
          user_id: parseInt(user_id, 10),
          date,
          check_in,
          check_out,
          total_hours: totalHours,
          status,
          notes: notes || 'Manual Entry by HR'
        });
      }
    }

    await logAudit(req, 'ATTENDANCE_OVERRIDE', 'ATTENDANCE', record.id, `Manual override for user ${user_id} on ${date} (Status: ${status})`);
    return sendSuccess(res, 'Attendance record updated.', { attendance: record });
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

module.exports = {
  getTodayStatus,
  punchIn,
  punchOut,
  getMyAttendance,
  getAllAttendance,
  markAttendanceManual
};
