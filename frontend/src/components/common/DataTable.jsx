import React from 'react';

export const DataTable = ({ columns, data, loading = false, emptyMessage = 'No records found.' }) => {
  if (loading) {
    return (
      <div className="py-12 flex flex-col items-center justify-center text-slate-400">
        <div className="w-8 h-8 border-4 border-odoo-200 border-t-odoo-600 rounded-full animate-spin"></div>
        <p className="text-xs font-medium mt-3 text-slate-500">Loading data...</p>
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="py-12 text-center text-slate-400 bg-slate-50/50 rounded-xl border border-dashed border-slate-200 my-2">
        <p className="text-sm font-medium text-slate-500">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200/80">
      <table className="w-full text-left text-sm text-slate-700">
        <thead className="bg-slate-50/80 text-xs uppercase font-semibold text-slate-500 border-b border-slate-200/80">
          <tr>
            {columns.map((col, idx) => (
              <th key={idx} className={`px-4 py-3.5 ${col.className || ''}`}>
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {data.map((row, rowIdx) => (
            <tr key={row.id || rowIdx} className="hover:bg-slate-50/80 transition-colors">
              {columns.map((col, colIdx) => (
                <td key={colIdx} className={`px-4 py-3.5 ${col.cellClassName || ''}`}>
                  {col.render ? col.render(row) : row[col.accessor]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export const LoadingSpinner = ({ text = 'Loading...' }) => (
  <div className="min-h-[300px] flex flex-col items-center justify-center">
    <div className="w-10 h-10 border-4 border-odoo-200 border-t-odoo-600 rounded-full animate-spin"></div>
    <p className="text-sm font-medium text-slate-500 mt-4">{text}</p>
  </div>
);
