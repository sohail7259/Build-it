# Blender 3D Asset Generation (`assets/blender/`)

Blender was not detected in the local Windows environment during automated setup, so the application runs in **Procedural 3D Mode** out of the box.

When Blender (3.6+ or 4.x) is installed:
```bash
blender --background --python assets/blender/generate_station.py
```
Or via npm:
```bash
npm run assets:generate
```
This exports `assets/models/station.blend` and `assets/models/station.glb` using the exact 19 canonical component IDs in `assets/models/manifest.json`.
