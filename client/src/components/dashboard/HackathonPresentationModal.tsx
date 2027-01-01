import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, Presentation, X } from 'lucide-react';
import { api } from '../../services/api';
import { useStation } from '../../state/useStationStore';
import type { DashboardPageId } from '../../types/ui';

interface PresentationStep {
  title: string;
  narrative: string;
  page: DashboardPageId;
  action?: () => Promise<void>;
}

const STEPS: PresentationStep[] = [
  {
    title: '1. Sun Charge & Team SparkGenX',
    narrative: 'Welcome to Sun Charge — Powering Sustainable Mobility, developed by Team SparkGenX.',
    page: 'overview',
  },
  {
    title: '2. The EV Infrastructure Challenge',
    narrative: 'Urban fast charging strains utility grids during peak hours and relies on fossil-heavy grid power.',
    page: 'overview',
  },
  {
    title: '3. Converted Petrol Pump / Urban Hub Concept',
    narrative: 'Sun Charge repurposes a 1,000 m² urban site into a 100 kWp solar + 200 kWh LFP microgrid EV hub.',
    page: 'digital-twin',
  },
  {
    title: '4. Complete Interactive 3D Station',
    narrative: 'Explore 4 active charging bays (104.8 kW combined), 4 waiting bays, BESS container, and control room.',
    page: 'digital-twin',
  },
  {
    title: '5. Live Environmental Data (Bengaluru)',
    narrative: 'Open-Meteo provides live external irradiance, cloud cover, and temperature with explicit source badges.',
    page: 'weather',
    action: async () => {
      await api.refreshWeather();
    },
  },
  {
    title: '6. Calculated Solar PV Generation',
    narrative: '100 kWp × (Irradiance / 1000) × 0.80 PR produces deterministic real-time solar power.',
    page: 'solar',
    action: async () => {
      await api.controlSimulation({ scenarioId: 'sunny-afternoon', simulationSpeed: 10 });
    },
  },
  {
    title: '7. EV Arrival & Bay Allocation',
    narrative: 'Incoming EVs are assigned to available DC/AC bays or routed to waiting bays automatically.',
    page: 'vehicles',
    action: async () => {
      await api.spawnVehicle({ initialSoc: 30, targetSoc: 80 });
    },
  },
  {
    title: '8. Charging Initiation',
    narrative: 'DC Fast 01 (60 kW) and DC Fast 02 (30 kW) begin charging while respecting vehicle acceptance & taper.',
    page: 'chargers',
  },
  {
    title: '9. Animated Solar Energy Flow',
    narrative: 'Solar power flows directly to EV chargers first, with surplus charging the 200 kWh LFP BESS.',
    page: 'digital-twin',
  },
  {
    title: '10. Peak Demand — Multiple EVs Charging',
    narrative: 'All 4 bays active simultaneously! Watch solar, BESS, and grid coordinate seamlessly.',
    page: 'digital-twin',
    action: async () => {
      await api.controlSimulation({ scenarioId: 'peak-charging-demand', simulationSpeed: 60 });
    },
  },
  {
    title: '11. Sudden Cloud Cover Transient',
    narrative: 'Irradiance drops to 180 W/m²; BESS discharges within milliseconds to buffer DC fast chargers.',
    page: 'energy-management',
    action: async () => {
      await api.controlSimulation({ scenarioId: 'sudden-cloud-cover', simulationSpeed: 60 });
    },
  },
  {
    title: '12. Battery & Grid Support',
    narrative: 'BESS enforces 20% minimum reserve (114 kWh deliverable from 80% SOC at 95% efficiency).',
    page: 'battery',
  },
  {
    title: '13. Grid Failure — Islanded Microgrid',
    narrative: 'Utility grid drops to 0 kW! Sun Charge islands cleanly on solar + BESS.',
    page: 'digital-twin',
    action: async () => {
      await api.controlSimulation({ scenarioId: 'grid-failure', simulationSpeed: 60 });
    },
  },
  {
    title: '14. Intelligent Power Allocation',
    narrative: 'Auxiliary safety load (2 kW) is prioritized, and chargers scale proportionally within islanded capacity.',
    page: 'energy-management',
  },
  {
    title: '15. Charging Completion & Auto-Promotion',
    narrative: 'Completed EVs free their bay and waiting vehicles automatically advance.',
    page: 'vehicles',
  },
  {
    title: '16. Customer Charging Receipt',
    narrative: 'Customers receive transparent INR billing and renewable provenance breakdown.',
    page: 'customer-portal',
  },
  {
    title: '17. Financial Feasibility (INR)',
    narrative: 'Compare Grid-Only vs Solar-Only vs Solar + BESS CAPEX, OPEX, payback, and break-even utilization.',
    page: 'economics',
  },
  {
    title: '18. Environmental Impact & SDGs',
    narrative: 'Track kg CO₂ avoided (0.716 kg/kWh) without double-counting renewable energy.',
    page: 'environmental',
  },
  {
    title: '19. Hardware-Ready Future Deployment',
    narrative: 'Ready for ESP32/MQTT/OCPP telemetry, smart meters, and real-world deployment.',
    page: 'validation',
  },
];

