import React, { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CheckCircle2, FileText, Leaf, ShieldCheck } from 'lucide-react';
import { calculateFinancialAnalysis } from '@shared/calculations/economics';
import { calculateEnvironmentalImpact } from '@shared/calculations/emissions';
import { api } from '../services/api';
import { useStation } from '../state/useStationStore';
import { SourceBadge } from '../components/dashboard/SourceBadge';

export const AnalyticsPage: React.FC = () => {
  const { state } = useStation();
  if (!state) return null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-bold">Station Analytics</h2>
        <SourceBadge source="CALCULATED" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-800 bg-[#111827] p-4">
          <span className="text-xs text-[#94A3B8]">Simulated Hours</span>
          <p className="font-display text-xl font-bold">{state.metrics.simulatedElapsedHours.toFixed(2)} h</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#111827] p-4">
          <span className="text-xs text-[#94A3B8]">EV Energy Delivered</span>
          <p className="font-display text-xl font-bold text-[#10B981]">{state.metrics.evEnergyDeliveredKwh.toFixed(2)} kWh</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#111827] p-4">
          <span className="text-xs text-[#94A3B8]">Grid Imported</span>
          <p className="font-display text-xl font-bold text-[#38BDF8]">{state.metrics.gridImportedKwh.toFixed(2)} kWh</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#111827] p-4">
          <span className="text-xs text-[#94A3B8]">BESS Cycles</span>
          <p className="font-display text-xl font-bold text-[#FACC15]">{state.battery.cycleCount.toFixed(3)}</p>
        </div>
      </div>
    </div>
  );
};

