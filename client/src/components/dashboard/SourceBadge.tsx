import React from 'react';
import type { DataSourceLabel } from '@shared/types/station';

const BADGE_STYLES: Record<DataSourceLabel, string> = {
  'LIVE EXTERNAL': 'bg-[#10B981]/15 text-[#10B981] border-[#10B981]/40',
  CALCULATED: 'bg-[#38BDF8]/15 text-[#38BDF8] border-[#38BDF8]/40',
  SIMULATED: 'bg-[#FACC15]/15 text-[#FACC15] border-[#FACC15]/40',
  FORECAST: 'bg-purple-500/15 text-purple-300 border-purple-500/40',
  HARDWARE: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
  STALE: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  UNAVAILABLE: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
};

export const SourceBadge: React.FC<{ source: DataSourceLabel; className?: string }> = ({
  source,
  className = '',
}) => {
  return (
    <span
      className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-semibold tracking-wider uppercase ${BADGE_STYLES[source]} ${className}`}
    >
      {source}
    </span>
  );
};
