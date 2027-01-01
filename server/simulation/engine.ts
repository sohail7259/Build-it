import {
  CHARGER_DEFINITIONS,
  DEFAULT_STATION_CONFIG,
  PREDEFINED_SCENARIOS,
  REPRESENTATIVE_VEHICLES,
} from '../../shared/constants/stationDefaults';
import {
  calculateBatteryMetrics,
  getMaxBatteryChargePowerKw,
  getMaxBatteryDischargePowerKw,
  stepBatteryEnergy,
} from '../../shared/calculations/battery';
import {
  calculateChargerDemandKw,
  calculateTotalChargerRatedOutputKw,
} from '../../shared/calculations/charging';
import { calculateChargingCostInr } from '../../shared/calculations/economics';
import { solvePowerBalance } from '../../shared/calculations/powerBalance';
import { calculateEnergyKwh, calculateSolarPower } from '../../shared/calculations/solar';
import type {
  CalculationStep,
  ChargerState,
  EnergyStrategy,
  OperatingMode,
  SimulationSpeed,
  StationConfig,
  StationState,
  VehicleProfile,
  VehicleSession,
} from '../../shared/types/station';

export class StationSimulationEngine {
  private state: StationState;
  private sessionCounter = 1;

  constructor(initialConfig: StationConfig = DEFAULT_STATION_CONFIG) {
    this.state = this.createInitialState(initialConfig);
    this.applyScenario('sunny-afternoon');
  }

  private createInitialState(config: StationConfig): StationState {
    const battMetrics = calculateBatteryMetrics(
      config.batteryCapacityKwh,
      config.initialBatterySoc,
      config.minBatterySoc,
      config.maxBatterySoc,
      config.batteryDischargeEfficiency
    );

    const now = new Date();
    const simDate = new Date(now);
    simDate.setHours(13, 0, 0, 0);

    return {
      timestampIso: now.toISOString(),
      simulatedTimeIso: simDate.toISOString(),
      operatingMode: 'SCENARIO_SIMULATION',
      energyStrategy: 'SOLAR_FIRST',
      simulationSpeed: 10,
      isRunning: true,
      activeScenarioId: 'sunny-afternoon',
      irradianceOverrideWm2: null,
      highTariffActive: false,
      config: { ...config },
      chargers: CHARGER_DEFINITIONS.map((def) => ({
        id: def.id,
        bayId: def.bayId,
        label: def.label,
        type: def.type,
        ratedPowerKw: def.ratedPowerKw,
        powerLimitKw: def.ratedPowerKw,
        currentPowerKw: 0,
        status: 'AVAILABLE',
        enabled: true,
        faultReason: null,
        activeSessionId: null,
      })),
      battery: {
        capacityKwh: config.batteryCapacityKwh,
        socPercent: config.initialBatterySoc,
        storedEnergyKwh: battMetrics.storedEnergyKwh,
        usableAboveReserveKwh: battMetrics.usableAboveReserveKwh,
        deliverableEnergyKwh: battMetrics.deliverableEnergyKwh,
        powerKw: 0,
        mode: 'IDLE',
        manualOverrideMode: 'AUTO',
        manualPowerKw: 25,
        totalChargedKwh: 0,
        totalDischargedKwh: 0,
        cycleCount: 0,
      },
      powerBalance: {
        solarIrradianceWm2: 850,
        solarRawKw: 68,
        solarAvailableKw: 68,
        gridAvailable: true,
        gridImportKw: 0,
        gridExportKw: 0,
        batteryDischargeKw: 0,
        batteryChargeKw: 0,
        chargersInputKw: 0,
        auxiliaryLoadServedKw: config.auxiliaryLoadKw,
        curtailedSolarKw: 0,
        balanceResidualKw: 0,
        isBalanced: true,
      },
      weather: {
        source: 'SIMULATED',
        location: config.locationName,
        temperatureC: 29.4,
        cloudCoverPercent: 10,
        irradianceWm2: 850,
        windSpeedKmh: 11.2,
        condition: 'Clear Sky',
        sunriseIso: new Date(simDate.setHours(6, 15, 0, 0)).toISOString(),
        sunsetIso: new Date(simDate.setHours(18, 25, 0, 0)).toISOString(),
        fetchedAtIso: now.toISOString(),
        isDaylight: true,
        hourlyForecast: [],
      },
      sessions: [],
      metrics: {
        simulatedElapsedHours: 0,
        solarGeneratedKwh: 0,
        solarToChargersKwh: 0,
        solarToBatteryKwh: 0,
        solarToAuxKwh: 0,
        solarExportedKwh: 0,
        solarCurtailedKwh: 0,
        gridImportedKwh: 0,
        gridExportedKwh: 0,
        evEnergyDeliveredKwh: 0,
        totalRevenueInr: 0,
        gridExpenditureInr: 0,
        degradationCostInr: 0,
        co2AvoidedKg: 0,
        sessionsCompleted: 0,
      },
      recentCalculations: [],
      timeseries: [],
    };
  }

