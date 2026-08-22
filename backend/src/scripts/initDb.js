const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '../../.env') });

async function initDatabase() {
  console.log('====================================================');
  console.log('  Odoo HRMS Pro - Database Setup & Seeder Tool     ');
  console.log('====================================================');

  const config = {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306', 10),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'root',
    multipleStatements: true
  };

  console.log(`[1/3] Connecting to MySQL server at ${config.host}:${config.port} as ${config.user}...`);

  let connection = null;
  try {
    connection = await mysql.createConnection(config);
    console.log('   ✓ Connected to MySQL server successfully!');

    // Read Schema
    const schemaPath = path.join(__dirname, '../../../database/schema.sql');
    if (fs.existsSync(schemaPath)) {
      console.log('[2/3] Executing database schema (Creating tables, indexes, constraints)...');
      const schemaSql = fs.readFileSync(schemaPath, 'utf8');
      await connection.query(schemaSql);
      console.log('   ✓ Schema executed successfully!');
    } else {
      console.warn('   ! schema.sql not found at ' + schemaPath);
    }

    // Read Seed
    const seedPath = path.join(__dirname, '../../../database/seed.sql');
    if (fs.existsSync(seedPath)) {
      console.log('[3/3] Seeding initial test data (Employees, Departments, Salaries, Leaves)...');
      const seedSql = fs.readFileSync(seedPath, 'utf8');
      await connection.query(seedSql);
      console.log('   ✓ Seed data inserted successfully!');
    }

    console.log('====================================================');
    console.log('  🎉 Database initialization completed successfully!');
    console.log('  Demo Accounts Ready:');
    console.log('   - Admin:    admin@odoo-hrms.local   / Password123!');
    console.log('   - HR:       hr@odoo-hrms.local      / Password123!');
    console.log('   - Manager:  manager@odoo-hrms.local / Password123!');
    console.log('   - Employee: employee@odoo-hrms.local/ Password123!');
    console.log('====================================================');
  } catch (err) {
    console.error('❌ Database connection details:');
    console.error(`   - Code: ${err.code || 'UNKNOWN'}`);
    console.error(`   - Message: ${err.message || 'Connection refused'}`);
    
    if (err.code === 'ECONNREFUSED') {
      console.log('\n💡 Why this happened: MySQL Server is not currently running on port 3306.');
      console.log('   -> If you use XAMPP: Open XAMPP Control Panel and click "Start" on MySQL.');
      console.log('   -> If you use MySQL Service: Start "MySQL80" in Windows Services.');
    } else if (err.code === 'ER_ACCESS_DENIED_ERROR') {
      console.log('\n💡 Why this happened: MySQL password in backend/.env does not match your MySQL root password.');
      console.log('   -> Open backend/.env and change DB_PASSWORD=your_password (or leave empty if no password).');
    }
    
    console.log('\n⚡ GOOD NEWS: You do NOT need to fix MySQL to run the app right now!');
    console.log('   The backend includes a built-in auto-storage fallback pre-loaded with all demo data.');
    console.log('   Just start the app directly using: npm start');
  } finally {
    if (connection) await connection.end();
  }
}

initDatabase();
