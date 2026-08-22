const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
const fs = require('fs');
const path = require('path');

dotenv.config();

let pool = null;
let isConnectedToMySQL = false;

// Initialize MySQL Pool
async function initMySQLPool() {
  try {
    const tempPool = mysql.createPool({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '3306', 10),
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || 'root',
      database: process.env.DB_NAME || 'odoo_hrms',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      connectTimeout: 2000,
      enableKeepAlive: true,
      keepAliveInitialDelay: 0
    });

    // Test connection
    const conn = await tempPool.getConnection();
    await conn.ping();
    conn.release();

    pool = tempPool;
    isConnectedToMySQL = true;
    console.log(`[Database] Successfully connected to MySQL server (${process.env.DB_NAME || 'odoo_hrms'})`);
    return pool;
  } catch (err) {
    console.warn(`[Database] MySQL Connection Notice: Could not connect to MySQL at ${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || 3306} (${err.message}).`);
    console.log(`[Database] Activating Resilient In-Memory & File Store mode for seamless hackathon execution.`);
    isConnectedToMySQL = false;
    return null;
  }
}

// In-Memory & Persistent Mock Store for zero-config fallback
class MemoryDB {
  constructor() {
    this.data = {
      departments: [
        { id: 1, name: 'Executive Board', code: 'EXEC', description: 'C-Level Executives and Leadership', manager_id: 1 },
        { id: 2, name: 'Human Resources', code: 'HR', description: 'People Operations, Talent Acquisition and Culture', manager_id: 2 },
        { id: 3, name: 'Software Engineering', code: 'ENG', description: 'Fullstack, Mobile, DevOps and Quality Assurance', manager_id: 3 },
        { id: 4, name: 'Finance & Accounting', code: 'FIN', description: 'Corporate Finance, Payroll, Tax and Auditing', manager_id: 7 },
        { id: 5, name: 'Sales & Marketing', code: 'MKT', description: 'Revenue, Business Development and Branding', manager_id: 8 },
        { id: 6, name: 'Operations & IT', code: 'OPS', description: 'Infrastructure, Security and System Admin', manager_id: 3 }
      ],
      designations: [
        { id: 1, department_id: 1, title: 'Chief Executive Officer', salary_band_min: 250000, salary_band_max: 500000 },
        { id: 2, department_id: 2, title: 'Head of Human Resources', salary_band_min: 120000, salary_band_max: 200000 },
        { id: 3, department_id: 2, title: 'HR Generalist', salary_band_min: 50000, salary_band_max: 85000 },
        { id: 4, department_id: 3, title: 'Engineering Director', salary_band_min: 180000, salary_band_max: 300000 },
        { id: 5, department_id: 3, title: 'Senior Fullstack Engineer', salary_band_min: 90000, salary_band_max: 160000 },
        { id: 6, department_id: 3, title: 'Junior Software Developer', salary_band_min: 45000, salary_band_max: 75000 },
        { id: 7, department_id: 4, title: 'Finance Manager', salary_band_min: 110000, salary_band_max: 180000 },
        { id: 8, department_id: 4, title: 'Payroll Specialist', salary_band_min: 45000, salary_band_max: 70000 },
        { id: 9, department_id: 5, title: 'Marketing Director', salary_band_min: 130000, salary_band_max: 210000 },
        { id: 10, department_id: 6, title: 'DevOps Specialist', salary_band_min: 85000, salary_band_max: 140000 }
      ],
      users: [
        {
          id: 1,
          employee_id: 'EMP001',
          first_name: 'Alexander',
          last_name: 'Pierce',
          email: 'admin@odoo-hrms.local',
          password_hash: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // Password123!
          role: 'ADMIN',
          department_id: 1,
          designation_id: 1,
          reporting_manager_id: null,
          phone: '+1-555-0101',
          joining_date: '2021-01-15',
          employment_status: 'FULL_TIME',
          avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
          email_verified: true,
          is_active: true,
          address: '450 Innovation Ave, Tech Park',
          emergency_contact: '+1-555-9999'
        },
        {
          id: 2,
          employee_id: 'EMP002',
          first_name: 'Sophia',
          last_name: 'Alvarez',
          email: 'hr@odoo-hrms.local',
          password_hash: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
          role: 'HR',
          department_id: 2,
          designation_id: 2,
          reporting_manager_id: 1,
          phone: '+1-555-0102',
          joining_date: '2021-03-01',
          employment_status: 'FULL_TIME',
          avatar_url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150',
          email_verified: true,
          is_active: true,
          address: '120 Silicon Blvd, Suite 4',
          emergency_contact: '+1-555-8888'
        },
        {
          id: 3,
          employee_id: 'EMP003',
          first_name: 'Marcus',
          last_name: 'Vance',
          email: 'manager@odoo-hrms.local',
          password_hash: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
          role: 'MANAGER',
          department_id: 3,
          designation_id: 4,
          reporting_manager_id: 1,
          phone: '+1-555-0103',
          joining_date: '2021-06-10',
          employment_status: 'FULL_TIME',
          avatar_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
          email_verified: true,
          is_active: true,
          address: '772 Redwood St',
          emergency_contact: '+1-555-7777'
        },
        {
          id: 4,
          employee_id: 'EMP004',
          first_name: 'Elena',
          last_name: 'Rostova',
          email: 'employee@odoo-hrms.local',
          password_hash: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
          role: 'EMPLOYEE',
          department_id: 3,
          designation_id: 5,
          reporting_manager_id: 3,
          phone: '+1-555-0104',
          joining_date: '2022-02-14',
          employment_status: 'FULL_TIME',
          avatar_url: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150',
          email_verified: true,
          is_active: true,
          address: '310 Pine Street',
          emergency_contact: '+1-555-6666'
        },
        {
          id: 5,
          employee_id: 'EMP005',
          first_name: 'Liam',
          last_name: 'Chen',
          email: 'liam.chen@odoo-hrms.local',
          password_hash: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
          role: 'EMPLOYEE',
          department_id: 3,
          designation_id: 6,
          reporting_manager_id: 3,
          phone: '+1-555-0105',
          joining_date: '2023-08-01',
          employment_status: 'FULL_TIME',
          avatar_url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
          email_verified: true,
          is_active: true,
          address: '88 Lakeview Ave',
          emergency_contact: '+1-555-5555'
        },
        {
          id: 6,
          employee_id: 'EMP006',
          first_name: 'Maya',
          last_name: 'Patel',
          email: 'maya.patel@odoo-hrms.local',
          password_hash: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
          role: 'HR',
          department_id: 2,
          designation_id: 3,
          reporting_manager_id: 2,
          phone: '+1-555-0106',
          joining_date: '2022-10-05',
          employment_status: 'FULL_TIME',
          avatar_url: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150',
          email_verified: true,
          is_active: true,
          address: '42 Orchid Way',
          emergency_contact: '+1-555-4444'
        },
        {
          id: 7,
          employee_id: 'EMP007',
          first_name: 'David',
          last_name: 'Kim',
          email: 'david.kim@odoo-hrms.local',
          password_hash: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
          role: 'MANAGER',
          department_id: 4,
          designation_id: 7,
          reporting_manager_id: 1,
          phone: '+1-555-0107',
          joining_date: '2021-09-20',
          employment_status: 'FULL_TIME',
          avatar_url: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150',
          email_verified: true,
          is_active: true,
          address: '90 Wall Street',
          emergency_contact: '+1-555-3333'
        },
        {
          id: 8,
          employee_id: 'EMP008',
          first_name: 'Sarah',
          last_name: 'Jenkins',
          email: 'sarah.j@odoo-hrms.local',
          password_hash: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
          role: 'MANAGER',
          department_id: 5,
          designation_id: 9,
          reporting_manager_id: 1,
          phone: '+1-555-0108',
          joining_date: '2022-01-10',
          employment_status: 'FULL_TIME',
          avatar_url: 'https://images.unsplash.com/photo-1567532939604-b6b5b0db2604?w=150',
          email_verified: true,
          is_active: true,
          address: '15 Madison Ave',
          emergency_contact: '+1-555-2222'
        }
      ],
      salary_structures: [
        { id: 1, user_id: 1, basic_salary: 180000, hra: 60000, allowances: 40000, pf_deduction: 15000, tax_deduction: 35000, net_salary: 230000, effective_date: '2024-01-01' },
        { id: 2, user_id: 2, basic_salary: 90000, hra: 30000, allowances: 20000, pf_deduction: 8000, tax_deduction: 14000, net_salary: 118000, effective_date: '2024-01-01' },
        { id: 3, user_id: 3, basic_salary: 120000, hra: 40000, allowances: 25000, pf_deduction: 10000, tax_deduction: 20000, net_salary: 155000, effective_date: '2024-01-01' },
        { id: 4, user_id: 4, basic_salary: 75000, hra: 25000, allowances: 15000, pf_deduction: 6000, tax_deduction: 9000, net_salary: 100000, effective_date: '2024-01-01' },
        { id: 5, user_id: 5, basic_salary: 45000, hra: 15000, allowances: 8000, pf_deduction: 3500, tax_deduction: 4500, net_salary: 60000, effective_date: '2024-01-01' },
        { id: 6, user_id: 6, basic_salary: 48000, hra: 16000, allowances: 9000, pf_deduction: 3800, tax_deduction: 5200, net_salary: 64000, effective_date: '2024-01-01' },
        { id: 7, user_id: 7, basic_salary: 95000, hra: 32000, allowances: 22000, pf_deduction: 8500, tax_deduction: 15500, net_salary: 125000, effective_date: '2024-01-01' },
        { id: 8, user_id: 8, basic_salary: 105000, hra: 35000, allowances: 24000, pf_deduction: 9200, tax_deduction: 17800, net_salary: 137000, effective_date: '2024-01-01' }
      ],
      attendance: [
        { id: 1, user_id: 4, date: '2026-08-16', check_in: '09:02:00', check_out: '18:15:00', total_hours: 9.22, status: 'PRESENT', notes: 'On-site Office', ip_address: '127.0.0.1' },
        { id: 2, user_id: 4, date: '2026-08-17', check_in: '08:58:00', check_out: '17:30:00', total_hours: 8.53, status: 'PRESENT', notes: 'Remote sync', ip_address: '127.0.0.1' },
        { id: 3, user_id: 4, date: '2026-08-18', check_in: '09:15:00', check_out: '18:30:00', total_hours: 9.25, status: 'PRESENT', notes: 'Sprint Planning meeting', ip_address: '127.0.0.1' },
        { id: 4, user_id: 4, date: '2026-08-19', check_in: '09:00:00', check_out: '13:30:00', total_hours: 4.50, status: 'HALF_DAY', notes: 'Dentist appointment in afternoon', ip_address: '127.0.0.1' },
        { id: 5, user_id: 4, date: '2026-08-20', check_in: '08:55:00', check_out: '18:05:00', total_hours: 9.17, status: 'PRESENT', notes: 'Code reviews completed', ip_address: '127.0.0.1' },
        { id: 6, user_id: 4, date: '2026-08-21', check_in: '09:05:00', check_out: '18:10:00', total_hours: 9.08, status: 'PRESENT', notes: 'Demo deployment ready', ip_address: '127.0.0.1' },
        { id: 7, user_id: 5, date: '2026-08-21', check_in: '09:12:00', check_out: '18:00:00', total_hours: 8.80, status: 'PRESENT', notes: 'Frontend UI fixes', ip_address: '127.0.0.1' },
        { id: 8, user_id: 3, date: '2026-08-21', check_in: '08:45:00', check_out: '18:30:00', total_hours: 9.75, status: 'PRESENT', notes: 'Architecture discussion', ip_address: '127.0.0.1' },
        { id: 9, user_id: 2, date: '2026-08-21', check_in: '09:00:00', check_out: '17:45:00', total_hours: 8.75, status: 'PRESENT', notes: 'Onboarding review', ip_address: '127.0.0.1' }
      ],
      leave_types: [
        { id: 1, name: 'Paid Annual Leave', code: 'PL', max_days_per_year: 18, is_paid: true, description: 'Earned annual vacation time off', color_code: '#3B82F6' },
        { id: 2, name: 'Casual Leave', code: 'CL', max_days_per_year: 12, is_paid: true, description: 'Personal time off and unplanned leaves', color_code: '#10B981' },
        { id: 3, name: 'Sick Leave', code: 'SL', max_days_per_year: 10, is_paid: true, description: 'Medical or recovery time off with doctors notice', color_code: '#EF4444' },
        { id: 4, name: 'Maternity/Paternity Leave', code: 'ML', max_days_per_year: 90, is_paid: true, description: 'Parental care time off', color_code: '#EC4899' },
        { id: 5, name: 'Compensatory Off', code: 'CO', max_days_per_year: 5, is_paid: true, description: 'Compensation for overtime weekend shifts', color_code: '#8B5CF6' },
        { id: 6, name: 'Unpaid Leave (LWP)', code: 'LWP', max_days_per_year: 30, is_paid: false, description: 'Leave without salary deduction', color_code: '#6B7280' }
      ],
      leave_balances: [
        { id: 1, user_id: 4, leave_type_id: 1, year: 2026, accrued_days: 18.0, used_days: 3.0, remaining_days: 15.0 },
        { id: 2, user_id: 4, leave_type_id: 2, year: 2026, accrued_days: 12.0, used_days: 2.0, remaining_days: 10.0 },
        { id: 3, user_id: 4, leave_type_id: 3, year: 2026, accrued_days: 10.0, used_days: 1.0, remaining_days: 9.0 },
        { id: 4, user_id: 4, leave_type_id: 5, year: 2026, accrued_days: 3.0, used_days: 0.0, remaining_days: 3.0 },
        { id: 5, user_id: 5, leave_type_id: 1, year: 2026, accrued_days: 18.0, used_days: 5.0, remaining_days: 13.0 },
        { id: 6, user_id: 5, leave_type_id: 2, year: 2026, accrued_days: 12.0, used_days: 4.0, remaining_days: 8.0 },
        { id: 7, user_id: 5, leave_type_id: 3, year: 2026, accrued_days: 10.0, used_days: 0.0, remaining_days: 10.0 },
        { id: 8, user_id: 3, leave_type_id: 1, year: 2026, accrued_days: 18.0, used_days: 4.0, remaining_days: 14.0 },
        { id: 9, user_id: 3, leave_type_id: 2, year: 2026, accrued_days: 12.0, used_days: 1.0, remaining_days: 11.0 },
        { id: 10, user_id: 3, leave_type_id: 3, year: 2026, accrued_days: 10.0, used_days: 2.0, remaining_days: 8.0 },
        { id: 11, user_id: 2, leave_type_id: 1, year: 2026, accrued_days: 18.0, used_days: 2.0, remaining_days: 16.0 },
        { id: 12, user_id: 2, leave_type_id: 2, year: 2026, accrued_days: 12.0, used_days: 3.0, remaining_days: 9.0 },
        { id: 13, user_id: 1, leave_type_id: 1, year: 2026, accrued_days: 18.0, used_days: 0.0, remaining_days: 18.0 }
      ],
      leave_requests: [
        { id: 1, user_id: 4, leave_type_id: 1, start_date: '2026-09-02', end_date: '2026-09-05', total_days: 4.0, is_half_day: false, reason: 'Family trip and personal retreat', status: 'PENDING', approver_id: 3, approver_comments: null, approved_at: null, created_at: new Date().toISOString() },
        { id: 2, user_id: 4, leave_type_id: 2, start_date: '2026-08-10', end_date: '2026-08-11', total_days: 2.0, is_half_day: false, reason: 'Attending family wedding ceremony', status: 'APPROVED', approver_id: 3, approver_comments: 'Approved. Have a wonderful time!', approved_at: '2026-08-08T10:30:00Z', created_at: '2026-08-07T09:00:00Z' },
        { id: 3, user_id: 5, leave_type_id: 3, start_date: '2026-08-04', end_date: '2026-08-04', total_days: 1.0, is_half_day: false, reason: 'Viral fever recovery', status: 'APPROVED', approver_id: 3, approver_comments: 'Get well soon Liam.', approved_at: '2026-08-04T09:15:00Z', created_at: '2026-08-04T08:00:00Z' },
        { id: 4, user_id: 6, leave_type_id: 1, start_date: '2026-09-15', end_date: '2026-09-18', total_days: 4.0, is_half_day: false, reason: 'Annual travel break', status: 'PENDING', approver_id: 2, approver_comments: null, approved_at: null, created_at: new Date().toISOString() }
      ],
      holidays: [
        { id: 1, name: 'New Year Celebration', date: '2026-01-01', is_recurring: true, description: 'Global official holiday for New Year', type: 'NATIONAL' },
        { id: 2, name: 'Republic Day', date: '2026-01-26', is_recurring: true, description: 'National holiday', type: 'NATIONAL' },
        { id: 3, name: 'Spring Tech Break', date: '2026-03-20', is_recurring: false, description: 'Company-wide innovation and wellness break', type: 'COMPANY' },
        { id: 4, name: 'Labor Day', date: '2026-05-01', is_recurring: true, description: 'International Workers Day', type: 'NATIONAL' },
        { id: 5, name: 'Independence Day', date: '2026-08-15', is_recurring: true, description: 'National Independence holiday', type: 'NATIONAL' },
        { id: 6, name: 'Autumn Festival', date: '2026-10-12', is_recurring: false, description: 'Company celebration event', type: 'COMPANY' },
        { id: 7, name: 'Year End Holidays', date: '2026-12-25', is_recurring: true, description: 'Christmas and seasonal holiday', type: 'NATIONAL' }
      ],
      payroll_records: [
        { id: 1, user_id: 4, month: 7, year: 2026, basic_salary: 75000, hra: 25000, allowances: 15000, pf_deduction: 6000, tax_deduction: 9000, other_deductions: 0, net_salary: 100000, working_days: 22, days_present: 22, payment_status: 'PAID', payment_date: '2026-07-31', generated_by: 2, created_at: '2026-07-31T18:00:00Z' },
        { id: 2, user_id: 4, month: 6, year: 2026, basic_salary: 75000, hra: 25000, allowances: 15000, pf_deduction: 6000, tax_deduction: 9000, other_deductions: 0, net_salary: 100000, working_days: 21, days_present: 21, payment_status: 'PAID', payment_date: '2026-06-30', generated_by: 2, created_at: '2026-06-30T18:00:00Z' },
        { id: 3, user_id: 5, month: 7, year: 2026, basic_salary: 45000, hra: 15000, allowances: 8000, pf_deduction: 3500, tax_deduction: 4500, other_deductions: 0, net_salary: 60000, working_days: 22, days_present: 22, payment_status: 'PAID', payment_date: '2026-07-31', generated_by: 2, created_at: '2026-07-31T18:00:00Z' },
        { id: 4, user_id: 3, month: 7, year: 2026, basic_salary: 120000, hra: 40000, allowances: 25000, pf_deduction: 10000, tax_deduction: 20000, other_deductions: 0, net_salary: 155000, working_days: 22, days_present: 22, payment_status: 'PAID', payment_date: '2026-07-31', generated_by: 2, created_at: '2026-07-31T18:00:00Z' }
      ],
      documents: [
        { id: 1, user_id: 4, document_type: 'RESUME', title: 'Elena_Rostova_Resume_2026.pdf', file_path: 'uploads/sample_resume.pdf', file_size: 245000, file_ext: 'pdf', verification_status: 'VERIFIED', verified_by: 2, comments: 'Verified by HR', uploaded_at: '2024-02-14T10:00:00Z' },
        { id: 2, user_id: 4, document_type: 'ID_PROOF', title: 'National_ID_Elena_Rostova.pdf', file_path: 'uploads/sample_id.pdf', file_size: 180000, file_ext: 'pdf', verification_status: 'VERIFIED', verified_by: 2, comments: 'Govt ID matches records', uploaded_at: '2024-02-14T10:30:00Z' },
        { id: 3, user_id: 5, document_type: 'OFFER_LETTER', title: 'Liam_Chen_Offer_Letter_Signed.pdf', file_path: 'uploads/sample_offer.pdf', file_size: 320000, file_ext: 'pdf', verification_status: 'PENDING', verified_by: null, comments: null, uploaded_at: '2026-08-01T11:00:00Z' }
      ],
      onboarding_tasks: [
        { id: 1, user_id: 5, title: 'Submit signed Offer Letter & NDA', category: 'DOCUMENTATION', is_completed: true, completed_at: '2023-08-01T11:00:00Z', due_date: '2023-08-05', assigned_by: 2 },
        { id: 2, user_id: 5, title: 'Setup Corporate Email & Slack Workspace', category: 'IT_SETUP', is_completed: true, completed_at: '2023-08-01T14:00:00Z', due_date: '2023-08-03', assigned_by: 2 },
        { id: 3, user_id: 5, title: 'Engineering Environment & GitHub Repo Access', category: 'IT_SETUP', is_completed: true, completed_at: '2023-08-02T10:00:00Z', due_date: '2023-08-04', assigned_by: 3 },
        { id: 4, user_id: 5, title: 'Review Company Code of Conduct & HR Policies', category: 'HR_ORIENTATION', is_completed: true, completed_at: '2023-08-03T16:00:00Z', due_date: '2023-08-07', assigned_by: 2 },
        { id: 5, user_id: 5, title: '1-on-1 Mentorship & 30-Day Goal Alignment', category: 'MANAGER_MEET', is_completed: false, completed_at: null, due_date: '2026-09-01', assigned_by: 3 }
      ],
      exit_clearances: [
        { id: 1, user_id: 6, resignation_date: '2026-08-01', last_working_date: '2026-08-31', reason: 'Pursuing Masters Degree', it_clearance: true, hr_clearance: false, finance_clearance: false, department_clearance: true, status: 'PENDING_CLEARANCE', remarks: 'Handover in progress with Sophia', created_at: '2026-08-01T10:00:00Z' }
      ],
      notifications: [
        { id: 1, user_id: 4, title: 'Leave Request Submitted', message: 'Your leave request for Sep 02 - Sep 05 has been sent to Marcus Vance for approval.', type: 'LEAVE', is_read: false, link: '/leaves', created_at: new Date().toISOString() },
        { id: 2, user_id: 3, title: 'Pending Leave Approval', message: 'Elena Rostova has requested 4 days of Paid Annual Leave.', type: 'LEAVE', is_read: false, link: '/leaves', created_at: new Date().toISOString() },
        { id: 3, user_id: 4, title: 'July 2026 Payslip Generated', message: 'Your monthly salary payslip of ₹1,00,000 is available for download.', type: 'PAYROLL', is_read: true, link: '/payroll', created_at: '2026-07-31T18:00:00Z' },
        { id: 4, user_id: 4, title: 'Welcome to Odoo HRMS Pro', message: 'Explore your profile, mark attendance, and manage time-offs easily.', type: 'SYSTEM', is_read: true, link: '/dashboard', created_at: '2026-01-01T00:00:00Z' }
      ],
      audit_logs: [
        { id: 1, user_id: 2, user_name: 'Sophia Alvarez (HR)', action: 'SALARY_UPDATED', entity_type: 'USER', entity_id: 4, details: 'Updated salary structure for Elena Rostova to ₹1,00,000 Net.', ip_address: '192.168.1.10', created_at: new Date().toISOString() },
        { id: 2, user_id: 3, user_name: 'Marcus Vance (Manager)', action: 'LEAVE_APPROVED', entity_type: 'LEAVE_REQUEST', entity_id: 2, details: 'Approved Casual Leave for Elena Rostova (2 days).', ip_address: '192.168.1.15', created_at: '2026-08-08T10:30:00Z' },
        { id: 3, user_id: 2, user_name: 'Sophia Alvarez (HR)', action: 'PAYROLL_GENERATED', entity_type: 'PAYROLL', entity_id: 1, details: 'Batch payroll executed for July 2026 across all departments.', ip_address: '192.168.1.10', created_at: '2026-07-31T18:00:00Z' }
      ]
    };
  }

