export interface BatteryEnergyMetrics {
  storedEnergyKwh: number;
  usableAboveReserveKwh: number;
  deliverableEnergyKwh: number;
  headroomToMaxKwh: number;
  minEnergyKwh: number;
  maxEnergyKwh: number;
}

export function calculateBatteryMetrics(
  capacityKwh: number,
  socPercent: number,
  minSocPercent: number,
  maxSocPercent: number,
  dischargeEfficiency: number
): BatteryEnergyMetrics {
  const clampedSoc = Math.max(0, Math.min(100, socPercent));
  const storedEnergyKwh = capacityKwh * (clampedSoc / 100);
  const minEnergyKwh = capacityKwh * (minSocPercent / 100);
  const maxEnergyKwh = capacityKwh * (maxSocPercent / 100);

  const usableAboveReserveKwh = Math.max(0, storedEnergyKwh - minEnergyKwh);
  const deliverableEnergyKwh = usableAboveReserveKwh * dischargeEfficiency;
  const headroomToMaxKwh = Math.max(0, maxEnergyKwh - storedEnergyKwh);

  return {
    storedEnergyKwh: round4(storedEnergyKwh),
    usableAboveReserveKwh: round4(usableAboveReserveKwh),
    deliverableEnergyKwh: round4(deliverableEnergyKwh),
    headroomToMaxKwh: round4(headroomToMaxKwh),
    minEnergyKwh: round4(minEnergyKwh),
    maxEnergyKwh: round4(maxEnergyKwh),
  };
}

/**
 * Computes maximum AC/DC bus charging power (kW) the battery can accept over dtHours
 * without exceeding maxBatteryChargeKw or maxSocPercent.
 */
export function getMaxBatteryChargePowerKw(
  capacityKwh: number,
  socPercent: number,
  maxSocPercent: number,
  maxChargeKw: number,
  chargeEfficiency: number,
  dtHours: number
): number {
  if (dtHours <= 0 || socPercent >= maxSocPercent) return 0;
  const maxEnergyKwh = capacityKwh * (maxSocPercent / 100);
  const currentEnergyKwh = capacityKwh * (socPercent / 100);
  const energyHeadroomKwh = Math.max(0, maxEnergyKwh - currentEnergyKwh);
  const maxPowerForHeadroom = energyHeadroomKwh / (chargeEfficiency * dtHours);
  return round4(Math.max(0, Math.min(maxChargeKw, maxPowerForHeadroom)));
}

/**
 * Computes maximum output power (kW) the battery can deliver over dtHours
 * without violating minSocPercent or maxDischargeKw.
 */
export function getMaxBatteryDischargePowerKw(
  capacityKwh: number,
  socPercent: number,
  minSocPercent: number,
  maxDischargeKw: number,
  dischargeEfficiency: number,
  dtHours: number
): number {
  if (dtHours <= 0 || socPercent <= minSocPercent) return 0;
  const minEnergyKwh = capacityKwh * (minSocPercent / 100);
  const currentEnergyKwh = capacityKwh * (socPercent / 100);
  const usableEnergyKwh = Math.max(0, currentEnergyKwh - minEnergyKwh);
  const maxPowerForReserve = (usableEnergyKwh * dischargeEfficiency) / dtHours;
  return round4(Math.max(0, Math.min(maxDischargeKw, maxPowerForReserve)));
}

/**
 * Integrates battery energy over dtHours:
 * Charging:   New energy = Previous energy + Charging power * Charging efficiency * Time
 * Discharging: New energy = Previous energy - (Discharging power / Discharging efficiency) * Time
 */
export function stepBatteryEnergy(params: {
  capacityKwh: number;
  currentSocPercent: number;
  minSocPercent: number;
  maxSocPercent: number;
  chargePowerKw: number;
  dischargePowerKw: number;
  chargeEfficiency: number;
  dischargeEfficiency: number;
  dtHours: number;
}): {
  newSocPercent: number;
  newStoredEnergyKwh: number;
  energyChargedKwh: number;
  energyDischargedKwh: number;
} {
  const {
    capacityKwh,
    currentSocPercent,
    minSocPercent,
    maxSocPercent,
    chargePowerKw,
    dischargePowerKw,
    chargeEfficiency,
    dischargeEfficiency,
    dtHours,
  } = params;

  const prevEnergy = capacityKwh * (currentSocPercent / 100);
  const minEnergy = capacityKwh * (minSocPercent / 100);
  const maxEnergy = capacityKwh * (maxSocPercent / 100);

  const deltaCharge = Math.max(0, chargePowerKw) * chargeEfficiency * dtHours;
  const deltaDischarge = (Math.max(0, dischargePowerKw) / dischargeEfficiency) * dtHours;

  const rawNewEnergy = prevEnergy + deltaCharge - deltaDischarge;
  const clampedEnergy = Math.max(minEnergy, Math.min(maxEnergy, rawNewEnergy));
  const newSocPercent = (clampedEnergy / capacityKwh) * 100;

  return {
    newSocPercent: round4(newSocPercent),
    newStoredEnergyKwh: round4(clampedEnergy),
    energyChargedKwh: round4(Math.max(0, chargePowerKw) * dtHours),
    energyDischargedKwh: round4(Math.max(0, dischargePowerKw) * dtHours),
  };
}

function round4(n: number): number {
  return Math.round(n * 10000) / 10000;
}
