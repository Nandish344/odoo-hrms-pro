import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { DataTable, LoadingSpinner } from '../../components/common/DataTable';
import { AddEmployeeModal } from './AddEmployeeModal';
import {
  Users,
  Search,
  Filter,
  UserPlus,
  Grid,
  List,
  Mail,
  Phone,
  Building,
  Briefcase,
  ChevronRight
} from 'lucide-react';

export const EmployeeList = ({ onSelectEmployee }) => {
  const { user } = useAuth();
  const isHrOrAdmin = ['ADMIN', 'HR'].includes(user?.role);

  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedDept, setSelectedDept] = useState('');
  const [selectedRole, setSelectedRole] = useState('');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'table'
  const [showAddModal, setShowAddModal] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const params = {};
      if (search) params.search = search;
      if (selectedDept) params.department_id = selectedDept;
      if (selectedRole) params.role = selectedRole;

      const [empRes, deptRes] = await Promise.all([
        api.get('/employees', params),
        api.get('/org/departments')
      ]);

      if (empRes.success) setEmployees(empRes.data.employees || []);
      if (deptRes.success) setDepartments(deptRes.data.departments || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [search, selectedDept, selectedRole]);

  const getRoleBadge = (role) => {
    switch (role) {
      case 'ADMIN': return <Badge variant="primary">ADMIN</Badge>;
      case 'HR': return <Badge variant="purple">HR</Badge>;
      case 'MANAGER': return <Badge variant="info">MANAGER</Badge>;
      default: return <Badge variant="default">EMPLOYEE</Badge>;
    }
  };

  const tableColumns = [
    {
      header: 'Employee',
      render: (emp) => (
        <div className="flex items-center gap-3">
          <img
            src={emp.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${emp.first_name}`}
            alt=""
            className="w-9 h-9 rounded-full bg-slate-100 object-cover border border-slate-200"
          />
          <div>
            <p className="font-bold text-slate-800 leading-tight">{emp.first_name} {emp.last_name}</p>
            <p className="text-[11px] text-slate-500 font-mono">{emp.employee_id}</p>
          </div>
        </div>
      )
    },
    {
      header: 'Department & Role',
      render: (emp) => (
        <div>
          <p className="font-semibold text-slate-700">{emp.department_name || 'General'}</p>
          <p className="text-[11px] text-slate-500">{emp.designation_title || 'Specialist'}</p>
        </div>
      )
    },
    {
      header: 'Contact',
      render: (emp) => (
        <div className="text-xs">
          <p className="text-slate-700">{emp.email}</p>
          <p className="text-slate-400 text-[11px]">{emp.phone || 'No phone'}</p>
        </div>
      )
    },
    {
      header: 'Access Level',
      render: (emp) => getRoleBadge(emp.role)
    },
    {
      header: 'Status',
      render: (emp) => (
        <Badge variant={emp.is_active ? 'success' : 'danger'}>
          {emp.is_active ? 'Active' : 'Inactive'}
        </Badge>
      )
    },
    {
      header: 'Actions',
      render: (emp) => (
        <button
          onClick={() => onSelectEmployee(emp.id)}
          className="px-3 py-1.5 bg-slate-100 hover:bg-odoo-50 hover:text-odoo-700 text-slate-700 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1"
        >
          <span>View Profile</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      )
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Employee Directory</h2>
          <p className="text-xs text-slate-500 mt-0.5">Browse all team members and profiles</p>
        </div>

        <div className="flex items-center gap-2">
          {/* View Switcher */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg text-xs transition-colors ${viewMode === 'grid' ? 'bg-white shadow-sm text-odoo-600' : 'text-slate-500'}`}
            >
              <Grid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg text-xs transition-colors ${viewMode === 'table' ? 'bg-white shadow-sm text-odoo-600' : 'text-slate-500'}`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>

          {/* Add Employee Button */}
          {isHrOrAdmin && (
            <button
              onClick={() => setShowAddModal(true)}
              className="px-4 py-2 gradient-odoo text-white rounded-xl text-xs font-bold shadow-md shadow-odoo-600/25 flex items-center gap-2 hover:opacity-95 transition-all"
            >
              <UserPlus className="w-4 h-4" />
              <span>Add Employee</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter & Search Bar */}
      <Card className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by name, email, or ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-odoo-500 focus:bg-white transition-colors"
            />
          </div>

          <div>
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-odoo-500"
            >
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-odoo-500"
            >
              <option value="">All Roles</option>
              <option value="ADMIN">Admin</option>
              <option value="HR">HR</option>
              <option value="MANAGER">Manager</option>
              <option value="EMPLOYEE">Employee</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Content Rendering */}
      {loading ? (
        <LoadingSpinner text="Loading employee directory..." />
      ) : employees.length === 0 ? (
        <Card className="py-12 text-center text-slate-400">
          <Users className="w-10 h-10 mx-auto text-slate-300 mb-2" />
          <p className="text-sm font-semibold text-slate-600">No employees found matching criteria.</p>
        </Card>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {employees.map((emp) => (
            <div
              key={emp.id}
              onClick={() => onSelectEmployee(emp.id)}
              className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm hover:shadow-lg hover:border-odoo-200 transition-all cursor-pointer flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <img
                    src={emp.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${emp.first_name}`}
                    alt=""
                    className="w-14 h-14 rounded-2xl bg-slate-100 object-cover border border-slate-200 group-hover:scale-105 transition-transform"
                  />
                  {getRoleBadge(emp.role)}
                </div>

                <div className="mt-3">
                  <h3 className="font-bold text-slate-800 text-sm group-hover:text-odoo-600 transition-colors">
                    {emp.first_name} {emp.last_name}
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">{emp.designation_title || 'Software Engineer'}</p>
                  <p className="text-[11px] text-odoo-600 font-semibold mt-0.5">{emp.department_name || 'Engineering'}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 space-y-1 text-xs text-slate-600">
                  <div className="flex items-center gap-2 truncate">
                    <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate text-[11px]">{emp.email}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="text-[11px]">{emp.phone || 'N/A'}</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-slate-500">
                <span className="font-mono text-[11px]">{emp.employee_id}</span>
                <span className="text-odoo-600 group-hover:translate-x-1 transition-transform flex items-center gap-0.5">
                  Details →
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <DataTable columns={tableColumns} data={employees} />
      )}

      {/* Add Employee Modal */}
      <AddEmployeeModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onEmployeeAdded={loadData}
      />
    </div>
  );
};
