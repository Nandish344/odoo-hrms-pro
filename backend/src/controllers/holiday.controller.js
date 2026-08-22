const { query, isMySQL, memoryDb } = require('../config/db');
const { sendSuccess, sendError } = require('../utils/helpers');
const { logAudit } = require('../middleware/audit.middleware');

// 1. Get Holidays
const getHolidays = async (req, res) => {
  try {
    const year = parseInt(req.query.year || new Date().getFullYear(), 10);

    if (isMySQL()) {
      const holidays = await query('SELECT * FROM holidays ORDER BY date ASC');
      return sendSuccess(res, 'Holidays retrieved.', { holidays });
    } else {
      const holidays = [...memoryDb.get('holidays')].sort((a, b) => new Date(a.date) - new Date(b.date));
      return sendSuccess(res, 'Holidays retrieved.', { holidays });
    }
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// 2. Create Holiday (Admin / HR)
const createHoliday = async (req, res) => {
  try {
    const { name, date, description, type = 'COMPANY', is_recurring = false } = req.body;
    if (!name || !date) {
      return sendError(res, 'Holiday name and date are required.', 400);
    }

    let holiday = null;
    if (isMySQL()) {
      const result = await query(
        'INSERT INTO holidays (name, date, description, type, is_recurring) VALUES (?, ?, ?, ?, ?)',
        [name, date, description || null, type, is_recurring ? 1 : 0]
      );
      holiday = (await query('SELECT * FROM holidays WHERE id = ?', [result.insertId]))[0];
    } else {
      holiday = memoryDb.insert('holidays', {
        name,
        date,
        description: description || null,
        type,
        is_recurring: Boolean(is_recurring)
      });
    }

    await logAudit(req, 'HOLIDAY_CREATED', 'HOLIDAY', holiday.id, `Created holiday ${name} on ${date}`);
    return sendSuccess(res, 'Holiday created successfully.', { holiday }, 201);
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// 3. Delete Holiday
const deleteHoliday = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isMySQL()) {
      await query('DELETE FROM holidays WHERE id = ?', [id]);
    } else {
      memoryDb.delete('holidays', id);
    }

    await logAudit(req, 'HOLIDAY_DELETED', 'HOLIDAY', id, `Deleted holiday ID ${id}`);
    return sendSuccess(res, 'Holiday deleted successfully.');
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

module.exports = {
  getHolidays,
  createHoliday,
  deleteHoliday
};
