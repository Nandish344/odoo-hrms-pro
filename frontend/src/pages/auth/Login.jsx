import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNotify } from '../../context/NotificationContext';
import { LogIn, Lock, Mail, Sparkles, ArrowRight, Shield } from 'lucide-react';
import confetti from 'canvas-confetti';

export const Login = ({ onSwitchToRegister }) => {
  const { login, quickSwitchRole } = useAuth();
  const { notifySuccess, notifyError } = useNotify();

  const [email, setEmail] = useState('admin@odoo-hrms.local');
  const [password, setPassword] = useState('Password123!');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      notifySuccess('Welcome to Odoo HRMS Pro!');
      confetti({ particleCount: 50, spread: 60 });
    } catch (err) {
      notifyError(err.message || 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (role) => {
    setLoading(true);
    try {
      await quickSwitchRole(role);
      notifySuccess(`Logged in as ${role}!`);
      confetti({ particleCount: 50, spread: 60 });
    } catch (err) {
      notifyError(err.message || 'Demo login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center p-4 relative overflow-hidden">
      {/* Background Glows */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-odoo-600/20 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-600/15 rounded-full blur-3xl pointer-events-none"></div>

      <div className="w-full max-w-md bg-slate-900/90 backdrop-blur-xl border border-slate-800 rounded-3xl p-8 shadow-2xl relative z-10">
        {/* Brand Header */}
        <div className="text-center mb-6">
          <div className="w-14 h-14 rounded-2xl gradient-odoo mx-auto flex items-center justify-center text-white text-2xl font-bold shadow-lg shadow-odoo-500/30 mb-3">
            O
          </div>
          <h2 className="text-2xl font-black text-white tracking-tight">Odoo HRMS Pro</h2>
          <p className="text-xs text-slate-400 mt-1">Enterprise Human Resource Management Suite</p>
        </div>

        {/* Demo Fast Login Bar */}
        <div className="mb-6 bg-slate-800/80 rounded-2xl p-3 border border-slate-700">
          <div className="flex items-center gap-1.5 text-xs font-bold text-amber-400 mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Hackathon Judge Quick-Login:</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleDemoLogin('ADMIN')}
              className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-purple-600/20 text-purple-300 border border-purple-500/30 hover:bg-purple-600/40 transition-colors"
            >
              👑 Admin (CEO)
            </button>
            <button
              type="button"
              onClick={() => handleDemoLogin('HR')}
              className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-pink-600/20 text-pink-300 border border-pink-500/30 hover:bg-pink-600/40 transition-colors"
            >
              💼 HR Lead
            </button>
            <button
              type="button"
              onClick={() => handleDemoLogin('MANAGER')}
              className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-blue-600/20 text-blue-300 border border-blue-500/30 hover:bg-blue-600/40 transition-colors"
            >
              🚀 Eng Manager
            </button>
            <button
              type="button"
              onClick={() => handleDemoLogin('EMPLOYEE')}
              className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-600/40 transition-colors"
            >
              💻 Dev (Employee)
            </button>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                className="w-full bg-slate-950/70 border border-slate-700 text-white rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-odoo-500 focus:ring-1 focus:ring-odoo-500 transition-all placeholder:text-slate-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-slate-950/70 border border-slate-700 text-white rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-odoo-500 focus:ring-1 focus:ring-odoo-500 transition-all placeholder:text-slate-600"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl gradient-odoo text-white font-bold text-sm shadow-lg shadow-odoo-600/30 hover:opacity-95 transition-all flex items-center justify-center gap-2 mt-2 disabled:opacity-50"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <>
                <span>Sign In to Workplace</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Footer */}
        <div className="mt-6 text-center text-xs text-slate-400">
          <span>Don't have an employee account? </span>
          <button
            onClick={onSwitchToRegister}
            className="text-odoo-400 hover:text-odoo-300 font-bold underline ml-1"
          >
            Sign Up
          </button>
        </div>
      </div>
    </div>
  );
};