  public getState(): StationState {
    return this.state;
  }

  public setWeatherData(weather: StationState['weather']): void {
    this.state.weather = weather;
    if (this.state.operatingMode === 'LIVE_ENVIRONMENT') {
      this.state.irradianceOverrideWm2 = null;
    }
  }

  public setOperatingMode(mode: OperatingMode): void {
    this.state.operatingMode = mode;
    if (mode === 'OFFLINE_DEMO') {
      this.applyScenario('sunny-afternoon');
    }
  }

  public setEnergyStrategy(strategy: EnergyStrategy): void {
    this.state.energyStrategy = strategy;
  }

  public setSimulationSpeed(speed: SimulationSpeed): void {
    this.state.simulationSpeed = speed;
  }

  public setRunning(running: boolean): void {
    this.state.isRunning = running;
  }

  public setGridAvailable(available: boolean): void {
    this.state.powerBalance.gridAvailable = available;
  }

  public setIrradianceOverride(irradianceWm2: number | null): void {
    this.state.irradianceOverrideWm2 =
      irradianceWm2 === null ? null : Math.max(0, Math.min(1200, irradianceWm2));
  }

  public setBatteryOverride(
    mode: StationState['battery']['manualOverrideMode'],
    powerKw?: number
  ): void {
    this.state.battery.manualOverrideMode = mode;
    if (typeof powerKw === 'number' && !Number.isNaN(powerKw)) {
      this.state.battery.manualPowerKw = Math.max(0, Math.min(this.state.config.maxBatteryChargeKw, powerKw));
    }
  }

  public setBatterySoc(socPercent: number): void {
    const clamped = Math.max(0, Math.min(100, socPercent));
    this.state.battery.socPercent = clamped;
    const m = calculateBatteryMetrics(
      this.state.config.batteryCapacityKwh,
      clamped,
      this.state.config.minBatterySoc,
      this.state.config.maxBatterySoc,
      this.state.config.batteryDischargeEfficiency
    );
    this.state.battery.storedEnergyKwh = m.storedEnergyKwh;
    this.state.battery.usableAboveReserveKwh = m.usableAboveReserveKwh;
    this.state.battery.deliverableEnergyKwh = m.deliverableEnergyKwh;
  }

  public updateConfig(partial: Partial<StationConfig>): void {
    this.state.config = { ...this.state.config, ...partial };
    this.state.battery.capacityKwh = this.state.config.batteryCapacityKwh;
    this.setBatterySoc(this.state.battery.socPercent);
  }

  public updateCharger(
    chargerId: ChargerState['id'],
    updates: { enabled?: boolean; powerLimitKw?: number; fault?: boolean; faultReason?: string | null }
  ): ChargerState | null {
    const charger = this.state.chargers.find((c) => c.id === chargerId);
    if (!charger) return null;

    if (typeof updates.enabled === 'boolean') {
      charger.enabled = updates.enabled;
      if (!updates.enabled) {
        charger.status = 'DISABLED';
        charger.currentPowerKw = 0;
        if (charger.activeSessionId) {
          const sess = this.state.sessions.find((s) => s.id === charger.activeSessionId);
          if (sess && sess.status === 'CHARGING') sess.status = 'PAUSED';
        }
      } else if (charger.status === 'DISABLED') {
        charger.status = charger.activeSessionId ? 'PAUSED' : 'AVAILABLE';
      }
    }

    if (typeof updates.powerLimitKw === 'number') {
      charger.powerLimitKw = Math.max(1, Math.min(charger.ratedPowerKw, updates.powerLimitKw));
    }

    if (typeof updates.fault === 'boolean') {
      if (updates.fault) {
        charger.status = 'FAULT';
        charger.faultReason = updates.faultReason ?? 'Ground Fault Isolation Trip';
        charger.currentPowerKw = 0;
        if (charger.activeSessionId) {
          const sess = this.state.sessions.find((s) => s.id === charger.activeSessionId);
          if (sess && sess.status === 'CHARGING') sess.status = 'PAUSED';
        }
      } else {
        charger.faultReason = null;
        charger.status = charger.activeSessionId ? 'PAUSED' : charger.enabled ? 'AVAILABLE' : 'DISABLED';
      }
    }

    return charger;
  }

