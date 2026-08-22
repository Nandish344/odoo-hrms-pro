import React from 'react';

export const Card = ({ children, className = '', title, action, subtitle }) => {
  return (
    <div className={`bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 md:p-6 transition-all hover:shadow-md ${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-3">
          <div>
            {title && <h3 className="text-base font-semibold text-slate-800">{title}</h3>}
            {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          {action && <div>{action}</div>}
        </div>
      )}
      {children}
    </div>
  );
};
