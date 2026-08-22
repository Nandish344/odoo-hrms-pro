-- ============================================================================
-- Odoo HRMS Pro - Enterprise Seed Data
-- Standard Test Password for all accounts: Password123!
-- Bcrypt Hash for 'Password123!': $2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi
-- ============================================================================

USE `odoo_hrms`;

SET FOREIGN_KEY_CHECKS = 0;

-- 1. SEED DEPARTMENTS
INSERT INTO `departments` (`id`, `name`, `code`, `description`) VALUES
(1, 'Executive Board', 'EXEC', 'C-Level Executives and Leadership'),
(2, 'Human Resources', 'HR', 'People Operations, Talent Acquisition and Culture'),
(3, 'Software Engineering', 'ENG', 'Fullstack, Mobile, DevOps and Quality Assurance'),
(4, 'Finance & Accounting', 'FIN', 'Corporate Finance, Payroll, Tax and Auditing'),
(5, 'Sales & Marketing', 'MKT', 'Revenue, Business Development and Branding'),
(6, 'Operations & IT', 'OPS', 'Infrastructure, Security and System Admin');

-- 2. SEED DESIGNATIONS
INSERT INTO `designations` (`id`, `department_id`, `title`, `salary_band_min`, `salary_band_max`) VALUES
(1, 1, 'Chief Executive Officer', 250000.00, 500000.00),
(2, 2, 'Head of Human Resources', 120000.00, 200000.00),
(3, 2, 'HR Generalist', 50000.00, 85000.00),
(4, 3, 'Engineering Director', 180000.00, 300000.00),
(5, 3, 'Senior Fullstack Engineer', 90000.00, 160000.00),
(6, 3, 'Junior Software Developer', 45000.00, 75000.00),
(7, 4, 'Finance Manager', 110000.00, 180000.00),
(8, 4, 'Payroll Specialist', 45000.00, 70000.00),
(9, 5, 'Marketing Director', 130000.00, 210000.00),
(10, 6, 'DevOps Specialist', 85000.00, 140000.00);

-- 3. SEED LEAVE TYPES
INSERT INTO `leave_types` (`id`, `name`, `code`, `max_days_per_year`, `is_paid`, `description`, `color_code`) VALUES
(1, 'Paid Annual Leave', 'PL', 18, 1, 'Earned annual vacation time off', '#3B82F6'),
(2, 'Casual Leave', 'CL', 12, 1, 'Personal time off and unplanned leaves', '#10B981'),
(3, 'Sick Leave', 'SL', 10, 1, 'Medical or recovery time off with doctors notice', '#EF4444'),
(4, 'Maternity/Paternity Leave', 'ML', 90, 1, 'Parental care time off', '#EC4899'),
(5, 'Compensatory Off', 'CO', 5, 1, 'Compensation for overtime weekend shifts', '#8B5CF6'),
(6, 'Unpaid Leave (LWP)', 'LWP', 30, 0, 'Leave without salary deduction', '#6B7280');

