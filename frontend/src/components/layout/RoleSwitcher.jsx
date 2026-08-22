import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNotify } from '../../context/NotificationContext';
import { Shield, Sparkles, RefreshCw } from 'lucide-react';
import confetti from 'canvas-confetti';

export const RoleSwitcher = () => {
  const { user, quickSwitchRole } = useAuth();
  const { notifySuccess, notifyError } = useNotify();
  const [switching, setSwitching] = useState(false);

  const roles = [
    { role: 'ADMIN', label: 'Admin (CEO)', email: 'admin@odoo-hrms.local', color: 'bg-purple-600' },
    { role: 'HR', label: 'HR Head', email: 'hr@odoo-hrms.local', color: 'bg-pink-600' },
    { role: 'MANAGER', label: 'Eng Manager', email: 'manager@odoo-hrms.local', color: 'bg-blue-600' },
    { role: 'EMPLOYEE', label: 'Dev (Employee)', email: 'employee@odoo-hrms.local', color: 'bg-emerald-600' }
  ];

  const handleSwitch = async (r) => {
    if (user?.role === r.role) return;
    try {
      setSwitching(true);
      await quickSwitchRole(r.role);
      notifySuccess(`Switched perspective to ${r.label}!`);
      confetti({
        particleCount: 40,
        spread: 60,
        origin: { y: 0.9 }
      });
    } catch (err) {
      notifyError('Failed to switch role: ' + err.message);
    } finally {
      setSwitching(false);
    }
  };

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 bg-slate-900/90 text-white backdrop-blur-md px-4 py-2.5 rounded-full shadow-2xl border border-slate-700/80 flex items-center gap-2 max-w-[95vw] overflow-x-auto">
      <div className="flex items-center gap-1.5 text-xs font-bold text-odoo-300 pr-2 border-r border-slate-700 shrink-0">
        <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-spin" />
        <span className="hidden sm:inline">Demo Switcher:</span>
      </div>

      <div className="flex items-center gap-1.5">
        {roles.map((r) => {
          const isCurrent = user?.role === r.role;
          return (
            <button
              key={r.role}
              onClick={() => handleSwitch(r)}
              disabled={switching}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-all shrink-0 flex items-center gap-1.5 ${
                isCurrent
                  ? `${r.color} text-white shadow-md ring-2 ring-white/40 scale-105`
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
              }`}
            >
              {switching && isCurrent && <RefreshCw className="w-3 h-3 animate-spin" />}
              <span>{r.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
