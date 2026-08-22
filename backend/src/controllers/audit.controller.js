const { query, isMySQL, memoryDb } = require('../config/db');
const { sendSuccess, sendError } = require('../utils/helpers');

// 1. Get Audit Logs (Admin / HR)
const getAuditLogs = async (req, res) => {
  try {
    const { action, entity_type, search } = req.query;

    if (isMySQL()) {
      let sql = 'SELECT * FROM audit_logs WHERE 1=1';
      const params = [];

      if (action) {
        sql += ' AND action = ?';
        params.push(action);
      }
      if (entity_type) {
        sql += ' AND entity_type = ?';
        params.push(entity_type);
      }
      if (search) {
        sql += ' AND (user_name LIKE ? OR details LIKE ?)';
        params.push(`%${search}%`, `%${search}%`);
      }

      sql += ' ORDER BY created_at DESC LIMIT 100';

      const logs = await query(sql, params);
      return sendSuccess(res, 'Audit logs retrieved.', { logs });
    } else {
      let list = [...memoryDb.get('audit_logs')];

      if (action) list = list.filter(l => l.action === action);
      if (entity_type) list = list.filter(l => l.entity_type === entity_type);
      if (search) {
        const s = search.toLowerCase();
        list = list.filter(l =>
          (l.user_name && l.user_name.toLowerCase().includes(s)) ||
          (l.details && l.details.toLowerCase().includes(s))
        );
      }

      list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      return sendSuccess(res, 'Audit logs retrieved.', { logs: list.slice(0, 100) });
    }
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

module.exports = {
  getAuditLogs
};
