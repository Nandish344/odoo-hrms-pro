import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useNotify } from '../../context/NotificationContext';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { LoadingSpinner } from '../../components/common/DataTable';
import {
  Network,
  Building,
  Briefcase,
  Users,
  PlusCircle,
  ChevronDown,
  ChevronRight,
  Shield
} from 'lucide-react';

// Recursive Org Tree Node Component
const OrgNode = ({ node }) => {
  const [expanded, setExpanded] = useState(true);
  const hasChildren = node.subordinates && node.subordinates.length > 0;

  return (
    <div className="flex flex-col items-center">
      {/* Node Card */}
      <div className="bg-white rounded-2xl border-2 border-odoo-200/80 p-3.5 shadow-md hover:shadow-xl hover:border-odoo-600 transition-all w-56 text-center relative z-10">
        <img
          src={node.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${node.first_name}`}
          alt=""
          className="w-12 h-12 rounded-full mx-auto bg-slate-100 object-cover border-2 border-odoo-300 -mt-7 mb-2 shadow-sm"
        />
        <h4 className="font-bold text-slate-800 text-xs truncate">{node.first_name} {node.last_name}</h4>
        <p className="text-[10px] text-slate-500 font-medium truncate">{node.designation_title || 'Leader'}</p>
        <p className="text-[10px] text-odoo-600 font-bold mt-0.5">{node.department_name}</p>

        <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-center gap-1.5">
          <Badge variant={node.role === 'ADMIN' ? 'primary' : node.role === 'MANAGER' ? 'info' : 'default'} size="sm">
            {node.role}
          </Badge>
          {hasChildren && (
            <button
              onClick={() => setExpanded(!expanded)}
              className="text-[10px] text-slate-400 hover:text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded flex items-center gap-0.5"
            >
              {expanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
              <span>{node.subordinates.length}</span>
            </button>
          )}
        </div>
      </div>

      {/* Children Branches */}
      {hasChildren && expanded && (
        <div className="flex flex-col items-center">
          {/* Vertical Connecting Line */}
          <div className="w-0.5 h-6 bg-slate-300"></div>

          {/* Horizontal Branch Line for multiple children */}
          <div className="flex items-start gap-6 relative pt-4">
            {node.subordinates.length > 1 && (
              <div className="absolute top-0 left-1/2 -translate-x-1/2 h-0.5 bg-slate-300" style={{ width: `calc(100% - 14rem)` }}></div>
            )}
            {node.subordinates.map((child) => (
              <div key={child.id} className="relative flex flex-col items-center">
                <div className="w-0.5 h-4 bg-slate-300 absolute -top-4"></div>
                <OrgNode node={child} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export const OrgStructurePage = () => {
  const { user } = useAuth();
  const { notifySuccess, notifyError } = useNotify();
  const isHrOrAdmin = ['ADMIN', 'HR'].includes(user?.role);

  const [activeView, setActiveView] = useState('chart'); // 'chart' or 'departments'
  const [tree, setTree] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);

  // Add Dept Modal
  const [showDeptModal, setShowDeptModal] = useState(false);
  const [deptForm, setDeptForm] = useState({ name: '', code: '', description: '' });

  const loadData = async () => {
    try {
      setLoading(true);
      const [chartRes, deptRes] = await Promise.all([
        api.get('/org/chart'),
        api.get('/org/departments')
      ]);

      if (chartRes.success) setTree(chartRes.data.tree || []);
      if (deptRes.success) setDepartments(deptRes.data.departments || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateDept = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/org/departments', deptForm);
      if (res.success) {
        notifySuccess('Department created successfully!');
        setShowDeptModal(false);
        setDeptForm({ name: '', code: '', description: '' });
        loadData();
      }
    } catch (err) {
      notifyError(err.message || 'Failed to create department');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Organization Structure & Hierarchy</h2>
          <p className="text-xs text-slate-500 mt-0.5">Interactive visual reporting tree and department directories</p>
        </div>

        <div className="flex items-center gap-2">
          {/* View Toggle */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              onClick={() => setActiveView('chart')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${activeView === 'chart' ? 'bg-white shadow-sm text-odoo-600' : 'text-slate-500'}`}
            >
              Org Tree View
            </button>
            <button
              onClick={() => setActiveView('departments')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${activeView === 'departments' ? 'bg-white shadow-sm text-odoo-600' : 'text-slate-500'}`}
            >
              Departments
            </button>
          </div>

          {isHrOrAdmin && (
            <button
              onClick={() => setShowDeptModal(true)}
              className="px-3.5 py-2 gradient-odoo text-white rounded-xl text-xs font-bold shadow-md shadow-odoo-600/25 flex items-center gap-1.5 hover:opacity-95"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Add Department</span>
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <LoadingSpinner text="Generating interactive hierarchy tree..." />
      ) : activeView === 'chart' ? (
        <Card className="p-8 overflow-x-auto min-h-[500px] flex justify-center items-start bg-slate-50/50">
          <div className="pt-6">
            {tree.length === 0 ? (
              <p className="text-xs text-slate-400 py-12 text-center">No organization hierarchy established yet.</p>
            ) : (
              <div className="flex items-start gap-12">
                {tree.map((root) => (
                  <OrgNode key={root.id} node={root} />
                ))}
              </div>
            )}
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {departments.map((dept) => (
            <Card key={dept.id} className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <Badge variant="primary" size="sm">{dept.code}</Badge>
                  <h3 className="text-base font-bold text-slate-800 mt-2">{dept.name}</h3>
                  <p className="text-xs text-slate-500 mt-1">{dept.description || 'Enterprise department unit'}</p>
                </div>
                <div className="p-2.5 bg-odoo-50 text-odoo-600 rounded-xl">
                  <Building className="w-5 h-5" />
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                <span>Head: <strong className="text-slate-800">{dept.manager_name || 'Unassigned'}</strong></span>
                <Badge variant="default">{dept.employee_count || 0} Members</Badge>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Add Department Modal */}
      <Modal isOpen={showDeptModal} onClose={() => setShowDeptModal(false)} title="Create New Department">
        <form onSubmit={handleCreateDept} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Department Name</label>
            <input
              type="text"
              required
              placeholder="e.g. Artificial Intelligence & Robotics"
              value={deptForm.name}
              onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })}
              className="w-full p-2.5 border border-slate-200 rounded-xl"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Department Code</label>
            <input
              type="text"
              required
              placeholder="e.g. AIR"
              value={deptForm.code}
              onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value.toUpperCase() })}
              className="w-full p-2.5 border border-slate-200 rounded-xl font-mono"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Description</label>
            <textarea
              rows={3}
              placeholder="Key mission and function of this division..."
              value={deptForm.description}
              onChange={(e) => setDeptForm({ ...deptForm, description: e.target.value })}
              className="w-full p-2.5 border border-slate-200 rounded-xl"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowDeptModal(false)}
              className="px-4 py-2 bg-slate-100 text-slate-700 font-semibold rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 gradient-odoo text-white font-bold rounded-xl shadow-md"
            >
              Create Department
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