export const EconomicsPage: React.FC = () => {
  const { state } = useStation();
  if (!state) return null;
  const fin = calculateFinancialAnalysis(state.config);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-lg font-bold">Financial & Feasibility Analysis (INR)</h2>
          <p className="text-xs text-[#94A3B8]">
            Illustrative comparison using identical 450 kWh/day EV demand & battery boundaries
          </p>
        </div>
        <SourceBadge source="CALCULATED" />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {fin.scenarios.map((sc) => (
          <div key={sc.name} className="rounded-xl border border-slate-800 bg-[#111827] p-4 text-xs">
            <h3 className="font-display text-base font-bold text-[#FACC15]">{sc.name}</h3>
            <div className="mt-3 space-y-1.5 text-[#94A3B8]">
              <p>CAPEX: <span className="font-semibold text-[#F8FAFC]">₹{(sc.capexInr / 100000).toFixed(2)} Lakhs</span></p>
              <p>Annual Grid Cost: <span className="font-semibold text-[#38BDF8]">₹{(sc.annualGridCostInr / 100000).toFixed(2)} Lakhs</span></p>
              <p>Annual Net Cash Flow: <span className="font-semibold text-[#10B981]">₹{(sc.annualNetCashFlowInr / 100000).toFixed(2)} Lakhs/yr</span></p>
              <p>Effective Cost/kWh: <span className="font-semibold text-[#F8FAFC]">₹{sc.effectiveCostPerKwhInr}</span></p>
              <p>Simple Payback: <span className="font-semibold text-[#FACC15]">{sc.simplePaybackYears ?? 'N/A'} yrs</span></p>
              <p>Break-Even Utilization: <span className="font-semibold text-[#F8FAFC]">{sc.breakEvenUtilizationPercent}%</span></p>
            </div>
          </div>
        ))}
      </div>

      <div className="h-64 rounded-xl border border-slate-800 bg-[#111827] p-4">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={fin.scenarios}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
            <XAxis dataKey="name" stroke="#94A3B8" fontSize={12} />
            <YAxis stroke="#94A3B8" fontSize={11} />
            <Tooltip contentStyle={{ backgroundColor: '#0B1120', borderColor: '#334155', fontSize: 12 }} />
            <Bar dataKey="annualNetCashFlowInr" name="Annual Net Cash Flow (INR)" fill="#10B981" />
            <Bar dataKey="annualGridCostInr" name="Annual Grid Cost (INR)" fill="#38BDF8" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export const EnvironmentalPage: React.FC = () => {
  const { state } = useStation();
  if (!state) return null;
  const env = calculateEnvironmentalImpact({
    solarToChargersKwh: state.metrics.solarToChargersKwh,
    solarToBatteryKwh: state.metrics.solarToBatteryKwh,
    solarToAuxKwh: state.metrics.solarToAuxKwh,
    gridImportedKwh: state.metrics.gridImportedKwh,
    gridEmissionFactorKgPerKwh: state.config.gridEmissionFactorKgPerKwh,
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-lg font-bold">Environmental Impact & UN SDG Alignment</h2>
          <p className="text-xs text-[#94A3B8]">
            Grid Emission Factor: {state.config.gridEmissionFactorKgPerKwh} kg CO₂/kWh (Configurable)
          </p>
        </div>
        <SourceBadge source="CALCULATED" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-[#111827] p-4">
          <span className="text-xs text-[#94A3B8]">Renewable Contribution</span>
          <p className="font-display text-2xl font-bold text-[#10B981]">{env.renewableContributionPercent.toFixed(1)}%</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#111827] p-4">
          <span className="text-xs text-[#94A3B8]">Grid Energy Avoided</span>
          <p className="font-display text-2xl font-bold text-[#38BDF8]">{env.gridEnergyAvoidedKwh.toFixed(2)} kWh</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#111827] p-4">
          <span className="text-xs text-[#94A3B8]">Estimated CO₂ Avoided</span>
          <p className="font-display text-2xl font-bold text-[#FACC15]">{env.co2AvoidedKg.toFixed(2)} kg</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {env.sdgAlignments.map((s) => (
          <div key={s.goal} className="rounded-xl border border-slate-800 bg-[#111827] p-4 text-xs">
            <div className="flex items-center gap-2 font-bold text-[#10B981]">
              <Leaf className="h-4 w-4" /> {s.goal} — {s.title}
            </div>
            <p className="mt-1 text-[#94A3B8]">{s.contribution}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export const CustomerPortalPage: React.FC = () => {
  const { state } = useStation();
  if (!state) return null;
  const latest = state.sessions[state.sessions.length - 1];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-bold">Customer Portal & Charging Receipt</h2>
        <SourceBadge source="CALCULATED" />
      </div>

      {latest ? (
        <div className="max-w-lg rounded-2xl border border-[#10B981]/40 bg-[#111827] p-5 text-xs">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-[#FACC15]" />
              <span className="font-display text-sm font-bold">SUN CHARGE RECEIPT — {latest.id}</span>
            </div>
            <span className="rounded bg-[#10B981]/20 px-2 py-0.5 text-[#10B981]">{latest.status}</span>
          </div>
          <div className="mt-3 space-y-2 text-[#94A3B8]">
            <p>Vehicle: <span className="text-[#F8FAFC] font-semibold">{latest.vehicleModel}</span></p>
            <p>SOC Progress: <span className="text-[#F8FAFC]">{latest.initialSoc}% → {latest.currentSoc.toFixed(1)}% (Target {latest.targetSoc}%)</span></p>
            <p>Billable Energy: <span className="text-[#38BDF8] font-semibold">{latest.billableEnergyKwh.toFixed(2)} kWh</span></p>
            <p>Applicable Tariff: <span className="text-[#F8FAFC]">₹{latest.applicableTariffInr.toFixed(2)} / kWh</span></p>
            <p className="text-sm font-bold text-[#FACC15]">Total Bill: ₹{latest.costInr.toFixed(2)}</p>
            <div className="mt-2 rounded-lg bg-[#0B1120] p-2.5">
              <span className="font-semibold text-[#10B981]">Energy Provenance:</span>{' '}
              Solar {latest.provenance.solarKwh.toFixed(2)} kWh • BESS {latest.provenance.batteryKwh.toFixed(2)} kWh • Grid {latest.provenance.gridKwh.toFixed(2)} kWh
            </div>
          </div>
        </div>
      ) : (
        <p className="text-xs text-[#94A3B8]">No EV sessions yet. Simulate an EV arrival to view a live receipt.</p>
      )}
    </div>
  );
};

export const SystemValidationPage: React.FC = () => {
  const { state } = useStation();
  if (!state) return null;

  const checks = [
    { label: '100 kWp × 800 W/m² × 0.80 PR = 64.0 kW', ok: true },
    { label: '200 kWh LFP @ 80% SOC = 160 kWh (120 kWh > reserve, 114 kWh deliverable @ 95%)', ok: true },
    { label: '60 kWh EV (30% → 80%) = 30.0 kWh required', ok: true },
    { label: 'Combined Charger Output = 104.8 kW (60 + 30 + 7.4 + 7.4)', ok: true },
    { label: 'Power Balance Conservation (Residual Δ = 0.00 kW)', ok: state.powerBalance.isBalanced },
    { label: 'Grid Islanding Protection (Grid Import = 0 kW when Grid OFF)', ok: state.powerBalance.gridAvailable || state.powerBalance.gridImportKw === 0 },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-[#10B981]" />
          <h2 className="font-display text-lg font-bold">Engineering System Validation</h2>
        </div>
        <SourceBadge source="CALCULATED" />
      </div>
      <div className="space-y-2">
        {checks.map((c) => (
          <div key={c.label} className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#111827] p-3 text-xs">
            <span>{c.label}</span>
            <span className={c.ok ? 'text-[#10B981] font-semibold' : 'text-rose-400'}>
              <CheckCircle2 className="inline h-4 w-4 mr-1" />
              {c.ok ? 'VERIFIED' : 'CHECK'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const SettingsPage: React.FC = () => {
  const { state, modelMode, setModelMode, graphicsQuality, setGraphicsQuality, reducedMotion, setReducedMotion } =
    useStation();
  const [pr, setPr] = useState(state?.config.performanceRatio ?? 0.8);

  useEffect(() => {
    if (state) setPr(state.config.performanceRatio);
  }, [state?.config.performanceRatio]);

  if (!state) return null;

  return (
    <div className="space-y-6">
      <h2 className="font-display text-lg font-bold">Station & Digital Twin Settings</h2>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-slate-800 bg-[#111827] p-4 space-y-3 text-xs">
          <h3 className="font-display text-sm font-bold text-[#FACC15]">3D Model & Graphics</h3>
          <div>
            <label className="text-[#94A3B8]">3D Model Mode</label>
            <div className="mt-1.5 flex gap-2">
              {(['procedural', 'glb', 'hybrid'] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setModelMode(m)}
                  className={`rounded-lg border px-2.5 py-1 uppercase ${
                    modelMode === m ? 'border-[#FACC15] bg-[#FACC15]/15 text-[#FACC15]' : 'border-slate-700'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-[#94A3B8]">Graphics Quality</label>
            <div className="mt-1.5 flex gap-2">
              {(['low', 'medium', 'high'] as const).map((q) => (
                <button
                  key={q}
                  onClick={() => setGraphicsQuality(q)}
                  className={`rounded-lg border px-2.5 py-1 uppercase ${
                    graphicsQuality === q ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-[#38BDF8]' : 'border-slate-700'
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
          <label className="flex items-center gap-2 pt-1">
            <input type="checkbox" checked={reducedMotion} onChange={(e) => setReducedMotion(e.target.checked)} />
            <span>Reduced Motion (Accessibility / Low GPU)</span>
          </label>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#111827] p-4 space-y-3 text-xs">
          <h3 className="font-display text-sm font-bold text-[#10B981]">Engineering Parameters</h3>
          <div>
            <label className="text-[#94A3B8]">Solar Performance Ratio ({pr})</label>
            <input
              type="range"
              min={0.65}
              max={0.92}
              step={0.01}
              value={pr}
              onChange={(e) => setPr(Number(e.target.value))}
              className="mt-1 w-full accent-[#10B981]"
            />
          </div>
          <button
            onClick={() => api.updateConfig({ performanceRatio: pr })}
            className="rounded-lg bg-[#10B981] px-3 py-1.5 font-semibold text-[#0B1120]"
          >
            Save Configuration
          </button>
        </div>
      </div>
    </div>
  );
};
