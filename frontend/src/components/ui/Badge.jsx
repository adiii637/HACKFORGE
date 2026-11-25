import React from 'react';

const colors = {
  default: 'bg-slate-800 text-slate-300 border-slate-700',
  purple: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  blue: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  green: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  yellow: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  red: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  indigo: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
};

const sizes = {
  sm: 'px-2 py-0.5 text-xs',
  md: 'px-2.5 py-1 text-xs font-medium',
  lg: 'px-3 py-1 text-sm font-medium',
};

const Badge = ({ children, color = 'default', size = 'md', className = '' }) => {
  return (
    <span
      className={`inline-flex items-center rounded-full border font-medium ${
        colors[color] || colors.default
      } ${sizes[size] || sizes.md} ${className}`}
    >
      {children}
    </span>
  );
};

export default Badge;
