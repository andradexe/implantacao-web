export function Card({ title, subtitle, icon: Icon, action, children, className = '', bodyClassName = '' }) {
  return (
    <div className={`bg-white rounded-[10px] border border-[#E5E7EB] shadow-card ${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#F1F3F5]">
          <div className="flex items-center gap-2.5 min-w-0">
            {Icon && (
              <div className="w-8 h-8 rounded-lg bg-[#F5F6F8] flex items-center justify-center text-[#0B304B] shrink-0">
                <Icon className="w-4 h-4" />
              </div>
            )}
            <div className="min-w-0">
              {title && (
                <h2 className="text-[15px] font-semibold text-[#0B304B] truncate">{title}</h2>
              )}
              {subtitle && <p className="text-xs text-[#555D66] truncate">{subtitle}</p>}
            </div>
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      <div className={`p-5 ${bodyClassName}`}>{children}</div>
    </div>
  );
}
