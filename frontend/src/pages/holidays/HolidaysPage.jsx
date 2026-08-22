import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useNotify } from '../../context/NotificationContext';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { LoadingSpinner } from '../../components/common/DataTable';
import { CalendarDays, PlusCircle, Trash2, Calendar, Sparkles } from 'lucide-react';

export const HolidaysPage = () => {
  const { user } = useAuth();
  const { notifySuccess, notifyError } = useNotify();
  const isHrOrAdmin = ['ADMIN', 'HR'].includes(user?.role);

  const [holidays, setHolidays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    date: new Date().toISOString().split('T')[0],
    description: '',
    type: 'COMPANY',
    is_recurring: false
  });

  const loadHolidays = async () => {
    try {
      setLoading(true);
      const res = await api.get('/holidays');
      if (res.success) setHolidays(res.data.holidays || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHolidays();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/holidays', formData);
      if (res.success) {
        notifySuccess('Holiday added to calendar!');
        setShowAddModal(false);
        setFormData({ name: '', date: new Date().toISOString().split('T')[0], description: '', type: 'COMPANY', is_recurring: false });
        loadHolidays();
      }
    } catch (err) {
      notifyError(err.message || 'Failed to add holiday');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Remove this holiday from company calendar?')) return;
    try {
      const res = await api.delete(`/holidays/${id}`);
      if (res.success) {
        notifySuccess('Holiday removed.');
        loadHolidays();
      }
    } catch (err) {
      notifyError(err.message || 'Failed to remove holiday');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Company Holiday Calendar</h2>
          <p className="text-xs text-slate-500 mt-0.5">Official company non-working days and national breaks</p>
        </div>

        {isHrOrAdmin && (
          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2 gradient-odoo text-white rounded-xl text-xs font-bold shadow-md shadow-odoo-600/25 flex items-center gap-2 hover:opacity-95"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Add Holiday</span>
          </button>
        )}
      </div>

      {/* Holiday Cards Grid */}
      {loading ? (
        <LoadingSpinner text="Fetching company calendar..." />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {holidays.map((h) => {
            const isUpcoming = new Date(h.date) >= new Date();
            return (
              <div
                key={h.id}
                className={`bg-white rounded-2xl border p-5 shadow-sm transition-all hover:shadow-md ${
                  isUpcoming ? 'border-odoo-200 ring-1 ring-odoo-50' : 'border-slate-200/80 opacity-80'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`p-3 rounded-2xl ${isUpcoming ? 'gradient-odoo text-white shadow-md' : 'bg-slate-100 text-slate-600'}`}>
                      <CalendarDays className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-800 text-sm">{h.name}</h4>
                      <p className="text-xs font-semibold text-odoo-600">
                        {new Date(h.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                      </p>
                    </div>
                  </div>

                  {isHrOrAdmin && (
                    <button
                      onClick={() => handleDelete(h.id)}
                      className="text-slate-400 hover:text-rose-600 p-1 rounded-lg"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-500">{h.description || 'Public Holiday'}</span>
                  <Badge variant={h.type === 'NATIONAL' ? 'primary' : 'info'}>{h.type}</Badge>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Holiday Modal */}
      <Modal isOpen={showAddModal} onClose={() => setShowAddModal(false)} title="Add Company Holiday">
        <form onSubmit={handleCreate} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Holiday Name</label>
            <input
              type="text"
              required
              placeholder="e.g. Diwali Festival"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full p-2.5 border border-slate-200 rounded-xl"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Holiday Date</label>
              <input
                type="date"
                required
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                className="w-full p-2.5 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Holiday Type</label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                className="w-full p-2.5 border border-slate-200 rounded-xl"
              >
                <option value="COMPANY">Company Holiday</option>
                <option value="NATIONAL">National Public Holiday</option>
                <option value="OPTIONAL">Optional / Restricted</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Description / Notes</label>
            <input
              type="text"
              placeholder="Festival break across all tech centers"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full p-2.5 border border-slate-200 rounded-xl"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              className="px-4 py-2 bg-slate-100 text-slate-700 font-semibold rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 gradient-odoo text-white font-bold rounded-xl shadow-md"
            >
              Save Holiday
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
