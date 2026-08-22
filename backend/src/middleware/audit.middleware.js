const { query, isMySQL, memoryDb } = require('../config/db');

// Record an audit log entry
async function logAudit(req, action, entityType, entityId = null, details = null) {
  try {
    const userId = req.user ? req.user.id : null;
    const userName = req.user ? `${req.user.first_name} ${req.user.last_name} (${req.user.role})` : 'System / Guest';
    const ipAddress = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';

    if (isMySQL()) {
      await query(
        `INSERT INTO audit_logs (user_id, user_name, action, entity_type, entity_id, details, ip_address)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [userId, userName, action, entityType, entityId, typeof details === 'object' ? JSON.stringify(details) : details, ipAddress]
      );
    } else {
      memoryDb.insert('audit_logs', {
        user_id: userId,
        user_name: userName,
        action,
        entity_type: entityType,
        entity_id: entityId,
        details: typeof details === 'object' ? JSON.stringify(details) : details,
        ip_address: ipAddress
      });
    }
  } catch (err) {
    console.error('[Audit Logger Error]:', err.message);
  }
}

module.exports = {
  logAudit
};
