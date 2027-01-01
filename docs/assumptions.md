# Sun Charge — Engineering & Financial Assumptions

All parameters are configurable in the Settings page and backed by `shared/constants/stationDefaults.ts`.

## Station Defaults (Bengaluru, Karnataka, India — `Asia/Kolkata`)
- **Site Area:** `1,000 m²` (40m × 25m) — validated for 4 active charging bays, 4 waiting bays, solar canopy, BESS container, transformer/inverter pad, control room, customer waiting lounge, and 2-lane entry/exit driveway.
- **Solar PV Array:** `100 kWp` (`200 × 500 W` monocrystalline panels), Performance Ratio `0.80`, Inverter `100 kW`.
- **Battery Energy Storage (BESS):** `200 kWh` LFP, initial SOC `80%`, min SOC `20%`, max SOC `95%`, max charge/discharge `50 kW`, charge efficiency `95%`, discharge efficiency `95%`.
- **Chargers:** DC1 `60 kW`, DC2 `30 kW`, AC1 `7.4 kW`, AC2 `7.4 kW` (Total `104.8 kW`).
- **Grid Connection:** Max import `125 kW`, auxiliary station load `2 kW`.
- **Tariffs (Illustrative INR):**
  - Default Grid Import Tariff: `₹8.50 / kWh` (Peak: `₹11.50 / kWh`)
  - Default EV Charging Tariff: `₹16.00 / kWh` (DC Fast), `₹12.00 / kWh` (AC)
  - Grid Export Feed-in Tariff: `₹3.50 / kWh`
- **Financial Assumptions (Illustrative INR):**
  - Solar PV + Canopy CAPEX: `₹55,00,000`
  - BESS (200 kWh LFP) CAPEX: `₹36,00,000`
  - Chargers + Civil + Transformer CAPEX: `₹28,00,000`
  - Annual OPEX: `₹3,60,000 / year`
  - Battery Degradation Allowance: `₹2.50 / kWh` cycled
- **Environmental Factor:**
  - Grid Emission Factor: `0.716 kg CO₂ / kWh` (configurable).
