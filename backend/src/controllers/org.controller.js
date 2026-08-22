const { query, isMySQL, memoryDb } = require('../config/db');
const { sendSuccess, sendError } = require('../utils/helpers');
const { logAudit } = require('../middleware/audit.middleware');

// 1. Get Departments
const getDepartments = async (req, res) => {
  try {
    if (isMySQL()) {
      const departments = await query(`
        SELECT d.*, 
               CONCAT(u.first_name, ' ', u.last_name) as manager_name,
               u.avatar_url as manager_avatar,
               COUNT(emp.id) as employee_count
        FROM departments d
        LEFT JOIN users u ON d.manager_id = u.id
        LEFT JOIN users emp ON d.id = emp.department_id AND emp.is_active = 1
        GROUP BY d.id
        ORDER BY d.id ASC
      `);
      return sendSuccess(res, 'Departments retrieved.', { departments });
    } else {
      const list = memoryDb.get('departments').map(d => {
        const mgr = memoryDb.get('users').find(u => u.id === d.manager_id);
        const count = memoryDb.get('users').filter(u => u.department_id === d.id && u.is_active).length;
        return {
          ...d,
          manager_name: mgr ? `${mgr.first_name} ${mgr.last_name}` : 'Unassigned',
          manager_avatar: mgr ? mgr.avatar_url : null,
          employee_count: count
        };
      });
      return sendSuccess(res, 'Departments retrieved.', { departments: list });
    }
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// 2. Create Department (Admin / HR)
const createDepartment = async (req, res) => {
  try {
    const { name, code, description, manager_id } = req.body;
    if (!name || !code) {
      return sendError(res, 'Department name and code are required.', 400);
    }

    let dept = null;
    if (isMySQL()) {
      const result = await query(
        'INSERT INTO departments (name, code, description, manager_id) VALUES (?, ?, ?, ?)',
        [name, code.toUpperCase(), description || null, manager_id || null]
      );
      dept = (await query('SELECT * FROM departments WHERE id = ?', [result.insertId]))[0];
    } else {
      dept = memoryDb.insert('departments', {
        name,
        code: code.toUpperCase(),
        description: description || null,
        manager_id: manager_id ? parseInt(manager_id, 10) : null
      });
    }

    await logAudit(req, 'DEPARTMENT_CREATED', 'DEPARTMENT', dept.id, `Created department ${name} (${code})`);
    return sendSuccess(res, 'Department created successfully.', { department: dept }, 201);
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// 3. Get Designations
const getDesignations = async (req, res) => {
  try {
    const { department_id } = req.query;

    if (isMySQL()) {
      let sql = `
        SELECT des.*, d.name as department_name, COUNT(u.id) as employee_count
        FROM designations des
        JOIN departments d ON des.department_id = d.id
        LEFT JOIN users u ON des.id = u.designation_id AND u.is_active = 1
        WHERE 1=1
      `;
      const params = [];
      if (department_id) {
        sql += ' AND des.department_id = ?';
        params.push(department_id);
      }
      sql += ' GROUP BY des.id ORDER BY des.id ASC';

      const designations = await query(sql, params);
      return sendSuccess(res, 'Designations retrieved.', { designations });
    } else {
      let list = memoryDb.get('designations').map(des => {
        const d = memoryDb.get('departments').find(dept => dept.id === des.department_id);
        const count = memoryDb.get('users').filter(u => u.designation_id === des.id && u.is_active).length;
        return {
          ...des,
          department_name: d ? d.name : 'N/A',
          employee_count: count
        };
      });

      if (department_id) {
        list = list.filter(des => des.department_id === parseInt(department_id, 10));
      }

      return sendSuccess(res, 'Designations retrieved.', { designations: list });
    }
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// 4. Create Designation
const createDesignation = async (req, res) => {
  try {
    const { department_id, title, salary_band_min = 0, salary_band_max = 0 } = req.body;
    if (!department_id || !title) {
      return sendError(res, 'Department ID and Designation title are required.', 400);
    }

    let designation = null;
    if (isMySQL()) {
      const result = await query(
        'INSERT INTO designations (department_id, title, salary_band_min, salary_band_max) VALUES (?, ?, ?, ?)',
        [department_id, title, salary_band_min, salary_band_max]
      );
      designation = (await query('SELECT * FROM designations WHERE id = ?', [result.insertId]))[0];
    } else {
      designation = memoryDb.insert('designations', {
        department_id: parseInt(department_id, 10),
        title,
        salary_band_min: Number(salary_band_min),
        salary_band_max: Number(salary_band_max)
      });
    }

    await logAudit(req, 'DESIGNATION_CREATED', 'DESIGNATION', designation.id, `Created designation ${title}`);
    return sendSuccess(res, 'Designation created successfully.', { designation }, 201);
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// 5. Get Interactive Org Tree
const getOrgChart = async (req, res) => {
  try {
    let users = [];

    if (isMySQL()) {
      users = await query(`
        SELECT u.id, u.employee_id, u.first_name, u.last_name, u.role, u.avatar_url,
               u.reporting_manager_id, u.department_id, u.designation_id,
               d.name as department_name, des.title as designation_title
        FROM users u
        LEFT JOIN departments d ON u.department_id = d.id
        LEFT JOIN designations des ON u.designation_id = des.id
        WHERE u.is_active = 1
      `);
    } else {
      users = memoryDb.get('users').filter(u => u.is_active).map(u => {
        const d = memoryDb.get('departments').find(dept => dept.id === u.department_id);
        const des = memoryDb.get('designations').find(deg => deg.id === u.designation_id);
        return {
          id: u.id,
          employee_id: u.employee_id,
          first_name: u.first_name,
          last_name: u.last_name,
          role: u.role,
          avatar_url: u.avatar_url,
          reporting_manager_id: u.reporting_manager_id,
          department_id: u.department_id,
          designation_id: u.designation_id,
          department_name: d ? d.name : 'N/A',
          designation_title: des ? des.title : 'N/A'
        };
      });
    }

    // Build hierarchy tree
    const userMap = new Map();
    users.forEach(u => userMap.set(u.id, { ...u, subordinates: [] }));

    const roots = [];

    userMap.forEach(node => {
      if (node.reporting_manager_id && userMap.has(node.reporting_manager_id) && node.reporting_manager_id !== node.id) {
        userMap.get(node.reporting_manager_id).subordinates.push(node);
      } else {
        roots.push(node);
      }
    });

    return sendSuccess(res, 'Organization chart retrieved.', { tree: roots, totalNodes: users.length });
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

module.exports = {
  getDepartments,
  createDepartment,
  getDesignations,
  createDesignation,
  getOrgChart
};
