import React from 'react';

export const StatWidget = ({ title, value, subtitle, icon: Icon, trend, color = 'odoo' }) => {
  const colorMap = {
    odoo: 'bg-odoo-50 text-odoo-600 border-odoo-100',
    emerald: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    sky: 'bg-sky-50 text-sky-600 border-sky-100',
    amber: 'bg-amber-50 text-amber-600 border-amber-100',
    rose: 'bg-rose-50 text-rose-600 border-rose-100',
    purple: 'bg-purple-50 text-purple-600 border-purple-100'
  };

  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-start justify-between transition-all hover:shadow-md hover:border-slate-300">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</p>
        <h4 className="text-2xl font-bold text-slate-800 mt-1">{value}</h4>
        {subtitle && <p className="text-xs text-slate-500 mt-1">{subtitle}</p>}
        {trend && (
          <span className={`inline-flex items-center text-xs font-medium mt-2 ${trend.positive ? 'text-emerald-600' : 'text-rose-600'}`}>
            {trend.text}
          </span>
        )}
      </div>
      {Icon && (
        <div className={`p-3 rounded-xl border ${colorMap[color] || colorMap.odoo}`}>
          <Icon className="w-6 h-6" />
        </div>
      )}
    </div>
  );
};
