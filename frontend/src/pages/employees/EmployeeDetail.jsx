import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useNotify } from '../../context/NotificationContext';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { DataTable, LoadingSpinner } from '../../components/common/DataTable';
import {
  ArrowLeft,
  User,
  Building,
  Briefcase,
  Mail,
  Phone,
  MapPin,
  Calendar,
  CreditCard,
  CalendarCheck,
  Clock,
  FileText,
  Edit,
  Save,
  CheckCircle2
} from 'lucide-react';

export const EmployeeDetail = ({ employeeId, onBack }) => {
  const { user } = useAuth();
  const { notifySuccess, notifyError } = useNotify();

  const isHrOrAdmin = ['ADMIN', 'HR'].includes(user?.role);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview'); // overview, salary, attendance, leaves, documents

  // Editing Salary Structure
  const [editingSalary, setEditingSalary] = useState(false);
  const [salaryForm, setSalaryForm] = useState({
    basic_salary: 0,
    hra: 0,
    allowances: 0,
    pf_deduction: 0,
    tax_deduction: 0
  });

  const loadDetails = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/employees/${employeeId}`);
      if (res.success) {
        setData(res.data);
        if (res.data.salary) {
          setSalaryForm({
            basic_salary: res.data.salary.basic_salary || 0,
            hra: res.data.salary.hra || 0,
            allowances: res.data.salary.allowances || 0,
            pf_deduction: res.data.salary.pf_deduction || 0,
            tax_deduction: res.data.salary.tax_deduction || 0
          });
        }
      }
    } catch (err) {
      notifyError(err.message || 'Failed to load employee details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetails();
  }, [employeeId]);

  const handleUpdateSalary = async (e) => {
    e.preventDefault();
    try {
      const res = await api.put(`/payroll/structures/${employeeId}`, salaryForm);
      if (res.success) {
        notifySuccess('Salary structure updated successfully!');
        setEditingSalary(false);
        loadDetails();
      }
    } catch (err) {
      notifyError(err.message || 'Failed to update salary');
    }
  };

  if (loading) return <LoadingSpinner text="Loading employee profile..." />;
  if (!data || !data.employee) return null;

  const emp = data.employee;
  const sal = data.salary;

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Directory</span>
        </button>

        <div className="flex items-center gap-2">
          <Badge variant={emp.is_active ? 'success' : 'danger'} size="lg">
            {emp.employment_status}
          </Badge>
          <Badge variant="primary" size="lg">
            {emp.role}
          </Badge>
        </div>
      </div>

      {/* Profile Header Card */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm flex flex-col md:flex-row items-center md:items-start gap-6">
        <img
          src={emp.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${emp.first_name}`}
          alt=""
          className="w-24 h-24 rounded-2xl bg-slate-100 object-cover border-2 border-odoo-200 shadow-md"
        />

        <div className="flex-1 text-center md:text-left space-y-1">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
            <div>
              <h1 className="text-2xl font-bold text-slate-800">{emp.first_name} {emp.last_name}</h1>
              <p className="text-xs font-semibold text-odoo-600">{emp.designation_title || 'Software Engineer'}</p>
            </div>
            <div className="text-xs font-mono text-slate-500 bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200">
              ID: <strong>{emp.employee_id}</strong>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 pt-3 text-xs text-slate-600">
            <span className="flex items-center gap-1.5">
              <Building className="w-4 h-4 text-slate-400" />
              {emp.department_name || 'Engineering'}
            </span>
            <span className="flex items-center gap-1.5">
              <Mail className="w-4 h-4 text-slate-400" />
              {emp.email}
            </span>
            <span className="flex items-center gap-1.5">
              <Phone className="w-4 h-4 text-slate-400" />
              {emp.phone || 'N/A'}
            </span>
            <span className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-slate-400" />
              Joined: {new Date(emp.joining_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
            </span>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto text-xs font-bold">
        {[
          { id: 'overview', label: 'Overview & Job' },
          { id: 'salary', label: 'Salary Structure' },
          { id: 'attendance', label: 'Attendance Records' },
          { id: 'leaves', label: 'Leave Balances' },
          { id: 'documents', label: 'Documents Vault' }
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`px-4 py-2 rounded-xl transition-all shrink-0 ${
              activeTab === t.id
                ? 'bg-odoo-600 text-white shadow-md shadow-odoo-600/20'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card title="Personal & Contact Details">
            <div className="space-y-3 text-xs divide-y divide-slate-100">
              <div className="flex justify-between py-2">
                <span className="text-slate-500">Full Name</span>
                <span className="font-semibold text-slate-800">{emp.first_name} {emp.last_name}</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-slate-500">Official Email</span>
                <span className="font-semibold text-slate-800">{emp.email}</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-slate-500">Phone</span>
                <span className="font-semibold text-slate-800">{emp.phone || 'Not provided'}</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-slate-500">Residential Address</span>
                <span className="font-semibold text-slate-800">{emp.address || 'Not provided'}</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-slate-500">Emergency Contact</span>
                <span className="font-semibold text-slate-800">{emp.emergency_contact || 'Not provided'}</span>
              </div>
            </div>
          </Card>

          <Card title="Organizational Hierarchy">
            <div className="space-y-3 text-xs divide-y divide-slate-100">
              <div className="flex justify-between py-2">
                <span className="text-slate-500">Department</span>
                <span className="font-semibold text-slate-800">{emp.department_name || 'Engineering'}</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-slate-500">Designation</span>
                <span className="font-semibold text-slate-800">{emp.designation_title || 'Software Engineer'}</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-slate-500">Reporting Manager</span>
                <span className="font-semibold text-odoo-700">{emp.manager_name || 'Chief Executive Officer'}</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-slate-500">Email Verification</span>
                <span className="font-semibold text-emerald-600">✓ Verified</span>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* TAB 2: SALARY STRUCTURE */}
      {activeTab === 'salary' && (
        <Card
          title="Monthly Salary Structure"
          subtitle="Compensation breakdown and statutory deductions"
          action={
            isHrOrAdmin && (
              <button
                onClick={() => setEditingSalary(!editingSalary)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5"
              >
                <Edit className="w-3.5 h-3.5" />
                <span>{editingSalary ? 'Cancel Editing' : 'Edit Salary'}</span>
              </button>
            )
          }
        >
          {editingSalary ? (
            <form onSubmit={handleUpdateSalary} className="space-y-4 text-xs mt-3">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Basic Pay (₹)</label>
                  <input
                    type="number"
                    value={salaryForm.basic_salary}
                    onChange={(e) => setSalaryForm({ ...salaryForm, basic_salary: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">HRA (₹)</label>
                  <input
                    type="number"
                    value={salaryForm.hra}
                    onChange={(e) => setSalaryForm({ ...salaryForm, hra: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Allowances (₹)</label>
                  <input
                    type="number"
                    value={salaryForm.allowances}
                    onChange={(e) => setSalaryForm({ ...salaryForm, allowances: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">PF Deduction (₹)</label>
                  <input
                    type="number"
                    value={salaryForm.pf_deduction}
                    onChange={(e) => setSalaryForm({ ...salaryForm, pf_deduction: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tax Deduction (₹)</label>
                  <input
                    type="number"
                    value={salaryForm.tax_deduction}
                    onChange={(e) => setSalaryForm({ ...salaryForm, tax_deduction: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  className="px-5 py-2 gradient-odoo text-white font-bold rounded-xl shadow-md flex items-center gap-1.5"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Structure Updates</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4 mt-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 bg-emerald-50/70 rounded-2xl border border-emerald-100">
                  <p className="text-xs font-bold text-emerald-800 uppercase tracking-wider">Earnings</p>
                  <div className="mt-3 space-y-2 text-xs">
                    <div className="flex justify-between text-slate-700">
                      <span>Basic Pay:</span>
                      <span className="font-bold">₹{(sal?.basic_salary || 0).toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between text-slate-700">
                      <span>House Rent Allowance (HRA):</span>
                      <span className="font-bold">₹{(sal?.hra || 0).toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between text-slate-700">
                      <span>Special Allowances:</span>
                      <span className="font-bold">₹{(sal?.allowances || 0).toLocaleString('en-IN')}</span>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-rose-50/70 rounded-2xl border border-rose-100">
                  <p className="text-xs font-bold text-rose-800 uppercase tracking-wider">Deductions</p>
                  <div className="mt-3 space-y-2 text-xs">
                    <div className="flex justify-between text-slate-700">
                      <span>Provident Fund (PF):</span>
                      <span className="font-bold">₹{(sal?.pf_deduction || 0).toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between text-slate-700">
                      <span>Income Tax (TDS):</span>
                      <span className="font-bold">₹{(sal?.tax_deduction || 0).toLocaleString('en-IN')}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Net Payable Banner */}
              <div className="p-4 gradient-odoo text-white rounded-2xl shadow-md flex items-center justify-between">
                <div>
                  <p className="text-xs text-purple-200 font-semibold uppercase">Net Monthly Take-Home Pay</p>
                  <h3 className="text-2xl font-black mt-0.5">₹{(sal?.net_salary || 0).toLocaleString('en-IN')}</h3>
                </div>
                <CreditCard className="w-8 h-8 text-white/40" />
              </div>
            </div>
          )}
        </Card>
      )}

      {/* TAB 3: ATTENDANCE */}
      {activeTab === 'attendance' && (
        <Card title="Recent Attendance Records (Past 10 Days)">
          <div className="space-y-2 mt-2">
            {(data.recentAttendance || []).length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">No attendance records logged.</p>
            ) : (
              (data.recentAttendance || []).map((att) => (
                <div key={att.id} className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-bold text-slate-800">{new Date(att.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</p>
                    <p className="text-[11px] text-slate-500">In: {att.check_in || 'N/A'} | Out: {att.check_out || 'N/A'}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-slate-700">{att.total_hours} hrs</span>
                    <Badge variant={att.status === 'PRESENT' ? 'success' : 'warning'}>{att.status}</Badge>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      )}

      {/* TAB 4: LEAVE BALANCES */}
      {activeTab === 'leaves' && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {(data.leaveBalances || []).map((lb) => (
            <Card key={lb.id} className="text-center p-4">
              <p className="text-xs font-bold text-slate-700 truncate">{lb.leave_name}</p>
              <h3 className="text-2xl font-black text-slate-800 mt-2">{lb.remaining_days}</h3>
              <p className="text-[11px] text-slate-400 mt-0.5">remaining of {lb.accrued_days} days</p>
            </Card>
          ))}
        </div>
      )}

      {/* TAB 5: DOCUMENTS */}
      {activeTab === 'documents' && (
        <Card title="Uploaded Employee Documents">
          <div className="space-y-2 mt-2">
            {(data.documents || []).length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">No documents uploaded yet.</p>
            ) : (
              (data.documents || []).map((doc) => (
                <div key={doc.id} className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-3">
                    <FileText className="w-5 h-5 text-odoo-600" />
                    <div>
                      <p className="font-bold text-slate-800">{doc.title}</p>
                      <p className="text-[11px] text-slate-500">{doc.document_type} • {Math.round((doc.file_size || 1000) / 1024)} KB</p>
                    </div>
                  </div>
                  <Badge variant={doc.verification_status === 'VERIFIED' ? 'success' : 'warning'}>
                    {doc.verification_status}
                  </Badge>
                </div>
              ))
            )}
          </div>
        </Card>
      )}
    </div>
  );
};
