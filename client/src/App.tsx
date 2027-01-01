import React, { useState } from 'react';
import {
  Activity,
  BatteryCharging,
  Box,
  Car,
  CloudSun,
  Gauge,
  IndianRupee,
  LayoutDashboard,
  Leaf,
  Maximize2,
  Pause,
  Play,
  Presentation,
  Settings,
  ShieldCheck,
  Sliders,
  Sun,
  UserCheck,
  Zap,
} from 'lucide-react';
import { LoadingScreen } from './components/branding/LoadingScreen';
import { SolarSparkLogo } from './components/branding/SolarSparkLogo';
import { HackathonPresentationModal } from './components/dashboard/HackathonPresentationModal';
import { StationScene3D } from './components/three/StationScene3D';
import {
  AnalyticsPage,
  CustomerPortalPage,
  EconomicsPage,
  EnvironmentalPage,
  SettingsPage,
  SystemValidationPage,
} from './pages/AnalyticsPortalSettingsPages';
import { ChargersPage, ScenariosPage, VehiclesPage, WeatherPage } from './pages/ChargersVehiclesPages';
import {
  BatteryManagementPage,
  EnergyManagementPage,
  OverviewPage,
  SolarMonitoringPage,
} from './pages/OverviewAndEnergyPages';
import { api } from './services/api';
import { StationProvider, useStation } from './state/useStationStore';
import type { DashboardPageId } from './types/ui';