  public spawnVehicle(params?: {
    profileId?: string;
    initialSoc?: number;
    targetSoc?: number;
    preferredChargerId?: ChargerState['id'];
    autoStart?: boolean;
  }): VehicleSession {
    const profile: VehicleProfile =
      REPRESENTATIVE_VEHICLES.find((v) => v.id === params?.profileId) ??
      REPRESENTATIVE_VEHICLES[(this.sessionCounter - 1) % REPRESENTATIVE_VEHICLES.length];

    const initialSoc = Math.max(5, Math.min(85, params?.initialSoc ?? 25 + ((this.sessionCounter * 7) % 25)));
    const targetSoc = Math.max(initialSoc + 5, Math.min(100, params?.targetSoc ?? 80));

    // Find available charger (prefer DC for larger batteries unless specified)
    let assignedCharger: ChargerState | undefined;
    if (params?.preferredChargerId) {
      assignedCharger = this.state.chargers.find(
        (c) => c.id === params.preferredChargerId && c.enabled && c.status === 'AVAILABLE' && !c.activeSessionId
      );
    }
    if (!assignedCharger) {
      assignedCharger = this.state.chargers.find(
        (c) => c.enabled && c.status === 'AVAILABLE' && !c.activeSessionId
      );
    }

    const waitingCount = this.state.sessions.filter((s) => s.status === 'WAITING').length;
    const id = `EV-${String(this.sessionCounter++).padStart(3, '0')}`;

    const tariff =
      assignedCharger?.type === 'DC'
        ? this.state.config.dcChargingTariffInrPerKwh
        : this.state.config.acChargingTariffInrPerKwh;

    const session: VehicleSession = {
      id,
      vehicleModel: profile.model,
      category: profile.category,
      colorHex: profile.colorHex,
      bayId: assignedCharger ? assignedCharger.bayId : null,
      waitingBayIndex: assignedCharger ? null : waitingCount % this.state.config.waitingBays,
      chargerId: assignedCharger ? assignedCharger.id : null,
      status: assignedCharger ? (params?.autoStart === false ? 'PAUSED' : 'CHARGING') : 'WAITING',
      batteryCapacityKwh: profile.batteryCapacityKwh,
      initialSoc,
      currentSoc: initialSoc,
      targetSoc,
      energyDeliveredKwh: 0,
      billableEnergyKwh: 0,
      currentPowerKw: 0,
      applicableTariffInr: tariff,
      costInr: 0,
      arrivalTimeIso: this.state.simulatedTimeIso,
      completionTimeIso: null,
      provenance: { solarKwh: 0, batteryKwh: 0, gridKwh: 0 },
    };

    if (assignedCharger) {
      assignedCharger.activeSessionId = session.id;
      assignedCharger.status = session.status === 'CHARGING' ? 'CHARGING' : 'PAUSED';
    }

    this.state.sessions.push(session);
    return session;
  }

