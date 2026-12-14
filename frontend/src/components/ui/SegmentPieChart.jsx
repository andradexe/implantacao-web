import { useState } from 'react';

const PIE_COLORS = [
  '#0B304B',
  '#F47A16',
  '#0D9488',
  '#2563EB',
  '#6366F1',
  '#D97706',
  '#10B981',
  '#0EA5E9',
  '#64748B',
  '#E11D48',
];

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describePieSlice(cx, cy, r, startAngle, endAngle) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
}

export function SegmentPieChart({ segments = [], emptyText = 'Sem dados registrados.' }) {
  const [hoveredIndex, setHoveredIndex] = useState(null);
  const totalAll = segments.reduce((acc, s) => acc + Number(s.total || 0), 0);

  if (!segments.length || totalAll === 0) {
    return <p className="text-xs text-[#555D66] py-10 text-center">{emptyText}</p>;
  }

  let currentAngle = 0;
  const slices = segments.map((seg, idx) => {
    const value = Number(seg.total || 0);
    const pct = totalAll > 0 ? Math.round((value / totalAll) * 100) : 0;
    const sweep = (value / totalAll) * 360;
    const startAngle = currentAngle;
    const endAngle = currentAngle + sweep;
    currentAngle = endAngle;
    return {
      ...seg,
      value,
      pct,
      color: PIE_COLORS[idx % PIE_COLORS.length],
      startAngle,
      endAngle,
    };
  });

  const activeSlice = hoveredIndex !== null ? slices[hoveredIndex] : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-col items-center">
        <div className="relative w-44 h-44">
          <svg viewBox="0 0 200 200" className="w-full h-full overflow-visible">
            {slices.length === 1 ? (
              <circle
                cx="100"
                cy="100"
                r="86"
                fill={slices[0].color}
                stroke="#FFFFFF"
                strokeWidth="2"
                onMouseEnter={() => setHoveredIndex(0)}
                onMouseLeave={() => setHoveredIndex(null)}
                className="cursor-pointer transition-opacity"
              />
            ) : (
              slices.map((slice, idx) => {
                const isHovered = hoveredIndex === idx;
                const dimmed = hoveredIndex !== null && !isHovered;
                return (
                  <path
                    key={slice.segment}
                    d={describePieSlice(100, 100, isHovered ? 90 : 86, slice.startAngle, slice.endAngle)}
                    fill={slice.color}
                    stroke="#FFFFFF"
                    strokeWidth="2"
                    onMouseEnter={() => setHoveredIndex(idx)}
                    onMouseLeave={() => setHoveredIndex(null)}
                    className={`cursor-pointer transition-all duration-150 ${
                      dimmed ? 'opacity-45' : 'opacity-100'
                    }`}
                  >
                    <title>{`${slice.segment}: ${slice.value} (${slice.pct}%)`}</title>
                  </path>
                );
              })
            )}
          </svg>
        </div>

        <div className="mt-2 min-h-[22px] text-center">
          {activeSlice ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F6F8] border border-[#E5E7EB] px-3 py-0.5 text-[11px] font-semibold text-[#0B304B]">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: activeSlice.color }}
              />
              {activeSlice.segment}: {activeSlice.value} ({activeSlice.pct}%)
            </span>
          ) : (
            <span className="text-[11px] text-[#555D66]">
              Total: <strong className="text-[#0B304B]">{totalAll}</strong> atendimento(s)
            </span>
          )}
        </div>
      </div>

      <div className="max-h-36 overflow-y-auto pr-1 space-y-1.5 border-t border-[#F1F3F5] pt-3">
        {slices.map((slice, idx) => (
          <div
            key={slice.segment}
            onMouseEnter={() => setHoveredIndex(idx)}
            onMouseLeave={() => setHoveredIndex(null)}
            className={`flex items-center justify-between gap-2 text-xs px-2 py-1 rounded cursor-pointer transition-colors ${
              hoveredIndex === idx ? 'bg-[#F5F6F8]' : ''
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: slice.color }}
              />
              <span className="font-medium text-[#0B304B] truncate">{slice.segment}</span>
            </div>
            <span className="text-[#555D66] shrink-0 font-semibold">
              {slice.value} <span className="font-normal text-[11px]">({slice.pct}%)</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
