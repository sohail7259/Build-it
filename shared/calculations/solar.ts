export interface SolarCalculationInput {
  installedCapacityKwp: number;
  irradianceWm2: number;
  performanceRatio: number;
  inverterCapacityKw: number;
}

export interface SolarCalculationResult {
  rawPowerKw: number;
  availablePowerKw: number;
  clippedKw: number;
}

/**
 * Calculates solar PV power output:
 * P_solar = Installed capacity * (Irradiance / 1000) * Performance ratio
 * Clamped to [0, inverterCapacityKw].
 */
export function calculateSolarPower(input: SolarCalculationInput): SolarCalculationResult {
  const safeIrradiance = Math.max(0, input.irradianceWm2);
  const safeCapacity = Math.max(0, input.installedCapacityKwp);
  const safePr = Math.max(0, Math.min(1, input.performanceRatio));
  const safeInverter = Math.max(0, input.inverterCapacityKw);

  const rawPowerKw = safeCapacity * (safeIrradiance / 1000) * safePr;
  const availablePowerKw = Math.min(rawPowerKw, safeInverter);
  const clippedKw = Math.max(0, rawPowerKw - availablePowerKw);

  return {
    rawPowerKw: round4(rawPowerKw),
    availablePowerKw: round4(availablePowerKw),
    clippedKw: round4(clippedKw),
  };
}

export function calculateEnergyKwh(powerKw: number, timeHours: number): number {
  return Math.max(0, powerKw) * Math.max(0, timeHours);
}

function round4(n: number): number {
  return Math.round(n * 10000) / 10000;
}
