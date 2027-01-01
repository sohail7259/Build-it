# Sun Charge — Known Limitations

1. **Blender Assets:** Blender (`blender.exe`) is not installed in the current Windows environment (`PATH` / `C:\Program Files\Blender Foundation`). Complete modular Blender Python (`bpy`) scripts are provided in `assets/blender/` for manual or automated generation when Blender is installed. The application uses full procedural Three.js geometry as its primary working mode and supports GLB/Hybrid modes seamlessly once `.glb` files are generated.
2. **PostgreSQL:** `psql` is not available in the current environment. Drizzle ORM PostgreSQL schema and migrations are implemented, and the server automatically uses a local JSON persistence fallback (`server/data/local-db.json`) when `DATABASE_URL` is not configured or unreachable.
3. **Hardware Telemetry:** Physical ESP32/MQTT/OCPP hardware is not connected; station telemetry is labelled `SIMULATED` and external weather is labelled `LIVE EXTERNAL` (or `STALE`/`UNAVAILABLE` offline).
