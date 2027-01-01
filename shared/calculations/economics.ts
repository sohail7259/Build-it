import type { StationConfig } from '../types/station';

export function calculateChargingCostInr(
  billableEnergyKwh: number,
  applicableTariffInrPerKwh: number
): number {
  return round2(Math.max(0, billableEnergyKwh) * Math.max(0, applicableTariffInrPerKwh));
}

export interface FinancialComparisonScenario {
  name: 'Grid-Only' | 'Solar-Only' | 'Solar + BESS';
  capexInr: number;
  annualOpexInr: number;
  annualRevenueInr: number;
  annualGridCostInr: number;
  annualDegradationInr: number;
  annualNetCashFlowInr: number;
  simplePaybackYears: number | null;
  effectiveCostPerKwhInr: number;
  breakEvenUtilizationPercent: number;
}

/**
 * Generates consistent Grid-Only vs Solar-Only vs Solar+Storage comparison
 * using identical daily EV demand assumptions and INR cost parameters.
 */
export function calculateFinancialAnalysis(
  config: StationConfig,
  dailyEvDemandKwh = 450,
  averageTariffInrPerKwh = 15.0
): {
  totalCapexInr: number;
  scenarios: FinancialComparisonScenario[];
} {
  const annualDemandKwh = dailyEvDemandKwh * 365;
  const annualAuxKwh = config.auxiliaryLoadKw * 24 * 365;
  const totalAnnualLoadKwh = annualDemandKwh + annualAuxKwh;
  const annualRevenueInr = annualDemandKwh * averageTariffInrPerKwh;

  // Illustrative Bengaluru solar yield ~ 1,500 kWh / kWp / year (after PR 0.80)
  const annualSolarYieldKwh = config.solarCapacityKwp * 1500;
  // Without BESS, ~55% of solar coincides with daytime EV load; with 200 kWh BESS, ~85% is utilized
  const solarDirectUsedKwh = annualSolarYieldKwh * 0.55;
  const solarWithBessUsedKwh = Math.min(totalAnnualLoadKwh, annualSolarYieldKwh * 0.85);
  const annualBessCycledKwh = Math.max(0, solarWithBessUsedKwh - solarDirectUsedKwh);

  const gridOnlyCapex = config.chargersAndCivilCapexInr;
  const gridOnlyGridCost = totalAnnualLoadKwh * config.gridTariffInrPerKwh;
  const gridOnlyOpex = config.annualOpexInr * 0.7;
  const gridOnlyCashFlow = annualRevenueInr - gridOnlyGridCost - gridOnlyOpex;

  const solarOnlyCapex = config.chargersAndCivilCapexInr + config.solarCapexInr;
  const solarOnlyGridCost = Math.max(0, totalAnnualLoadKwh - solarDirectUsedKwh) * config.gridTariffInrPerKwh;
  const solarOnlyOpex = config.annualOpexInr * 0.85;
  const solarOnlyCashFlow = annualRevenueInr - solarOnlyGridCost - solarOnlyOpex;

  const solarBessCapex =
    config.chargersAndCivilCapexInr + config.solarCapexInr + config.bessCapexInr;
  const solarBessGridCost = Math.max(0, totalAnnualLoadKwh - solarWithBessUsedKwh) * config.gridTariffInrPerKwh;
  const solarBessDegradation = annualBessCycledKwh * config.batteryDegradationInrPerKwh;
  const solarBessOpex = config.annualOpexInr;
  const solarBessCashFlow =
    annualRevenueInr - solarBessGridCost - solarBessDegradation - solarBessOpex;

  const maxAnnualStationCapacityKwh = 104.8 * 12 * 365; // 12h effective daily peak window

  const buildScenario = (
    name: FinancialComparisonScenario['name'],
    capexInr: number,
    opexInr: number,
    gridCostInr: number,
    degradationInr: number,
    cashFlowInr: number
  ): FinancialComparisonScenario => {
    const totalCost = opexInr + gridCostInr + degradationInr;
    const marginPerKwh = Math.max(1, averageTariffInrPerKwh - totalCost / annualDemandKwh);
    const breakEvenKwh = opexInr / marginPerKwh;
    return {
      name,
      capexInr: Math.round(capexInr),
      annualOpexInr: Math.round(opexInr),
      annualRevenueInr: Math.round(annualRevenueInr),
      annualGridCostInr: Math.round(gridCostInr),
      annualDegradationInr: Math.round(degradationInr),
      annualNetCashFlowInr: Math.round(cashFlowInr),
      simplePaybackYears: cashFlowInr > 0 ? round2(capexInr / cashFlowInr) : null,
      effectiveCostPerKwhInr: round2(totalCost / annualDemandKwh),
      breakEvenUtilizationPercent: round2(
        Math.min(100, (breakEvenKwh / maxAnnualStationCapacityKwh) * 100)
      ),
    };
  };

  return {
    totalCapexInr: Math.round(solarBessCapex),
    scenarios: [
      buildScenario('Grid-Only', gridOnlyCapex, gridOnlyOpex, gridOnlyGridCost, 0, gridOnlyCashFlow),
      buildScenario('Solar-Only', solarOnlyCapex, solarOnlyOpex, solarOnlyGridCost, 0, solarOnlyCashFlow),
      buildScenario(
        'Solar + BESS',
        solarBessCapex,
        solarBessOpex,
        solarBessGridCost,
        solarBessDegradation,
        solarBessCashFlow
      ),
    ],
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
