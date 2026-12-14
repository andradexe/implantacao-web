import { STATUS_META } from '../../utils/formatters';

export function StatusBadge({ status, labelOverride }) {
  const meta = STATUS_META[status] || STATUS_META.indisponivel;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${meta.bg} ${meta.text} ${meta.border}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
      {labelOverride || meta.label}
    </span>
  );
}