  get(table) {
    return this.data[table] || [];
  }

  insert(table, item) {
    if (!this.data[table]) this.data[table] = [];
    const id = this.data[table].length > 0 ? Math.max(...this.data[table].map(x => x.id || 0)) + 1 : 1;
    const newItem = { id, created_at: new Date().toISOString(), ...item };
    this.data[table].push(newItem);
    return newItem;
  }

  update(table, id, updates) {
    if (!this.data[table]) return null;
    const idx = this.data[table].findIndex(x => x.id === parseInt(id, 10));
    if (idx === -1) return null;
    this.data[table][idx] = { ...this.data[table][idx], ...updates, updated_at: new Date().toISOString() };
    return this.data[table][idx];
  }

  delete(table, id) {
    if (!this.data[table]) return false;
    const initialLen = this.data[table].length;
    this.data[table] = this.data[table].filter(x => x.id !== parseInt(id, 10));
    return this.data[table].length < initialLen;
  }
}

const memoryDb = new MemoryDB();

// Unified DB Query helper
async function query(sql, params = []) {
  if (isConnectedToMySQL && pool) {
    try {
      const [rows] = await pool.query(sql, params);
      return rows;
    } catch (err) {
      console.error(`[MySQL Query Error]: ${err.message} \nQuery: ${sql}`);
      throw err;
    }
  }
  return null;
}

module.exports = {
  initMySQLPool,
  getPool: () => pool,
  isMySQL: () => isConnectedToMySQL,
  query,
  memoryDb
};
