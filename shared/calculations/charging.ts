import type { ChargerState } from '../types/station';

/**
 * EV battery energy requirement:
 * Required energy = EV battery capacity * (Target SOC - Initial SOC) / 100
 */
export function calculateEvEnergyRequirementKwh(
  evBatteryCapacityKwh: number,
  initialSocPercent: number,
  targetSocPercent: number
): number {
  const deltaSoc = Math.max(0, targetSocPercent - initialSocPercent);
  return round4(Math.max(0, evBatteryCapacityKwh) * (deltaSoc / 100));
}

/**
 * Combined rated charger output across all enabled/configured chargers.
 */
export function calculateTotalChargerRatedOutputKw(
  chargers: ReadonlyArray<Pick<ChargerState, 'ratedPowerKw'>>
): number {
  return round4(chargers.reduce((sum, c) => sum + Math.max(0, c.ratedPowerKw), 0));
}

/**
 * Realistic EV charging taper curve:
 * Above 80% SOC, DC fast-charging acceptance tapers linearly down to 25% at 100% SOC.
 * AC charging remains flat until 95% SOC, then tapers to 50% at 100% SOC.
 */
export function calculateTaperFactor(currentSocPercent: number, chargerType: 'DC' | 'AC'): number {
  const soc = Math.max(0, Math.min(100, currentSocPercent));
  if (chargerType === 'DC') {
    if (soc <= 80) return 1.0;
    const progress = (soc - 80) / 20;
    return Math.max(0.25, 1.0 - 0.75 * progress);
  }
  if (soc <= 95) return 1.0;
  const progress = (soc - 95) / 5;
  return Math.max(0.5, 1.0 - 0.5 * progress);
}

/**
 * Computes requested charging power (kW) respecting:
 * - Charger rated power
 * - Operator power limit
 * - Vehicle acceptance limit * taper factor
 * - Remaining energy needed in dtHours so SOC does not overshoot targetSoc
 */
export function calculateChargerDemandKw(params: {
  chargerRatedKw: number;
  chargerPowerLimitKw: number;
  vehicleMaxAcceptanceKw: number;
  chargerType: 'DC' | 'AC';
  currentSocPercent: number;
  targetSocPercent: number;
  evBatteryCapacityKwh: number;
  dtHours: number;
}): number {
  const {
    chargerRatedKw,
    chargerPowerLimitKw,
    vehicleMaxAcceptanceKw,
    chargerType,
    currentSocPercent,
    targetSocPercent,
    evBatteryCapacityKwh,
    dtHours,
  } = params;

  if (currentSocPercent >= targetSocPercent || dtHours <= 0) return 0;

  const taper = calculateTaperFactor(currentSocPercent, chargerType);
  const hardwareLimit = Math.min(chargerRatedKw, chargerPowerLimitKw, vehicleMaxAcceptanceKw * taper);
  const remainingKwh = calculateEvEnergyRequirementKwh(evBatteryCapacityKwh, currentSocPercent, targetSocPercent);
  const maxPowerWithoutOvershoot = remainingKwh / dtHours;

  return round4(Math.max(0, Math.min(hardwareLimit, maxPowerWithoutOvershoot)));
}

function round4(n: number): number {
  return Math.round(n * 10000) / 10000;
}
