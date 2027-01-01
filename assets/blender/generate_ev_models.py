import bpy

def create_ev_fleet():
    for name, x, length in [("ev_compact", -7.5, 3.4), ("ev_sedan", -2.5, 3.9), ("ev_suv", 2.5, 3.8)]:
        bpy.ops.mesh.primitive_cube_add(size=1, location=(x, 0.55, 2))
        ev = bpy.context.active_object
        ev.name = name
        ev.scale = (1.75, 0.72, length)
