# Sun Charge — Testing Report

## 1. Automated Engineering Validation (`npm.cmd test` / Vitest)
- **Result:** **PASSED** (`10 passed / 10 total`, `tests/engineering.test.ts`)
- **Verified Cases:**
  1. `100 kWp` solar at `800 W/m²` produces `64.0 kW` with `0.80` performance ratio.
  2. `200 kWh` LFP battery at `80%` SOC stores `160 kWh`, `120 kWh` above `20%` reserve, and `114 kWh` deliverable at `95%` discharge efficiency.
  3. `60 kWh` EV charging from `30%` to `80%` requires `30 kWh` stored in its battery.
  4. Combined charger rated output equals `104.8 kW` (`60 + 30 + 7.4 + 7.4`).
  5. Battery min/max SOC (`20%`–`95%`) and power limits (`50 kW`) enforced.
  6. Charger power limits and DC taper curve above `80%` SOC enforced.
  7. Grid import drops to `0 kW` during grid failure and islanding power allocation remains exact.
  8. Power balance conservation holds (`balanceResidualKw = 0`) across grid-connected and solar-surplus regimes.
  9. Energy integration consistency verified across `1×` and `60×` simulation speeds.
  10. Charging cost matches billable energy and renewable energy is not double-counted.

## 2. TypeScript & Production Build
- `npm.cmd run typecheck` (`tsc --noEmit`): **PASSED** (0 errors).
- `npm.cmd run build` (`vite build` + `esbuild server/index.ts`): **PASSED** (`dist/client/` and `dist/server/index.js` built cleanly).
- `npm.cmd run db:migrate`: **PASSED** (seeded local JSON persistence store `server/data/local-db.json`).

## 3. Browser Verification
- **Result:** **VERIFIED** at `http://localhost:5173/`
- Verified Overview page, Solar Spark branding, WebSocket live updates, Recharts power profile, Three.js 3D Digital Twin rendering + Top View camera preset, Scenario Simulator (`6. Grid Failure (Islanded)`), System Validation, and Economic Analysis with 0 failed network requests.
- Fixed React 19 + Drei `<Html>` unmount race condition by keeping `<StationScene3D>` mounted in a CSS-hidden container when switching tabs.
