# Sun Charge — Implementation Plan

**Application:** Sun Charge  
**Tagline:** Powering Sustainable Mobility  
**Team:** SparkGenX  
**Logo:** Solar Spark  

## 1. Environment Assessment Summary
- **OS:** Windows (`d:\IdeateX\Building It`)
- **Node.js / npm:** `v26.15.1` / `11.21.3` (`npm.cmd` / `npx.cmd`)
- **Git:** `2.56.0.windows.2` (workspace not yet initialized as a git repo)
- **Python:** Not accessible in current environment
- **Blender:** Not found in `PATH` or `C:\Program Files\Blender Foundation` (will generate full `assets/blender/*.py` scripts + procedural/GLB hybrid 3D twin with procedural fallback)
- **PostgreSQL:** `psql` not found in `PATH` (will implement Drizzle ORM PostgreSQL schema + migrations alongside an automatic local JSON persistence fallback when `DATABASE_URL` is absent)

## 2. Phased Implementation Plan

### Phase 1 — Foundation and Branding
- Initialize modular monorepo structure (`client/`, `server/`, `shared/`, `assets/`, `docs/`, `scripts/`, `tests/`).
- Configure TypeScript, Vite, Tailwind CSS, Express backend, Vitest, and root npm scripts (`dev`, `build`, `start`, `test`, `typecheck`, `lint`, `db:migrate`).
- Create original **Solar Spark** SVG logo variations, favicon, loading screen, and official Sun Charge design system (`#FACC15`, `#10B981`, `#38BDF8`, `#0B1120`, `#F8FAFC`, `#94A3B8`; `Space Grotesk` + `Inter`).
- Define shared TypeScript types, component IDs, and station configuration constants.

### Phase 2 — Centralized Engineering Engine & Validation
- Implement pure TypeScript engineering modules in `shared/calculations/` and `server/simulation/`:
  - `solar.ts` (irradiance, performance ratio, inverter clipping, curtailment)
  - `battery.ts` (LFP SOC, energy storage, charge/discharge efficiencies, reserve/ceiling enforcement)
  - `charging.ts` (EV battery requirements, taper curves, acceptance limits, active/waiting bay allocation)
  - `energy-management.ts` (priority dispatch strategies: Solar-First, Cost-Optimal, Grid-Backup, Balanced)
  - `power-balance.ts` (strict conservation of power & energy provenance tracking without double-counting)
  - `economics.ts` (INR CAPEX, OPEX, tariffs, battery degradation, payback, grid-only vs solar vs solar+storage)
  - `emissions.ts` (CO₂ avoided, renewable contribution, SDG alignment)
  - `forecasting.ts` (solar & demand forecasting)
  - `engine.ts` (deterministic tick integrator supporting 1×, 10×, 60×, 300× speeds)
- Write and run comprehensive Vitest engineering validation tests covering all mandatory numerical checks.

### Phase 3 — Smart Dashboard & Backend API
- Build Express REST API + WebSocket (`ws`) server maintaining one authoritative `StationState`.
- Implement Drizzle ORM PostgreSQL schema + local JSON persistence fallback.
- Build React + Tailwind + Recharts + Lucide dashboard with all 15 pages:
  - Overview, 3D Digital Twin, Energy Management, Solar Monitoring, Battery Management, Charger Management, Vehicle Management, Weather & Forecasting, Analytics, Economic Analysis, Environmental Impact, Scenario Simulator, Customer Portal, System Validation, Settings.
- Implement full validated station controls (EV arrival, bay assignment, start/pause/resume/stop charging, charger enable/disable & power limits, battery charge/discharge, grid toggle, irradiance override, energy strategies, simulation speed).

### Phase 4 & 5 — Interactive 3D Digital Twin & Synchronization
- Build interactive Three.js / React Three Fiber / Drei 3D station with all 19 canonical component IDs (`STATION_BASE`, `SOLAR_ARRAY_01`, `SOLAR_CANOPY_01`, `BATTERY_BESS_01`, `INVERTER_01`, `GRID_TRANSFORMER_01`, `CHARGER_DC_01..02`, `CHARGER_AC_01..02`, `PARKING_BAY_01..04`, `CONTROL_ROOM`, `ENTRANCE_GATE`, `EXIT_GATE`, `WAITING_AREA`, `SUN_CHARGE_SIGN`).
- Implement camera presets (Orbit, Top, Isometric, Ground-level, Driver perspective, Fullscreen), component selection & bidirectional dashboard sync, day/night & weather-responsive lighting, EV arrival/departure & bay parking, charging cable animations, vehicle SOC indicators, and animated energy-flow pathways driven strictly by backend WebSocket state.
- Support Procedural, Blender GLB, and Hybrid model modes with a 2D fallback if WebGL is unavailable.

### Phase 6 — Blender Integration Scripts
- Author complete modular `bpy` Python scripts in `assets/blender/` (`generate_station.py`, `generate_solar_canopy.py`, `generate_solar_panels.py`, `generate_chargers.py`, `generate_battery_storage.py`, `generate_transformer.py`, `generate_inverter.py`, `generate_control_room.py`, `generate_ev_models.py`, `generate_environment.py`, `generate_signage.py`, `export_glb.py`, `README.md`) and asset manifest.

### Phase 7 — Real-Time External Data (Open-Meteo)
- Integrate Open-Meteo API for Bengaluru (`12.9716, 77.5946`, `Asia/Kolkata`) with caching, graceful fallback, and strict data-source badges (`LIVE EXTERNAL`, `CALCULATED`, `SIMULATED`, `FORECAST`, `HARDWARE`, `STALE`, `UNAVAILABLE`).

### Phase 8 & 9 — Scenarios, Customer Portal, Hackathon Presentation & Optimization
- Implement all 10 predefined scenarios + 4 operating modes (Live Environment, Scenario Simulation, Hardware Integration, Offline Demonstration).
- Build deterministic 3–5 minute Hackathon Presentation Mode with guided 19-step walkthrough and offline fallback.
- Optimize 3D rendering (instanced solar panels, shared materials, quality presets, reduced motion).

### Phase 10 — Final Testing, Verification & Documentation
- Run full `vitest` suite, `typecheck`, `build`, and live browser verification using the browser subagent.
- Update all `docs/` reports with actual verified results.
