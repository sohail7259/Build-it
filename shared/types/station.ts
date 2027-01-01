export const COMPONENT_IDS = [
  'STATION_BASE',
  'SOLAR_ARRAY_01',
  'SOLAR_CANOPY_01',
  'BATTERY_BESS_01',
  'INVERTER_01',
  'GRID_TRANSFORMER_01',
  'CHARGER_DC_01',
  'CHARGER_DC_02',
  'CHARGER_AC_01',
  'CHARGER_AC_02',
  'PARKING_BAY_01',
  'PARKING_BAY_02',
  'PARKING_BAY_03',
  'PARKING_BAY_04',
  'CONTROL_ROOM',
  'ENTRANCE_GATE',
  'EXIT_GATE',
  'WAITING_AREA',
  'SUN_CHARGE_SIGN',
] as const;

export type ComponentId = (typeof COMPONENT_IDS)[number];

export type DataSourceLabel =
  | 'LIVE EXTERNAL'
  | 'CALCULATED'
  | 'SIMULATED'
  | 'FORECAST'
  | 'HARDWARE'
  | 'STALE'
  | 'UNAVAILABLE';

export type OperatingMode =
  | 'LIVE_ENVIRONMENT'
  | 'SCENARIO_SIMULATION'
  | 'HARDWARE_INTEGRATION'
  | 'OFFLINE_DEMO';

export type EnergyStrategy =
  | 'SOLAR_FIRST'
  | 'COST_OPTIMAL'
  | 'GRID_BACKUP'
  | 'BALANCED';

export type SimulationSpeed = 1 | 10 | 60 | 300;

export type ModelMode = 'procedural' | 'glb' | 'hybrid';

export type ChargerType = 'DC' | 'AC';
export type ChargerStatus = 'AVAILABLE' | 'CHARGING' | 'PAUSED' | 'FAULT' | 'DISABLED';

export interface StationConfig {
  stationName: string;
  locationName: string;
  latitude: number;
  longitude: number;
  timeZone: string;
  stationAreaM2: number;
  solarCapacityKwp: number;
  solarPanelCount: number;
  solarPanelWattage: number;
  performanceRatio: number;
  inverterCapacityKw: number;
  batteryCapacityKwh: number;
  batteryChemistry: 'LFP';
  initialBatterySoc: number;
  minBatterySoc: number;
  maxBatterySoc: number;
  maxBatteryChargeKw: number;
  maxBatteryDischargeKw: number;
  batteryChargeEfficiency: number;
  batteryDischargeEfficiency: number;
  maxGridImportKw: number;
  auxiliaryLoadKw: number;
  activeBays: number;
  waitingBays: number;
  gridTariffInrPerKwh: number;
  peakGridTariffInrPerKwh: number;
  dcChargingTariffInrPerKwh: number;
  acChargingTariffInrPerKwh: number;
  gridExportTariffInrPerKwh: number;
  gridEmissionFactorKgPerKwh: number;
  batteryDegradationInrPerKwh: number;
  solarCapexInr: number;
  bessCapexInr: number;
  chargersAndCivilCapexInr: number;
  annualOpexInr: number;
}

export interface ChargerState {
  id: 'CHARGER_DC_01' | 'CHARGER_DC_02' | 'CHARGER_AC_01' | 'CHARGER_AC_02';
  bayId: 'PARKING_BAY_01' | 'PARKING_BAY_02' | 'PARKING_BAY_03' | 'PARKING_BAY_04';
  label: string;
  type: ChargerType;
  ratedPowerKw: number;
  powerLimitKw: number;
  currentPowerKw: number;
  status: ChargerStatus;
  enabled: boolean;
  faultReason: string | null;
  activeSessionId: string | null;
}

export interface VehicleProfile {
  id: string;
  model: string;
  category: 'compact' | 'sedan' | 'suv';
  batteryCapacityKwh: number;
  maxDcAcceptanceKw: number;
  maxAcAcceptanceKw: number;
  colorHex: string;
}

