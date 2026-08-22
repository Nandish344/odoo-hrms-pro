import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { useNotify } from '../../context/NotificationContext';
import { Modal } from '../../components/common/Modal';
import { UserPlus, Hash, Mail, Phone, Calendar, DollarSign, Building } from 'lucide-react';

export const AddEmployeeModal = ({ isOpen, onClose, onEmployeeAdded }) => {
  const { notifySuccess, notifyError } = useNotify();
  const [departments, setDepartments] = useState([]);
  const [designations, setDesignations] = useState([]);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    employee_id: `EMP${Math.floor(100 + Math.random() * 900)}`,
    first_name: '',
    last_name: '',
    email: '',
    role: 'EMPLOYEE',
    department_id: '',
    designation_id: '',
    phone: '',
    joining_date: new Date().toISOString().split('T')[0],
    basic_salary: 60000,
    hra: 20000,
    allowances: 10000,
    pf_deduction: 4800,
    tax_deduction: 6200
  });

  useEffect(() => {
    if (isOpen) {
      api.get('/org/departments').then(res => res.success && setDepartments(res.data.departments || []));
      api.get('/org/designations').then(res => res.success && setDesignations(res.data.designations || []));
    }
  }, [isOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/employees', formData);
      if (res.success) {
        notifySuccess('Employee created successfully!');
        if (onEmployeeAdded) onEmployeeAdded(res.data.employee);
        onClose();
      }
    } catch (err) {
      notifyError(err.message || 'Failed to create employee');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Add New Employee to Workplace">
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Employee ID</label>
            <input
              type="text"
              required
              value={formData.employee_id}
              onChange={(e) => setFormData({ ...formData, employee_id: e.target.value })}
              className="w-full p-2 border border-slate-200 rounded-xl focus:outline-none focus:border-odoo-500 font-mono"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Role / Permissions</label>
            <select
              value={formData.role}
              onChange={(e) => setFormData({ ...formData, role: e.target.value })}
              className="w-full p-2 border border-slate-200 rounded-xl focus:outline-none focus:border-odoo-500"
            >
              <option value="EMPLOYEE">Employee (Standard)</option>
              <option value="MANAGER">Manager / Team Lead</option>
              <option value="HR">HR Specialist</option>
              <option value="ADMIN">System Administrator</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">First Name</label>
            <input
              type="text"
              required
              placeholder="Elena"
              value={formData.first_name}
              onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
              className="w-full p-2 border border-slate-200 rounded-xl focus:outline-none focus:border-odoo-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Last Name</label>
            <input
              type="text"
              required
              placeholder="Rostova"
              value={formData.last_name}
              onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
              className="w-full p-2 border border-slate-200 rounded-xl focus:outline-none focus:border-odoo-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Official Email</label>
            <input
              type="email"
              required
              placeholder="name@company.com"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full p-2 border border-slate-200 rounded-xl focus:outline-none focus:border-odoo-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Phone Number</label>
            <input
              type="text"
              placeholder="+1-555-0199"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              className="w-full p-2 border border-slate-200 rounded-xl focus:outline-none focus:border-odoo-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Department</label>
            <select
              value={formData.department_id}
              onChange={(e) => setFormData({ ...formData, department_id: e.target.value })}
              className="w-full p-2 border border-slate-200 rounded-xl focus:outline-none focus:border-odoo-500"
            >
              <option value="">Select Department...</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Designation</label>
            <select
              value={formData.designation_id}
              onChange={(e) => setFormData({ ...formData, designation_id: e.target.value })}
              className="w-full p-2 border border-slate-200 rounded-xl focus:outline-none focus:border-odoo-500"
            >
              <option value="">Select Designation...</option>
              {designations.map((des) => (
                <option key={des.id} value={des.id}>{des.title}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Initial Salary Structure */}
        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
          <p className="font-bold text-slate-700">Initial Salary Structure (Monthly)</p>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[11px] text-slate-500">Basic Pay</label>
              <input
                type="number"
                value={formData.basic_salary}
                onChange={(e) => setFormData({ ...formData, basic_salary: e.target.value })}
                className="w-full p-1.5 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500">HRA</label>
              <input
                type="number"
                value={formData.hra}
                onChange={(e) => setFormData({ ...formData, hra: e.target.value })}
                className="w-full p-1.5 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500">Allowances</label>
              <input
                type="number"
                value={formData.allowances}
                onChange={(e) => setFormData({ ...formData, allowances: e.target.value })}
                className="w-full p-1.5 border border-slate-200 rounded-lg"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2 gradient-odoo hover:opacity-95 text-white font-bold rounded-xl shadow-md"
          >
            {loading ? 'Creating Employee...' : 'Save & Onboard'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
