import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNotify } from '../../context/NotificationContext';
import { UserPlus, User, Mail, Lock, Hash, Shield, ArrowRight } from 'lucide-react';
import confetti from 'canvas-confetti';

export const Register = ({ onSwitchToLogin }) => {
  const { register } = useAuth();
  const { notifySuccess, notifyError } = useNotify();

  const [formData, setFormData] = useState({
    employee_id: `EMP${Math.floor(100 + Math.random() * 900)}`,
    first_name: '',
    last_name: '',
    email: '',
    password: '',
    role: 'EMPLOYEE',
    phone: ''
  });
  const [loading, setLoading] = useState(false);

  const calculatePasswordStrength = (pass) => {
    let score = 0;
    if (pass.length >= 8) score++;
    if (/[A-Z]/.test(pass)) score++;
    if (/[0-9]/.test(pass)) score++;
    if (/[^A-Za-z0-9]/.test(pass)) score++;
    return score; // 0 to 4
  };

  const strength = calculatePasswordStrength(formData.password);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (strength < 3) {
      return notifyError('Please choose a stronger password (at least 8 chars, uppercase, digit & symbol).');
    }

    setLoading(true);
    try {
      await register(formData);
      notifySuccess('Account registered successfully! Welcome aboard.');
      confetti({ particleCount: 60, spread: 70 });
    } catch (err) {
      notifyError(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center p-4 relative overflow-hidden">
      <div className="w-full max-w-lg bg-slate-900/90 backdrop-blur-xl border border-slate-800 rounded-3xl p-8 shadow-2xl relative z-10 my-8">
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-2xl gradient-odoo mx-auto flex items-center justify-center text-white text-xl font-bold mb-2 shadow-lg shadow-odoo-500/30">
            <UserPlus className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-black text-white">Create Employee Account</h2>
          <p className="text-xs text-slate-400 mt-1">Join your organization workspace</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Employee ID</label>
              <div className="relative">
                <Hash className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={formData.employee_id}
                  onChange={(e) => setFormData({ ...formData, employee_id: e.target.value })}
                  className="w-full bg-slate-950/70 border border-slate-700 text-white rounded-xl pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-odoo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Role Selection</label>
              <select
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                className="w-full bg-slate-950/70 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-odoo-500"
              >
                <option value="EMPLOYEE">Software Engineer (Employee)</option>
                <option value="MANAGER">Engineering Manager</option>
                <option value="HR">HR Specialist</option>
                <option value="ADMIN">System Administrator</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">First Name</label>
              <input
                type="text"
                required
                placeholder="John"
                value={formData.first_name}
                onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                className="w-full bg-slate-950/70 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-odoo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Last Name</label>
              <input
                type="text"
                required
                placeholder="Doe"
                value={formData.last_name}
                onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                className="w-full bg-slate-950/70 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-odoo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Work Email</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                placeholder="john.doe@company.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full bg-slate-950/70 border border-slate-700 text-white rounded-xl pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-odoo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                placeholder="Min 8 chars with uppercase & symbol"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="w-full bg-slate-950/70 border border-slate-700 text-white rounded-xl pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-odoo-500"
              />
            </div>

            {/* Strength Meter */}
            {formData.password && (
              <div className="mt-2 space-y-1">
                <div className="flex gap-1 h-1">
                  {[1, 2, 3, 4].map((step) => (
                    <div
                      key={step}
                      className={`flex-1 rounded-full transition-colors ${
                        strength >= step
                          ? strength === 4
                            ? 'bg-emerald-500'
                            : strength === 3
                            ? 'bg-amber-500'
                            : 'bg-rose-500'
                          : 'bg-slate-800'
                      }`}
                    />
                  ))}
                </div>
                <p className="text-[10px] text-slate-400">
                  {strength === 4 ? '🔒 Strong password' : strength >= 2 ? '⚠️ Moderate (add symbols)' : '❌ Weak password'}
                </p>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl gradient-odoo text-white font-bold text-xs shadow-lg shadow-odoo-600/30 hover:opacity-95 transition-all flex items-center justify-center gap-2 mt-4 disabled:opacity-50"
          >
            {loading ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <>
                <span>Complete Registration</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-4 text-center text-xs text-slate-400">
          <span>Already registered? </span>
          <button
            onClick={onSwitchToLogin}
            className="text-odoo-400 hover:text-odoo-300 font-bold underline ml-1"
          >
            Sign In
          </button>
        </div>
      </div>
    </div>
  );
};
