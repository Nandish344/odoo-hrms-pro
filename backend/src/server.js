const express = require('express');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');
const { initMySQLPool, isMySQL } = require('./config/db');

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Body Parsing Middleware
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

// Static uploads folder for documents & payslips
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Health Check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'online',
    version: '1.0.0',
    system: 'Odoo HRMS Pro Enterprise API',
    database: isMySQL() ? 'MySQL (Connected)' : 'Resilient In-Memory/File Store (Ready for Demo)',
    timestamp: new Date().toISOString()
  });
});

// Import Modular Routes
const authRoutes = require('./routes/auth.routes');
const employeeRoutes = require('./routes/employee.routes');
const attendanceRoutes = require('./routes/attendance.routes');
const leaveRoutes = require('./routes/leave.routes');
const payrollRoutes = require('./routes/payroll.routes');
const orgRoutes = require('./routes/org.routes');
const holidayRoutes = require('./routes/holiday.routes');
const documentRoutes = require('./routes/document.routes');
const onboardingRoutes = require('./routes/onboarding.routes');
const notificationRoutes = require('./routes/notification.routes');
const reportRoutes = require('./routes/report.routes');
const auditRoutes = require('./routes/audit.routes');

// Register API Routes
app.use('/api/auth', authRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/leaves', leaveRoutes);
app.use('/api/payroll', payrollRoutes);
app.use('/api/org', orgRoutes);
app.use('/api/holidays', holidayRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/onboarding', onboardingRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/audit', auditRoutes);

// 404 Route Handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `API Route ${req.originalUrl} not found.`
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('[Server Error]:', err.stack);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
    error: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
});

// Start Server and initialize DB connection
async function startServer() {
  await initMySQLPool();

  app.listen(PORT, () => {
    console.log('====================================================');
    console.log(`🚀 Odoo HRMS Pro Server running on port ${PORT}`);
    console.log(`📡 Base API URL: http://localhost:${PORT}/api`);
    console.log(`🩺 Health check: http://localhost:${PORT}/api/health`);
    console.log('====================================================');
  });
}

startServer();
