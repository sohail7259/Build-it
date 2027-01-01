import bpy

def create_solar_canopy_and_panels():
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 4.55, 0))
    canopy = bpy.context.active_object
    canopy.name = "SOLAR_CANOPY_01"
    canopy.scale = (20.5, 0.14, 9.6)

    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 4.75, 0))
    panels = bpy.context.active_object
    panels.name = "SOLAR_ARRAY_01"
    panels.scale = (19.5, 0.06, 9.0)
