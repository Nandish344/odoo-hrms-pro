const jwt = require('jsonwebtoken');
const { query, isMySQL, memoryDb } = require('../config/db');

const JWT_SECRET = process.env.JWT_SECRET || 'odoo_hrms_super_secret_jwt_key_hackathon_2026_x89f';

// Protect routes - Verify JWT
const authenticate = async (req, res, next) => {
  try {
    let token = null;
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. No authorization token provided.'
      });
    }

    // Verify token
    const decoded = jwt.verify(token, JWT_SECRET);

    let user = null;
    if (isMySQL()) {
      const rows = await query(
        `SELECT u.id, u.employee_id, u.first_name, u.last_name, u.email, u.role, 
                u.department_id, u.designation_id, u.reporting_manager_id, u.is_active,
                d.name as department_name, des.title as designation_title
         FROM users u
         LEFT JOIN departments d ON u.department_id = d.id
         LEFT JOIN designations des ON u.designation_id = des.id
         WHERE u.id = ? AND u.is_active = 1`,
        [decoded.id]
      );
      if (rows && rows.length > 0) {
        user = rows[0];
      }
    } else {
      const found = memoryDb.get('users').find(u => u.id === decoded.id && u.is_active);
      if (found) {
        const dept = memoryDb.get('departments').find(d => d.id === found.department_id);
        const des = memoryDb.get('designations').find(d => d.id === found.designation_id);
        user = {
          ...found,
          department_name: dept ? dept.name : null,
          designation_title: des ? des.title : null
        };
      }
    }

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid session or user account deactivated.'
      });
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Session has expired. Please log in again.'
      });
    }
    return res.status(401).json({
      success: false,
      message: 'Invalid authorization token.'
    });
  }
};

// Restrict access based on roles
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.'
      });
    }

    const normalizedUserRole = req.user.role.toUpperCase();
    const normalizedAllowedRoles = roles.map(r => r.toUpperCase());

    // Admin has access to everything
    if (normalizedUserRole === 'ADMIN' || normalizedAllowedRoles.includes(normalizedUserRole)) {
      return next();
    }

    return res.status(403).json({
      success: false,
      message: `Access denied. Requires one of the following roles: [${roles.join(', ')}]. Your role is ${req.user.role}.`
    });
  };
};

module.exports = {
  authenticate,
  authorize
};