  public controlSession(
    sessionId: string,
    action: 'START' | 'PAUSE' | 'RESUME' | 'STOP' | 'ASSIGN',
    chargerId?: ChargerState['id']
  ): VehicleSession | null {
    const session = this.state.sessions.find((s) => s.id === sessionId);
    if (!session) return null;

    if (action === 'ASSIGN' && chargerId) {
      const charger = this.state.chargers.find(
        (c) => c.id === chargerId && c.enabled && c.status === 'AVAILABLE' && !c.activeSessionId
      );
      if (!charger) return null;
      session.chargerId = charger.id;
      session.bayId = charger.bayId;
      session.waitingBayIndex = null;
      session.applicableTariffInr =
        charger.type === 'DC'
          ? this.state.config.dcChargingTariffInrPerKwh
          : this.state.config.acChargingTariffInrPerKwh;
      session.status = 'CHARGING';
      charger.activeSessionId = session.id;
      charger.status = 'CHARGING';
      return session;
    }

    const charger = this.state.chargers.find((c) => c.id === session.chargerId);

    if (action === 'START' || action === 'RESUME') {
      if (charger && charger.enabled && charger.status !== 'FAULT') {
        session.status = 'CHARGING';
        charger.status = 'CHARGING';
      }
    } else if (action === 'PAUSE') {
      if (session.status === 'CHARGING') {
        session.status = 'PAUSED';
        session.currentPowerKw = 0;
        if (charger) {
          charger.status = 'PAUSED';
          charger.currentPowerKw = 0;
        }
      }
    } else if (action === 'STOP') {
      session.status = 'COMPLETED';
      session.currentPowerKw = 0;
      session.completionTimeIso = this.state.simulatedTimeIso;
      if (charger) {
        charger.activeSessionId = null;
        charger.currentPowerKw = 0;
        charger.status = charger.enabled ? 'AVAILABLE' : 'DISABLED';
      }
      this.promoteWaitingVehicle();
    }

    return session;
  }

  private promoteWaitingVehicle(): void {
    const waiting = this.state.sessions.find((s) => s.status === 'WAITING');
    if (!waiting) return;
    const avail = this.state.chargers.find(
      (c) => c.enabled && c.status === 'AVAILABLE' && !c.activeSessionId
    );
    if (!avail) return;
    this.controlSession(waiting.id, 'ASSIGN', avail.id);
  }

  public applyScenario(scenarioId: string): void {
    const scenario = PREDEFINED_SCENARIOS.find((s) => s.id === scenarioId) ?? PREDEFINED_SCENARIOS[0];
    this.state.activeScenarioId = scenario.id;
    this.state.operatingMode = 'SCENARIO_SIMULATION';

    // Reset chargers and active sessions
    this.state.sessions = [];
    this.sessionCounter = 1;
    for (const c of this.state.chargers) {
      c.enabled = true;
      c.status = 'AVAILABLE';
      c.faultReason = null;
      c.currentPowerKw = 0;
      c.activeSessionId = null;
      c.powerLimitKw = c.ratedPowerKw;
    }

    if (scenario.faultChargerId) {
      this.updateCharger(scenario.faultChargerId, { fault: true });
    }

    this.state.powerBalance.gridAvailable = scenario.gridAvailable;
    this.state.highTariffActive = scenario.highTariffActive;
    this.state.irradianceOverrideWm2 = scenario.irradianceWm2;
    this.setBatterySoc(scenario.initialBatterySoc);
    this.state.battery.manualOverrideMode = 'AUTO';

    const simDate = new Date();
    simDate.setHours(scenario.simulatedHour, 0, 0, 0);
    this.state.simulatedTimeIso = simDate.toISOString();

    for (let i = 0; i < scenario.spawnVehicles; i++) {
      this.spawnVehicle({ autoStart: true });
    }

    // Perform an initial 0-hour power balance snapshot
    this.step(0);
  }

