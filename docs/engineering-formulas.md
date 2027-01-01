# Sun Charge — Engineering Formulas

All calculations use consistent SI / electrical units (kW, kWh, W/m², %, hours, INR, kg CO₂).

## 1. Solar Generation
$$P_{\text{solar,raw}} = P_{\text{installed}} \times \frac{G}{1000} \times PR$$
- $P_{\text{installed}}$: Installed DC/AC solar capacity (default `100` kWp = `200 × 500 W`)
- $G$: Global Horizontal / Plane-of-Array Irradiance (`W/m²`)
- $PR$: Performance ratio (default `0.80`)
- Inverter clipping: $P_{\text{solar,avail}} = \min(P_{\text{solar,raw}}, P_{\text{inverter,max}})$ (default `100` kW)

## 2. Energy Integration
$$E = P \times \Delta t_{\text{hours}}$$

## 3. Battery Energy Storage (LFP, 200 kWh)
- **Stored Energy:**
  $$E_{\text{stored}} = C_{\text{batt}} \times \frac{\text{SOC}}{100}$$
- **Deliverable Energy Above Reserve:**
  $$E_{\text{above\_reserve}} = C_{\text{batt}} \times \frac{\text{SOC} - \text{SOC}_{\min}}{100}$$
  $$E_{\text{deliverable}} = E_{\text{above\_reserve}} \times \eta_{\text{discharge}}$$
- **Charging:**
  $$E_{\text{new}} = E_{\text{prev}} + P_{\text{chg}} \times \eta_{\text{chg}} \times \Delta t_{\text{hours}}$$
  Clamped to $E_{\max} = C_{\text{batt}} \times \frac{\text{SOC}_{\max}}{100}$ and $P_{\text{chg}} \le P_{\text{chg,max}}$ (`50` kW).
- **Discharging:**
  $$E_{\text{new}} = E_{\text{prev}} - \frac{P_{\text{dis}}}{\eta_{\text{dis}}} \times \Delta t_{\text{hours}}$$
  Clamped to $E_{\min} = C_{\text{batt}} \times \frac{\text{SOC}_{\min}}{100}$ and $P_{\text{dis}} \le P_{\text{dis,max}}$ (`50` kW).

## 4. EV Battery Charging
- **Required Battery Energy:**
  $$E_{\text{req}} = C_{\text{EV}} \times \frac{\text{SOC}_{\text{target}} - \text{SOC}_{\text{initial}}}{100}$$
- **Charging Taper:** Above 80% EV SOC, DC fast-charging acceptance tapers smoothly (e.g. linear ramp down to 25% of rated acceptance at 100% SOC) to protect the vehicle pack.
- **Charger Rated Output:**
  - DC 1: `60 kW` + DC 2: `30 kW` + AC 1: `7.4 kW` + AC 2: `7.4 kW` = **`104.8 kW`** combined.

## 5. Station Power Balance
At every simulation step:
$$P_{\text{solar,avail}} + P_{\text{grid,import}} + P_{\text{batt,dis}} = P_{\text{chargers,in}} + P_{\text{batt,chg}} + P_{\text{aux,served}} + P_{\text{grid,export}} + P_{\text{curtailed}}$$

## 6. Billing & Economics (INR)
$$\text{Cost} = E_{\text{billable}} \times \text{Tariff}_{\text{applicable}}$$
- Includes CAPEX, annual OPEX, grid electricity expenditure, battery degradation allowance per kWh cycled, charging revenue, operating cash flow, simple payback period, break-even utilization, and Grid-Only vs Solar-Only vs Solar+Storage comparisons.

## 7. Environmental Impact
$$\text{CO}_2\text{ Avoided (kg)} = E_{\text{renewable\_to\_ev\_and\_aux}} \times EF_{\text{grid}}$$
Where $EF_{\text{grid}}$ is the configurable grid emission factor (default India CEA weighted average `0.716 kg CO₂/kWh`).
