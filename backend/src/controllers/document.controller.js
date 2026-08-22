const path = require('path');
const { query, isMySQL, memoryDb } = require('../config/db');
const { sendSuccess, sendError } = require('../utils/helpers');
const { logAudit } = require('../middleware/audit.middleware');

// 1. Upload Document
const uploadDocument = async (req, res) => {
  try {
    const userId = req.body.user_id ? parseInt(req.body.user_id, 10) : req.user.id;
    const { document_type = 'OTHER', title } = req.body;

    if (!req.file) {
      return sendError(res, 'No file uploaded. Please choose a file.', 400);
    }

    const docTitle = title || req.file.originalname;
    const relativeFilePath = `uploads/${req.file.filename}`;
    const fileSize = req.file.size;
    const fileExt = path.extname(req.file.originalname).replace('.', '').toLowerCase();

    let createdDoc = null;

    if (isMySQL()) {
      const result = await query(
        `INSERT INTO documents (user_id, document_type, title, file_path, file_size, file_ext, verification_status)
         VALUES (?, ?, ?, ?, ?, ?, 'PENDING')`,
        [userId, document_type, docTitle, relativeFilePath, fileSize, fileExt]
      );
      createdDoc = (await query('SELECT * FROM documents WHERE id = ?', [result.insertId]))[0];
    } else {
      createdDoc = memoryDb.insert('documents', {
        user_id: userId,
        document_type,
        title: docTitle,
        file_path: relativeFilePath,
        file_size: fileSize,
        file_ext: fileExt,
        verification_status: 'PENDING',
        verified_by: null,
        comments: null
      });
    }

    await logAudit(req, 'DOCUMENT_UPLOADED', 'DOCUMENT', createdDoc.id, `Uploaded ${document_type}: ${docTitle}`);
    return sendSuccess(res, 'Document uploaded successfully.', { document: createdDoc }, 201);
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// 2. Get Documents (Self or All for HR)
const getDocuments = async (req, res) => {
  try {
    const isHrOrAdmin = ['ADMIN', 'HR'].includes(req.user.role);
    const userId = req.user.id;
    const { user_id, document_type, status } = req.query;

    if (isMySQL()) {
      let sql = `
        SELECT doc.*, u.employee_id, u.first_name, u.last_name,
               CONCAT(v.first_name, ' ', v.last_name) as verifier_name
        FROM documents doc
        JOIN users u ON doc.user_id = u.id
        LEFT JOIN users v ON doc.verified_by = v.id
        WHERE 1=1
      `;
      const params = [];

      if (!isHrOrAdmin) {
        sql += ' AND doc.user_id = ?';
        params.push(userId);
      } else if (user_id) {
        sql += ' AND doc.user_id = ?';
        params.push(user_id);
      }

      if (document_type) {
        sql += ' AND doc.document_type = ?';
        params.push(document_type);
      }

      if (status) {
        sql += ' AND doc.verification_status = ?';
        params.push(status);
      }

      sql += ' ORDER BY doc.uploaded_at DESC';

      const documents = await query(sql, params);
      return sendSuccess(res, 'Documents retrieved.', { documents });
    } else {
      let list = memoryDb.get('documents').map(doc => {
        const u = memoryDb.get('users').find(x => x.id === doc.user_id);
        const v = memoryDb.get('users').find(x => x.id === doc.verified_by);
        return {
          ...doc,
          employee_id: u ? u.employee_id : 'N/A',
          first_name: u ? u.first_name : 'Unknown',
          last_name: u ? u.last_name : '',
          verifier_name: v ? `${v.first_name} ${v.last_name}` : null
        };
      });

      if (!isHrOrAdmin) {
        list = list.filter(d => d.user_id === userId);
      } else if (user_id) {
        list = list.filter(d => d.user_id === parseInt(user_id, 10));
      }

      if (document_type) list = list.filter(d => d.document_type === document_type);
      if (status) list = list.filter(d => d.verification_status === status);

      list.sort((a, b) => new Date(b.uploaded_at) - new Date(a.uploaded_at));
      return sendSuccess(res, 'Documents retrieved.', { documents: list });
    }
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// 3. Verify / Reject Document (Admin / HR)
const verifyDocument = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { status, comments } = req.body;

    if (!['VERIFIED', 'REJECTED'].includes(status)) {
      return sendError(res, 'Status must be VERIFIED or REJECTED.', 400);
    }

    let doc = null;
    if (isMySQL()) {
      await query(
        'UPDATE documents SET verification_status = ?, verified_by = ?, comments = ? WHERE id = ?',
        [status, req.user.id, comments || null, id]
      );
      doc = (await query('SELECT * FROM documents WHERE id = ?', [id]))[0];

      if (doc) {
        await query(
          'INSERT INTO notifications (user_id, title, message, type, link) VALUES (?, ?, ?, "ONBOARDING", "/documents")',
          [doc.user_id, `Document ${status}`, `Your document "${doc.title}" has been ${status.toLowerCase()} by HR.`]
        );
      }
    } else {
      doc = memoryDb.update('documents', id, {
        verification_status: status,
        verified_by: req.user.id,
        comments: comments || null
      });

      if (doc) {
        memoryDb.insert('notifications', {
          user_id: doc.user_id,
          title: `Document ${status}`,
          message: `Your document "${doc.title}" has been ${status.toLowerCase()} by HR.`,
          type: 'ONBOARDING',
          is_read: false,
          link: '/documents'
        });
      }
    }

    await logAudit(req, `DOCUMENT_${status}`, 'DOCUMENT', id, `${status} document ID ${id}`);
    return sendSuccess(res, `Document ${status.toLowerCase()} successfully.`, { document: doc });
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

module.exports = {
  uploadDocument,
  getDocuments,
  verifyDocument
};