  /**
   * Advances simulation by realSeconds * simulationSpeed.
   * For deterministic unit tests, pass explicit dtSecondsOverride.
   */
  public step(realSeconds: number, dtSecondsOverride?: number): StationState {
    const simSeconds = dtSecondsOverride ?? realSeconds * this.state.simulationSpeed;
    const dtHours = Math.max(0, simSeconds / 3600);

    const simDate = new Date(this.state.simulatedTimeIso);
    simDate.setSeconds(simDate.getSeconds() + Math.round(simSeconds));
    this.state.simulatedTimeIso = simDate.toISOString();
    this.state.timestampIso = new Date().toISOString();

    // Determine effective irradiance
    let irradianceWm2 = this.state.irradianceOverrideWm2 ?? this.state.weather.irradianceWm2;
    if (this.state.activeScenarioId === 'full-24h-operation' && this.state.irradianceOverrideWm2 === null) {
      const hour = simDate.getHours() + simDate.getMinutes() / 60;
      irradianceWm2 =
        hour >= 6 && hour <= 18
          ? Math.round(920 * Math.sin(((hour - 6) / 12) * Math.PI))
          : 0;
    }

    const solarResult = calculateSolarPower({
      installedCapacityKwp: this.state.config.solarCapacityKwp,
      irradianceWm2,
      performanceRatio: this.state.config.performanceRatio,
      inverterCapacityKw: this.state.config.inverterCapacityKw,
    });

    // Compute demand for each active charging session
    const effectiveDtForDemand = dtHours > 0 ? dtHours : 1 / 3600;
    const sessionDemands = new Map<string, number>();
    let totalChargerDemandKw = 0;

    for (const charger of this.state.chargers) {
      if (!charger.enabled || charger.status !== 'CHARGING' || !charger.activeSessionId) {
        charger.currentPowerKw = 0;
        continue;
      }
      const session = this.state.sessions.find((s) => s.id === charger.activeSessionId);
      if (!session || session.status !== 'CHARGING') {
        charger.currentPowerKw = 0;
        continue;
      }
      const profile = REPRESENTATIVE_VEHICLES.find((v) => v.model === session.vehicleModel);
      const vehicleMaxAccept =
        charger.type === 'DC'
          ? profile?.maxDcAcceptanceKw ?? 60
          : profile?.maxAcAcceptanceKw ?? 7.4;

      const demandKw = calculateChargerDemandKw({
        chargerRatedKw: charger.ratedPowerKw,
        chargerPowerLimitKw: charger.powerLimitKw,
        vehicleMaxAcceptanceKw: vehicleMaxAccept,
        chargerType: charger.type,
        currentSocPercent: session.currentSoc,
        targetSocPercent: session.targetSoc,
        evBatteryCapacityKwh: session.batteryCapacityKwh,
        dtHours: effectiveDtForDemand,
      });

      sessionDemands.set(session.id, demandKw);
      totalChargerDemandKw += demandKw;
    }

    const maxBattChg = getMaxBatteryChargePowerKw(
      this.state.config.batteryCapacityKwh,
      this.state.battery.socPercent,
      this.state.config.maxBatterySoc,
      this.state.config.maxBatteryChargeKw,
      this.state.config.batteryChargeEfficiency,
      effectiveDtForDemand
    );
    const maxBattDis = getMaxBatteryDischargePowerKw(
      this.state.config.batteryCapacityKwh,
      this.state.battery.socPercent,
      this.state.config.minBatterySoc,
      this.state.config.maxBatteryDischargeKw,
      this.state.config.batteryDischargeEfficiency,
      effectiveDtForDemand
    );

    const dispatch = solvePowerBalance({
      solarAvailableKw: solarResult.availablePowerKw,
      solarRawKw: solarResult.rawPowerKw,
      irradianceWm2,
      totalChargerDemandKw,
      auxiliaryLoadKw: this.state.config.auxiliaryLoadKw,
      gridAvailable: this.state.powerBalance.gridAvailable,
      maxGridImportKw: this.state.config.maxGridImportKw,
      maxBatteryChargePossibleKw: maxBattChg,
      maxBatteryDischargePossibleKw: maxBattDis,
      batteryManualOverride: this.state.battery.manualOverrideMode,
      batteryManualPowerKw: this.state.battery.manualPowerKw,
      strategy: this.state.energyStrategy,
      highTariffActive: this.state.highTariffActive,
    });

    this.state.powerBalance = dispatch.powerBalance;

    // Integrate battery energy
    if (dtHours > 0) {
      const battStep = stepBatteryEnergy({
        capacityKwh: this.state.config.batteryCapacityKwh,
        currentSocPercent: this.state.battery.socPercent,
        minSocPercent: this.state.config.minBatterySoc,
        maxSocPercent: this.state.config.maxBatterySoc,
        chargePowerKw: dispatch.powerBalance.batteryChargeKw,
        dischargePowerKw: dispatch.powerBalance.batteryDischargeKw,
        chargeEfficiency: this.state.config.batteryChargeEfficiency,
        dischargeEfficiency: this.state.config.batteryDischargeEfficiency,
        dtHours,
      });

      this.state.battery.socPercent = battStep.newSocPercent;
      this.state.battery.totalChargedKwh += battStep.energyChargedKwh;
      this.state.battery.totalDischargedKwh += battStep.energyDischargedKwh;
      this.state.battery.cycleCount =
        (this.state.battery.totalChargedKwh + this.state.battery.totalDischargedKwh) /
        (2 * this.state.config.batteryCapacityKwh);
      this.state.metrics.degradationCostInr +=
        battStep.energyDischargedKwh * this.state.config.batteryDegradationInrPerKwh;
    }

    const updatedBattMetrics = calculateBatteryMetrics(
      this.state.config.batteryCapacityKwh,
      this.state.battery.socPercent,
      this.state.config.minBatterySoc,
      this.state.config.maxBatterySoc,
      this.state.config.batteryDischargeEfficiency
    );
    this.state.battery.storedEnergyKwh = updatedBattMetrics.storedEnergyKwh;
    this.state.battery.usableAboveReserveKwh = updatedBattMetrics.usableAboveReserveKwh;
    this.state.battery.deliverableEnergyKwh = updatedBattMetrics.deliverableEnergyKwh;

    const netBattKw = dispatch.powerBalance.batteryChargeKw - dispatch.powerBalance.batteryDischargeKw;
    this.state.battery.powerKw = netBattKw;
    this.state.battery.mode =
      dispatch.powerBalance.batteryChargeKw > 0.05
        ? 'CHARGING'
        : dispatch.powerBalance.batteryDischargeKw > 0.05
        ? 'DISCHARGING'
        : this.state.battery.socPercent <= this.state.config.minBatterySoc + 0.1
        ? 'RESERVE_HOLD'
        : 'IDLE';

    // Update each charger & EV session
    for (const charger of this.state.chargers) {
      if (!charger.activeSessionId || charger.status !== 'CHARGING') {
        charger.currentPowerKw = 0;
        continue;
      }
      const session = this.state.sessions.find((s) => s.id === charger.activeSessionId);
      if (!session) continue;

      const demand = sessionDemands.get(session.id) ?? 0;
      const actualKw = demand * dispatch.chargerScaleFactor;
      charger.currentPowerKw = Math.round(actualKw * 100) / 100;
      session.currentPowerKw = charger.currentPowerKw;

      if (dtHours > 0 && actualKw > 0) {
        const energyStep = calculateEnergyKwh(actualKw, dtHours);
        session.energyDeliveredKwh += energyStep;
        session.billableEnergyKwh += energyStep;
        session.currentSoc = Math.min(
          session.targetSoc,
          session.currentSoc + (energyStep / session.batteryCapacityKwh) * 100
        );
        session.costInr = calculateChargingCostInr(
          session.billableEnergyKwh,
          session.applicableTariffInr
        );
        session.provenance.solarKwh += energyStep * dispatch.provenanceRatio.solar;
        session.provenance.batteryKwh += energyStep * dispatch.provenanceRatio.battery;
        session.provenance.gridKwh += energyStep * dispatch.provenanceRatio.grid;

        this.state.metrics.evEnergyDeliveredKwh += energyStep;
        this.state.metrics.totalRevenueInr += energyStep * session.applicableTariffInr;

        if (session.currentSoc >= session.targetSoc - 0.01) {
          session.currentSoc = session.targetSoc;
          session.status = 'COMPLETED';
          session.currentPowerKw = 0;
          session.completionTimeIso = this.state.simulatedTimeIso;
          charger.activeSessionId = null;
          charger.currentPowerKw = 0;
          charger.status = 'AVAILABLE';
          this.state.metrics.sessionsCompleted += 1;
          this.promoteWaitingVehicle();
        }
      }
    }

    // Update cumulative station metrics
    if (dtHours > 0) {
      this.state.metrics.simulatedElapsedHours += dtHours;
      this.state.metrics.solarGeneratedKwh += calculateEnergyKwh(dispatch.powerBalance.solarAvailableKw, dtHours);
      this.state.metrics.solarToChargersKwh += calculateEnergyKwh(
        dispatch.powerBalance.chargersInputKw * dispatch.provenanceRatio.solar,
        dtHours
      );
      this.state.metrics.solarToBatteryKwh += calculateEnergyKwh(dispatch.powerBalance.batteryChargeKw, dtHours);
      this.state.metrics.solarToAuxKwh += calculateEnergyKwh(
        Math.min(dispatch.powerBalance.solarAvailableKw, dispatch.powerBalance.auxiliaryLoadServedKw),
        dtHours
      );
      this.state.metrics.solarExportedKwh += calculateEnergyKwh(dispatch.powerBalance.gridExportKw, dtHours);
      this.state.metrics.solarCurtailedKwh += calculateEnergyKwh(dispatch.powerBalance.curtailedSolarKw, dtHours);

      const gridImpKwh = calculateEnergyKwh(dispatch.powerBalance.gridImportKw, dtHours);
      this.state.metrics.gridImportedKwh += gridImpKwh;
      this.state.metrics.gridExportedKwh += calculateEnergyKwh(dispatch.powerBalance.gridExportKw, dtHours);
      const gridTariff = this.state.highTariffActive
        ? this.state.config.peakGridTariffInrPerKwh
        : this.state.config.gridTariffInrPerKwh;
      this.state.metrics.gridExpenditureInr += gridImpKwh * gridTariff;

      const renewableDisplacedKwh =
        this.state.metrics.solarToChargersKwh +
        this.state.metrics.solarToBatteryKwh +
        this.state.metrics.solarToAuxKwh;
      this.state.metrics.co2AvoidedKg =
        renewableDisplacedKwh * this.state.config.gridEmissionFactorKgPerKwh;
    }

    // Record calculation transparency
    this.state.recentCalculations = this.buildCalculationSteps(irradianceWm2, solarResult.availablePowerKw);

    // Append timeseries point (keep last 60)
    const timeLabel = simDate.toTimeString().slice(0, 5);
    this.state.timeseries.push({
      timeLabel,
      solarKw: dispatch.powerBalance.solarAvailableKw,
      loadKw: dispatch.powerBalance.chargersInputKw + dispatch.powerBalance.auxiliaryLoadServedKw,
      gridKw: dispatch.powerBalance.gridImportKw,
      batteryKw: netBattKw,
      batterySoc: Math.round(this.state.battery.socPercent * 10) / 10,
    });
    if (this.state.timeseries.length > 60) {
      this.state.timeseries.shift();
    }

    return this.state;
  }

