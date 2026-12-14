import { ChevronDown } from 'lucide-react';

export function FloatingInput({
  label,
  error,
  required = false,
  className = '',
  inputClassName = '',
  suffix,
  ...props
}) {
  return (
    <div className={`relative ${className}`}>
      <label className="relative block">
        <span
          className={`absolute -top-2 left-2.5 z-10 bg-white px-1.5 text-[11px] font-medium leading-none ${
            error ? 'text-rose-600' : 'text-[#64748B]'
          }`}
        >
          {label}
          {required && <span className="text-[#F47A16] ml-0.5">*</span>}
        </span>
        <input
          {...props}
          className={`w-full h-11 rounded-md border bg-white px-3.5 text-sm text-[#0B304B] placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-1 ${
            suffix ? 'pr-12' : ''
          } ${
            error
              ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200'
              : 'border-[#D9DDE2] focus:border-[#0B304B] focus:ring-[#0B304B]/15'
          } disabled:bg-slate-50 disabled:text-slate-500 ${inputClassName}`}
        />
        {suffix && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">
            {suffix}
          </span>
        )}
      </label>
      {error && <p className="mt-1 text-xs text-rose-600">{error}</p>}
    </div>
  );
}

export function FloatingSelect({
  label,
  error,
  required = false,
  className = '',
  children,
  ...props
}) {
  return (
    <div className={`relative ${className}`}>
      <label className="relative block">
        <span
          className={`absolute -top-2 left-2.5 z-10 bg-white px-1.5 text-[11px] font-medium leading-none ${
            error ? 'text-rose-600' : 'text-[#64748B]'
          }`}
        >
          {label}
          {required && <span className="text-[#F47A16] ml-0.5">*</span>}
        </span>
        <select
          {...props}
          className={`w-full h-11 appearance-none rounded-md border bg-white pl-3.5 pr-9 text-sm text-[#0B304B] transition-colors focus:outline-none focus:ring-1 ${
            error
              ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200'
              : 'border-[#D9DDE2] focus:border-[#0B304B] focus:ring-[#0B304B]/15'
          } disabled:bg-slate-50 disabled:text-slate-500`}
        >
          {children}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
      </label>
      {error && <p className="mt-1 text-xs text-rose-600">{error}</p>}
    </div>
  );
}

export function FloatingTextarea({
  label,
  error,
  required = false,
  className = '',
  rows = 3,
  ...props
}) {
  return (
    <div className={`relative ${className}`}>
      <label className="relative block">
        <span
          className={`absolute -top-2 left-2.5 z-10 bg-white px-1.5 text-[11px] font-medium leading-none ${
            error ? 'text-rose-600' : 'text-[#64748B]'
          }`}
        >
          {label}
          {required && <span className="text-[#F47A16] ml-0.5">*</span>}
        </span>
        <textarea
          rows={rows}
          {...props}
          className={`w-full rounded-md border bg-white px-3.5 py-2.5 text-sm text-[#0B304B] placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-1 ${
            error
              ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200'
              : 'border-[#D9DDE2] focus:border-[#0B304B] focus:ring-[#0B304B]/15'
          } disabled:bg-slate-50 disabled:text-slate-500`}
        />
      </label>
      {error && <p className="mt-1 text-xs text-rose-600">{error}</p>}
    </div>
  );
}
