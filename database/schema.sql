-- ============================================================================
-- Odoo HRMS Pro - Enterprise Database Schema
-- Database: MySQL 8.0+
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `odoo_hrms` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `odoo_hrms`;

-- Disable foreign key checks during setup
SET FOREIGN_KEY_CHECKS = 0;

-- 1. DEPARTMENTS
DROP TABLE IF EXISTS `departments`;
CREATE TABLE `departments` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `name` VARCHAR(100) NOT NULL UNIQUE,
    `code` VARCHAR(20) NOT NULL UNIQUE,
    `description` TEXT,
    `manager_id` INT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. DESIGNATIONS / JOB ROLES
DROP TABLE IF EXISTS `designations`;
CREATE TABLE `designations` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `department_id` INT NOT NULL,
    `title` VARCHAR(100) NOT NULL,
    `salary_band_min` DECIMAL(12, 2) DEFAULT 0.00,
    `salary_band_max` DECIMAL(12, 2) DEFAULT 0.00,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 3. USERS / EMPLOYEES
DROP TABLE IF EXISTS `users`;
CREATE TABLE `users` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `employee_id` VARCHAR(20) NOT NULL UNIQUE,
    `first_name` VARCHAR(50) NOT NULL,
    `last_name` VARCHAR(50) NOT NULL,
    `email` VARCHAR(100) NOT NULL UNIQUE,
    `password_hash` VARCHAR(255) NOT NULL,
    `role` ENUM('ADMIN', 'HR', 'MANAGER', 'EMPLOYEE') DEFAULT 'EMPLOYEE',
    `department_id` INT NULL,
    `designation_id` INT NULL,
    `reporting_manager_id` INT NULL,
    `phone` VARCHAR(25) NULL,
    `joining_date` DATE NOT NULL,
    `employment_status` ENUM('FULL_TIME', 'PART_TIME', 'PROBATION', 'INTERN', 'RESIGNED', 'TERMINATED') DEFAULT 'FULL_TIME',
    `avatar_url` VARCHAR(255) NULL,
    `email_verified` BOOLEAN DEFAULT TRUE,
    `verification_token` VARCHAR(100) NULL,
    `is_active` BOOLEAN DEFAULT TRUE,
    `address` TEXT NULL,
    `emergency_contact` VARCHAR(100) NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE SET NULL,
    FOREIGN KEY (`designation_id`) REFERENCES `designations`(`id`) ON DELETE SET NULL,
    FOREIGN KEY (`reporting_manager_id`) REFERENCES `users`(`id`) ON DELETE SET NULL,
    INDEX `idx_users_role` (`role`),
    INDEX `idx_users_dept` (`department_id`),
    INDEX `idx_users_status` (`employment_status`)
) ENGINE=InnoDB;

-- Add circular foreign key for department manager
ALTER TABLE `departments` ADD CONSTRAINT `fk_dept_manager` FOREIGN KEY (`manager_id`) REFERENCES `users`(`id`) ON DELETE SET NULL;

-- 4. SALARY STRUCTURES
DROP TABLE IF EXISTS `salary_structures`;
CREATE TABLE `salary_structures` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `user_id` INT NOT NULL UNIQUE,
    `basic_salary` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    `hra` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    `allowances` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    `pf_deduction` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    `tax_deduction` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    `net_salary` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    `currency` VARCHAR(10) DEFAULT 'INR',
    `effective_date` DATE NOT NULL,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 5. ATTENDANCE
DROP TABLE IF EXISTS `attendance`;
CREATE TABLE `attendance` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `user_id` INT NOT NULL,
    `date` DATE NOT NULL,
    `check_in` TIME NULL,
    `check_out` TIME NULL,
    `total_hours` DECIMAL(4, 2) DEFAULT 0.00,
    `status` ENUM('PRESENT', 'ABSENT', 'HALF_DAY', 'ON_LEAVE') DEFAULT 'PRESENT',
    `notes` VARCHAR(255) NULL,
    `ip_address` VARCHAR(50) NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
    UNIQUE KEY `uk_user_date` (`user_id`, `date`),
    INDEX `idx_attendance_date` (`date`),
    INDEX `idx_attendance_user_date` (`user_id`, `date`)
) ENGINE=InnoDB;

