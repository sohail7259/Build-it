import React from 'react';
import type { ComponentId, StationState } from '@shared/types/station';

interface Props {
  state: StationState;
  selectedId: ComponentId | null;
  onSelect: (id: ComponentId) => void;
}

export const StationFallback2D: React.FC<Props> = ({ state, selectedId, onSelect }) => {
  const pb = state.powerBalance;
  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl border border-slate-800 bg-[#0B1120] p-4">
      <div className="mb-2 flex items-center justify-between text-xs text-[#94A3B8]">
        <span>2D Schematic Digital Twin (Fallback / Reduced-GPU Mode)</span>
        <span>
          Solar: {pb.solarAvailableKw.toFixed(1)} kW | Grid: {pb.gridImportKw.toFixed(1)} kW | BESS:{' '}
          {state.battery.socPercent.toFixed(1)}%
        </span>
      </div>
      <svg viewBox="0 0 800 440" className="h-[calc(100%-28px)] w-full rounded-lg bg-[#0F172A]">
        {/* Station Base */}
        <rect
          x="20"
          y="20"
          width="760"
          height="400"
          rx="12"
          fill="#111827"
          stroke={selectedId === 'STATION_BASE' ? '#FACC15' : '#1E293B'}
          strokeWidth="2"
          onClick={() => onSelect('STATION_BASE')}
          className="cursor-pointer"
        />
        {/* Solar Canopy */}
        <rect
          x="180"
          y="60"
          width="420"
          height="110"
          rx="8"
          fill="#1E3A8A"
          fillOpacity="0.45"
          stroke={selectedId === 'SOLAR_ARRAY_01' ? '#FACC15' : '#38BDF8'}
          strokeWidth="2"
          onClick={() => onSelect('SOLAR_ARRAY_01')}
          className="cursor-pointer"
        />
        <text x="390" y="110" textAnchor="middle" fill="#F8FAFC" fontSize="14" fontWeight="600">
          SOLAR_ARRAY_01 — 100 kWp ({pb.solarAvailableKw.toFixed(1)} kW)
        </text>

        {/* BESS, Inverter, Transformer */}
        <rect
          x="45"
          y="70"
          width="105"
          height="70"
          rx="6"
          fill="#064E3B"
          stroke={selectedId === 'BATTERY_BESS_01' ? '#FACC15' : '#10B981'}
          strokeWidth="2"
          onClick={() => onSelect('BATTERY_BESS_01')}
          className="cursor-pointer"
        />
        <text x="97" y="102" textAnchor="middle" fill="#F8FAFC" fontSize="11" fontWeight="600">
          BESS 200 kWh
        </text>
        <text x="97" y="122" textAnchor="middle" fill="#10B981" fontSize="11">
          {state.battery.socPercent.toFixed(1)}%
        </text>

        <rect
          x="45"
          y="165"
          width="105"
          height="55"
          rx="6"
          fill="#1E293B"
          stroke={selectedId === 'INVERTER_01' ? '#FACC15' : '#94A3B8'}
          strokeWidth="2"
          onClick={() => onSelect('INVERTER_01')}
          className="cursor-pointer"
        />
        <text x="97" y="197" textAnchor="middle" fill="#F8FAFC" fontSize="11">
          INVERTER_01
        </text>

        <rect
          x="45"
          y="245"
          width="105"
          height="65"
          rx="6"
          fill="#1E293B"
          stroke={selectedId === 'GRID_TRANSFORMER_01' ? '#FACC15' : pb.gridAvailable ? '#38BDF8' : '#EF4444'}
          strokeWidth="2"
          onClick={() => onSelect('GRID_TRANSFORMER_01')}
          className="cursor-pointer"
        />
        <text x="97" y="275" textAnchor="middle" fill="#F8FAFC" fontSize="11">
          GRID TX
        </text>
        <text x="97" y="294" textAnchor="middle" fill={pb.gridAvailable ? '#38BDF8' : '#EF4444'} fontSize="10">
          {pb.gridAvailable ? `${pb.gridImportKw.toFixed(1)} kW` : 'ISLANDED'}
        </text>

        {/* 4 Charging Bays */}
        {state.chargers.map((c, idx) => {
          const x = 190 + idx * 105;
          const sess = state.sessions.find((s) => s.id === c.activeSessionId);
          return (
            <g key={c.id} onClick={() => onSelect(c.id)} className="cursor-pointer">
              <rect
                x={x}
                y="210"
                width="90"
                height="130"
                rx="8"
                fill="#0B1120"
                stroke={selectedId === c.id ? '#FACC15' : c.status === 'CHARGING' ? '#10B981' : c.status === 'FAULT' ? '#EF4444' : '#334155'}
                strokeWidth="2"
              />
              <text x={x + 45} y="232" textAnchor="middle" fill="#F8FAFC" fontSize="10" fontWeight="600">
                {c.id.replace('CHARGER_', '')}
              </text>
              <text x={x + 45} y="248" textAnchor="middle" fill="#94A3B8" fontSize="9">
                {c.currentPowerKw.toFixed(1)} / {c.ratedPowerKw} kW
              </text>
              {sess && (
                <>
                  <rect x={x + 15} y="265" width="60" height="45" rx="6" fill={sess.colorHex} fillOpacity="0.8" />
                  <text x={x + 45} y="291" textAnchor="middle" fill="#0B1120" fontSize="10" fontWeight="700">
                    {sess.currentSoc.toFixed(0)}%
                  </text>
                  <text x={x + 45} y="328" textAnchor="middle" fill="#10B981" fontSize="9">
                    {sess.id}
                  </text>
                </>
              )}
            </g>
          );
        })}

        {/* Control Room & Sign */}
        <rect
          x="635"
          y="70"
          width="120"
          height="95"
          rx="6"
          fill="#1E293B"
          stroke={selectedId === 'CONTROL_ROOM' ? '#FACC15' : '#475569'}
          strokeWidth="2"
          onClick={() => onSelect('CONTROL_ROOM')}
          className="cursor-pointer"
        />
        <text x="695" y="122" textAnchor="middle" fill="#F8FAFC" fontSize="11">
          CONTROL_ROOM
        </text>

        <rect
          x="635"
          y="200"
          width="120"
          height="65"
          rx="6"
          fill="#1E293B"
          stroke={selectedId === 'WAITING_AREA' ? '#FACC15' : '#475569'}
          strokeWidth="2"
          onClick={() => onSelect('WAITING_AREA')}
          className="cursor-pointer"
        />
        <text x="695" y="236" textAnchor="middle" fill="#94A3B8" fontSize="10">
          WAITING_AREA
        </text>

        <rect
          x="635"
          y="290"
          width="120"
          height="45"
          rx="6"
          fill="#0B1120"
          stroke={selectedId === 'SUN_CHARGE_SIGN' ? '#FACC15' : '#FACC15'}
          strokeWidth="1.5"
          onClick={() => onSelect('SUN_CHARGE_SIGN')}
          className="cursor-pointer"
        />
        <text x="695" y="317" textAnchor="middle" fill="#FACC15" fontSize="11" fontWeight="700">
          SUN CHARGE
        </text>
      </svg>
    </div>
  );
};
