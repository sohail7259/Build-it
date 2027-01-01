import { Router } from 'express';
import { z } from 'zod';
import { calculateFinancialAnalysis } from '../../shared/calculations/economics';
import { calculateEnvironmentalImpact } from '../../shared/calculations/emissions';
import { PREDEFINED_SCENARIOS, REPRESENTATIVE_VEHICLES } from '../../shared/constants/stationDefaults';
import type { PersistenceStore } from '../database/store';
import type { OpenMeteoService } from '../services/weather';
import type { StationSimulationEngine } from '../simulation/engine';

export function createApiRouter(
  engine: StationSimulationEngine,
  store: PersistenceStore,
  weatherService: OpenMeteoService,
  broadcast: () => void
): Router {
  const router = Router();

  router.get('/health', (_req, res) => {
    res.json({
      ok: true,
      app: 'Sun Charge',
      team: 'SparkGenX',
      storage: store.getStatus(),
      timestamp: new Date().toISOString(),
    });
  });

  router.get('/state', (_req, res) => {
    res.json(engine.getState());
  });

  router.get('/reference', (_req, res) => {
    res.json({
      scenarios: PREDEFINED_SCENARIOS,
      vehicles: REPRESENTATIVE_VEHICLES,
    });
  });

  router.get('/analytics', (_req, res) => {
    const state = engine.getState();
    const financial = calculateFinancialAnalysis(state.config);
    const environmental = calculateEnvironmentalImpact({
      solarToChargersKwh: state.metrics.solarToChargersKwh,
      solarToBatteryKwh: state.metrics.solarToBatteryKwh,
      solarToAuxKwh: state.metrics.solarToAuxKwh,
      gridImportedKwh: state.metrics.gridImportedKwh,
      gridEmissionFactorKgPerKwh: state.config.gridEmissionFactorKgPerKwh,
    });
    res.json({ financial, environmental });
  });

  router.post('/weather/refresh', async (_req, res) => {
    const cfg = engine.getState().config;
    const weather = await weatherService.fetchBengaluruWeather(
      cfg.latitude,
      cfg.longitude,
      cfg.timeZone,
      cfg.locationName
    );
    engine.setWeatherData(weather);
    broadcast();
    res.json(weather);
  });

  router.post('/simulation/control', (req, res) => {
    const schema = z.object({
      isRunning: z.boolean().optional(),
      simulationSpeed: z.union([z.literal(1), z.literal(10), z.literal(60), z.literal(300)]).optional(),
      operatingMode: z
        .enum(['LIVE_ENVIRONMENT', 'SCENARIO_SIMULATION', 'HARDWARE_INTEGRATION', 'OFFLINE_DEMO'])
        .optional(),
      energyStrategy: z.enum(['SOLAR_FIRST', 'COST_OPTIMAL', 'GRID_BACKUP', 'BALANCED']).optional(),
      gridAvailable: z.boolean().optional(),
      irradianceOverrideWm2: z.number().min(0).max(1200).nullable().optional(),
      scenarioId: z.string().optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }

    const d = parsed.data;
    if (d.scenarioId) engine.applyScenario(d.scenarioId);
    if (d.operatingMode) engine.setOperatingMode(d.operatingMode);
    if (d.energyStrategy) engine.setEnergyStrategy(d.energyStrategy);
    if (d.simulationSpeed) engine.setSimulationSpeed(d.simulationSpeed);
    if (typeof d.isRunning === 'boolean') engine.setRunning(d.isRunning);
    if (typeof d.gridAvailable === 'boolean') engine.setGridAvailable(d.gridAvailable);
    if (d.irradianceOverrideWm2 !== undefined) engine.setIrradianceOverride(d.irradianceOverrideWm2);

    engine.step(0);
    broadcast();
    res.json(engine.getState());
  });

  router.post('/battery/control', (req, res) => {
    const schema = z.object({
      manualOverrideMode: z.enum(['AUTO', 'FORCE_CHARGE', 'FORCE_DISCHARGE', 'HOLD']).optional(),
      manualPowerKw: z.number().min(0).max(100).optional(),
      socPercent: z.number().min(0).max(100).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }
    if (parsed.data.manualOverrideMode) {
      engine.setBatteryOverride(parsed.data.manualOverrideMode, parsed.data.manualPowerKw);
    }
    if (typeof parsed.data.socPercent === 'number') {
      engine.setBatterySoc(parsed.data.socPercent);
    }
    engine.step(0);
    broadcast();
    res.json(engine.getState().battery);
  });

  router.post('/chargers/:id/control', (req, res) => {
    const chargerId = req.params.id as
      | 'CHARGER_DC_01'
      | 'CHARGER_DC_02'
      | 'CHARGER_AC_01'
      | 'CHARGER_AC_02';
    const schema = z.object({
      enabled: z.boolean().optional(),
      powerLimitKw: z.number().min(1).max(100).optional(),
      fault: z.boolean().optional(),
      faultReason: z.string().nullable().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }
    const updated = engine.updateCharger(chargerId, parsed.data);
    if (!updated) {
      res.status(404).json({ error: 'Charger not found' });
      return;
    }
    engine.step(0);
    broadcast();
    res.json(updated);
  });

  router.post('/vehicles/spawn', (req, res) => {
    const schema = z.object({
      profileId: z.string().optional(),
      initialSoc: z.number().min(5).max(85).optional(),
      targetSoc: z.number().min(20).max(100).optional(),
      preferredChargerId: z
        .enum(['CHARGER_DC_01', 'CHARGER_DC_02', 'CHARGER_AC_01', 'CHARGER_AC_02'])
        .optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }
    const session = engine.spawnVehicle(parsed.data);
    engine.step(0);
    broadcast();
    res.status(201).json(session);
  });

  router.post('/sessions/:id/control', (req, res) => {
    const schema = z.object({
      action: z.enum(['START', 'PAUSE', 'RESUME', 'STOP', 'ASSIGN']),
      chargerId: z
        .enum(['CHARGER_DC_01', 'CHARGER_DC_02', 'CHARGER_AC_01', 'CHARGER_AC_02'])
        .optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }
    const updated = engine.controlSession(req.params.id, parsed.data.action, parsed.data.chargerId);
    if (!updated) {
      res.status(404).json({ error: 'Session or target charger unavailable' });
      return;
    }
    engine.step(0);
    broadcast();
    res.json(updated);
  });

  router.put('/config', (req, res) => {
    const current = engine.getState().config;
    const next = { ...current, ...req.body };
    engine.updateConfig(next);
    store.saveConfig(engine.getState().config);
    engine.step(0);
    broadcast();
    res.json(engine.getState().config);
  });

  return router;
}