-- 4. SEED USERS / EMPLOYEES
-- Pass: Password123! ($2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi)
INSERT INTO `users` (`id`, `employee_id`, `first_name`, `last_name`, `email`, `password_hash`, `role`, `department_id`, `designation_id`, `reporting_manager_id`, `phone`, `joining_date`, `employment_status`, `avatar_url`, `email_verified`, `is_active`) VALUES
-- 1. Admin / CEO
(1, 'EMP001', 'Alexander', 'Pierce', 'admin@odoo-hrms.local', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'ADMIN', 1, 1, NULL, '+1-555-0101', '2021-01-15', 'FULL_TIME', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150', 1, 1),
-- 2. HR Head
(2, 'EMP002', 'Sophia', 'Alvarez', 'hr@odoo-hrms.local', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'HR', 2, 2, 1, '+1-555-0102', '2021-03-01', 'FULL_TIME', 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150', 1, 1),
-- 3. Engineering Manager
(3, 'EMP003', 'Marcus', 'Vance', 'manager@odoo-hrms.local', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'MANAGER', 3, 4, 1, '+1-555-0103', '2021-06-10', 'FULL_TIME', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150', 1, 1),
-- 4. Senior Developer (Employee)
(4, 'EMP004', 'Elena', 'Rostova', 'employee@odoo-hrms.local', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'EMPLOYEE', 3, 5, 3, '+1-555-0104', '2022-02-14', 'FULL_TIME', 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150', 1, 1),
-- 5. Junior Developer
(5, 'EMP005', 'Liam', 'Chen', 'liam.chen@odoo-hrms.local', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'EMPLOYEE', 3, 6, 3, '+1-555-0105', '2023-08-01', 'FULL_TIME', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150', 1, 1),
-- 6. HR Specialist
(6, 'EMP006', 'Maya', 'Patel', 'maya.patel@odoo-hrms.local', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'HR', 2, 3, 2, '+1-555-0106', '2022-10-05', 'FULL_TIME', 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150', 1, 1),
-- 7. Finance Lead
(7, 'EMP007', 'David', 'Kim', 'david.kim@odoo-hrms.local', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'MANAGER', 4, 7, 1, '+1-555-0107', '2021-09-20', 'FULL_TIME', 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150', 1, 1),
-- 8. Marketing Director
(8, 'EMP008', 'Sarah', 'Jenkins', 'sarah.j@odoo-hrms.local', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'MANAGER', 5, 9, 1, '+1-555-0108', '2022-01-10', 'FULL_TIME', 'https://images.unsplash.com/photo-1567532939604-b6b5b0db2604?w=150', 1, 1);

-- Update Department Managers
UPDATE `departments` SET `manager_id` = 1 WHERE `id` = 1;
UPDATE `departments` SET `manager_id` = 2 WHERE `id` = 2;
UPDATE `departments` SET `manager_id` = 3 WHERE `id` = 3;
UPDATE `departments` SET `manager_id` = 7 WHERE `id` = 4;
UPDATE `departments` SET `manager_id` = 8 WHERE `id` = 5;

-- 5. SEED SALARY STRUCTURES
INSERT INTO `salary_structures` (`user_id`, `basic_salary`, `hra`, `allowances`, `pf_deduction`, `tax_deduction`, `net_salary`, `effective_date`) VALUES
(1, 180000.00, 60000.00, 40000.00, 15000.00, 35000.00, 230000.00, '2024-01-01'),
(2, 90000.00, 30000.00, 20000.00, 8000.00, 14000.00, 118000.00, '2024-01-01'),
(3, 120000.00, 40000.00, 25000.00, 10000.00, 20000.00, 155000.00, '2024-01-01'),
(4, 75000.00, 25000.00, 15000.00, 6000.00, 9000.00, 100000.00, '2024-01-01'),
(5, 45000.00, 15000.00, 8000.00, 3500.00, 4500.00, 60000.00, '2024-01-01'),
(6, 48000.00, 16000.00, 9000.00, 3800.00, 5200.00, 64000.00, '2024-01-01'),
(7, 95000.00, 32000.00, 22000.00, 8500.00, 15500.00, 125000.00, '2024-01-01'),
(8, 105000.00, 35000.00, 24000.00, 9200.00, 17800.00, 137000.00, '2024-01-01');

-- 6. SEED LEAVE BALANCES (Current Year 2026 / 2025)
INSERT INTO `leave_balances` (`user_id`, `leave_type_id`, `year`, `accrued_days`, `used_days`, `remaining_days`) VALUES
(4, 1, 2026, 18.0, 3.0, 15.0),
(4, 2, 2026, 12.0, 2.0, 10.0),
(4, 3, 2026, 10.0, 1.0, 9.0),
(4, 5, 2026, 3.0, 0.0, 3.0),
(5, 1, 2026, 18.0, 5.0, 13.0),
(5, 2, 2026, 12.0, 4.0, 8.0),
(5, 3, 2026, 10.0, 0.0, 10.0),
(3, 1, 2026, 18.0, 4.0, 14.0),
(3, 2, 2026, 12.0, 1.0, 11.0),
(3, 3, 2026, 10.0, 2.0, 8.0),
(2, 1, 2026, 18.0, 2.0, 16.0),
(2, 2, 2026, 12.0, 3.0, 9.0),
(1, 1, 2026, 18.0, 0.0, 18.0);

-- 7. SEED COMPANY HOLIDAYS
INSERT INTO `holidays` (`name`, `date`, `is_recurring`, `description`, `type`) VALUES
('New Year Celebration', '2026-01-01', 1, 'Global official holiday for New Year', 'NATIONAL'),
('Republic Day', '2026-01-26', 1, 'National holiday', 'NATIONAL'),
('Spring Tech Break', '2026-03-20', 0, 'Company-wide innovation and wellness break', 'COMPANY'),
('Labor Day', '2026-05-01', 1, 'International Workers Day', 'NATIONAL'),
('Independence Day', '2026-08-15', 1, 'National Independence holiday', 'NATIONAL'),
('Autumn Festival', '2026-10-12', 0, 'Company celebration event', 'COMPANY'),
('Year End Holidays', '2026-12-25', 1, 'Christmas and seasonal holiday', 'NATIONAL');

-- 8. SEED ATTENDANCE RECORDS (Past 7 days)
INSERT INTO `attendance` (`user_id`, `date`, `check_in`, `check_out`, `total_hours`, `status`, `notes`) VALUES
(4, '2026-08-16', '09:02:00', '18:15:00', 9.22, 'PRESENT', 'On-site Office'),
(4, '2026-08-17', '08:58:00', '17:30:00', 8.53, 'PRESENT', 'Remote sync'),
(4, '2026-08-18', '09:15:00', '18:30:00', 9.25, 'PRESENT', 'Sprint Planning meeting'),
(4, '2026-08-19', '09:00:00', '13:30:00', 4.50, 'HALF_DAY', 'Dentist appointment in afternoon'),
(4, '2026-08-20', '08:55:00', '18:05:00', 9.17, 'PRESENT', 'Code reviews completed'),
(4, '2026-08-21', '09:05:00', '18:10:00', 9.08, 'PRESENT', 'Demo deployment ready'),
(5, '2026-08-21', '09:12:00', '18:00:00', 8.80, 'PRESENT', 'Frontend UI fixes'),
(3, '2026-08-21', '08:45:00', '18:30:00', 9.75, 'PRESENT', 'Architecture discussion'),
(2, '2026-08-21', '09:00:00', '17:45:00', 8.75, 'PRESENT', 'Onboarding review');

-- 9. SEED LEAVE REQUESTS
INSERT INTO `leave_requests` (`id`, `user_id`, `leave_type_id`, `start_date`, `end_date`, `total_days`, `is_half_day`, `reason`, `status`, `approver_id`, `approver_comments`, `approved_at`) VALUES
(1, 4, 1, '2026-09-02', '2026-09-05', 4.0, 0, 'Family trip and personal retreat', 'PENDING', 3, NULL, NULL),
(2, 4, 2, '2026-08-10', '2026-08-11', 2.0, 0, 'Attending family wedding ceremony', 'APPROVED', 3, 'Approved. Have a wonderful time!', '2026-08-08 10:30:00'),
(3, 5, 3, '2026-08-04', '2026-08-04', 1.0, 0, 'Viral fever recovery', 'APPROVED', 3, 'Get well soon Liam.', '2026-08-04 09:15:00'),
(4, 6, 1, '2026-09-15', '2026-09-18', 4.0, 0, 'Annual travel break', 'PENDING', 2, NULL, NULL);

-- 10. SEED PAYROLL RECORDS
INSERT INTO `payroll_records` (`user_id`, `month`, `year`, `basic_salary`, `hra`, `allowances`, `pf_deduction`, `tax_deduction`, `other_deductions`, `net_salary`, `working_days`, `days_present`, `payment_status`, `payment_date`, `generated_by`) VALUES
(4, 7, 2026, 75000.00, 25000.00, 15000.00, 6000.00, 9000.00, 0.00, 100000.00, 22, 22, 'PAID', '2026-07-31', 2),
(4, 6, 2026, 75000.00, 25000.00, 15000.00, 6000.00, 9000.00, 0.00, 100000.00, 21, 21, 'PAID', '2026-06-30', 2),
(5, 7, 2026, 45000.00, 15000.00, 8000.00, 3500.00, 4500.00, 0.00, 60000.00, 22, 22, 'PAID', '2026-07-31', 2),
(3, 7, 2026, 120000.00, 40000.00, 25000.00, 10000.00, 20000.00, 0.00, 155000.00, 22, 22, 'PAID', '2026-07-31', 2);

-- 11. SEED ONBOARDING TASKS
INSERT INTO `onboarding_tasks` (`user_id`, `title`, `category`, `is_completed`, `completed_at`, `due_date`, `assigned_by`) VALUES
(5, 'Submit signed Offer Letter & NDA', 'DOCUMENTATION', 1, '2023-08-01 11:00:00', '2023-08-05', 2),
(5, 'Setup Corporate Email & Slack Workspace', 'IT_SETUP', 1, '2023-08-01 14:00:00', '2023-08-03', 2),
(5, 'Engineering Environment & GitHub Repo Access', 'IT_SETUP', 1, '2023-08-02 10:00:00', '2023-08-04', 3),
(5, 'Review Company Code of Conduct & HR Policies', 'HR_ORIENTATION', 1, '2023-08-03 16:00:00', '2023-08-07', 2),
(5, '1-on-1 Mentorship & 30-Day Goal Alignment', 'MANAGER_MEET', 0, NULL, '2026-09-01', 3);

-- 12. SEED NOTIFICATIONS
INSERT INTO `notifications` (`user_id`, `title`, `message`, `type`, `is_read`, `link`) VALUES
(4, 'Leave Request Submitted', 'Your leave request for Sep 02 - Sep 05 has been sent to Marcus Vance for approval.', 'LEAVE', 0, '/leaves'),
(3, 'Pending Leave Approval', 'Elena Rostova has requested 4 days of Paid Annual Leave.', 'LEAVE', 0, '/leaves'),
(4, 'July 2026 Payslip Generated', 'Your monthly salary payslip of ₹1,00,000 is available for download.', 'PAYROLL', 1, '/payroll'),
(4, 'Welcome to Odoo HRMS Pro', 'Explore your profile, mark attendance, and manage time-offs easily.', 'SYSTEM', 1, '/dashboard');

-- 13. SEED AUDIT LOGS
INSERT INTO `audit_logs` (`user_id`, `user_name`, `action`, `entity_type`, `entity_id`, `details`, `ip_address`) VALUES
(2, 'Sophia Alvarez (HR)', 'SALARY_UPDATED', 'USER', 4, 'Updated salary structure for Elena Rostova to ₹1,00,000 Net.', '192.168.1.10'),
(3, 'Marcus Vance (Manager)', 'LEAVE_APPROVED', 'LEAVE_REQUEST', 2, 'Approved Casual Leave for Elena Rostova (2 days).', '192.168.1.15'),
(2, 'Sophia Alvarez (HR)', 'PAYROLL_GENERATED', 'PAYROLL', 1, 'Batch payroll executed for July 2026 across all departments.', '192.168.1.10');

SET FOREIGN_KEY_CHECKS = 1;
