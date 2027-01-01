# Sun Charge — Intelligent Solar EV Charging Station & 3D Digital Twin

**Powering Sustainable Mobility**  
*Developed by Team SparkGenX*

## Overview
Sun Charge is a full-stack intelligent solar EV charging station simulator, 3D digital twin, and smart energy management platform modeled for a 1,000 m² urban hub in Bengaluru, Karnataka, India (`Asia/Kolkata`).

- **Solar PV:** 100 kWp (200 × 500 W panels), 0.80 Performance Ratio, 100 kW Inverter
- **Battery Energy Storage (BESS):** 200 kWh LFP, 20%–95% SOC limits, 50 kW charge/discharge, 95% efficiency
- **Chargers (104.8 kW Combined):** DC1 (60 kW), DC2 (30 kW), AC1 (7.4 kW), AC2 (7.4 kW)
- **Grid Connection:** 125 kW max import, 2 kW auxiliary load, full islanding support

## Windows Quick Start
```powershell
npm.cmd install
npm.cmd run dev
```
- Frontend (Vite): `http://localhost:5173`
- Backend API & WebSocket: `http://localhost:3001`

## Verification Commands
```powershell
npm.cmd test
npm.cmd run typecheck
npm.cmd run build
npm.cmd run db:migrate
```
