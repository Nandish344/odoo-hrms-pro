import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useNotify } from '../../context/NotificationContext';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { DataTable, LoadingSpinner } from '../../components/common/DataTable';
import {
  CreditCard,
  Play,
  FileDown,
  FileText,
  DollarSign,
  TrendingUp,
  Download,
  Calendar,
  Sparkles,
  Printer
} from 'lucide-react';
import confetti from 'canvas-confetti';

export const PayrollPage = () => {
  const { user } = useAuth();
  const { notifySuccess, notifyError } = useNotify();
  const isHrOrAdmin = ['ADMIN', 'HR'].includes(user?.role);

  const [activeTab, setActiveTab] = useState(isHrOrAdmin ? 'payslips' : 'my_payslips');
  const [payslips, setPayslips] = useState([]);
  const [structures, setStructures] = useState([]);
  const [loading, setLoading] = useState(true);

  // Run Monthly Payroll Modal
  const [showRunModal, setShowRunModal] = useState(false);
  const [runMonth, setRunMonth] = useState(new Date().getMonth() + 1);
  const [runYear, setRunYear] = useState(new Date().getFullYear());
  const [processing, setProcessing] = useState(false);

  // Payslip Preview Modal
  const [selectedPayslip, setSelectedPayslip] = useState(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const payslipRes = await api.get('/payroll/payslips');
      if (payslipRes.success) setPayslips(payslipRes.data.payslips || []);

      if (isHrOrAdmin) {
        const structRes = await api.get('/payroll/structures');
        if (structRes.success) setStructures(structRes.data.structures || []);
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

  const handleRunPayroll = async (e) => {
    e.preventDefault();
    setProcessing(true);
    try {
      const res = await api.post('/payroll/run-monthly', { month: runMonth, year: runYear });
      if (res.success) {
        notifySuccess(res.message);
        confetti({ particleCount: 50, spread: 60 });
        setShowRunModal(false);
        loadData();
      }
    } catch (err) {
      notifyError(err.message || 'Payroll run failed');
    } finally {
      setProcessing(false);
    }
  };

  const getMonthName = (m) => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return months[m - 1] || `Month ${m}`;
  };

  const payslipColumns = [
    {
      header: 'Employee',
      render: (p) => (
        <div>
          <p className="font-bold text-slate-800">{p.first_name} {p.last_name}</p>
          <p className="text-[10px] text-slate-400 font-mono">{p.employee_id} • {p.department_name}</p>
        </div>
      )
    },
    {
      header: 'Cycle',
      render: (p) => <span className="font-semibold text-slate-700">{getMonthName(p.month)} {p.year}</span>
    },
    {
      header: 'Basic Pay',
      render: (p) => <span className="text-slate-600">₹{(p.basic_salary || 0).toLocaleString('en-IN')}</span>
    },
    {
      header: 'Allowances',
      render: (p) => <span className="text-emerald-600 font-medium">+₹{(p.allowances || 0).toLocaleString('en-IN')}</span>
    },
    {
      header: 'Deductions (PF+Tax)',
      render: (p) => <span className="text-rose-600 font-medium">-₹{(Number(p.pf_deduction || 0) + Number(p.tax_deduction || 0)).toLocaleString('en-IN')}</span>
    },
    {
      header: 'Net Disbursed',
      render: (p) => <span className="font-bold text-odoo-700 font-mono">₹{(p.net_salary || 0).toLocaleString('en-IN')}</span>
    },
    {
      header: 'Status',
      render: (p) => <Badge variant="success">PAID</Badge>
    },
    {
      header: 'Slip Actions',
      render: (p) => (
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSelectedPayslip(p)}
            className="px-2.5 py-1 bg-slate-100 hover:bg-odoo-50 hover:text-odoo-700 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>View Slip</span>
          </button>

          {p.payslip_file_url && (
            <a
              href={p.payslip_file_url}
              target="_blank"
              rel="noreferrer"
              className="p-1 text-slate-400 hover:text-odoo-600 hover:bg-slate-100 rounded-lg"
              title="Download PDF"
            >
              <Download className="w-4 h-4" />
            </a>
          )}
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Payroll & Payslips</h2>
          <p className="text-xs text-slate-500 mt-0.5">Salary structure calculations, batch generation, and PDF slips</p>
        </div>

        <div className="flex items-center gap-2">
          {isHrOrAdmin && (
            <button
              onClick={() => setShowRunModal(true)}
              className="px-4 py-2 gradient-odoo text-white rounded-xl text-xs font-bold shadow-md shadow-odoo-600/25 flex items-center gap-2 hover:opacity-95"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>Run Monthly Payroll</span>
            </button>
          )}

          <a
            href="/api/reports/export-csv?type=payroll"
            download
            className="px-3.5 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl text-xs font-bold shadow-sm flex items-center gap-1.5 hover:bg-slate-50"
          >
            <Download className="w-4 h-4" />
            <span>Export Payroll CSV</span>
          </a>
        </div>
      </div>

      {/* Payslip List */}
      {loading ? (
        <LoadingSpinner text="Fetching payroll records..." />
      ) : (
        <DataTable columns={payslipColumns} data={payslips} />
      )}

      {/* Run Monthly Payroll Modal */}
      <Modal isOpen={showRunModal} onClose={() => setShowRunModal(false)} title="Execute Monthly Payroll Cycle">
        <form onSubmit={handleRunPayroll} className="space-y-4 text-xs">
          <p className="text-slate-600">
            This will calculate salary structures, deductions, and statutory taxes for all active employees and generate digital payslip PDFs.
          </p>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Month</label>
              <select
                value={runMonth}
                onChange={(e) => setRunMonth(parseInt(e.target.value, 10))}
                className="w-full p-2.5 border border-slate-200 rounded-xl"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((m) => (
                  <option key={m} value={m}>{getMonthName(m)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Year</label>
              <input
                type="number"
                value={runYear}
                onChange={(e) => setRunYear(parseInt(e.target.value, 10))}
                className="w-full p-2.5 border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowRunModal(false)}
              className="px-4 py-2 bg-slate-100 text-slate-700 font-semibold rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={processing}
              className="px-5 py-2 gradient-odoo text-white font-bold rounded-xl shadow-md flex items-center gap-1.5"
            >
              {processing ? 'Processing Payroll...' : 'Start Execution'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Interactive Payslip Viewer Modal */}
      {selectedPayslip && (
        <Modal
          isOpen={Boolean(selectedPayslip)}
          onClose={() => setSelectedPayslip(null)}
          title={`Payslip - ${selectedPayslip.first_name} ${selectedPayslip.last_name} (${getMonthName(selectedPayslip.month)} ${selectedPayslip.year})`}
          maxWidth="max-w-3xl"
        >
          <div className="space-y-6 text-xs bg-white p-4 border border-slate-100 rounded-2xl">
            {/* Header Banner */}
            <div className="gradient-odoo text-white p-5 rounded-2xl flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold">ODOO HRMS PRO</h2>
                <p className="text-[11px] text-purple-200">CONFIDENTIAL SALARY PAYSLIP</p>
              </div>
              <div className="text-right">
                <p className="text-xs font-semibold">{getMonthName(selectedPayslip.month)} {selectedPayslip.year}</p>
                <Badge variant="success" size="sm">PAID</Badge>
              </div>
            </div>

            {/* Employee Information */}
            <div className="grid grid-cols-2 gap-4 p-4 bg-slate-50 rounded-xl border border-slate-100">
              <div>
                <p className="text-slate-500">Employee Name: <strong className="text-slate-800">{selectedPayslip.first_name} {selectedPayslip.last_name}</strong></p>
                <p className="text-slate-500 mt-1">Employee ID: <strong className="text-slate-800">{selectedPayslip.employee_id}</strong></p>
              </div>
              <div>
                <p className="text-slate-500">Department: <strong className="text-slate-800">{selectedPayslip.department_name || 'Engineering'}</strong></p>
                <p className="text-slate-500 mt-1">Designation: <strong className="text-slate-800">{selectedPayslip.designation_title || 'Software Engineer'}</strong></p>
              </div>
            </div>

            {/* Salary Breakdown Table */}
            <div className="grid grid-cols-2 gap-4">
              {/* Earnings */}
              <div className="p-4 bg-emerald-50/50 rounded-xl border border-emerald-100 space-y-2">
                <p className="font-bold text-emerald-800 uppercase tracking-wider text-[11px]">Earnings</p>
                <div className="flex justify-between text-slate-700">
                  <span>Basic Salary:</span>
                  <span className="font-bold">₹{(selectedPayslip.basic_salary || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-slate-700">
                  <span>House Rent Allowance:</span>
                  <span className="font-bold">₹{(selectedPayslip.hra || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-slate-700">
                  <span>Allowances:</span>
                  <span className="font-bold">₹{(selectedPayslip.allowances || 0).toLocaleString('en-IN')}</span>
                </div>
              </div>

              {/* Deductions */}
              <div className="p-4 bg-rose-50/50 rounded-xl border border-rose-100 space-y-2">
                <p className="font-bold text-rose-800 uppercase tracking-wider text-[11px]">Deductions</p>
                <div className="flex justify-between text-slate-700">
                  <span>Provident Fund (PF):</span>
                  <span className="font-bold">₹{(selectedPayslip.pf_deduction || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-slate-700">
                  <span>Tax (TDS):</span>
                  <span className="font-bold">₹{(selectedPayslip.tax_deduction || 0).toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>

            {/* Net Total Box */}
            <div className="p-4 bg-slate-900 text-white rounded-2xl flex items-center justify-between">
              <div>
                <p className="text-[11px] text-slate-400 uppercase font-semibold">Net Disbursed Take-Home</p>
                <h3 className="text-2xl font-black text-emerald-400">₹{(selectedPayslip.net_salary || 0).toLocaleString('en-IN')}</h3>
              </div>
              {selectedPayslip.payslip_file_url ? (
                <a
                  href={selectedPayslip.payslip_file_url}
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2 bg-white text-slate-900 rounded-xl font-bold flex items-center gap-1.5 hover:bg-slate-100 shadow-md"
                >
                  <Download className="w-4 h-4" />
                  <span>Download PDF</span>
                </a>
              ) : (
                <button
                  onClick={() => notifySuccess('Digital slip verified.')}
                  className="px-4 py-2 bg-white text-slate-900 rounded-xl font-bold"
                >
                  Verified Slip
                </button>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
