import React from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard,
  Users,
  Clock,
  CalendarCheck,
  CreditCard,
  Network,
  CalendarDays,
  CheckSquare,
  FileText,
  BarChart3,
  ShieldCheck,
  Sparkles
} from 'lucide-react';

export const Sidebar = ({ activePage, setActivePage, isOpen, onClose }) => {
  const { user } = useAuth();
  const isHrOrAdmin = ['ADMIN', 'HR'].includes(user?.role);
  const isManager = user?.role === 'MANAGER';

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, access: 'ALL' },
    { id: 'employees', label: 'Employees Directory', icon: Users, access: 'ALL' },
    { id: 'attendance', label: 'Attendance Logs', icon: Clock, access: 'ALL' },
    { id: 'leaves', label: 'Leaves & Time-Off', icon: CalendarCheck, access: 'ALL' },
    { id: 'payroll', label: 'Payroll & Payslips', icon: CreditCard, access: 'ALL' },
    { id: 'org', label: 'Org Chart & Hierarchy', icon: Network, access: 'ALL' },
    { id: 'holidays', label: 'Holiday Calendar', icon: CalendarDays, access: 'ALL' },
    { id: 'onboarding', label: 'Onboarding & Exit', icon: CheckSquare, access: 'ALL' },
    { id: 'documents', label: 'Document Vault', icon: FileText, access: 'ALL' },
    { id: 'reports', label: 'Reports & Export', icon: BarChart3, access: isHrOrAdmin ? 'ALL' : 'ADMIN_HR' },
    { id: 'audit', label: 'Audit Trail & Logs', icon: ShieldCheck, access: isHrOrAdmin ? 'ALL' : 'ADMIN_HR' },
  ];

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-slate-900/50 z-40 md:hidden backdrop-blur-sm"
        />
      )}

      <aside
        className={`fixed md:static inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200/80 flex flex-col transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center gap-3 px-6 border-b border-slate-200/80">
          <div className="w-9 h-9 rounded-xl gradient-odoo flex items-center justify-center text-white font-bold text-lg shadow-md shadow-odoo-500/20">
            O
          </div>
          <div>
            <h1 className="font-extrabold text-slate-800 text-base leading-tight tracking-tight">
              Odoo HRMS <span className="text-odoo-600 text-xs px-1.5 py-0.5 rounded-md bg-odoo-50 border border-odoo-200">PRO</span>
            </h1>
            <p className="text-[10px] text-slate-400 font-medium tracking-wide">Enterprise Edition</p>
          </div>
        </div>

        {/* Navigation Links */}
        <div className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {menuItems.map((item) => {
            if (item.access === 'ADMIN_HR' && !isHrOrAdmin) return null;
            const Icon = item.icon;
            const isActive = activePage === item.id;

            return (
              <button
                key={item.id}
                onClick={() => {
                  setActivePage(item.id);
                  if (onClose) onClose();
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150 ${
                  isActive
                    ? 'bg-odoo-600 text-white shadow-md shadow-odoo-600/25'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Hackathon Badge Card */}
        <div className="p-3 m-3 bg-gradient-to-br from-odoo-50 to-purple-50 rounded-2xl border border-odoo-100 text-xs">
          <div className="flex items-center gap-2 text-odoo-700 font-bold">
            <Sparkles className="w-4 h-4 text-odoo-600" />
            <span>Odoo Hackathon 2026</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Judge-ready system with instant role switching & complete audit trail.
          </p>
        </div>
      </aside>
    </>
  );
};
