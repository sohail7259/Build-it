import type {
  ChargerState,
  EnergyStrategy,
  OperatingMode,
  SimulationSpeed,
  StationConfig,
  StationState,
  VehicleSession,
  WeatherState,
} from '@shared/types/station';

async function postJson<T>(url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  getState: async (): Promise<StationState> => {
    const res = await fetch('/api/state');
    if (!res.ok) throw new Error('Failed to load station state');
    return res.json() as Promise<StationState>;
  },

  getAnalytics: async () => {
    const res = await fetch('/api/analytics');
    if (!res.ok) throw new Error('Failed to load analytics');
    return res.json();
  },

  refreshWeather: (): Promise<WeatherState> => postJson('/api/weather/refresh'),

  controlSimulation: (payload: {
    isRunning?: boolean;
    simulationSpeed?: SimulationSpeed;
    operatingMode?: OperatingMode;
    energyStrategy?: EnergyStrategy;
    gridAvailable?: boolean;
    irradianceOverrideWm2?: number | null;
    scenarioId?: string;
  }): Promise<StationState> => postJson('/api/simulation/control', payload),

  controlBattery: (payload: {
    manualOverrideMode?: 'AUTO' | 'FORCE_CHARGE' | 'FORCE_DISCHARGE' | 'HOLD';
    manualPowerKw?: number;
    socPercent?: number;
  }) => postJson('/api/battery/control', payload),

  controlCharger: (
    chargerId: ChargerState['id'],
    payload: { enabled?: boolean; powerLimitKw?: number; fault?: boolean; faultReason?: string | null }
  ): Promise<ChargerState> => postJson(`/api/chargers/${chargerId}/control`, payload),

  spawnVehicle: (payload?: {
    profileId?: string;
    initialSoc?: number;
    targetSoc?: number;
    preferredChargerId?: ChargerState['id'];
  }): Promise<VehicleSession> => postJson('/api/vehicles/spawn', payload ?? {}),

  controlSession: (
    sessionId: string,
    action: 'START' | 'PAUSE' | 'RESUME' | 'STOP' | 'ASSIGN',
    chargerId?: ChargerState['id']
  ): Promise<VehicleSession> => postJson(`/api/sessions/${sessionId}/control`, { action, chargerId }),

  updateConfig: async (config: Partial<StationConfig>): Promise<StationConfig> => {
    const res = await fetch('/api/config', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config),
    });
    if (!res.ok) throw new Error('Failed to update config');
    return res.json() as Promise<StationConfig>;
  },
};