const NAV_ITEMS: Array<{ id: DashboardPageId; label: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'digital-twin', label: '3D Digital Twin', icon: Box },
  { id: 'energy-management', label: 'Energy Management', icon: Activity },
  { id: 'solar', label: 'Solar Monitoring', icon: Sun },
  { id: 'battery', label: 'Battery Management', icon: BatteryCharging },
  { id: 'chargers', label: 'Charger Management', icon: Zap },
  { id: 'vehicles', label: 'Vehicle Management', icon: Car },
  { id: 'weather', label: 'Weather & Forecast', icon: CloudSun },
  { id: 'analytics', label: 'Analytics', icon: Gauge },
  { id: 'economics', label: 'Economic Analysis', icon: IndianRupee },
  { id: 'environmental', label: 'Environmental Impact', icon: Leaf },
  { id: 'scenarios', label: 'Scenario Simulator', icon: Sliders },
  { id: 'customer-portal', label: 'Customer Portal', icon: UserCheck },
  { id: 'validation', label: 'System Validation', icon: ShieldCheck },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const DashboardShell: React.FC = () => {
  const {
    state,
    connected,
    activePage,
    setActivePage,
    selectedComponentId,
    setSelectedComponentId,
    cameraPreset,
    setCameraPreset,
    modelMode,
    graphicsQuality,
    reducedMotion,
    setPresentationOpen,
  } = useStation();
  const [fullscreen3D, setFullscreen3D] = useState(false);

  if (!state) {
    return <LoadingScreen />;
  }

  return (
    <div className="flex min-h-screen bg-[#0B1120] text-[#F8FAFC]">
      {/* Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-800 bg-[#0B1120] lg:flex">
        <div className="border-b border-slate-800 p-4">
          <SolarSparkLogo variant="horizontal" />
        </div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActivePage(item.id)}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition ${
                  active
                    ? 'bg-[#FACC15]/15 text-[#FACC15] border border-[#FACC15]/30'
                    : 'text-[#94A3B8] hover:bg-slate-900 hover:text-[#F8FAFC]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
        <div className="border-t border-slate-800 p-3 text-[11px] text-[#94A3B8]">
          <p className="font-semibold text-[#F8FAFC]">Team SparkGenX</p>
          <p>Bengaluru • 100 kWp / 200 kWh</p>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Top Control Bar */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-[#0B1120]/90 px-4 py-2.5 backdrop-blur">
          <div className="flex items-center gap-3">
            <div className="lg:hidden">
              <SolarSparkLogo variant="compact" />
            </div>
            <span className="flex items-center gap-1.5 rounded-full border border-slate-800 bg-[#111827] px-2.5 py-1 text-[11px]">
              <span className={`h-2 w-2 rounded-full ${connected ? 'bg-[#10B981]' : 'bg-amber-400'}`} />
              {connected ? 'WS Live' : 'Reconnecting'}
            </span>
            <span className="hidden sm:inline text-xs text-[#94A3B8]">
              Sim Time: {new Date(state.simulatedTimeIso).toLocaleTimeString()}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Speed selector */}
            <div className="flex items-center rounded-lg border border-slate-800 bg-[#111827] p-0.5 text-[11px]">
              {([1, 10, 60, 300] as const).map((spd) => (
                <button
                  key={spd}
                  onClick={() => api.controlSimulation({ simulationSpeed: spd })}
                  className={`rounded px-2 py-1 font-semibold ${
                    state.simulationSpeed === spd
                      ? 'bg-[#38BDF8] text-[#0B1120]'
                      : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  {spd}×
                </button>
              ))}
            </div>

            <button
              onClick={() => api.controlSimulation({ isRunning: !state.isRunning })}
              className="flex items-center gap-1 rounded-lg border border-slate-700 bg-[#111827] px-2.5 py-1.5 text-xs font-medium hover:border-[#FACC15]"
            >
              {state.isRunning ? <Pause className="h-3.5 w-3.5 text-[#FACC15]" /> : <Play className="h-3.5 w-3.5 text-[#10B981]" />}
              {state.isRunning ? 'Pause' : 'Run'}
            </button>

            <button
              onClick={() => setPresentationOpen(true)}
              className="flex items-center gap-1.5 rounded-lg bg-[#FACC15] px-3 py-1.5 text-xs font-bold text-[#0B1120] hover:bg-[#FACC15]/90"
            >
              <Presentation className="h-3.5 w-3.5" /> Demo Mode
            </button>
          </div>
        </header>

        {/* Mobile Nav */}
        <div className="flex gap-1.5 overflow-x-auto border-b border-slate-800 px-3 py-2 lg:hidden">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              onClick={() => setActivePage(item.id)}
              className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs ${
                activePage === item.id ? 'bg-[#FACC15] text-[#0B1120] font-semibold' : 'bg-[#111827] text-[#94A3B8]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Page Body */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          {activePage === 'digital-twin' ? null : (
            <>
              {activePage === 'overview' && <OverviewPage />}
              {activePage === 'energy-management' && <EnergyManagementPage />}
              {activePage === 'solar' && <SolarMonitoringPage />}
              {activePage === 'battery' && <BatteryManagementPage />}
              {activePage === 'chargers' && <ChargersPage />}
              {activePage === 'vehicles' && <VehiclesPage />}
              {activePage === 'weather' && <WeatherPage />}
              {activePage === 'analytics' && <AnalyticsPage />}
              {activePage === 'economics' && <EconomicsPage />}
              {activePage === 'environmental' && <EnvironmentalPage />}
              {activePage === 'scenarios' && <ScenariosPage />}
              {activePage === 'customer-portal' && <CustomerPortalPage />}
              {activePage === 'validation' && <SystemValidationPage />}
              {activePage === 'settings' && <SettingsPage />}
            </>
          )}

          {/* Keep 3D Digital Twin mounted to avoid React 19 + Drei <Html> unmount race and preserve camera state */}
          <div
            className={
              activePage !== 'digital-twin'
                ? 'hidden'
                : fullscreen3D
                ? 'fixed inset-0 z-40 bg-[#0B1120] p-4 flex flex-col gap-3'
                : 'space-y-4'
            }
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['isometric', 'top', 'ground', 'driver', 'focus'] as const).map((preset) => (
                  <button
                    key={preset}
                    onClick={() => setCameraPreset(preset)}
                    className={`rounded-lg border px-2.5 py-1 text-xs ${
                      cameraPreset === preset
                        ? 'border-[#FACC15] bg-[#FACC15]/15 text-[#FACC15]'
                        : 'border-slate-700 bg-[#111827] text-[#94A3B8]'
                    }`}
                  >
                    {preset.charAt(0).toUpperCase() + preset.slice(1)} View
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                {selectedComponentId && (
                  <span className="rounded-lg border border-[#38BDF8]/40 bg-[#38BDF8]/10 px-2.5 py-1 text-xs text-[#38BDF8]">
                    Selected: {selectedComponentId}
                  </span>
                )}
                <button
                  onClick={() => setFullscreen3D((f) => !f)}
                  className="rounded-lg border border-slate-700 bg-[#111827] px-2.5 py-1 text-xs text-[#F8FAFC]"
                >
                  <Maximize2 className="inline h-3.5 w-3.5 mr-1" />
                  {fullscreen3D ? 'Exit Fullscreen' : 'Fullscreen'}
                </button>
              </div>
            </div>

            <div className={fullscreen3D ? 'flex-1 min-h-0' : 'h-[560px]'}>
              <StationScene3D
                state={state}
                selectedId={selectedComponentId}
                onSelect={(id) => {
                  setSelectedComponentId(id);
                  setCameraPreset('focus');
                }}
                cameraPreset={cameraPreset}
                modelMode={modelMode}
                quality={graphicsQuality}
                reducedMotion={reducedMotion}
              />
            </div>

            {selectedComponentId && selectedComponentId.startsWith('CHARGER_') && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FACC15]/40 bg-[#111827] p-3 text-xs">
                <span>
                  Quick Control for <strong>{selectedComponentId}</strong>
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => api.spawnVehicle({ preferredChargerId: selectedComponentId as any })}
                    className="rounded bg-[#10B981] px-2.5 py-1 font-semibold text-[#0B1120]"
                  >
                    Assign EV Here
                  </button>
                  <button
                    onClick={() => setActivePage('chargers')}
                    className="rounded border border-slate-700 px-2.5 py-1"
                  >
                    Open Charger Controls
                  </button>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      <HackathonPresentationModal />
    </div>
  );
};

export const App: React.FC = () => (
  <StationProvider>
    <DashboardShell />
  </StationProvider>
);

export default App;
