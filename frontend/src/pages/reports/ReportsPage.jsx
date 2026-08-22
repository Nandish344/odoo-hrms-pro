import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { LoadingSpinner } from '../../components/common/DataTable';
import {
  BarChart3,
  Download,
  Calendar,
  Clock,
  CreditCard,
  CalendarCheck,
  TrendingUp,
  FileSpreadsheet,
  FileText
} from 'lucide-react';

export const ReportsPage = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadReportStats() {
      try {
        const res = await api.get('/reports/dashboard-stats');
        if (res.success) setStats(res.data.stats);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadReportStats();
  }, []);

  if (loading) return <LoadingSpinner text="Generating analytical reports..." />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800">HR Analytics & Reports Center</h2>
          <p className="text-xs text-slate-500 mt-0.5">Export compliance, attendance, payroll, and leave analytics</p>
        </div>
      </div>

      {/* Export Action Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-6 flex flex-col justify-between">
          <div>
            <div className="p-3 w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3">
              <Clock className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-800 text-base">Attendance Master Report</h3>
            <p className="text-xs text-slate-500 mt-1">
              Full logs with check-in, check-out, working hours, and notes for all employees.
            </p>
          </div>
          <a
            href="/api/reports/export-csv?type=attendance"
            download
            className="mt-6 w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-600/20 flex items-center justify-center gap-2 transition-all"
          >
            <Download className="w-4 h-4" />
            <span>Download Attendance CSV</span>
          </a>
        </Card>

        <Card className="p-6 flex flex-col justify-between">
          <div>
            <div className="p-3 w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center mb-3">
              <CreditCard className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-800 text-base">Monthly Payroll Summary</h3>
            <p className="text-xs text-slate-500 mt-1">
              Complete gross earnings, HRA, PF deductions, tax deductions, and net disbursements.
            </p>
          </div>
          <a
            href="/api/reports/export-csv?type=payroll"
            download
            className="mt-6 w-full py-2.5 gradient-odoo hover:opacity-95 text-white rounded-xl text-xs font-bold shadow-md shadow-odoo-600/20 flex items-center justify-center gap-2 transition-all"
          >
            <Download className="w-4 h-4" />
            <span>Download Payroll CSV</span>
          </a>
        </Card>

        <Card className="p-6 flex flex-col justify-between">
          <div>
            <div className="p-3 w-12 h-12 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center mb-3">
              <CalendarCheck className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-800 text-base">Leaves & Time-Off Report</h3>
            <p className="text-xs text-slate-500 mt-1">
              Leave utilization, approval trail, applied date ranges, and reason audit logs.
            </p>
          </div>
          <a
            href="/api/reports/export-csv?type=leaves"
            download
            className="mt-6 w-full py-2.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold shadow-md shadow-sky-600/20 flex items-center justify-center gap-2 transition-all"
          >
            <Download className="w-4 h-4" />
            <span>Download Leaves CSV</span>
          </a>
        </Card>
      </div>

      {/* Analytics Visual Overview */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card title="Workforce Department Distribution">
            <div className="space-y-3 mt-3">
              {(stats.deptDistribution || []).map((d, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">{d.name}</span>
                  <div className="flex items-center gap-2">
                    <div className="w-32 bg-slate-100 rounded-full h-2.5 overflow-hidden">
                      <div
                        className="bg-odoo-600 h-full rounded-full"
                        style={{ width: `${Math.min(100, (d.count / (stats.totalEmployees || 1)) * 100)}%` }}
                      />
                    </div>
                    <span className="font-bold text-slate-800 w-8 text-right">{d.count} emp</span>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card title="Monthly Operational Metrics">
            <div className="space-y-4 mt-3 text-xs">
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between">
                <div>
                  <p className="text-slate-500">Total Monthly Salary Disbursement</p>
                  <h4 className="text-xl font-bold text-slate-800 mt-0.5">₹{(stats.totalMonthlyPayroll || 0).toLocaleString('en-IN')}</h4>
                </div>
                <CreditCard className="w-8 h-8 text-odoo-600/40" />
              </div>

              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between">
                <div>
                  <p className="text-slate-500">Average Attendance Rate</p>
                  <h4 className="text-xl font-bold text-emerald-600 mt-0.5">
                    {stats.totalEmployees > 0 ? Math.round(((stats.presentToday || 0) / stats.totalEmployees) * 100) : 0}% Present
                  </h4>
                </div>
                <Clock className="w-8 h-8 text-emerald-600/40" />
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};
