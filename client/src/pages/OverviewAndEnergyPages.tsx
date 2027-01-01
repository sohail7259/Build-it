import React from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BatteryCharging, IndianRupee, Leaf, Sun, Zap } from 'lucide-react';
import { api } from '../services/api';
import { useStation } from '../state/useStationStore';
import { SourceBadge } from '../components/dashboard/SourceBadge';
import type { EnergyStrategy } from '@shared/types/station';

export const OverviewPage: React.FC = () => {
  const { state, setActivePage, setSelectedComponentId } = useStation();
  if (!state) return null;
  const pb = state.powerBalance;

  const kpis = [
    {
      label: 'Solar Generation',
      value: `${pb.solarAvailableKw.toFixed(1)} kW`,
      sub: `${pb.solarIrradianceWm2} W/m² • 100 kWp`,
      icon: Sun,
      color: 'text-[#FACC15]',
      source: 'CALCULATED' as const,
    },
    {
      label: 'BESS Storage',
      value: `${state.battery.socPercent.toFixed(1)}%`,
      sub: `${state.battery.deliverableEnergyKwh.toFixed(1)} kWh deliverable`,
      icon: BatteryCharging,
      color: 'text-[#10B981]',
      source: 'SIMULATED' as const,
    },
    {
      label: 'Active Charger Load',
      value: `${pb.chargersInputKw.toFixed(1)} kW`,
      sub: `${state.chargers.filter((c) => c.status === 'CHARGING').length}/4 bays charging`,
      icon: Zap,
      color: 'text-[#38BDF8]',
      source: 'SIMULATED' as const,
    },
    {
      label: 'Revenue & CO₂ Avoided',
      value: `₹${state.metrics.totalRevenueInr.toFixed(0)}`,
      sub: `${state.metrics.co2AvoidedKg.toFixed(1)} kg CO₂ avoided`,
      icon: IndianRupee,
      color: 'text-[#10B981]',
      source: 'CALCULATED' as const,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-xl border border-slate-800 bg-[#111827] p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#94A3B8]">{k.label}</span>
              <SourceBadge source={k.source} />
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className={`font-display text-2xl font-bold ${k.color}`}>{k.value}</span>
              <k.icon className={`h-5 w-5 ${k.color} opacity-80`} />
            </div>
            <p className="mt-1 text-xs text-[#94A3B8]">{k.sub}</p>
          </div>
        ))}
      </div>

      {/* Live Power Dispatch Chart */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-xl border border-slate-800 bg-[#111827] p-4">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="font-display text-sm font-bold text-[#F8FAFC]">
                Real-Time Station Power Profile (kW)
              </h3>
              <p className="text-xs text-[#94A3B8]">Solar vs EV Load vs Grid Import</p>
            </div>
            <SourceBadge source="CALCULATED" />
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={state.timeseries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="timeLabel" stroke="#94A3B8" fontSize={11} />
                <YAxis stroke="#94A3B8" fontSize={11} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0B1120', borderColor: '#334155', fontSize: 12 }}
                />
                <Area type="monotone" dataKey="solarKw" name="Solar (kW)" stroke="#FACC15" fill="#FACC15" fillOpacity={0.2} />
                <Area type="monotone" dataKey="loadKw" name="Station Load (kW)" stroke="#10B981" fill="#10B981" fillOpacity={0.2} />
                <Area type="monotone" dataKey="gridKw" name="Grid Import (kW)" stroke="#38BDF8" fill="#38BDF8" fillOpacity={0.15} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Charger Quick Status */}
        <div className="rounded-xl border border-slate-800 bg-[#111827] p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-[#F8FAFC]">Charging Bays</h3>
            <button
              onClick={() => api.spawnVehicle()}
              className="rounded-lg bg-[#FACC15] px-2.5 py-1 text-xs font-semibold text-[#0B1120] hover:bg-[#FACC15]/90"
            >
              + Arrive EV
            </button>
          </div>
          <div className="space-y-2.5">
            {state.chargers.map((c) => (
              <div
                key={c.id}
                onClick={() => {
                  setSelectedComponentId(c.id);
                  setActivePage('digital-twin');
                }}
                className="cursor-pointer rounded-lg border border-slate-800 bg-[#0B1120] p-2.5 hover:border-[#FACC15]/50"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#F8FAFC]">{c.label}</span>
                  <span
                    className={
                      c.status === 'CHARGING'
                        ? 'text-[#10B981]'
                        : c.status === 'FAULT'
                        ? 'text-rose-400'
                        : 'text-[#38BDF8]'
                    }
                  >
                    {c.status}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between text-[11px] text-[#94A3B8]">
                  <span>Output: {c.currentPowerKw.toFixed(1)} kW</span>
                  <span>Limit: {c.powerLimitKw} kW</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Calculation Transparency */}
      <div className="rounded-xl border border-slate-800 bg-[#111827] p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-display text-sm font-bold text-[#F8FAFC]">
            Engineering Calculation Transparency
          </h3>
          <Leaf className="h-4 w-4 text-[#10B981]" />
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {state.recentCalculations.map((calc) => (
            <div key={calc.label} className="rounded-lg border border-slate-800 bg-[#0B1120] p-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#F8FAFC]">{calc.label}</span>
                <SourceBadge source={calc.source} />
              </div>
              <p className="mt-1 font-mono text-[11px] text-[#38BDF8]">{calc.formula}</p>
              <p className="mt-1 text-[#94A3B8]">Inputs: {calc.inputs}</p>
              <p className="mt-1 font-semibold text-[#10B981]">Result: {calc.result}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const EnergyManagementPage: React.FC = () => {
  const { state } = useStation();
  if (!state) return null;
  const pb = state.powerBalance;

  const strategies: Array<{ id: EnergyStrategy; label: string; desc: string }> = [
    { id: 'SOLAR_FIRST', label: 'Solar-First', desc: 'Prioritize PV -> BESS -> Grid' },
    { id: 'COST_OPTIMAL', label: 'Cost-Optimal', desc: 'Maximize BESS discharge during peak tariff' },
    { id: 'GRID_BACKUP', label: 'Grid-Backup', desc: 'Preserve BESS reserve for outages' },
    { id: 'BALANCED', label: 'Balanced Microgrid', desc: 'Smooth grid import & battery cycling' },
  ];

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-800 bg-[#111827] p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-base font-bold">Energy Management Strategy</h3>
            <p className="text-xs text-[#94A3B8]">
              Authoritative power dispatch & conservation verification
            </p>
          </div>
          <button
            onClick={() => api.controlSimulation({ gridAvailable: !pb.gridAvailable })}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
              pb.gridAvailable
                ? 'bg-[#38BDF8]/20 text-[#38BDF8] border border-[#38BDF8]/40'
                : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
            }`}
          >
            Grid: {pb.gridAvailable ? 'CONNECTED (125 kW max)' : 'FAILED / ISLANDED (0 kW)'}
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {strategies.map((s) => (
            <button
              key={s.id}
              onClick={() => api.controlSimulation({ energyStrategy: s.id })}
              className={`rounded-xl border p-3 text-left transition ${
                state.energyStrategy === s.id
                  ? 'border-[#FACC15] bg-[#FACC15]/10'
                  : 'border-slate-800 bg-[#0B1120] hover:border-slate-700'
              }`}
            >
              <div className="text-xs font-bold text-[#F8FAFC]">{s.label}</div>
              <div className="mt-1 text-[11px] text-[#94A3B8]">{s.desc}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-[#111827] p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-display text-sm font-bold">Live Power Balance Equation</h3>
          <SourceBadge source="CALCULATED" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg bg-[#0B1120] p-3">
            <span className="text-[11px] text-[#94A3B8]">Solar Available</span>
            <p className="font-display text-lg font-bold text-[#FACC15]">{pb.solarAvailableKw.toFixed(2)} kW</p>
          </div>
          <div className="rounded-lg bg-[#0B1120] p-3">
            <span className="text-[11px] text-[#94A3B8]">Grid Import / Export</span>
            <p className="font-display text-lg font-bold text-[#38BDF8]">
              +{pb.gridImportKw.toFixed(2)} / -{pb.gridExportKw.toFixed(2)} kW
            </p>
          </div>
          <div className="rounded-lg bg-[#0B1120] p-3">
            <span className="text-[11px] text-[#94A3B8]">BESS Chg / Dis</span>
            <p className="font-display text-lg font-bold text-[#10B981]">
              +{pb.batteryChargeKw.toFixed(2)} / -{pb.batteryDischargeKw.toFixed(2)} kW
            </p>
          </div>
          <div className="rounded-lg bg-[#0B1120] p-3">
            <span className="text-[11px] text-[#94A3B8]">Chargers + Aux + Curtail</span>
            <p className="font-display text-lg font-bold text-[#F8FAFC]">
              {(pb.chargersInputKw + pb.auxiliaryLoadServedKw + pb.curtailedSolarKw).toFixed(2)} kW
            </p>
          </div>
        </div>
        <p className="mt-3 text-xs text-[#10B981]">
          Conservation Check: Residual Δ = {pb.balanceResidualKw.toFixed(4)} kW (
          {pb.isBalanced ? 'VALID' : 'IMBALANCED'})
        </p>
      </div>
    </div>
  );
};

export const SolarMonitoringPage: React.FC = () => {
  const { state } = useStation();
  if (!state) return null;
  const pb = state.powerBalance;

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-800 bg-[#111827] p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-base font-bold">Solar PV Array — 100 kWp (200 × 500 W)</h3>
            <p className="text-xs text-[#94A3B8]">
              Performance Ratio: {state.config.performanceRatio} • Inverter Cap: {state.config.inverterCapacityKw} kW
            </p>
          </div>
          <SourceBadge source="CALCULATED" />
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between text-xs">
            <span>Irradiance Override (W/m²): {pb.solarIrradianceWm2} W/m²</span>
            <button
              onClick={() => api.controlSimulation({ irradianceOverrideWm2: null })}
              className="text-[#38BDF8] hover:underline"
            >
              Use Weather Source
            </button>
          </div>
          <input
            type="range"
            min={0}
            max={1100}
            step={10}
            value={pb.solarIrradianceWm2}
            onChange={(e) => api.controlSimulation({ irradianceOverrideWm2: Number(e.target.value) })}
            className="mt-2 w-full accent-[#FACC15]"
          />
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-lg bg-[#0B1120] p-3">
            <span className="text-xs text-[#94A3B8]">Current Solar Output</span>
            <p className="font-display text-xl font-bold text-[#FACC15]">{pb.solarAvailableKw.toFixed(2)} kW</p>
          </div>
          <div className="rounded-lg bg-[#0B1120] p-3">
            <span className="text-xs text-[#94A3B8]">Cumulative Solar Generated</span>
            <p className="font-display text-xl font-bold text-[#F8FAFC]">
              {state.metrics.solarGeneratedKwh.toFixed(2)} kWh
            </p>
          </div>
          <div className="rounded-lg bg-[#0B1120] p-3">
            <span className="text-xs text-[#94A3B8]">Curtailed Solar</span>
            <p className="font-display text-xl font-bold text-amber-400">
              {state.metrics.solarCurtailedKwh.toFixed(2)} kWh
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export const BatteryManagementPage: React.FC = () => {
  const { state } = useStation();
  if (!state) return null;
  const b = state.battery;

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-800 bg-[#111827] p-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display text-base font-bold">LFP Battery Energy Storage (200 kWh)</h3>
            <p className="text-xs text-[#94A3B8]">
              Min Reserve: {state.config.minBatterySoc}% • Max Ceiling: {state.config.maxBatterySoc}% • η = 95%
            </p>
          </div>
          <SourceBadge source="SIMULATED" />
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg bg-[#0B1120] p-3">
            <span className="text-xs text-[#94A3B8]">Current SOC</span>
            <p className="font-display text-xl font-bold text-[#10B981]">{b.socPercent.toFixed(1)}%</p>
          </div>
          <div className="rounded-lg bg-[#0B1120] p-3">
            <span className="text-xs text-[#94A3B8]">Stored Energy</span>
            <p className="font-display text-xl font-bold text-[#F8FAFC]">{b.storedEnergyKwh.toFixed(1)} kWh</p>
          </div>
          <div className="rounded-lg bg-[#0B1120] p-3">
            <span className="text-xs text-[#94A3B8]">Above 20% Reserve</span>
            <p className="font-display text-xl font-bold text-[#38BDF8]">{b.usableAboveReserveKwh.toFixed(1)} kWh</p>
          </div>
          <div className="rounded-lg bg-[#0B1120] p-3">
            <span className="text-xs text-[#94A3B8]">Deliverable (95% η)</span>
            <p className="font-display text-xl font-bold text-[#FACC15]">{b.deliverableEnergyKwh.toFixed(1)} kWh</p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {(['AUTO', 'FORCE_CHARGE', 'FORCE_DISCHARGE', 'HOLD'] as const).map((mode) => (
            <button
              key={mode}
              onClick={() => api.controlBattery({ manualOverrideMode: mode, manualPowerKw: 30 })}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                b.manualOverrideMode === mode
                  ? 'border-[#10B981] bg-[#10B981]/20 text-[#10B981]'
                  : 'border-slate-700 bg-[#0B1120] text-[#94A3B8]'
              }`}
            >
              {mode.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
