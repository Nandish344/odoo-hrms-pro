import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { DataTable, LoadingSpinner } from '../../components/common/DataTable';
import { ShieldCheck, Search, Filter, History, Lock, AlertCircle } from 'lucide-react';

export const AuditLogPage = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedAction, setSelectedAction] = useState('');

  const loadLogs = async () => {
    try {
      setLoading(true);
      const params = {};
      if (search) params.search = search;
      if (selectedAction) params.action = selectedAction;

      const res = await api.get('/audit', params);
      if (res.success) setLogs(res.data.logs || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, [search, selectedAction]);

  const getActionBadge = (action) => {
    if (action.includes('APPROVED') || action.includes('VERIFIED')) return <Badge variant="success">{action}</Badge>;
    if (action.includes('REJECTED') || action.includes('DELETED')) return <Badge variant="danger">{action}</Badge>;
    if (action.includes('UPDATED') || action.includes('OVERRIDE')) return <Badge variant="warning">{action}</Badge>;
    if (action.includes('LOGIN')) return <Badge variant="info">{action}</Badge>;
    return <Badge variant="primary">{action}</Badge>;
  };

  const columns = [
    {
      header: 'Timestamp',
      render: (l) => (
        <div className="text-xs">
          <p className="font-semibold text-slate-800">
            {new Date(l.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
          </p>
          <p className="text-[10px] text-slate-400">
            {new Date(l.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </p>
        </div>
      )
    },
    {
      header: 'Actor / User',
      render: (l) => <span className="font-bold text-slate-800 text-xs">{l.user_name || 'System / Anonymous'}</span>
    },
    {
      header: 'Action',
      render: (l) => getActionBadge(l.action)
    },
    {
      header: 'Entity / Target',
      render: (l) => (
        <span className="font-mono text-xs text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
          {l.entity_type} {l.entity_id ? `#${l.entity_id}` : ''}
        </span>
      )
    },
    {
      header: 'Activity Details',
      render: (l) => <span className="text-xs text-slate-700">{l.details}</span>
    },
    {
      header: 'IP Address',
      render: (l) => <span className="text-[11px] font-mono text-slate-400">{l.ip_address || '127.0.0.1'}</span>
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Security & Compliance Audit Trail</h2>
          <p className="text-xs text-slate-500 mt-0.5">Immutable record of system activities, salary changes, and approvals</p>
        </div>

        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Audit Logging Active</span>
        </div>
      </div>

      {/* Filter Bar */}
      <Card className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by user name or action details..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-odoo-500"
            />
          </div>

          <div>
            <select
              value={selectedAction}
              onChange={(e) => setSelectedAction(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-odoo-500"
            >
              <option value="">All Action Types</option>
              <option value="USER_LOGIN">User Login</option>
              <option value="EMPLOYEE_CREATED">Employee Created</option>
              <option value="EMPLOYEE_UPDATED">Employee Updated</option>
              <option value="SALARY_STRUCTURE_UPDATED">Salary Structure Updated</option>
              <option value="LEAVE_APPLIED">Leave Applied</option>
              <option value="LEAVE_APPROVED">Leave Approved</option>
              <option value="LEAVE_REJECTED">Leave Rejected</option>
              <option value="PAYROLL_EXECUTED">Payroll Executed</option>
              <option value="DOCUMENT_UPLOADED">Document Uploaded</option>
              <option value="DOCUMENT_VERIFIED">Document Verified</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Log Table */}
      {loading ? (
        <LoadingSpinner text="Retrieving audit records..." />
      ) : (
        <DataTable columns={columns} data={logs} />
      )}
    </div>
  );
};
