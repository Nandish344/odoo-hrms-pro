import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNotify } from '../../context/NotificationContext';
import { api } from '../../api/client';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { StatWidget } from '../../components/common/StatWidget';
import { LoadingSpinner } from '../../components/common/DataTable';
import {
  Users,
  Clock,
  CalendarCheck,
  CreditCard,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  FileText,
  CalendarDays,
  Sparkles,
  ArrowUpRight,
  Shield,
  Coffee,
  CheckSquare
} from 'lucide-react';
import confetti from 'canvas-confetti';

export const Dashboard = ({ setActivePage }) => {
  const { user } = useAuth();
  const { notifySuccess, notifyError } = useNotify();

  const isHrOrAdmin = ['ADMIN', 'HR'].includes(user?.role);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  // Attendance Punch State
  const [punching, setPunching] = useState(false);
  const [punchNotes, setPunchNotes] = useState('');
  const [todayAttendance, setTodayAttendance] = useState(null);

  const loadStats = async () => {
    try {
      const res = await api.get('/reports/dashboard-stats');
      if (res.success) {
        setStats(res.data.stats);
        if (!isHrOrAdmin) {
          setTodayAttendance(res.data.stats.todayAttendance);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, [user]);

  const handlePunchIn = async () => {
    setPunching(true);
    try {
      const res = await api.post('/attendance/punch-in', { notes: punchNotes || 'Web Portal Check-in' });
      if (res.success) {
        setTodayAttendance(res.data.attendance);
        notifySuccess('Punched in successfully for today!');
        confetti({ particleCount: 40, spread: 50 });
      }
    } catch (err) {
      notifyError(err.message || 'Punch in failed.');
    } finally {
      setPunching(false);
    }
  };

  const handlePunchOut = async () => {
    setPunching(true);
    try {
      const res = await api.post('/attendance/punch-out');
      if (res.success) {
        setTodayAttendance(res.data.attendance);
        notifySuccess(`Punched out successfully. Total hours: ${res.data.attendance.total_hours} hrs`);
      }
    } catch (err) {
      notifyError(err.message || 'Punch out failed.');
    } finally {
      setPunching(false);
    }
  };

  if (loading) return <LoadingSpinner text="Preparing your personalized dashboard..." />;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-odoo-700 via-odoo-600 to-purple-800 rounded-3xl p-6 md:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-white/5 skew-x-12 pointer-events-none"></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-white/90 text-xs font-semibold backdrop-blur-md mb-3 border border-white/10">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Workspace Portal • {user?.role} Mode</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
              Good day, {user?.first_name}! 👋
            </h1>
            <p className="text-sm text-purple-100/80 mt-1 max-w-xl">
              {isHrOrAdmin
                ? 'Here is your enterprise organization overview, daily attendance stats, and pending compliance approvals.'
                : 'Manage your daily work log, apply for time-off, check payslips, and stay on top of company announcements.'}
            </p>
          </div>

          <div className="flex items-center gap-3">
            {isHrOrAdmin ? (
              <button
                onClick={() => setActivePage('employees')}
                className="px-4 py-2.5 bg-white text-odoo-700 hover:bg-purple-50 rounded-xl text-xs font-bold shadow-md transition-all flex items-center gap-2"
              >
                <Users className="w-4 h-4" />
                <span>Manage Workforce</span>
              </button>
            ) : (
              <button
                onClick={() => setActivePage('leaves')}
                className="px-4 py-2.5 bg-white text-odoo-700 hover:bg-purple-50 rounded-xl text-xs font-bold shadow-md transition-all flex items-center gap-2"
              >
                <CalendarCheck className="w-4 h-4" />
                <span>Apply for Leave</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ADMIN & HR VIEW */}
      {isHrOrAdmin && stats && (
        <>
          {/* Metrics Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatWidget
              title="Active Employees"
              value={stats.totalEmployees || 0}
              subtitle="Across 6 departments"
              icon={Users}
              color="odoo"
            />
            <StatWidget
              title="Today's Attendance"
              value={stats.presentToday || 0}
              subtitle={`${stats.totalEmployees - (stats.presentToday || 0)} absent / off`}
              icon={Clock}
              color="emerald"
            />
            <StatWidget
              title="Pending Approvals"
              value={stats.pendingLeaves || 0}
              subtitle="Leave & time-off requests"
              icon={CalendarCheck}
              color="amber"
            />
            <StatWidget
              title="Monthly Payroll"
              value={`₹${(stats.totalMonthlyPayroll || 0).toLocaleString('en-IN')}`}
              subtitle="Net disbursed amount"
              icon={CreditCard}
              color="purple"
            />
          </div>

          {/* Department Breakdown & Recent Activity */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Department Breakdown */}
            <Card title="Department Headcount Distribution" subtitle="Active employees per division" className="lg:col-span-1">
              <div className="space-y-3 mt-2">
                {(stats.deptDistribution || []).map((d, idx) => (
                  <div key={idx} className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">{d.name}</span>
                    <div className="flex items-center gap-2">
                      <div className="w-24 bg-slate-100 rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-odoo-600 h-full rounded-full"
                          style={{ width: `${Math.min(100, (d.count / (stats.totalEmployees || 1)) * 100)}%` }}
                        />
                      </div>
                      <span className="font-bold text-slate-800 w-6 text-right">{d.count}</span>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            {/* Recent Audit & Activity Trail */}
            <Card title="Recent Compliance & Activity Trail" subtitle="Real-time system events" className="lg:col-span-2">
              <div className="space-y-3 mt-1">
                {(stats.recentActivity || []).length === 0 ? (
                  <p className="text-xs text-slate-400 py-4">No recent activity logged.</p>
                ) : (
                  (stats.recentActivity || []).map((act) => (
                    <div key={act.id} className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-start justify-between text-xs">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-800">{act.user_name}</span>
                          <Badge variant="primary" size="sm">{act.action}</Badge>
                        </div>
                        <p className="text-slate-600 mt-1">{act.details}</p>
                      </div>
                      <span className="text-[10px] text-slate-400 shrink-0 ml-2">
                        {new Date(act.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>
        </>
      )}

      {/* EMPLOYEE & REGULAR VIEW */}
      {!isHrOrAdmin && stats && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Check-In / Punch Card */}
          <Card title="Daily Punch Clock" subtitle="Mark your workplace attendance" className="lg:col-span-1">
            <div className="text-center py-4">
              <div className="w-16 h-16 mx-auto rounded-full bg-odoo-50 border-4 border-odoo-100 flex items-center justify-center text-odoo-600 mb-3">
                <Clock className="w-8 h-8 animate-pulse" />
              </div>

              {todayAttendance?.check_in ? (
                <div>
                  <Badge variant={todayAttendance.check_out ? 'info' : 'success'} size="md">
                    {todayAttendance.check_out ? 'Day Completed' : 'Currently Checked In'}
                  </Badge>
                  <p className="text-xs text-slate-500 mt-2">
                    In: <strong className="text-slate-700">{todayAttendance.check_in}</strong>
                    {todayAttendance.check_out && (
                      <> | Out: <strong className="text-slate-700">{todayAttendance.check_out}</strong></>
                    )}
                  </p>
                  {todayAttendance.total_hours > 0 && (
                    <p className="text-xs font-semibold text-odoo-600 mt-1">
                      Total Hours: {todayAttendance.total_hours} hrs
                    </p>
                  )}

                  {!todayAttendance.check_out && (
                    <button
                      onClick={handlePunchOut}
                      disabled={punching}
                      className="w-full mt-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow transition-all"
                    >
                      {punching ? 'Recording Punch Out...' : 'Punch Out (Check-Out)'}
                    </button>
                  )}
                </div>
              ) : (
                <div>
                  <Badge variant="warning" size="md">Not Checked In</Badge>
                  <div className="mt-3">
                    <input
                      type="text"
                      placeholder="Optional punch note (e.g. Remote, Office)"
                      value={punchNotes}
                      onChange={(e) => setPunchNotes(e.target.value)}
                      className="w-full text-xs p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-odoo-500 mb-3"
                    />
                    <button
                      onClick={handlePunchIn}
                      disabled={punching}
                      className="w-full py-2.5 gradient-odoo hover:opacity-95 text-white font-bold text-xs rounded-xl shadow-md shadow-odoo-600/25 transition-all"
                    >
                      {punching ? 'Recording Punch In...' : 'Punch In (Check-In)'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </Card>

          {/* Leave Balances & Upcoming Holidays */}
          <div className="lg:col-span-2 space-y-6">
            {/* Leave Balances */}
            <Card title="My Leave Balances (2026)" subtitle="Available paid time-off days" action={
              <button onClick={() => setActivePage('leaves')} className="text-xs font-bold text-odoo-600 hover:text-odoo-800">
                View History →
              </button>
            }>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-2">
                {(stats.leaveBalances || []).map((lb) => (
                  <div key={lb.id} className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-center">
                    <p className="text-xs font-medium text-slate-500 truncate">{lb.leave_name}</p>
                    <h4 className="text-xl font-bold text-slate-800 mt-1">{lb.remaining_days}</h4>
                    <p className="text-[10px] text-slate-400">of {lb.accrued_days} days left</p>
                  </div>
                ))}
              </div>
            </Card>

            {/* Upcoming Company Holidays */}
            <Card title="Upcoming Company Holidays" subtitle="Plan your time-off in advance">
              <div className="space-y-2 mt-1">
                {(stats.upcomingHolidays || []).length === 0 ? (
                  <p className="text-xs text-slate-400 py-2">No upcoming holidays scheduled.</p>
                ) : (
                  (stats.upcomingHolidays || []).map((h) => (
                    <div key={h.id} className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-odoo-100 text-odoo-700">
                          <CalendarDays className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="font-bold text-slate-800">{h.name}</p>
                          <p className="text-[11px] text-slate-500">{h.description || 'Official Holiday'}</p>
                        </div>
                      </div>
                      <Badge variant="primary">{new Date(h.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</Badge>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
};
