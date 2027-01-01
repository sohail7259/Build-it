import type { EnergyStrategy, PowerBalanceState } from '../types/station';

export interface PowerDispatchInput {
  solarAvailableKw: number;
  solarRawKw: number;
  irradianceWm2: number;
  totalChargerDemandKw: number;
  auxiliaryLoadKw: number;
  gridAvailable: boolean;
  maxGridImportKw: number;
  maxBatteryChargePossibleKw: number;
  maxBatteryDischargePossibleKw: number;
  batteryManualOverride: 'AUTO' | 'FORCE_CHARGE' | 'FORCE_DISCHARGE' | 'HOLD';
  batteryManualPowerKw: number;
  strategy: EnergyStrategy;
  highTariffActive: boolean;
}

export interface PowerDispatchOutput {
  powerBalance: PowerBalanceState;
  chargerScaleFactor: number; // 1.0 normally; <1.0 if islanded supply < demand
  provenanceRatio: {
    solar: number;
    battery: number;
    grid: number;
  };
}

/**
 * Solves station power balance deterministically without double-counting:
 * Available solar + Grid import + Battery discharge
 *   = Actual charger input + Battery charging + Served aux load + Grid export + Curtailed solar
 */
export function solvePowerBalance(input: PowerDispatchInput): PowerDispatchOutput {
  const solarAvail = Math.max(0, input.solarAvailableKw);
  const auxTarget = Math.max(0, input.auxiliaryLoadKw);
  const chargerDemand = Math.max(0, input.totalChargerDemandKw);
  const maxGrid = input.gridAvailable ? Math.max(0, input.maxGridImportKw) : 0;

  let auxServed = 0;
  let chargersIn = 0;
  let battCharge = 0;
  let battDischarge = 0;
  let gridImport = 0;
  let gridExport = 0;
  let curtailed = 0;

  // Step 1: Auxiliary load has highest priority (safety, control room, BMS)
  const totalMaxSupply = solarAvail + input.maxBatteryDischargePossibleKw + maxGrid;
  auxServed = Math.min(auxTarget, totalMaxSupply);

  let remainingSolar = solarAvail;
  const solarToAux = Math.min(remainingSolar, auxServed);
  remainingSolar -= solarToAux;
  let auxDeficit = auxServed - solarToAux;

  // Step 2: Determine charger serving capacity
  const maxSupplyForChargers =
    remainingSolar +
    (input.maxBatteryDischargePossibleKw - Math.min(auxDeficit, input.maxBatteryDischargePossibleKw)) +
    maxGrid;

  const chargerScaleFactor =
    chargerDemand > 0 ? Math.min(1, maxSupplyForChargers / chargerDemand) : 1;
  chargersIn = chargerDemand * chargerScaleFactor;

  // Allocate remaining solar to chargers first
  const solarToChargers = Math.min(remainingSolar, chargersIn);
  remainingSolar -= solarToChargers;
  let chargerDeficit = chargersIn - solarToChargers;

  // Step 3: Handle Battery Discharge to cover deficits (auxDeficit + chargerDeficit)
  const totalDeficit = auxDeficit + chargerDeficit;
  if (input.batteryManualOverride === 'HOLD') {
    battDischarge = 0;
  } else if (input.batteryManualOverride === 'FORCE_DISCHARGE') {
    battDischarge = Math.min(input.maxBatteryDischargePossibleKw, Math.max(0, input.batteryManualPowerKw));
  } else if (totalDeficit > 0) {
    const preferBattery =
      !input.gridAvailable ||
      input.strategy === 'SOLAR_FIRST' ||
      input.strategy === 'BALANCED' ||
      (input.strategy === 'COST_OPTIMAL' && input.highTariffActive) ||
      input.strategy === 'COST_OPTIMAL';

    if (preferBattery) {
      battDischarge = Math.min(totalDeficit, input.maxBatteryDischargePossibleKw);
    }
  }

  // Remaining deficit after battery discharge must come from grid (if available)
  const remainingDeficitAfterBatt = Math.max(0, totalDeficit - battDischarge);
  gridImport = Math.min(maxGrid, remainingDeficitAfterBatt);

  // If FORCE_DISCHARGE produced more than totalDeficit, excess can export to grid (if available) or reduce grid import
  if (battDischarge > totalDeficit) {
    const excessFromForceDischarge = battDischarge - totalDeficit;
    if (input.gridAvailable) {
      gridExport += excessFromForceDischarge;
    } else {
      battDischarge = totalDeficit;
    }
  }

  // Step 4: Handle Excess Solar (remainingSolar > 0) and Battery Charging
  if (input.batteryManualOverride === 'FORCE_CHARGE') {
    const desiredCharge = Math.min(input.maxBatteryChargePossibleKw, Math.max(0, input.batteryManualPowerKw));
    const solarForCharge = Math.min(remainingSolar, desiredCharge);
    remainingSolar -= solarForCharge;
    const gridForCharge = input.gridAvailable
      ? Math.min(maxGrid - gridImport, desiredCharge - solarForCharge)
      : 0;
    gridImport += gridForCharge;
    battCharge = solarForCharge + gridForCharge;
  } else if (input.batteryManualOverride !== 'HOLD' && remainingSolar > 0) {
    battCharge = Math.min(remainingSolar, input.maxBatteryChargePossibleKw);
    remainingSolar -= battCharge;
  }

  // Any remaining solar after chargers, aux, and battery charging is exported (if grid available) or curtailed
  if (remainingSolar > 0) {
    if (input.gridAvailable) {
      gridExport += remainingSolar;
    } else {
      curtailed += remainingSolar;
    }
    remainingSolar = 0;
  }

  // Power balance check:
  // Supply: solarAvailable + gridImport + batteryDischarge
  // Sink:   chargersIn + batteryCharge + auxServed + gridExport + curtailed
  const supply = solarAvail + gridImport + battDischarge;
  const sink = chargersIn + battCharge + auxServed + gridExport + curtailed;
  const residual = supply - sink;

  // Provenance for energy delivered to chargers (no double-counting)
  const totalChargerSupply = chargersIn;
  let solarRatio = 0;
  let batteryRatio = 0;
  let gridRatio = 0;
  if (totalChargerSupply > 0.0001) {
    const battUsedForLoad = Math.max(0, Math.min(battDischarge, totalDeficit) - auxDeficit);
    const gridUsedForChargers = Math.max(0, totalChargerSupply - solarToChargers - battUsedForLoad);
    solarRatio = solarToChargers / totalChargerSupply;
    batteryRatio = battUsedForLoad / totalChargerSupply;
    gridRatio = gridUsedForChargers / totalChargerSupply;
  }

  return {
    powerBalance: {
      solarIrradianceWm2: round4(input.irradianceWm2),
      solarRawKw: round4(input.solarRawKw),
      solarAvailableKw: round4(solarAvail),
      gridAvailable: input.gridAvailable,
      gridImportKw: round4(gridImport),
      gridExportKw: round4(gridExport),
      batteryDischargeKw: round4(battDischarge),
      batteryChargeKw: round4(battCharge),
      chargersInputKw: round4(chargersIn),
      auxiliaryLoadServedKw: round4(auxServed),
      curtailedSolarKw: round4(curtailed),
      balanceResidualKw: round4(residual),
      isBalanced: Math.abs(residual) < 0.01,
    },
    chargerScaleFactor: round4(chargerScaleFactor),
    provenanceRatio: {
      solar: round4(solarRatio),
      battery: round4(batteryRatio),
      grid: round4(gridRatio),
    },
  };
}

function round4(n: number): number {
  return Math.round(n * 10000) / 10000;
}
