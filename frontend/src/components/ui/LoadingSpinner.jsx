import React from 'react';
import { Loader2 } from 'lucide-react';

const sizeMap = {
  sm: 'w-4 h-4',
  md: 'w-8 h-8',
  lg: 'w-12 h-12',
};

const LoadingSpinner = ({ size = 'md', text = '', className = '' }) => {
  return (
    <div className={`flex flex-col items-center justify-center p-8 gap-3 ${className}`}>
      <Loader2 className={`animate-spin text-violet-500 ${sizeMap[size] || sizeMap.md}`} />
      {text && <p className="text-sm text-slate-400 font-medium">{text}</p>}
    </div>
  );
};

export default LoadingSpinner;
