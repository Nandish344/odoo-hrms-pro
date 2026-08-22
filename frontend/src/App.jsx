import React, { useState } from 'react';
import { useAuth } from './context/AuthContext';
import { Layout } from './components/layout/Layout';
import { Login } from './pages/auth/Login';
import { Register } from './pages/auth/Register';
import { Dashboard } from './pages/dashboard/Dashboard';
import { EmployeeList } from './pages/employees/EmployeeList';
import { EmployeeDetail } from './pages/employees/EmployeeDetail';
import { AttendancePage } from './pages/attendance/AttendancePage';
import { LeavesPage } from './pages/leaves/LeavesPage';
import { PayrollPage } from './pages/payroll/PayrollPage';
import { HolidaysPage } from './pages/holidays/HolidaysPage';
import { OnboardingPage } from './pages/onboarding/OnboardingPage';
import { DocumentsPage } from './pages/documents/DocumentsPage';
import { ReportsPage } from './pages/reports/ReportsPage';
import { AuditLogPage } from './pages/audit/AuditLogPage';
import { LoadingSpinner } from './components/common/DataTable';
export function App() {
  const { user, loading } = useAuth();
  const [authView, setAuthView] = useState('login'); // 'login' or 'register'
  const [activePage, setActivePage] = useState('dashboard');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(null);
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-white">
        <div className="w-12 h-12 border-4 border-odoo-400 border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-xs font-semibold text-slate-400 tracking-wider uppercase">Loading Odoo HRMS Pro...</p>
      </div>
    );
  }
  // Unauthenticated Flow
  if (!user) {
    return authView === 'login' ? (
      <Login onSwitchToRegister={() => setAuthView('register')} />
    ) : (
       <Register onSwitchToLogin={() => setAuthView('login')} />
    );
  }
  // Authenticated Dashboard Layout
  const renderActivePage = () => {
    switch (activePage) {
      case 'dashboard':
        return <Dashboard setActivePage={setActivePage} />;
      case 'employees':
        return selectedEmployeeId ? (
          <EmployeeDetail
            employeeId={selectedEmployeeId}
            onBack={() => setSelectedEmployeeId(null)}
          />
        ) : (
          <EmployeeList onSelectEmployee={(id) => setSelectedEmployeeId(id)} />
        );
      case 'attendance':
        return <AttendancePage />;
      case 'leaves':
        return <LeavesPage />;
      case 'payroll':
        return <PayrollPage />;
      case 'holidays':
        return <HolidaysPage />;
      case 'onboarding':
        return <OnboardingPage />;
      case 'documents':
        return <DocumentsPage />;
      case 'reports':
        return <ReportsPage />;
      case 'audit':
        return <AuditLogPage />;
      default:
        return <Dashboard setActivePage={setActivePage} />;
    }
  };
  return (
    <Layout
      activePage={activePage}
      setActivePage={(page) => {
         <>
      <Layout
        activePage={activePage}
        setActivePage={(page) => {
          setSelectedEmployeeId(null);
          setActivePage(page);
        }}
      >
        {renderActivePage()}
      </Layout>
      <RoleSwitcher />
    </>
  );
}
export default App;