-- 6. LEAVE TYPES
DROP TABLE IF EXISTS `leave_types`;
CREATE TABLE `leave_types` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `name` VARCHAR(50) NOT NULL UNIQUE,
    `code` VARCHAR(10) NOT NULL UNIQUE,
    `max_days_per_year` INT NOT NULL DEFAULT 12,
    `is_paid` BOOLEAN DEFAULT TRUE,
    `description` VARCHAR(255) NULL,
    `color_code` VARCHAR(20) DEFAULT '#4F46E5'
) ENGINE=InnoDB;

-- 7. LEAVE BALANCES
DROP TABLE IF EXISTS `leave_balances`;
CREATE TABLE `leave_balances` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `user_id` INT NOT NULL,
    `leave_type_id` INT NOT NULL,
    `year` INT NOT NULL,
    `accrued_days` DECIMAL(4, 1) NOT NULL DEFAULT 0.0,
    `used_days` DECIMAL(4, 1) NOT NULL DEFAULT 0.0,
    `remaining_days` DECIMAL(4, 1) NOT NULL DEFAULT 0.0,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`leave_type_id`) REFERENCES `leave_types`(`id`) ON DELETE CASCADE,
    UNIQUE KEY `uk_user_leave_year` (`user_id`, `leave_type_id`, `year`)
) ENGINE=InnoDB;

-- 8. LEAVE REQUESTS
DROP TABLE IF EXISTS `leave_requests`;
CREATE TABLE `leave_requests` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `user_id` INT NOT NULL,
    `leave_type_id` INT NOT NULL,
    `start_date` DATE NOT NULL,
    `end_date` DATE NOT NULL,
    `total_days` DECIMAL(4, 1) NOT NULL,
    `is_half_day` BOOLEAN DEFAULT FALSE,
    `reason` TEXT NOT NULL,
    `status` ENUM('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED') DEFAULT 'PENDING',
    `approver_id` INT NULL,
    `approver_comments` TEXT NULL,
    `approved_at` TIMESTAMP NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`leave_type_id`) REFERENCES `leave_types`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`approver_id`) REFERENCES `users`(`id`) ON DELETE SET NULL,
    INDEX `idx_leave_status` (`status`),
    INDEX `idx_leave_user` (`user_id`)
) ENGINE=InnoDB;

-- 9. COMPANY HOLIDAYS
DROP TABLE IF EXISTS `holidays`;
CREATE TABLE `holidays` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `name` VARCHAR(100) NOT NULL,
    `date` DATE NOT NULL,
    `is_recurring` BOOLEAN DEFAULT FALSE,
    `description` VARCHAR(255) NULL,
    `type` ENUM('NATIONAL', 'COMPANY', 'OPTIONAL') DEFAULT 'COMPANY',
    UNIQUE KEY `uk_holiday_date` (`date`, `name`)
) ENGINE=InnoDB;

-- 10. PAYROLL RECORDS
DROP TABLE IF EXISTS `payroll_records`;
CREATE TABLE `payroll_records` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `user_id` INT NOT NULL,
    `month` INT NOT NULL,
    `year` INT NOT NULL,
    `basic_salary` DECIMAL(12, 2) NOT NULL,
    `hra` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    `allowances` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    `pf_deduction` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    `tax_deduction` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    `other_deductions` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    `net_salary` DECIMAL(12, 2) NOT NULL,
    `working_days` INT DEFAULT 22,
    `days_present` INT DEFAULT 22,
    `payment_status` ENUM('PENDING', 'PAID', 'PROCESSING') DEFAULT 'PAID',
    `payment_date` DATE NULL,
    `payslip_file_url` VARCHAR(255) NULL,
    `generated_by` INT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`generated_by`) REFERENCES `users`(`id`) ON DELETE SET NULL,
    UNIQUE KEY `uk_user_payroll_month` (`user_id`, `month`, `year`)
) ENGINE=InnoDB;

