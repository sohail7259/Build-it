import { describe, expect, it } from 'vitest';
import { calculateSolarPower } from '../shared/calculations/solar';
import {
  calculateBatteryMetrics,
  getMaxBatteryChargePowerKw,
  getMaxBatteryDischargePowerKw,
  stepBatteryEnergy,
} from '../shared/calculations/battery';
import {
  calculateChargerDemandKw,
  calculateEvEnergyRequirementKwh,
  calculateTotalChargerRatedOutputKw,
} from '../shared/calculations/charging';
import { calculateChargingCostInr, calculateFinancialAnalysis } from '../shared/calculations/economics';
import { calculateEnvironmentalImpact } from '../shared/calculations/emissions';
import { solvePowerBalance } from '../shared/calculations/powerBalance';
import { CHARGER_DEFINITIONS, DEFAULT_STATION_CONFIG } from '../shared/constants/stationDefaults';
import { StationSimulationEngine } from '../server/simulation/engine';

describe('Sun Charge — Mandatory Engineering Validation Suite', () => {
  it('100 kWp solar at 800 W/m² produces 64 kW with 0.80 performance ratio', () => {
    const res = calculateSolarPower({
      installedCapacityKwp: 100,
      irradianceWm2: 800,
      performanceRatio: 0.8,
      inverterCapacityKw: 100,
    });
    expect(res.availablePowerKw).toBeCloseTo(64, 4);
  });

  it('200 kWh battery at 80% SOC stores 160 kWh, 120 kWh above 20% reserve, ~114 kWh deliverable at 95% eff', () => {
    const metrics = calculateBatteryMetrics(200, 80, 20, 95, 0.95);
    expect(metrics.storedEnergyKwh).toBeCloseTo(160, 4);
    expect(metrics.usableAboveReserveKwh).toBeCloseTo(120, 4);
    expect(metrics.deliverableEnergyKwh).toBeCloseTo(114, 4);
  });

  it('60 kWh EV charging from 30% to 80% requires 30 kWh stored in its battery', () => {
    const req = calculateEvEnergyRequirementKwh(60, 30, 80);
    expect(req).toBeCloseTo(30, 4);
  });

  it('Combined charger rated output equals 104.8 kW', () => {
    const total = calculateTotalChargerRatedOutputKw(CHARGER_DEFINITIONS);
    expect(total).toBeCloseTo(104.8, 2);
  });

  it('Enforces battery min/max SOC and power limits', () => {
    // At 20% min SOC, max discharge must be 0 kW
    expect(getMaxBatteryDischargePowerKw(200, 20, 20, 50, 0.95, 1)).toBe(0);
    // At 95% max SOC, max charge must be 0 kW
    expect(getMaxBatteryChargePowerKw(200, 95, 95, 50, 0.95, 1)).toBe(0);

    const charged = stepBatteryEnergy({
      capacityKwh: 200,
      currentSocPercent: 94,
      minSocPercent: 20,
      maxSocPercent: 95,
      chargePowerKw: 50,
      dischargePowerKw: 0,
      chargeEfficiency: 0.95,
      dischargeEfficiency: 0.95,
      dtHours: 1,
    });
    expect(charged.newSocPercent).toBeLessThanOrEqual(95);
  });

  it('Enforces charger power limits and EV taper above 80% SOC', () => {
    const demandAt50 = calculateChargerDemandKw({
      chargerRatedKw: 60,
      chargerPowerLimitKw: 60,
      vehicleMaxAcceptanceKw: 60,
      chargerType: 'DC',
      currentSocPercent: 50,
      targetSocPercent: 95,
      evBatteryCapacityKwh: 60,
      dtHours: 0.1,
    });
    const demandAt90 = calculateChargerDemandKw({
      chargerRatedKw: 60,
      chargerPowerLimitKw: 60,
      vehicleMaxAcceptanceKw: 60,
      chargerType: 'DC',
      currentSocPercent: 90,
      targetSocPercent: 95,
      evBatteryCapacityKwh: 60,
      dtHours: 0.1,
    });
    expect(demandAt50).toBe(60);
    expect(demandAt90).toBeLessThan(demandAt50);
  });

  it('Grid import becomes 0 kW during grid failure and respects islanding limits', () => {
    const out = solvePowerBalance({
      solarAvailableKw: 30,
      solarRawKw: 30,
      irradianceWm2: 375,
      totalChargerDemandKw: 100,
      auxiliaryLoadKw: 2,
      gridAvailable: false,
      maxGridImportKw: 125,
      maxBatteryChargePossibleKw: 50,
      maxBatteryDischargePossibleKw: 50,
      batteryManualOverride: 'AUTO',
      batteryManualPowerKw: 0,
      strategy: 'SOLAR_FIRST',
      highTariffActive: false,
    });
    expect(out.powerBalance.gridImportKw).toBe(0);
    expect(out.powerBalance.gridExportKw).toBe(0);
    // Max supply = 30 (solar) + 50 (battery) = 80 kW -> 2 kW aux + 78 kW chargers
    expect(out.powerBalance.auxiliaryLoadServedKw).toBeCloseTo(2, 2);
    expect(out.powerBalance.chargersInputKw).toBeCloseTo(78, 2);
    expect(out.powerBalance.isBalanced).toBe(true);
  });

  it('Power balance remains exact across grid-connected and solar-surplus regimes', () => {
    const out = solvePowerBalance({
      solarAvailableKw: 90,
      solarRawKw: 90,
      irradianceWm2: 1125,
      totalChargerDemandKw: 20,
      auxiliaryLoadKw: 2,
      gridAvailable: true,
      maxGridImportKw: 125,
      maxBatteryChargePossibleKw: 30,
      maxBatteryDischargePossibleKw: 50,
      batteryManualOverride: 'AUTO',
      batteryManualPowerKw: 0,
      strategy: 'SOLAR_FIRST',
      highTariffActive: false,
    });
    expect(out.powerBalance.isBalanced).toBe(true);
    expect(out.powerBalance.balanceResidualKw).toBeCloseTo(0, 4);
    expect(out.powerBalance.batteryChargeKw).toBeCloseTo(30, 2);
    expect(out.powerBalance.gridExportKw).toBeCloseTo(38, 2);
  });

  it('Energy integration is consistent across 1x and 60x simulation speeds', () => {
    const engine1x = new StationSimulationEngine();
    engine1x.applyScenario('sunny-afternoon');
    engine1x.setSimulationSpeed(1);
    for (let i = 0; i < 60; i++) {
      engine1x.step(1, 1);
    }

    const engine60x = new StationSimulationEngine();
    engine60x.applyScenario('sunny-afternoon');
    engine60x.setSimulationSpeed(60);
    engine60x.step(1, 60);

    expect(engine1x.getState().metrics.solarGeneratedKwh).toBeCloseTo(
      engine60x.getState().metrics.solarGeneratedKwh,
      2
    );
    expect(engine1x.getState().metrics.evEnergyDeliveredKwh).toBeCloseTo(
      engine60x.getState().metrics.evEnergyDeliveredKwh,
      1
    );
  });

  it('Charging costs match billable energy and renewable energy is not double-counted', () => {
    expect(calculateChargingCostInr(30, 16)).toBeCloseTo(480, 2);
    const env = calculateEnvironmentalImpact({
      solarToChargersKwh: 50,
      solarToBatteryKwh: 30,
      solarToAuxKwh: 4,
      gridImportedKwh: 16,
      gridEmissionFactorKgPerKwh: 0.716,
    });
    expect(env.renewableEnergyUsedKwh).toBeCloseTo(84, 2);
    expect(env.renewableContributionPercent).toBeCloseTo(84, 2);
    expect(env.co2AvoidedKg).toBeCloseTo(84 * 0.716, 2);

    const fin = calculateFinancialAnalysis(DEFAULT_STATION_CONFIG);
    expect(fin.scenarios).toHaveLength(3);
  });
});