  private buildCalculationSteps(irradianceWm2: number, solarKw: number): CalculationStep[] {
    const totalRated = calculateTotalChargerRatedOutputKw(this.state.chargers);
    return [
      {
        label: 'Solar PV Output',
        formula: 'P_solar = Capacity × (Irradiance / 1000) × PR',
        inputs: `${this.state.config.solarCapacityKwp} kWp × (${irradianceWm2} / 1000) × ${this.state.config.performanceRatio}`,
        result: `${solarKw.toFixed(2)} kW`,
        source: 'CALCULATED',
      },
      {
        label: 'BESS Deliverable Energy',
        formula: 'E_deliv = Capacity × ((SOC - SOC_min)/100) × η_dis',
        inputs: `${this.state.config.batteryCapacityKwh} kWh × ((${this.state.battery.socPercent.toFixed(1)}% - ${this.state.config.minBatterySoc}%)/100) × ${this.state.config.batteryDischargeEfficiency}`,
        result: `${this.state.battery.deliverableEnergyKwh.toFixed(2)} kWh`,
        source: 'CALCULATED',
      },
      {
        label: 'Combined Charger Capacity',
        formula: 'Σ P_rated = DC1 + DC2 + AC1 + AC2',
        inputs: '60 + 30 + 7.4 + 7.4 kW',
        result: `${totalRated.toFixed(1)} kW`,
        source: 'CALCULATED',
      },
      {
        label: 'Power Balance Verification',
        formula: 'Solar + GridIn + BattDis = Chargers + BattChg + Aux + GridOut + Curtail',
        inputs: `${this.state.powerBalance.solarAvailableKw.toFixed(2)} + ${this.state.powerBalance.gridImportKw.toFixed(2)} + ${this.state.powerBalance.batteryDischargeKw.toFixed(2)} kW`,
        result: this.state.powerBalance.isBalanced ? 'Balanced (Δ = 0.00 kW)' : `Residual ${this.state.powerBalance.balanceResidualKw} kW`,
        source: 'CALCULATED',
      },
    ];
  }
}