export const HackathonPresentationModal: React.FC = () => {
  const { presentationOpen, setPresentationOpen, setActivePage } = useStation();
  const [stepIdx, setStepIdx] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);

  const step = STEPS[stepIdx];

  useEffect(() => {
    if (!presentationOpen) return;
    setActivePage(step.page);
    if (step.action) {
      step.action().catch(() => {});
    }
  }, [presentationOpen, stepIdx]);

  useEffect(() => {
    if (!presentationOpen || !autoPlay) return;
    const timer = setInterval(() => {
      setStepIdx((prev) => (prev + 1 < STEPS.length ? prev + 1 : 0));
    }, 9000);
    return () => clearInterval(timer);
  }, [presentationOpen, autoPlay]);

  if (!presentationOpen) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 w-full max-w-md rounded-2xl border border-[#FACC15]/40 bg-[#0B1120]/95 p-4 shadow-2xl backdrop-blur-lg">
      <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
        <div className="flex items-center gap-2 text-[#FACC15]">
          <Presentation className="h-4 w-4" />
          <span className="font-display text-xs font-bold uppercase tracking-wider">
            Hackathon Presentation ({stepIdx + 1}/{STEPS.length})
          </span>
        </div>
        <button
          onClick={() => {
            setAutoPlay(false);
            setPresentationOpen(false);
          }}
          className="rounded p-1 text-[#94A3B8] hover:bg-slate-800 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3">
        <h4 className="font-display text-sm font-bold text-[#F8FAFC]">{step.title}</h4>
        <p className="mt-1.5 text-xs leading-relaxed text-[#94A3B8]">{step.narrative}</p>
      </div>

      <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-slate-800">
        <div
          className="h-full bg-gradient-to-r from-[#FACC15] to-[#10B981] transition-all"
          style={{ width: `${((stepIdx + 1) / STEPS.length) * 100}%` }}
        />
      </div>

      <div className="mt-3 flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
            disabled={stepIdx === 0}
            className="rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-[#F8FAFC] hover:bg-slate-800 disabled:opacity-40"
          >
            <ChevronLeft className="inline h-3.5 w-3.5" /> Prev
          </button>
          <button
            onClick={() => setAutoPlay((a) => !a)}
            className="rounded-lg border border-[#10B981]/50 bg-[#10B981]/15 px-2.5 py-1 text-xs font-medium text-[#10B981] hover:bg-[#10B981]/25"
          >
            {autoPlay ? <Pause className="inline h-3.5 w-3.5 mr-1" /> : <Play className="inline h-3.5 w-3.5 mr-1" />}
            {autoPlay ? 'Pause' : 'Auto'}
          </button>
          <button
            onClick={() => setStepIdx((i) => Math.min(STEPS.length - 1, i + 1))}
            disabled={stepIdx === STEPS.length - 1}
            className="rounded-lg bg-[#FACC15] px-2.5 py-1 text-xs font-semibold text-[#0B1120] hover:bg-[#FACC15]/90 disabled:opacity-40"
          >
            Next <ChevronRight className="inline h-3.5 w-3.5" />
          </button>
        </div>
        <button
          onClick={() => {
            api.controlSimulation({ operatingMode: 'OFFLINE_DEMO', scenarioId: 'sunny-afternoon' });
            setStepIdx(0);
          }}
          className="text-[11px] text-[#38BDF8] hover:underline"
        >
          Offline Demo
        </button>
      </div>
    </div>
  );
};
