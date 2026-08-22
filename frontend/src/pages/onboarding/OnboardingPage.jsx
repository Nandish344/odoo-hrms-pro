import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useNotify } from '../../context/NotificationContext';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { LoadingSpinner } from '../../components/common/DataTable';
import {
  CheckSquare,
  LogOut,
  ShieldCheck,
  Laptop,
  BookOpen,
  UserCheck,
  CheckCircle2,
  AlertTriangle,
  PlusCircle
} from 'lucide-react';
import confetti from 'canvas-confetti';

export const OnboardingPage = () => {
  const { user } = useAuth();
  const { notifySuccess, notifyError } = useNotify();
  const isHrOrAdmin = ['ADMIN', 'HR'].includes(user?.role);

  const [activeTab, setActiveTab] = useState('onboarding'); // 'onboarding' or 'offboarding'
  const [tasks, setTasks] = useState([]);
  const [clearances, setClearances] = useState([]);
  const [loading, setLoading] = useState(true);

  // Resignation Modal
  const [showResignModal, setShowResignModal] = useState(false);
  const [resignForm, setResignForm] = useState({
    last_working_date: '',
    reason: ''
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const [taskRes, clearRes] = await Promise.all([
        api.get('/onboarding/tasks'),
        api.get('/onboarding/clearances')
      ]);

      if (taskRes.success) setTasks(taskRes.data.tasks || []);
      if (clearRes.success) setClearances(clearRes.data.clearances || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const handleToggleTask = async (task) => {
    try {
      const res = await api.put(`/onboarding/tasks/${task.id}/toggle`, {
        is_completed: !task.is_completed
      });
      if (res.success) {
        setTasks(prev => prev.map(t => t.id === task.id ? { ...t, is_completed: !t.is_completed } : t));
        if (!task.is_completed) {
          notifySuccess('Task completed!');
          confetti({ particleCount: 25, spread: 40 });
        }
      }
    } catch (err) {
      notifyError(err.message || 'Failed to update task');
    }
  };

  const handleResignSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/onboarding/resign', resignForm);
      if (res.success) {
        notifySuccess('Resignation submitted for clearance processing.');
        setShowResignModal(false);
        loadData();
      }
    } catch (err) {
      notifyError(err.message || 'Failed to submit resignation');
    }
  };

  const handleToggleClearance = async (clearance, field) => {
    if (!isHrOrAdmin) return;
    try {
      const updates = { [field]: !clearance[field] };
      const res = await api.put(`/onboarding/clearances/${clearance.id}`, updates);
      if (res.success) {
        notifySuccess('Clearance step updated.');
        loadData();
      }
    } catch (err) {
      notifyError(err.message || 'Update failed');
    }
  };

  const completedCount = tasks.filter(t => t.is_completed).length;
  const progressPercent = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 100;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Onboarding & Exit Offboarding</h2>
          <p className="text-xs text-slate-500 mt-0.5">New hire checklists and structured clearance workflows</p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              onClick={() => setActiveTab('onboarding')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${activeTab === 'onboarding' ? 'bg-white shadow-sm text-odoo-600' : 'text-slate-500'}`}
            >
              Onboarding Checklist
            </button>
            <button
              onClick={() => setActiveTab('offboarding')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${activeTab === 'offboarding' ? 'bg-white shadow-sm text-odoo-600' : 'text-slate-500'}`}
            >
              Exit Clearances
            </button>
          </div>

          <button
            onClick={() => setShowResignModal(true)}
            className="px-3.5 py-2 bg-rose-50 text-rose-700 hover:bg-rose-100 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5"
          >
            <LogOut className="w-4 h-4" />
            <span>Initiate Exit</span>
          </button>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner text="Fetching checklist workflows..." />
      ) : activeTab === 'onboarding' ? (
        <div className="space-y-6">
          {/* Progress Card */}
          <Card className="gradient-odoo text-white p-6 rounded-3xl shadow-xl">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-purple-200 uppercase">Onboarding Completion Progress</p>
                <h3 className="text-2xl font-black mt-1">{progressPercent}% Completed</h3>
                <p className="text-xs text-purple-100/80 mt-1">
                  {completedCount} of {tasks.length} tasks finalized
                </p>
              </div>

              <div className="w-full md:w-64 bg-white/20 rounded-full h-3 overflow-hidden">
                <div
                  className="bg-white h-full rounded-full transition-all duration-500"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          </Card>

          {/* Checklist Items */}
          <div className="space-y-3">
            {tasks.map((task) => (
              <div
                key={task.id}
                onClick={() => handleToggleTask(task)}
                className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                  task.is_completed
                    ? 'bg-slate-50/70 border-slate-200/60 opacity-80'
                    : 'bg-white border-slate-200 shadow-sm hover:border-odoo-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={task.is_completed}
                    onChange={() => {}}
                    className="w-5 h-5 rounded text-odoo-600 focus:ring-odoo-500 cursor-pointer"
                  />
                  <div>
                    <h4 className={`text-xs font-bold ${task.is_completed ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                      {task.title}
                    </h4>
                    <p className="text-[10px] text-slate-500">{task.category}</p>
                  </div>
                </div>

                <Badge variant={task.is_completed ? 'success' : 'warning'}>
                  {task.is_completed ? 'Done' : 'Pending'}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* OFFBOARDING / EXIT CLEARANCE */
        <div className="space-y-4">
          {clearances.length === 0 ? (
            <Card className="py-12 text-center text-slate-400">
              <LogOut className="w-10 h-10 mx-auto text-slate-300 mb-2" />
              <p className="text-sm font-semibold text-slate-600">No exit clearance requests registered.</p>
            </Card>
          ) : (
            clearances.map((c) => (
              <Card key={c.id} className="p-5">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="font-bold text-slate-800 text-sm">{c.first_name} {c.last_name} ({c.employee_id})</h3>
                    <p className="text-xs text-slate-500">Reason: {c.reason}</p>
                    <p className="text-[11px] text-slate-400">Last Working Date: <strong>{c.last_working_date}</strong></p>
                  </div>
                  <Badge variant={c.status === 'COMPLETED' ? 'success' : 'warning'} size="lg">
                    {c.status}
                  </Badge>
                </div>

                {/* 4 Clearance Steps */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 text-xs">
                  <div
                    onClick={() => handleToggleClearance(c, 'it_clearance')}
                    className={`p-3 rounded-xl border text-center transition-all ${isHrOrAdmin ? 'cursor-pointer' : ''} ${c.it_clearance ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-slate-50 border-slate-200 text-slate-600'}`}
                  >
                    <Laptop className="w-5 h-5 mx-auto mb-1" />
                    <p className="font-bold">IT Asset Return</p>
                    <span className="text-[10px]">{c.it_clearance ? '✓ Cleared' : 'Pending'}</span>
                  </div>

                  <div
                    onClick={() => handleToggleClearance(c, 'hr_clearance')}
                    className={`p-3 rounded-xl border text-center transition-all ${isHrOrAdmin ? 'cursor-pointer' : ''} ${c.hr_clearance ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-slate-50 border-slate-200 text-slate-600'}`}
                  >
                    <UserCheck className="w-5 h-5 mx-auto mb-1" />
                    <p className="font-bold">HR Interview</p>
                    <span className="text-[10px]">{c.hr_clearance ? '✓ Cleared' : 'Pending'}</span>
                  </div>

                  <div
                    onClick={() => handleToggleClearance(c, 'finance_clearance')}
                    className={`p-3 rounded-xl border text-center transition-all ${isHrOrAdmin ? 'cursor-pointer' : ''} ${c.finance_clearance ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-slate-50 border-slate-200 text-slate-600'}`}
                  >
                    <ShieldCheck className="w-5 h-5 mx-auto mb-1" />
                    <p className="font-bold">Finance Settlement</p>
                    <span className="text-[10px]">{c.finance_clearance ? '✓ Cleared' : 'Pending'}</span>
                  </div>

                  <div
                    onClick={() => handleToggleClearance(c, 'department_clearance')}
                    className={`p-3 rounded-xl border text-center transition-all ${isHrOrAdmin ? 'cursor-pointer' : ''} ${c.department_clearance ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-slate-50 border-slate-200 text-slate-600'}`}
                  >
                    <CheckCircle2 className="w-5 h-5 mx-auto mb-1" />
                    <p className="font-bold">Dept Handover</p>
                    <span className="text-[10px]">{c.department_clearance ? '✓ Cleared' : 'Pending'}</span>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {/* Resignation Modal */}
      <Modal isOpen={showResignModal} onClose={() => setShowResignModal(false)} title="Submit Resignation & Exit Request">
        <form onSubmit={handleResignSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Last Working Date</label>
            <input
              type="date"
              required
              value={resignForm.last_working_date}
              onChange={(e) => setResignForm({ ...resignForm, last_working_date: e.target.value })}
              className="w-full p-2.5 border border-slate-200 rounded-xl"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Reason for Resignation</label>
            <textarea
              required
              rows={3}
              placeholder="Career advancement, higher education, personal..."
              value={resignForm.reason}
              onChange={(e) => setResignForm({ ...resignForm, reason: e.target.value })}
              className="w-full p-2.5 border border-slate-200 rounded-xl"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowResignModal(false)}
              className="px-4 py-2 bg-slate-100 text-slate-700 font-semibold rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl shadow-md"
            >
              Submit Exit Request
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