export interface VehicleSession {
  id: string;
  vehicleModel: string;
  category: 'compact' | 'sedan' | 'suv';
  colorHex: string;
  bayId: string | null;
  waitingBayIndex: number | null;
  chargerId: ChargerState['id'] | null;
  status: 'ARRIVING' | 'WAITING' | 'CHARGING' | 'PAUSED' | 'COMPLETED' | 'DEPARTING';
  batteryCapacityKwh: number;
  initialSoc: number;
  currentSoc: number;
  targetSoc: number;
  energyDeliveredKwh: number;
  billableEnergyKwh: number;
  currentPowerKw: number;
  applicableTariffInr: number;
  costInr: number;
  arrivalTimeIso: string;
  completionTimeIso: string | null;
  provenance: {
    solarKwh: number;
    batteryKwh: number;
    gridKwh: number;
  };
}

export interface BatteryState {
  capacityKwh: number;
  socPercent: number;
  storedEnergyKwh: number;
  usableAboveReserveKwh: number;
  deliverableEnergyKwh: number;
  powerKw: number; // positive = charging, negative = discharging
  mode: 'IDLE' | 'CHARGING' | 'DISCHARGING' | 'RESERVE_HOLD';
  manualOverrideMode: 'AUTO' | 'FORCE_CHARGE' | 'FORCE_DISCHARGE' | 'HOLD';
  manualPowerKw: number;
  totalChargedKwh: number;
  totalDischargedKwh: number;
  cycleCount: number;
}

export interface PowerBalanceState {
  solarIrradianceWm2: number;
  solarRawKw: number;
  solarAvailableKw: number;
  gridAvailable: boolean;
  gridImportKw: number;
  gridExportKw: number;
  batteryDischargeKw: number;
  batteryChargeKw: number;
  chargersInputKw: number;
  auxiliaryLoadServedKw: number;
  curtailedSolarKw: number;
  balanceResidualKw: number; // Should always be ~0
  isBalanced: boolean;
}

export interface WeatherState {
  source: DataSourceLabel;
  location: string;
  temperatureC: number;
  cloudCoverPercent: number;
  irradianceWm2: number;
  windSpeedKmh: number;
  condition: string;
  sunriseIso: string;
  sunsetIso: string;
  fetchedAtIso: string;
  isDaylight: boolean;
  hourlyForecast: Array<{
    timeIso: string;
    temperatureC: number;
    cloudCoverPercent: number;
    irradianceWm2: number;
  }>;
}

export interface CumulativeMetrics {
  simulatedElapsedHours: number;
  solarGeneratedKwh: number;
  solarToChargersKwh: number;
  solarToBatteryKwh: number;
  solarToAuxKwh: number;
  solarExportedKwh: number;
  solarCurtailedKwh: number;
  gridImportedKwh: number;
  gridExportedKwh: number;
  evEnergyDeliveredKwh: number;
  totalRevenueInr: number;
  gridExpenditureInr: number;
  degradationCostInr: number;
  co2AvoidedKg: number;
  sessionsCompleted: number;
}

export interface CalculationStep {
  label: string;
  formula: string;
  inputs: string;
  result: string;
  source: DataSourceLabel;
}

export interface StationState {
  timestampIso: string;
  simulatedTimeIso: string;
  operatingMode: OperatingMode;
  energyStrategy: EnergyStrategy;
  simulationSpeed: SimulationSpeed;
  isRunning: boolean;
  activeScenarioId: string;
  irradianceOverrideWm2: number | null;
  highTariffActive: boolean;
  config: StationConfig;
  chargers: ChargerState[];
  battery: BatteryState;
  powerBalance: PowerBalanceState;
  weather: WeatherState;
  sessions: VehicleSession[];
  metrics: CumulativeMetrics;
  recentCalculations: CalculationStep[];
  timeseries: Array<{
    timeLabel: string;
    solarKw: number;
    loadKw: number;
    gridKw: number;
    batteryKw: number;
    batterySoc: number;
  }>;
}
