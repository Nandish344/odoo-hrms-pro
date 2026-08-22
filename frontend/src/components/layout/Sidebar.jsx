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
