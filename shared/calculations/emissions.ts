export interface EnvironmentalSummary {
  renewableEnergyUsedKwh: number;
  gridEnergyAvoidedKwh: number;
  renewableContributionPercent: number;
  co2AvoidedKg: number;
  equivalentTreesPlanted: number;
  sdgAlignments: Array<{
    goal: string;
    title: string;
    contribution: string;
  }>;
}

export function calculateEnvironmentalImpact(params: {
  solarToChargersKwh: number;
  solarToBatteryKwh: number;
  solarToAuxKwh: number;
  gridImportedKwh: number;
  gridEmissionFactorKgPerKwh: number;
}): EnvironmentalSummary {
  // Count solar directly serving chargers/aux + solar stored in battery (counted once at input boundary)
  const renewableEnergyUsedKwh =
    Math.max(0, params.solarToChargersKwh) +
    Math.max(0, params.solarToBatteryKwh) +
    Math.max(0, params.solarToAuxKwh);

  const totalEnergyConsumed = renewableEnergyUsedKwh + Math.max(0, params.gridImportedKwh);
  const renewableContributionPercent =
    totalEnergyConsumed > 0 ? (renewableEnergyUsedKwh / totalEnergyConsumed) * 100 : 0;

  const co2AvoidedKg = renewableEnergyUsedKwh * Math.max(0, params.gridEmissionFactorKgPerKwh);
  // Illustrative equivalence: ~21 kg CO2 absorbed per mature tree per year
  const equivalentTreesPlanted = co2AvoidedKg / 21;

  return {
    renewableEnergyUsedKwh: round2(renewableEnergyUsedKwh),
    gridEnergyAvoidedKwh: round2(renewableEnergyUsedKwh),
    renewableContributionPercent: round2(renewableContributionPercent),
    co2AvoidedKg: round2(co2AvoidedKg),
    equivalentTreesPlanted: round2(equivalentTreesPlanted),
    sdgAlignments: [
      {
        goal: 'SDG 7',
        title: 'Affordable and Clean Energy',
        contribution: 'On-site 100 kWp solar PV canopy + 200 kWh LFP storage reduces grid dependency.',
      },
      {
        goal: 'SDG 9',
        title: 'Industry, Innovation and Infrastructure',
        contribution: 'Smart OCPP-ready microgrid EV hub repurposing urban fuel/unused land.',
      },
      {
        goal: 'SDG 11',
        title: 'Sustainable Cities and Communities',
        contribution: 'Zero-tailpipe-emission urban mobility charging with peak-shaving BESS.',
      },
      {
        goal: 'SDG 13',
        title: 'Climate Action',
        contribution: `Displaces grid fossil generation at ${params.gridEmissionFactorKgPerKwh} kg CO₂/kWh.`,
      },
    ],
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
