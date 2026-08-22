import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useNotify } from '../../context/NotificationContext';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { DataTable, LoadingSpinner } from '../../components/common/DataTable';
import {
  CalendarCheck,
  Calendar,
  CheckCircle,
  XCircle,
  PlusCircle,
  Clock,
  MessageSquare,
  Sparkles,
  Info
} from 'lucide-react';
import confetti from 'canvas-confetti';

export const LeavesPage = () => {
  const { user } = useAuth();
  const { notifySuccess, notifyError } = useNotify();
  const isApprover = ['ADMIN', 'HR', 'MANAGER'].includes(user?.role);

  const [activeTab, setActiveTab] = useState(isApprover ? 'approvals' : 'my');
  const [leaveTypes, setLeaveTypes] = useState([]);
  const [myBalances, setMyBalances] = useState([]);
  const [myLeaves, setMyLeaves] = useState([]);
  const [approvals, setApprovals] = useState([]);
  const [loading, setLoading] = useState(true);

  // Apply Modal
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [applyForm, setApplyForm] = useState({
    leave_type_id: '',
    start_date: new Date().toISOString().split('T')[0],
    end_date: new Date().toISOString().split('T')[0],
    is_half_day: false,
    reason: ''
  });
  const [applying, setApplying] = useState(false);

  // Approve / Reject Modal
  const [selectedLeave, setSelectedLeave] = useState(null);
  const [reviewAction, setReviewAction] = useState('APPROVED'); // 'APPROVED' or 'REJECTED'
  const [reviewComments, setReviewComments] = useState('');
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewing, setReviewing] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const [typesRes, balancesRes, myRes] = await Promise.all([
        api.get('/leaves/types'),
        api.get('/leaves/my-balances'),
        api.get('/leaves/my-requests')
      ]);

      if (typesRes.success) setLeaveTypes(typesRes.data.leaveTypes || []);
      if (balancesRes.success) setMyBalances(balancesRes.data.balances || []);
      if (myRes.success) setMyLeaves(myRes.data.leaves || []);

      if (isApprover) {
        const appRes = await api.get('/leaves/approvals');
        if (appRes.success) setApprovals(appRes.data.leaves || []);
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

  const handleApply = async (e) => {
    e.preventDefault();
    setApplying(true);
    try {
      const res = await api.post('/leaves/apply', applyForm);
      if (res.success) {
        notifySuccess('Leave request submitted successfully!');
        setShowApplyModal(false);
        setApplyForm({
          leave_type_id: '',
          start_date: new Date().toISOString().split('T')[0],
          end_date: new Date().toISOString().split('T')[0],
          is_half_day: false,
          reason: ''
        });
        loadData();
      }
    } catch (err) {
      notifyError(err.message || 'Failed to submit leave request');
    } finally {
      setApplying(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!selectedLeave) return;
    setReviewing(true);
    try {
      const res = await api.put(`/leaves/${selectedLeave.id}/status`, {
        status: reviewAction,
        comments: reviewComments
      });
      if (res.success) {
        notifySuccess(`Leave request ${reviewAction.toLowerCase()}!`);
        if (reviewAction === 'APPROVED') {
          confetti({ particleCount: 30, spread: 50 });
        }
        setShowReviewModal(false);
        setSelectedLeave(null);
        setReviewComments('');
        loadData();
      }
    } catch (err) {
      notifyError(err.message || 'Failed to update leave status');
    } finally {
      setReviewing(false);
    }
  };

  const openReviewModal = (leave, action) => {
    setSelectedLeave(leave);
    setReviewAction(action);
    setReviewComments(action === 'APPROVED' ? 'Approved. Enjoy your time off.' : 'Cannot approve due to project deadline.');
    setShowReviewModal(true);
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'APPROVED': return <Badge variant="success">APPROVED</Badge>;
      case 'REJECTED': return <Badge variant="danger">REJECTED</Badge>;
      case 'CANCELLED': return <Badge variant="default">CANCELLED</Badge>;
      default: return <Badge variant="warning">PENDING</Badge>;
    }
  };

  const myColumns = [
    {
      header: 'Leave Type',
      render: (l) => (
        <span className="font-bold text-slate-800">{l.leave_name}</span>
      )
    },
    {
      header: 'Date Range',
      render: (l) => (
        <span className="text-xs text-slate-600">
          {new Date(l.start_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - {new Date(l.end_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
        </span>
      )
    },
    {
      header: 'Days',
      render: (l) => <span className="font-mono font-bold text-slate-700">{l.total_days} day(s)</span>
    },
    { header: 'Reason', accessor: 'reason' },
    { header: 'Status', render: (l) => getStatusBadge(l.status) },
    {
      header: 'Approver / Remarks',
      render: (l) => (
        <div className="text-[11px] text-slate-500">
          <p className="font-semibold text-slate-700">{l.approver_name || 'Pending assignment'}</p>
          {l.approver_comments && <p className="text-slate-400 italic">"{l.approver_comments}"</p>}
        </div>
      )
    }
  ];

  const approvalColumns = [
    {
      header: 'Employee',
      render: (l) => (
        <div className="flex items-center gap-2">
          <img
            src={l.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${l.first_name}`}
            alt=""
            className="w-7 h-7 rounded-full bg-slate-100 object-cover"
          />
          <div>
            <p className="font-bold text-slate-800 leading-tight">{l.first_name} {l.last_name}</p>
            <p className="text-[10px] text-slate-400 font-mono">{l.department_name}</p>
          </div>
        </div>
      )
    },
    {
      header: 'Leave Type',
      render: (l) => <span className="font-semibold text-slate-700">{l.leave_name}</span>
    },
    {
      header: 'Duration',
      render: (l) => (
        <span className="text-xs text-slate-600">
          {l.total_days} day(s) ({new Date(l.start_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - {new Date(l.end_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })})
        </span>
      )
    },
    { header: 'Reason', accessor: 'reason' },
    { header: 'Status', render: (l) => getStatusBadge(l.status) },
    {
      header: 'Actions',
      render: (l) => (
        l.status === 'PENDING' ? (
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => openReviewModal(l, 'APPROVED')}
              className="px-2.5 py-1 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-lg text-xs font-bold transition-colors"
            >
              Approve
            </button>
            <button
              onClick={() => openReviewModal(l, 'REJECTED')}
              className="px-2.5 py-1 bg-rose-50 text-rose-700 hover:bg-rose-100 rounded-lg text-xs font-bold transition-colors"
            >
              Reject
            </button>
          </div>
        ) : (
          <span className="text-[11px] text-slate-400">Processed</span>
        )
      )
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Leave & Time-Off Management</h2>
          <p className="text-xs text-slate-500 mt-0.5">Apply for time-off, monitor balances, and review approvals</p>
        </div>

        <button
          onClick={() => setShowApplyModal(true)}
          className="px-4 py-2 gradient-odoo text-white rounded-xl text-xs font-bold shadow-md shadow-odoo-600/25 flex items-center gap-2 hover:opacity-95"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Apply for Leave</span>
        </button>
      </div>

      {/* Leave Balance Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {myBalances.map((b) => (
          <div key={b.id} className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm text-center">
            <p className="text-[11px] font-bold text-slate-500 truncate">{b.leave_name}</p>
            <h4 className="text-2xl font-black text-slate-800 mt-1">{b.remaining_days}</h4>
            <p className="text-[10px] text-slate-400 mt-0.5">Used: {b.used_days} / {b.accrued_days}d</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      {isApprover && (
        <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
          <button
            onClick={() => setActiveTab('approvals')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${activeTab === 'approvals' ? 'bg-odoo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-100'}`}
          >
            Pending Approvals Queue
          </button>
          <button
            onClick={() => setActiveTab('my')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${activeTab === 'my' ? 'bg-odoo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-100'}`}
          >
            My Leave History
          </button>
        </div>
      )}

      {/* Table Content */}
      {loading ? (
        <LoadingSpinner text="Fetching leave records..." />
      ) : activeTab === 'approvals' && isApprover ? (
        <DataTable columns={approvalColumns} data={approvals} />
      ) : (
        <DataTable columns={myColumns} data={myLeaves} />
      )}

      {/* Apply Leave Modal */}
      <Modal isOpen={showApplyModal} onClose={() => setShowApplyModal(false)} title="Apply for Time-Off / Leave">
        <form onSubmit={handleApply} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Leave Type</label>
            <select
              required
              value={applyForm.leave_type_id}
              onChange={(e) => setApplyForm({ ...applyForm, leave_type_id: e.target.value })}
              className="w-full p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-odoo-500"
            >
              <option value="">Select Leave Type...</option>
              {leaveTypes.map((t) => (
                <option key={t.id} value={t.id}>{t.name} ({t.max_days_per_year} days/yr)</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Start Date</label>
              <input
                type="date"
                required
                value={applyForm.start_date}
                onChange={(e) => setApplyForm({ ...applyForm, start_date: e.target.value })}
                className="w-full p-2 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">End Date</label>
              <input
                type="date"
                required
                value={applyForm.end_date}
                onChange={(e) => setApplyForm({ ...applyForm, end_date: e.target.value })}
                className="w-full p-2 border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="is_half_day"
              checked={applyForm.is_half_day}
              onChange={(e) => setApplyForm({ ...applyForm, is_half_day: e.target.checked })}
              className="rounded text-odoo-600 focus:ring-odoo-500"
            />
            <label htmlFor="is_half_day" className="font-semibold text-slate-700 cursor-pointer">
              Half Day Leave (0.5 Days)
            </label>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Reason / Purpose</label>
            <textarea
              required
              rows={3}
              placeholder="Provide context for your manager..."
              value={applyForm.reason}
              onChange={(e) => setApplyForm({ ...applyForm, reason: e.target.value })}
              className="w-full p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-odoo-500"
            />
          </div>

          <div className="p-3 bg-odoo-50 rounded-xl border border-odoo-100 flex items-start gap-2 text-odoo-800">
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <p className="text-[11px]">
              System automatically deducts only working days, skipping official weekends and company holidays!
            </p>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowApplyModal(false)}
              className="px-4 py-2 bg-slate-100 text-slate-700 font-semibold rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={applying}
              className="px-5 py-2 gradient-odoo text-white font-bold rounded-xl shadow-md"
            >
              {applying ? 'Submitting...' : 'Submit Application'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Review Modal */}
      <Modal isOpen={showReviewModal} onClose={() => setShowReviewModal(false)} title={`${reviewAction} Leave Request`}>
        <form onSubmit={handleReviewSubmit} className="space-y-4 text-xs">
          <p className="text-slate-600">
            Are you sure you want to <strong>{reviewAction.toLowerCase()}</strong> the leave request for <strong>{selectedLeave?.first_name} {selectedLeave?.last_name}</strong> ({selectedLeave?.total_days} days)?
          </p>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Remarks / Feedback</label>
            <input
              type="text"
              required
              value={reviewComments}
              onChange={(e) => setReviewComments(e.target.value)}
              className="w-full p-2.5 border border-slate-200 rounded-xl"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowReviewModal(false)}
              className="px-4 py-2 bg-slate-100 text-slate-700 font-semibold rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={reviewing}
              className={`px-5 py-2 text-white font-bold rounded-xl shadow-md ${reviewAction === 'APPROVED' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'}`}
            >
              {reviewing ? 'Processing...' : `Confirm ${reviewAction}`}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
