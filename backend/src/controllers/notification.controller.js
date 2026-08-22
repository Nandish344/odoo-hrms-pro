const { query, isMySQL, memoryDb } = require('../config/db');
const { sendSuccess, sendError } = require('../utils/helpers');

// 1. Get My Notifications
const getNotifications = async (req, res) => {
  try {
    const userId = req.user.id;

    if (isMySQL()) {
      const notifications = await query(
        'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50',
        [userId]
      );
      const unreadCount = notifications.filter(n => !n.is_read).length;
      return sendSuccess(res, 'Notifications retrieved.', { notifications, unreadCount });
    } else {
      const list = memoryDb.get('notifications')
        .filter(n => n.user_id === userId)
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      const unreadCount = list.filter(n => !n.is_read).length;
      return sendSuccess(res, 'Notifications retrieved.', { notifications: list, unreadCount });
    }
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// 2. Mark Notification as Read
const markAsRead = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const userId = req.user.id;

    if (isMySQL()) {
      await query('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?', [id, userId]);
    } else {
      const notif = memoryDb.get('notifications').find(n => n.id === id && n.user_id === userId);
      if (notif) {
        memoryDb.update('notifications', id, { is_read: true });
      }
    }

    return sendSuccess(res, 'Notification marked as read.');
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// 3. Mark All as Read
const markAllAsRead = async (req, res) => {
  try {
    const userId = req.user.id;

    if (isMySQL()) {
      await query('UPDATE notifications SET is_read = 1 WHERE user_id = ?', [userId]);
    } else {
      memoryDb.get('notifications')
        .filter(n => n.user_id === userId)
        .forEach(n => memoryDb.update('notifications', n.id, { is_read: true }));
    }

    return sendSuccess(res, 'All notifications marked as read.');
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

module.exports = {
  getNotifications,
  markAsRead,
  markAllAsRead
};
