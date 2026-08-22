import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useNotify } from '../../context/NotificationContext';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { DataTable, LoadingSpinner } from '../../components/common/DataTable';
import {
  Clock,
  Calendar,
  CheckCircle,
  AlertCircle,
  Download,
  PlusCircle,
  UserCheck,
  Search,
  Filter
} from 'lucide-react';
import confetti from 'canvas-confetti';

export const AttendancePage = () => {
  const { user } = useAuth();
  const { notifySuccess, notifyError } = useNotify();
  const isHrOrAdmin = ['ADMIN', 'HR', 'MANAGER'].includes(user?.role);

  const [activeTab, setActiveTab] = useState(isHrOrAdmin ? 'all' : 'my'); // 'my' or 'all'
  const [myAttendance, setMyAttendance] = useState([]);
  const [allAttendance, setAllAttendance] = useState([]);
  const [todayStatus, setTodayStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  // Punch in/out
  const [punching, setPunching] = useState(false);
  const [notes, setNotes] = useState('');

  // Manual Override Modal
  const [showOverrideModal, setShowOverrideModal] = useState(false);
  const [employees, setEmployees] = useState([]);
  const [overrideForm, setOverrideForm] = useState({
    user_id: '',
    date: new Date().toISOString().split('T')[0],
    check_in: '09:00',
    check_out: '18:00',
    status: 'PRESENT',
    notes: 'Approved HR adjustment'
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const [todayRes, myRes] = await Promise.all([
        api.get('/attendance/today'),
        api.get('/attendance/my-history')
      ]);

      if (todayRes.success) setTodayStatus(todayRes.data.attendance);
      if (myRes.success) setMyAttendance(myRes.data.attendance || []);

      if (isHrOrAdmin) {
        const [allRes, empRes] = await Promise.all([
          api.get('/attendance/all'),
          api.get('/employees')
        ]);
        if (allRes.success) setAllAttendance(allRes.data.attendance || []);
        if (empRes.success) setEmployees(empRes.data.employees || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const handlePunchIn = async () => {
    setPunching(true);
    try {
      const res = await api.post('/attendance/punch-in', { notes });
      if (res.success) {
        setTodayStatus(res.data.attendance);
        notifySuccess('Punched in successfully!');
        confetti({ particleCount: 40, spread: 50 });
        loadData();
      }
    } catch (err) {
      notifyError(err.message || 'Punch in failed');
    } finally {
      setPunching(false);
    }
  };

  const handlePunchOut = async () => {
    setPunching(true);
    try {
      const res = await api.post('/attendance/punch-out');
      if (res.success) {
        setTodayStatus(res.data.attendance);
        notifySuccess(`Punched out! Total working time: ${res.data.attendance.total_hours} hrs`);
        loadData();
      }
    } catch (err) {
      notifyError(err.message || 'Punch out failed');
    } finally {
      setPunching(false);
    }
  };

  const handleManualOverride = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/attendance/manual-mark', overrideForm);
      if (res.success) {
        notifySuccess('Attendance record updated successfully.');
        setShowOverrideModal(false);
        loadData();
      }
    } catch (err) {
      notifyError(err.message || 'Manual override failed.');
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'PRESENT': return <Badge variant="success">PRESENT</Badge>;
      case 'HALF_DAY': return <Badge variant="warning">HALF DAY</Badge>;
      case 'ON_LEAVE': return <Badge variant="info">ON LEAVE</Badge>;
      default: return <Badge variant="danger">ABSENT</Badge>;
    }
  };

  const myColumns = [
    {
      header: 'Date',
      render: (a) => (
        <span className="font-bold text-slate-800">
          {new Date(a.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
        </span>
      )
    },
    { header: 'Check In', accessor: 'check_in' },
    { header: 'Check Out', accessor: 'check_out' },
    {
      header: 'Total Hours',
      render: (a) => (
        <span className="font-mono font-semibold text-slate-700">{a.total_hours} hrs</span>
      )
    },
    { header: 'Status', render: (a) => getStatusBadge(a.status) },
    { header: 'Notes', accessor: 'notes' }
  ];

  const allColumns = [
    {
      header: 'Employee',
      render: (a) => (
        <div className="flex items-center gap-2">
          <img
            src={a.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${a.first_name}`}
            alt=""
            className="w-7 h-7 rounded-full bg-slate-100 object-cover"
          />
          <div>
            <p className="font-bold text-slate-800 leading-tight">{a.first_name} {a.last_name}</p>
            <p className="text-[10px] text-slate-400 font-mono">{a.employee_id}</p>
          </div>
        </div>
      )
    },
    {
      header: 'Date',
      render: (a) => (
        <span className="font-medium text-slate-700">
          {new Date(a.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
        </span>
      )
    },
    { header: 'Check In', accessor: 'check_in' },
    { header: 'Check Out', accessor: 'check_out' },
    {
      header: 'Total Hours',
      render: (a) => (
        <span className="font-mono font-semibold text-slate-700">{a.total_hours} hrs</span>
      )
    },
    { header: 'Status', render: (a) => getStatusBadge(a.status) },
    { header: 'Department', accessor: 'department_name' }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Attendance Management</h2>
          <p className="text-xs text-slate-500 mt-0.5">Punch clock, time tracking, and verification logs</p>
        </div>

        <div className="flex items-center gap-2">
          {isHrOrAdmin && (
            <button
              onClick={() => setShowOverrideModal(true)}
              className="px-3.5 py-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-bold shadow-sm flex items-center gap-1.5"
            >
              <UserCheck className="w-4 h-4 text-odoo-600" />
              <span>Manual Override</span>
            </button>
          )}

          <a
            href="/api/reports/export-csv?type=attendance"
            download
            className="px-3.5 py-2 gradient-odoo text-white rounded-xl text-xs font-bold shadow-md shadow-odoo-600/25 flex items-center gap-1.5 hover:opacity-95"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </a>
        </div>
      </div>

      {/* Check In Banner Card */}
      <Card className="gradient-dark text-white p-6 rounded-3xl shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-white/10 flex items-center justify-center text-odoo-300 border border-white/10">
              <Clock className="w-7 h-7 animate-pulse" />
            </div>
            <div>
              <p className="text-xs text-slate-400 font-semibold uppercase">Today's Punch Status</p>
              <h3 className="text-xl font-bold mt-0.5">
                {todayStatus?.check_in
                  ? todayStatus.check_out
                    ? `Punched Out (${todayStatus.total_hours} hrs completed)`
                    : `Active Punch-in since ${todayStatus.check_in}`
                  : 'You have not checked in today yet.'}
              </h3>
              {todayStatus?.notes && <p className="text-xs text-slate-400 mt-1">Note: {todayStatus.notes}</p>}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {!todayStatus?.check_in ? (
              <button
                onClick={handlePunchIn}
                disabled={punching}
                className="px-6 py-3 gradient-odoo hover:opacity-95 text-white font-bold text-xs rounded-2xl shadow-lg shadow-odoo-600/40 transition-all flex items-center gap-2"
              >
                <CheckCircle className="w-4 h-4" />
                <span>Punch In (Check-In)</span>
              </button>
            ) : !todayStatus?.check_out ? (
              <button
                onClick={handlePunchOut}
                disabled={punching}
                className="px-6 py-3 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-2xl shadow-lg shadow-rose-600/40 transition-all flex items-center gap-2"
              >
                <Clock className="w-4 h-4" />
                <span>Punch Out (Check-Out)</span>
              </button>
            ) : (
              <Badge variant="success" size="lg">✓ Today Complete</Badge>
            )}
          </div>
        </div>
      </Card>

      {/* Tabs if HR/Manager */}
      {isHrOrAdmin && (
        <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
          <button
            onClick={() => setActiveTab('all')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${activeTab === 'all' ? 'bg-odoo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-100'}`}
          >
            Company Attendance Log
          </button>
          <button
            onClick={() => setActiveTab('my')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${activeTab === 'my' ? 'bg-odoo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-100'}`}
          >
            My Attendance History
          </button>
        </div>
      )}

      {/* Table Content */}
      {loading ? (
        <LoadingSpinner text="Fetching attendance logs..." />
      ) : activeTab === 'all' && isHrOrAdmin ? (
        <DataTable columns={allColumns} data={allAttendance} />
      ) : (
        <DataTable columns={myColumns} data={myAttendance} />
      )}

      {/* Manual Override Modal */}
      <Modal isOpen={showOverrideModal} onClose={() => setShowOverrideModal(false)} title="Manual Attendance Entry / Override">
        <form onSubmit={handleManualOverride} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Select Employee</label>
            <select
              required
              value={overrideForm.user_id}
              onChange={(e) => setOverrideForm({ ...overrideForm, user_id: e.target.value })}
              className="w-full p-2 border border-slate-200 rounded-xl focus:outline-none focus:border-odoo-500"
            >
              <option value="">Choose employee...</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>{emp.first_name} {emp.last_name} ({emp.employee_id})</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Date</label>
              <input
                type="date"
                required
                value={overrideForm.date}
                onChange={(e) => setOverrideForm({ ...overrideForm, date: e.target.value })}
                className="w-full p-2 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Check In Time</label>
              <input
                type="time"
                value={overrideForm.check_in}
                onChange={(e) => setOverrideForm({ ...overrideForm, check_in: e.target.value })}
                className="w-full p-2 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Check Out Time</label>
              <input
                type="time"
                value={overrideForm.check_out}
                onChange={(e) => setOverrideForm({ ...overrideForm, check_out: e.target.value })}
                className="w-full p-2 border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Status</label>
              <select
                value={overrideForm.status}
                onChange={(e) => setOverrideForm({ ...overrideForm, status: e.target.value })}
                className="w-full p-2 border border-slate-200 rounded-xl"
              >
                <option value="PRESENT">PRESENT</option>
                <option value="HALF_DAY">HALF DAY</option>
                <option value="ABSENT">ABSENT</option>
                <option value="ON_LEAVE">ON LEAVE</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Reason / Notes</label>
              <input
                type="text"
                value={overrideForm.notes}
                onChange={(e) => setOverrideForm({ ...overrideForm, notes: e.target.value })}
                placeholder="Manager approved punch fix"
                className="w-full p-2 border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowOverrideModal(false)}
              className="px-4 py-2 bg-slate-100 text-slate-700 font-semibold rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 gradient-odoo text-white font-bold rounded-xl shadow-md"
            >
              Save Record
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