-- 11. DOCUMENTS
DROP TABLE IF EXISTS `documents`;
CREATE TABLE `documents` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `user_id` INT NOT NULL,
    `document_type` ENUM('ID_PROOF', 'RESUME', 'OFFER_LETTER', 'CONTRACT', 'CERTIFICATE', 'PAYSLIP', 'OTHER') NOT NULL,
    `title` VARCHAR(150) NOT NULL,
    `file_path` VARCHAR(255) NOT NULL,
    `file_size` INT DEFAULT 0,
    `file_ext` VARCHAR(10) DEFAULT 'pdf',
    `verification_status` ENUM('PENDING', 'VERIFIED', 'REJECTED') DEFAULT 'PENDING',
    `verified_by` INT NULL,
    `comments` VARCHAR(255) NULL,
    `uploaded_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`verified_by`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 12. ONBOARDING TASKS
DROP TABLE IF EXISTS `onboarding_tasks`;
CREATE TABLE `onboarding_tasks` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `user_id` INT NOT NULL,
    `title` VARCHAR(150) NOT NULL,
    `category` ENUM('DOCUMENTATION', 'IT_SETUP', 'HR_ORIENTATION', 'TRAINING', 'MANAGER_MEET') NOT NULL,
    `is_completed` BOOLEAN DEFAULT FALSE,
    `completed_at` TIMESTAMP NULL,
    `due_date` DATE NULL,
    `assigned_by` INT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`assigned_by`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 13. EXIT CLEARANCES / OFFBOARDING
DROP TABLE IF EXISTS `exit_clearances`;
CREATE TABLE `exit_clearances` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `user_id` INT NOT NULL UNIQUE,
    `resignation_date` DATE NOT NULL,
    `last_working_date` DATE NOT NULL,
    `reason` TEXT NOT NULL,
    `it_clearance` BOOLEAN DEFAULT FALSE,
    `hr_clearance` BOOLEAN DEFAULT FALSE,
    `finance_clearance` BOOLEAN DEFAULT FALSE,
    `department_clearance` BOOLEAN DEFAULT FALSE,
    `status` ENUM('INITIATED', 'PENDING_CLEARANCE', 'COMPLETED', 'WITHDRAWN') DEFAULT 'INITIATED',
    `remarks` TEXT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 14. IN-APP NOTIFICATIONS
DROP TABLE IF EXISTS `notifications`;
CREATE TABLE `notifications` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `user_id` INT NOT NULL,
    `title` VARCHAR(150) NOT NULL,
    `message` TEXT NOT NULL,
    `type` ENUM('LEAVE', 'ATTENDANCE', 'PAYROLL', 'ONBOARDING', 'SYSTEM', 'ANNOUNCEMENT') DEFAULT 'SYSTEM',
    `is_read` BOOLEAN DEFAULT FALSE,
    `link` VARCHAR(255) NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
    INDEX `idx_notif_user_read` (`user_id`, `is_read`)
) ENGINE=InnoDB;

-- 15. AUDIT LOGS / COMPLIANCE TRAIL
DROP TABLE IF EXISTS `audit_logs`;
CREATE TABLE `audit_logs` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `user_id` INT NULL,
    `user_name` VARCHAR(100) NULL,
    `action` VARCHAR(100) NOT NULL,
    `entity_type` VARCHAR(50) NOT NULL,
    `entity_id` INT NULL,
    `details` TEXT NULL,
    `ip_address` VARCHAR(50) NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL,
    INDEX `idx_audit_entity` (`entity_type`, `entity_id`),
    INDEX `idx_audit_created` (`created_at`)
) ENGINE=InnoDB;

SET FOREIGN_KEY_CHECKS = 1;
