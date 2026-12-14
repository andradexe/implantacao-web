export function MetricCard({ title, value, subtitle, icon: Icon, highlight = false, badgeText, onClick }) {
  return (
    <div
      onClick={onClick}
      className={`relative bg-white rounded-[10px] px-5 py-4 shadow-card transition-all ${
        highlight ? 'border border-[#F47A16]' : 'border border-[#E5E7EB]'
      } ${onClick ? 'cursor-pointer hover:border-[#0B304B]/40' : ''}`}
    >
      {badgeText && (
        <span className="absolute -top-2.5 left-4 bg-[#F47A16] text-white text-[10px] font-semibold px-2.5 py-0.5 rounded-full">
          {badgeText}
        </span>
      )}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[#555D66] truncate">{title}</p>
          <p className="mt-1 text-2xl font-bold text-[#0B304B] leading-tight">{value}</p>
          {subtitle && <p className="mt-1 text-[11px] text-[#64748B] truncate">{subtitle}</p>}
        </div>
        {Icon && (
          <div
            className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
              highlight ? 'bg-orange-50 text-[#F47A16]' : 'bg-[#F1F5F9] text-[#0B304B]'
            }`}
          >
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
    </div>
  );
}
