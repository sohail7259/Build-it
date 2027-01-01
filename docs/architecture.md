# Sun Charge — System Architecture

## High-Level Architecture
Sun Charge uses a **single-authoritative-state** client-server architecture:

1. **Shared Layer (`shared/`)**
   - Canonical TypeScript interfaces (`StationState`, `ChargerState`, `BatteryState`, `VehicleSession`, `PowerFlowState`, `WeatherData`, `ScenarioDefinition`, `FinancialMetrics`, `EnvironmentalMetrics`).
   - Canonical 3D/Backend component IDs (`STATION_BASE`, `SOLAR_ARRAY_01`, `CHARGER_DC_01`, etc.).
   - Pure engineering calculation functions usable by both backend simulation and automated tests.

2. **Backend Simulation & API (`server/`)**
   - **Simulation Engine (`server/simulation/engine.ts`)**: Advances station physics at configurable tick intervals and simulation speeds (`1×`, `10×`, `60×`, `300×`).
   - **REST API (`server/api/`)**: Validated command endpoints for EV arrival, charger assignment, start/pause/resume/stop charging, battery overrides, grid toggle, scenario switching, and configuration updates.
   - **WebSocket Server**: Broadcasts authoritative `StationState` snapshots and events to all connected dashboard and 3D digital twin clients.
   - **Weather Service (`server/services/weather.ts`)**: Fetches and caches Open-Meteo data for Bengaluru (`Asia/Kolkata`) with graceful offline fallback.
   - **Persistence (`server/database/`)**: Drizzle ORM schema for PostgreSQL (`DATABASE_URL`) with automatic local JSON persistence fallback when PostgreSQL is not configured.

3. **Frontend Application (`client/`)**
   - **State & Sync**: WebSocket client + TanStack Query for configuration/weather/analytics queries.
   - **Smart Dashboard**: 15 views built with React, Tailwind CSS, Lucide Icons, and Recharts.
   - **3D Digital Twin (`client/src/components/three/`)**: React Three Fiber + Drei scene driven exclusively by backend `StationState`. Supports Procedural, Blender GLB, and Hybrid modes, plus a 2D SVG fallback when WebGL is unavailable.
