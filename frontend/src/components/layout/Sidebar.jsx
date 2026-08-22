import React from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard,
  Users,
  Clock,
  CalendarCheck,
  CreditCard,
  CalendarDays,
  CheckSquare,
  FileText,
  BarChart3,
  ShieldCheck,
  X
} from 'lucide-react';

export const Sidebar = ({ activePage, setActivePage, isOpen, onClose }) => {
  const { user } = useAuth();
  const isHrOrAdmin = ['ADMIN', 'HR'].includes(user?.role);

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, access: 'ALL' },
    { id: 'employees', label: 'Employees Directory', icon: Users, access: 'ALL' },
    { id: 'attendance', label: 'Attendance Logs', icon: Clock, access: 'ALL' },
    { id: 'leaves', label: 'Leaves & Time-Off', icon: CalendarCheck, access: 'ALL' },
    { id: 'payroll', label: 'Payroll & Payslips', icon: CreditCard, access: 'ALL' },
    { id: 'holidays', label: 'Holiday Calendar', icon: CalendarDays, access: 'ALL' },
    { id: 'onboarding', label: 'Onboarding & Exit', icon: CheckSquare, access: 'ALL' },
    { id: 'documents', label: 'Document Vault', icon: FileText, access: 'ALL' },
    { id: 'reports', label: 'Reports & Export', icon: BarChart3, access: isHrOrAdmin ? 'ALL' : 'ADMIN_HR' },
    { id: 'audit', label: 'Audit Trail & Logs', icon: ShieldCheck, access: isHrOrAdmin ? 'ALL' : 'ADMIN_HR' },
  ];


  const filteredMenuItems = menuItems.filter(item => {
    if (item.access === 'ALL') return true;
    if (item.access === 'ADMIN_HR') return isHrOrAdmin;
    return true;
  });

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-40 lg:hidden"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-slate-900 text-white flex flex-col transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } border-r border-slate-800 shadow-2xl lg:shadow-none shrink-0`}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center justify-between px-5 border-b border-slate-800/80 bg-slate-950/40">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-odoo-600 to-odoo-400 flex items-center justify-center shadow-lg shadow-odoo-900/40 ring-1 ring-white/20">
              <span className="font-black text-white text-lg tracking-tight">O</span>
            </div>
            <div>
              <h1 className="font-bold text-sm leading-tight text-white flex items-center gap-1.5">
                Odoo HRMS <span className="text-[10px] uppercase font-extrabold bg-gradient-to-r from-odoo-400 to-pink-400 text-transparent bg-clip-text">Pro</span>
              </h1>
              <p className="text-[10px] text-slate-400 font-medium">Workforce Management</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="lg:hidden p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* User Card */}
        <div className="p-3.5 mx-3 my-3 rounded-xl bg-slate-800/60 border border-slate-700/60 flex items-center gap-3">
          <img
            src={user?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.first_name || 'User'}`}
            alt=""
            className="w-10 h-10 rounded-xl object-cover bg-slate-700 ring-2 ring-odoo-500/40 shrink-0"
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-white truncate">{user?.first_name} {user?.last_name}</p>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="inline-block px-1.5 py-0.5 rounded text-[9px] font-bold bg-odoo-600/30 text-odoo-300 border border-odoo-500/30 uppercase tracking-wider">
                {user?.role || 'Employee'}
              </span>
            </div>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
          {filteredMenuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActivePage(item.id);
                  if (onClose) onClose();
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-odoo-600 text-white shadow-lg shadow-odoo-700/40 font-semibold'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="p-3.5 border-t border-slate-800/80 bg-slate-950/30 text-center">
          <p className="text-[10px] text-slate-500 font-medium">Odoo Hackathon 2026</p>
        </div>
      </aside>
    </>
  );
};

