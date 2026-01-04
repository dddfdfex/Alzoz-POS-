import React, { forwardRef } from 'react';

export const Button: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' | 'success' | 'warning' }> = ({ className = '', variant = 'primary', ...props }) => {
  const baseStyle = "px-6 py-3 rounded-lg font-bold text-base transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed transform active:scale-[0.98]";
  const variants = {
    primary: "bg-emerald-600 text-white hover:bg-emerald-700 shadow-lg shadow-emerald-200",
    secondary: "bg-white text-gray-700 hover:bg-gray-50 border border-gray-300 shadow-sm",
    danger: "bg-red-600 text-white hover:bg-red-700 shadow-lg shadow-red-200",
    success: "bg-emerald-600 text-white hover:bg-emerald-700 shadow-lg shadow-emerald-200",
    warning: "bg-orange-500 text-white hover:bg-orange-600 shadow-lg shadow-orange-200"
  };

  return <button className={`${baseStyle} ${variants[variant]} ${className}`} {...props} />;
};

export const Input = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement> & { label?: string }>(
  ({ label, className = '', ...props }, ref) => {
    return (
      <div className="flex flex-col gap-2 w-full">
        {label && <label className="text-sm font-bold text-gray-700">{label}</label>}
        <input
          ref={ref}
          className={`px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-4 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all text-gray-900 placeholder-gray-400 font-bold bg-white ${className}`}
          {...props}
        />
      </div>
    );
  }
);
Input.displayName = 'Input';

export const Card: React.FC<React.HTMLAttributes<HTMLDivElement> & { title?: string, action?: React.ReactNode }> = ({ children, title, className = '', action, ...props }) => {
  return (
    <div className={`bg-white p-6 rounded-2xl shadow-sm border border-gray-200 ${className}`} {...props}>
      {(title || action) && (
        <div className="flex justify-between items-center mb-6 pb-4 border-b border-gray-100">
          {title && <h3 className="text-xl font-black text-gray-800">{title}</h3>}
          {action && <div>{action}</div>}
        </div>
      )}
      {children}
    </div>
  );
};

export const Modal: React.FC<{ isOpen: boolean; onClose: () => void; title: string; children: React.ReactNode }> = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fadeIn">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden transform transition-all scale-100 border border-gray-100">
        <div className="flex justify-between items-center p-5 bg-gray-50 border-b border-gray-200">
          <h3 className="text-xl font-black text-gray-800">{title}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors bg-white border border-gray-200 rounded-full p-2 hover:bg-red-50 hover:text-red-500 hover:border-red-200">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="p-6 max-h-[80vh] overflow-y-auto text-gray-700">
          {children}
        </div>
      </div>
    </div>
  );
};