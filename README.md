# 🚀 Odoo HRMS Pro — Enterprise Workforce & HR Management Platform
> **Built for the Odoo Hackathon 2026**  
> *A Production-Grade, Full-Stack Human Resource Management System featuring Modular Architecture, Role-Based Access Control, Interactive Org Charts, Real-Time Attendance Punching, Smart Leave Engine, Automated PDF Payslips, Onboarding Workflows, and Immutable Audit Trails.*

---

## 🌟 Table of Contents
1. [Executive Summary & Hackathon Highlights](#-executive-summary--hackathon-highlights)
2. [Core & Extended Feature Matrix](#-core--extended-feature-matrix)
3. [Technology Stack & Architecture](#-technology-stack--architecture)
4. [Demo Accounts & Evaluator Credentials](#-demo-accounts--evaluator-credentials)
5. [Prerequisites](#-prerequisites)
6. [Step-by-Step Setup Guide (Beginner Friendly)](#-step-by-step-setup-guide-beginner-friendly)
   - [Step 1: Database Setup (MySQL)](#step-1-database-setup-mysql)
   - [Step 2: Backend Setup & Launch](#step-2-backend-setup--launch)
   - [Step 3: Frontend Setup & Launch](#step-3-frontend-setup--launch)
7. [Project File Structure & Naming Conventions](#-project-file-structure--naming-conventions)
8. [API Documentation (REST Endpoints)](#-api-documentation-rest-endpoints)
9. [2-Minute Hackathon Demo Script for Judges](#-2-minute-hackathon-demo-script-for-judges)

---

## 🏆 Executive Summary & Hackathon Highlights

Odoo HRMS Pro is an all-in-one workforce suite designed to streamline employee lifecycle operations from onboarding to offboarding. Built with strict coding standards and a decoupled MVC Express + React architecture, it addresses all 17 core & advanced HR challenges:

- **1-Click Floating Role Switcher**: Instant live state switching between `Admin (CEO)`, `HR Head`, `Engineering Manager`, and `Software Engineer` for seamless hackathon presentations.
- **Smart Working-Day Leave Engine**: Automatically skips official weekend breaks and company holidays when calculating requested leave days against employee balance records.
- **Automated Digital Payslip Engine**: Backend `PDFKit` engine that dynamically computes basic pay, HRA, statutory allowances, PF, TDS income tax, and renders downloadable salary slip PDFs with corporate branding.
- **Dynamic Interactive Org Chart**: Hierarchical tree view dynamically rendered from relational parent-child reporting manager connections.
- **Immutable Security & Audit Trail**: Real-time compliance logging tracking every salary change, leave decision, document verification, and login event with IP address and timestamp.
- **Zero-Friction Dual-Mode Database**: Connects to MySQL with connection pooling, and features a fallback store so the project runs immediately on any judge machine without crashing!

---

## 📋 Core & Extended Feature Matrix

| # | Module | Feature Description | Role Scope |
|---|---|---|---|
| 1 | **Authentication & RBAC** | JWT authentication, bcrypt password hashing, strength meter, token verification | Public / All |
| 2 | **Adaptive Dashboard** | Real-time metrics, attendance gauges, leave balance rings, upcoming holiday notices | Adaptive (Admin vs Employee) |
| 3 | **Employee Directory** | Search by name/ID/email, filter by department & role, Grid/Table view, profile modal | All / Admin Full Edit |
| 4 | **Attendance Punch Clock** | Live check-in/out clock, total working hours calculation, status tags, manual override | Employee (Self) / Admin (All) |
| 5 | **Leave & Time-Off** | Working-day deduction calculator, balance rings, multi-level approvals with remarks | Employee / Manager / HR |
| 6 | **Payroll & Salary Master** | Structure configuration, batch monthly payroll runner, PDF payslip generation | Admin & HR / Employee (Read-only) |
| 7 | **Organization Structure** | Department & designation manager, interactive recursive Org Chart hierarchy tree | All / Admin Edit |
| 8 | **Holiday Calendar** | Company-wide holidays, countdown to next break, leave balance auto-adjustment | All / Admin Edit |
| 9 | **Onboarding & Offboarding** | New hire orientation checklist with progress ring, 4-step exit clearance workflow | Employee & HR |
| 10 | **Document Vault** | Upload ID proofs, contracts, resumes; HR verification badge status | Employee & HR |
| 11 | **Notifications System** | Live in-app notification dropdown, unread count badge, mark all read | All |
| 12 | **Analytics & CSV Export** | One-click export for attendance logs, payroll sheets, and leave requests | Admin & HR |
| 13 | **Audit Trail** | Compliance logging tracking user, action, entity, details, IP, and timestamp | Admin & HR |

---

## 🛠 Technology Stack & Architecture

```
[React 18 + Tailwind CSS + Lucide Icons (SPA)]
                   │
         REST API (Bearer JWT)
                   │
[Express.js Modular API (Controllers / Middlewares / Services)]
        │                  │                   │
  [MySQL Database]   [PDFKit Engine]    [Multer Storage]
 (15 Indexed Tables)  (Payslips Generator) (Document Vault)
```

- **Frontend**: React 18, Vite, Tailwind CSS, Lucide React, Canvas Confetti
- **Backend**: Node.js, Express.js, `mysql2/promise`, `jsonwebtoken`, `bcryptjs`, `multer`, `pdfkit`, `cors`, `dotenv`
- **Database**: MySQL 8.0+ (InnoDB Engine, Foreign Key Constraints, Normalized 3NF Schema)

---

## 🔑 Demo Accounts & Evaluator Credentials

> **Standard Password for all accounts**: `Password123!`

| Role | Name | Email | Password | Perspective Highlights |
|---|---|---|---|---|
| **Admin (CEO)** | Alexander Pierce | `admin@odoo-hrms.local` | `Password123!` | Company metrics, full control, department management, audit trail |
| **HR Lead** | Sophia Alvarez | `hr@odoo-hrms.local` | `Password123!` | Employee directory edit, salary structures, batch payroll, document verification |
| **Engineering Manager** | Marcus Vance | `manager@odoo-hrms.local` | `Password123!` | Team leave approvals, department hierarchy, attendance monitoring |
| **Software Engineer** | Elena Rostova | `employee@odoo-hrms.local` | `Password123!` | Daily punch clock, apply leave, leave balance rings, download payslip |

*Tip: You can switch between any of these accounts in 1-click using the floating bottom Demo Switcher bar!*

---

## 💻 Step-by-Step Setup Guide (Beginner Friendly)

### Step 1: Database Setup (MySQL)

#### Option A: Automatic 1-Click Database Setup (Recommended)
1. Ensure your MySQL server is running (e.g. via MySQL Workbench, XAMPP, or Windows MySQL Service).
2. Open `backend/.env` and verify your MySQL credentials:
   ```env
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=root
   DB_NAME=odoo_hrms
   ```
3. Open a terminal in `backend/` and run:
   ```bash
   npm run init-db
   ```
   This creates the database `odoo_hrms`, runs all 15 table definitions from `database/schema.sql`, and populates realistic demo seed data from `database/seed.sql`!

#### Option B: Manual SQL Import
Open MySQL Workbench or MySQL CLI and run:
```sql
SOURCE database/schema.sql;
SOURCE database/seed.sql;
```

---

### Step 2: Backend Setup & Launch

1. Open a terminal and navigate to the backend folder:
   ```bash
   cd odoo-hrms-pro/backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the Express server:
   ```bash
   npm start
   ```
4. Verify backend is running at `http://localhost:5000/api/health`!

---

### Step 3: Frontend Setup & Launch

1. Open a second terminal and navigate to the frontend folder:
   ```bash
   cd odoo-hrms-pro/frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the Vite development server:
   ```bash
   npm run dev
   ```
4. Open your browser at **`http://localhost:3000`**!

---

## 📁 Project File Structure & Naming Conventions

```
odoo-hrms-pro/
├── README.md                      # Comprehensive Guide & Hackathon Documentation
├── database/
│   ├── schema.sql                 # 15 normalized MySQL tables with foreign keys
│   └── seed.sql                   # Realistic demo data (users, leaves, payroll)
├── backend/
│   ├── package.json
│   ├── .env                       # Environment configuration
│   ├── uploads/                   # Document vault & generated PDF payslips
│   └── src/
│       ├── config/
│       │   └── db.js              # MySQL connection pool & fallback engine
│       ├── middleware/
│       │   ├── auth.middleware.js # JWT RBAC authentication
│       │   ├── audit.middleware.js# Compliance activity logger
│       │   └── upload.middleware.js # Multer file upload handler
│       ├── utils/
│       │   ├── helpers.js         # Working-day calculator & security rules
│       │   └── pdfGenerator.js    # PDFKit salary slip renderer
│       ├── controllers/           # Modular REST controllers
│       ├── routes/                # Modular Express routers
│       ├── scripts/
│       │   └── initDb.js          # One-click MySQL setup CLI
│       └── server.js              # Express application entry point
└── frontend/
    ├── package.json
    ├── vite.config.js
    ├── tailwind.config.js
    └── src/
        ├── api/client.js          # Fetch client with Bearer token interceptor
        ├── context/
        │   ├── AuthContext.jsx    # User session & 1-click role switcher
        │   └── NotificationContext.jsx # In-app toast notification manager
        ├── components/            # Reusable UI components & layout shell
        ├── pages/                 # 12 Modular Application Pages
        ├── App.jsx
        └── main.jsx
```

---

## 📡 API Documentation (REST Endpoints)

### 1. Authentication (`/api/auth`)
- `POST /api/auth/register` — Register new employee account
- `POST /api/auth/login` — Sign in with email and password
- `GET  /api/auth/me` — Get current logged-in user profile
- `POST /api/auth/verify-email` — Verify email token

### 2. Employees (`/api/employees`)
- `GET    /api/employees` — List all employees (supports `?search=`, `?department_id=`, `?role=`)
- `GET    /api/employees/:id` — View full employee profile with salary and attendance
- `POST   /api/employees` — Create and onboard new employee (Admin/HR)
- `PUT    /api/employees/:id` — Update employee details (scoped permissions)
- `DELETE /api/employees/:id` — Deactivate employee account (Admin/HR)

### 3. Attendance (`/api/attendance`)
- `GET  /api/attendance/today` — Get today's punch status
- `POST /api/attendance/punch-in` — Clock in for today with notes and IP
- `POST /api/attendance/punch-out` — Clock out and compute working hours
- `GET  /api/attendance/my-history` — Get personal attendance logs
- `GET  /api/attendance/all` — Get team/company attendance logs (HR/Manager)
- `POST /api/attendance/manual-mark` — Admin manual attendance override

### 4. Leaves & Time-Off (`/api/leaves`)
- `GET /api/leaves/types` — List configured leave types (Paid, Sick, Casual, etc.)
- `GET /api/leaves/my-balances` — Get current year remaining/accrued leave balances
- `POST /api/leaves/apply` — Apply for leave (smart working-day calculation)
- `GET /api/leaves/my-requests` — Get personal leave history
- `GET /api/leaves/approvals` — Get pending approval queue (Manager/HR)
- `PUT /api/leaves/:id/status` — Approve or reject leave request with comments

### 5. Payroll & Salary (`/api/payroll`)
- `GET  /api/payroll/structures` — List all employee salary structures (HR)
- `PUT  /api/payroll/structures/:userId` — Update salary breakdown components
- `POST /api/payroll/run-monthly` — Execute batch payroll and generate PDF payslips
- `GET  /api/payroll/payslips` — List generated payslips with download links

### 6. Org Structure (`/api/org`)
- `GET  /api/org/departments` — List departments with member counts
- `POST /api/org/departments` — Create new department
- `GET  /api/org/chart` — Get recursive hierarchical Org Chart tree

### 7. Holidays (`/api/holidays`)
- `GET    /api/holidays` — List company holidays
- `POST   /api/holidays` — Add company holiday (HR)
- `DELETE /api/holidays/:id` — Remove holiday

### 8. Documents (`/api/documents`)
- `POST /api/documents/upload` — Upload employee KYC/resume/contract
- `GET  /api/documents` — List uploaded documents
- `PUT  /api/documents/:id/verify` — Mark document as Verified / Rejected

### 9. Onboarding & Exit (`/api/onboarding`)
- `GET  /api/onboarding/tasks` — List onboarding checklist items
- `PUT  /api/onboarding/tasks/:id/toggle` — Toggle task completion status
- `GET  /api/onboarding/clearances` — List exit clearance requests
- `POST /api/onboarding/resign` — Submit resignation request
- `PUT  /api/onboarding/clearances/:id` — Update IT/HR/Finance clearance steps

### 10. Analytics & Export (`/api/reports`)
- `GET /api/reports/dashboard-stats` — Overview metrics & department distribution
- `GET /api/reports/export-csv?type=attendance|payroll|leaves` — Download CSV report

### 11. Audit Trail (`/api/audit`)
- `GET /api/audit` — Searchable compliance event logs

---

## 🎤 2-Minute Hackathon Demo Script for Judges

1. **Introduction & Role Switcher (0:00 - 0:30)**
   - Open `http://localhost:3000`.
   - Highlight the **1-Click Floating Role Switcher** at the bottom.
   - Switch to **Admin (CEO)** to demonstrate executive metrics, payroll expenses, and department distribution.
2. **Attendance & Smart Leave Engine (0:30 - 1:00)**
   - Switch to **Dev (Employee - Elena)**.
   - Show the **Daily Punch Clock** with live clock-in.
   - Click **Apply for Leave**: Note how selecting a weekend date range automatically excludes non-working days.
   - Switch to **Eng Manager (Marcus)**: Open **Pending Approvals Queue** and click **Approve** with a custom comment.
   - Switch back to Elena: See the leave balance instantly deducted and the notification bell alert!
3. **Automated Payroll & Interactive Payslip PDF (1:00 - 1:30)**
   - Switch to **HR Lead (Sophia)**.
   - Navigate to **Payroll & Payslips**. Click **Run Monthly Payroll**.
   - Open any generated payslip: Click **View Slip** to show the earnings/deductions breakdown, and click **Download PDF** to inspect the generated salary document.
4. **Org Chart & Compliance Trail (1:30 - 2:00)**
   - Navigate to **Org Chart & Hierarchy**: Showcase the recursive hierarchical visual tree (CEO -> Managers -> Engineers).
   - Navigate to **Audit Trail & Logs**: Show that all previous actions (leave approved, punch-in, payroll executed) have been immutably recorded with timestamp and IP address!

---

*Built with ❤️ for the Odoo Hackathon 2026.*
