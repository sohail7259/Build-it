import React, { useState } from 'react';
import { CloudSun, Play, RefreshCw, ShieldAlert, Zap } from 'lucide-react';
import { PREDEFINED_SCENARIOS, REPRESENTATIVE_VEHICLES } from '@shared/constants/stationDefaults';
import { api } from '../services/api';
import { useStation } from '../state/useStationStore';
import { SourceBadge } from '../components/dashboard/SourceBadge';

export const ChargersPage: React.FC = () => {
  const { state, setSelectedComponentId, setActivePage } = useStation();
  if (!state) return null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-lg font-bold">Charger Management (104.8 kW Combined)</h2>
          <p className="text-xs text-[#94A3B8]">Enable/disable, adjust power limits, or simulate faults</p>
        </div>
        <SourceBadge source="SIMULATED" />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {state.chargers.map((c) => {
          const sess = state.sessions.find((s) => s.id === c.activeSessionId);
          return (
            <div key={c.id} className="rounded-xl border border-slate-800 bg-[#111827] p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Zap className="h-4 w-4 text-[#FACC15]" />
                  <h3 className="font-display text-sm font-bold">{c.label}</h3>
                </div>
                <span className="rounded bg-[#0B1120] px-2 py-0.5 text-xs font-semibold text-[#38BDF8]">
                  {c.status}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <div className="rounded bg-[#0B1120] p-2">
                  <span className="text-[#94A3B8]">Live Output</span>
                  <p className="font-bold text-[#10B981]">{c.currentPowerKw.toFixed(1)} kW</p>
                </div>
                <div className="rounded bg-[#0B1120] p-2">
                  <span className="text-[#94A3B8]">Active EV</span>
                  <p className="font-bold text-[#F8FAFC]">{sess ? `${sess.id} (${sess.currentSoc.toFixed(0)}%)` : 'Idle'}</p>
                </div>
              </div>

              <div className="mt-3">
                <label className="text-xs text-[#94A3B8]">Power Limit: {c.powerLimitKw} kW</label>
                <input
                  type="range"
                  min={2}
                  max={c.ratedPowerKw}
                  step={0.5}
                  value={c.powerLimitKw}
                  onChange={(e) => api.controlCharger(c.id, { powerLimitKw: Number(e.target.value) })}
                  className="mt-1 w-full accent-[#38BDF8]"
                />
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  onClick={() => api.controlCharger(c.id, { enabled: !c.enabled })}
                  className="rounded-lg border border-slate-700 bg-[#0B1120] px-2.5 py-1 text-xs hover:border-[#FACC15]"
                >
                  {c.enabled ? 'Disable' : 'Enable'}
                </button>
                <button
                  onClick={() => api.controlCharger(c.id, { fault: c.status !== 'FAULT' })}
                  className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 text-xs text-rose-300 hover:bg-rose-500/20"
                >
                  <ShieldAlert className="inline h-3 w-3 mr-1" />
                  {c.status === 'FAULT' ? 'Clear Fault' : 'Trigger Fault'}
                </button>
                <button
                  onClick={() => {
                    setSelectedComponentId(c.id);
                    setActivePage('digital-twin');
                  }}
                  className="rounded-lg border border-[#38BDF8]/40 bg-[#38BDF8]/10 px-2.5 py-1 text-xs text-[#38BDF8]"
                >
                  Locate in 3D
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const VehiclesPage: React.FC = () => {
  const { state } = useStation();
  const [selectedProfile, setSelectedProfile] = useState(REPRESENTATIVE_VEHICLES[0].id);
  if (!state) return null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#111827] p-4">
        <div>
          <h2 className="font-display text-lg font-bold">EV Fleet & Charging Sessions</h2>
          <p className="text-xs text-[#94A3B8]">4 Active Charging Bays • 4 Waiting Bays</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={selectedProfile}
            onChange={(e) => setSelectedProfile(e.target.value)}
            className="rounded-lg border border-slate-700 bg-[#0B1120] px-2.5 py-1.5 text-xs text-[#F8FAFC]"
          >
            {REPRESENTATIVE_VEHICLES.map((v) => (
              <option key={v.id} value={v.id}>
                {v.model} ({v.batteryCapacityKwh} kWh)
              </option>
            ))}
          </select>
          <button
            onClick={() => api.spawnVehicle({ profileId: selectedProfile })}
            className="rounded-lg bg-[#FACC15] px-3 py-1.5 text-xs font-bold text-[#0B1120]"
          >
            + Simulate EV Arrival
          </button>
        </div>
      </div>

      <div className="space-y-2.5">
        {state.sessions.map((s) => (
          <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#111827] p-3 text-xs">
            <div>
              <span className="font-bold text-[#F8FAFC]">{s.id}</span> •{' '}
              <span className="text-[#94A3B8]">{s.vehicleModel}</span>
              <div className="mt-0.5 text-[11px] text-[#94A3B8]">
                {s.bayId ?? `Waiting Bay ${(s.waitingBayIndex ?? 0) + 1}`} • SOC: {s.currentSoc.toFixed(1)}% / {s.targetSoc}% • Delivered: {s.energyDeliveredKwh.toFixed(2)} kWh • ₹{s.costInr.toFixed(2)}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-[#0B1120] px-2 py-0.5 text-[11px] text-[#10B981]">{s.status}</span>
              {s.status === 'CHARGING' && (
                <button
                  onClick={() => api.controlSession(s.id, 'PAUSE')}
                  className="rounded border border-slate-700 px-2 py-1 hover:bg-slate-800"
                >
                  Pause
                </button>
              )}
              {s.status === 'PAUSED' && (
                <button
                  onClick={() => api.controlSession(s.id, 'RESUME')}
                  className="rounded border border-[#10B981]/40 px-2 py-1 text-[#10B981]"
                >
                  Resume
                </button>
              )}
              {(s.status === 'CHARGING' || s.status === 'PAUSED') && (
                <button
                  onClick={() => api.controlSession(s.id, 'STOP')}
                  className="rounded border border-rose-500/40 px-2 py-1 text-rose-300"
                >
                  Stop
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const WeatherPage: React.FC = () => {
  const { state } = useStation();
  if (!state) return null;
  const w = state.weather;

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-800 bg-[#111827] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CloudSun className="h-5 w-5 text-[#FACC15]" />
            <div>
              <h2 className="font-display text-lg font-bold">Open-Meteo Weather & Solar Forecast</h2>
              <p className="text-xs text-[#94A3B8]">
                {w.location} • Timestamp: {w.fetchedAtIso}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <SourceBadge source={w.source} />
            <button
              onClick={() => api.refreshWeather()}
              className="flex items-center gap-1 rounded-lg border border-slate-700 bg-[#0B1120] px-2.5 py-1 text-xs hover:border-[#38BDF8]"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Refresh Live
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg bg-[#0B1120] p-3">
            <span className="text-xs text-[#94A3B8]">Temperature</span>
            <p className="font-display text-xl font-bold">{w.temperatureC}°C</p>
          </div>
          <div className="rounded-lg bg-[#0B1120] p-3">
            <span className="text-xs text-[#94A3B8]">Cloud Cover</span>
            <p className="font-display text-xl font-bold">{w.cloudCoverPercent}%</p>
          </div>
          <div className="rounded-lg bg-[#0B1120] p-3">
            <span className="text-xs text-[#94A3B8]">Shortwave Irradiance</span>
            <p className="font-display text-xl font-bold text-[#FACC15]">{w.irradianceWm2} W/m²</p>
          </div>
          <div className="rounded-lg bg-[#0B1120] p-3">
            <span className="text-xs text-[#94A3B8]">Condition</span>
            <p className="font-display text-base font-bold text-[#38BDF8]">{w.condition}</p>
          </div>
        </div>
        <p className="mt-3 text-[11px] text-[#94A3B8]">
          Transparency Note: Weather data is retrieved from the Open-Meteo external API and is not represented as an on-site hardware pyranometer.
        </p>
      </div>
    </div>
  );
};

export const ScenariosPage: React.FC = () => {
  const { state } = useStation();
  if (!state) return null;

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-lg font-bold">Real-World Operating Scenarios (10 Presets)</h2>
        <p className="text-xs text-[#94A3B8]">All scenarios execute through the identical centralized engineering engine</p>
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {PREDEFINED_SCENARIOS.map((sc) => {
          const active = state.activeScenarioId === sc.id;
          return (
            <div
              key={sc.id}
              className={`rounded-xl border p-4 ${
                active ? 'border-[#FACC15] bg-[#FACC15]/10' : 'border-slate-800 bg-[#111827]'
              }`}
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-[#F8FAFC]">{sc.name}</h3>
                <button
                  onClick={() => api.controlSimulation({ scenarioId: sc.id })}
                  className="flex items-center gap-1 rounded-lg bg-[#FACC15] px-2.5 py-1 text-xs font-bold text-[#0B1120]"
                >
                  <Play className="h-3 w-3" /> Activate
                </button>
              </div>
              <p className="mt-1.5 text-xs text-[#94A3B8]">{sc.description}</p>
              <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-[#38BDF8]">
                <span>Irradiance: {sc.irradianceWm2} W/m²</span>
                <span>• Grid: {sc.gridAvailable ? 'ON' : 'OFF'}</span>
                <span>• Init SOC: {sc.initialBatterySoc}%</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
