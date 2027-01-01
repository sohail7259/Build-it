"""
Sun Charge — Master Blender Station Generator (bpy)
Generates the complete 40m x 25m (1,000 m²) Bengaluru Solar EV Charging Station
with canonical component IDs synchronized with Three.js & backend state.
Run: blender --background --python assets/blender/generate_station.py
"""
import os
import bpy

from generate_solar_canopy import create_solar_canopy_and_panels
from generate_chargers import create_chargers_and_bays
from generate_battery_storage import create_bess_inverter_transformer
from generate_ev_models import create_ev_fleet
from export_glb import export_all_assets

def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def create_base_and_buildings():
    # STATION_BASE (40m x 25m)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, -0.05, 2))
    base = bpy.context.active_object
    base.name = "STATION_BASE"
    base.scale = (40, 0.1, 25)

    # CONTROL_ROOM
    bpy.ops.mesh.primitive_cube_add(size=1, location=(14, 1.6, -4))
    ctrl = bpy.context.active_object
    ctrl.name = "CONTROL_ROOM"
    ctrl.scale = (4.5, 3.2, 5.5)

    # WAITING_AREA
    bpy.ops.mesh.primitive_cube_add(size=1, location=(14, 1.2, 3))
    wait = bpy.context.active_object
    wait.name = "WAITING_AREA"
    wait.scale = (4.2, 2.4, 5.0)

    # ENTRANCE_GATE & EXIT_GATE
    bpy.ops.mesh.primitive_cube_add(size=1, location=(-16, 1.2, 10.5))
    ent = bpy.context.active_object
    ent.name = "ENTRANCE_GATE"
    ent.scale = (0.4, 2.4, 4.5)

    bpy.ops.mesh.primitive_cube_add(size=1, location=(16, 1.2, 10.5))
    ex = bpy.context.active_object
    ex.name = "EXIT_GATE"
    ex.scale = (0.4, 2.4, 4.5)

    # SUN_CHARGE_SIGN
    bpy.ops.mesh.primitive_cube_add(size=1, location=(14, 2.2, 8.5))
    sign = bpy.context.active_object
    sign.name = "SUN_CHARGE_SIGN"
    sign.scale = (0.3, 4.4, 2.6)

def main():
    clear_scene()
    create_base_and_buildings()
    create_solar_canopy_and_panels()
    create_chargers_and_bays()
    create_bess_inverter_transformer()
    create_ev_fleet()

    out_dir = os.path.abspath("assets/models")
    os.makedirs(out_dir, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out_dir, "station.blend"))
    export_all_assets(out_dir)
    print("[Sun Charge] Blender station.blend and GLB assets exported successfully.")

if __name__ == "__main__":
    main()
