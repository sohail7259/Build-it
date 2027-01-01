import bpy

def create_bess_inverter_transformer():
    bpy.ops.mesh.primitive_cube_add(size=1, location=(-14, 1.3, -5))
    bess = bpy.context.active_object
    bess.name = "BATTERY_BESS_01"
    bess.scale = (3.2, 2.6, 5.2)

    bpy.ops.mesh.primitive_cube_add(size=1, location=(-14, 1.0, 0.5))
    inv = bpy.context.active_object
    inv.name = "INVERTER_01"
    inv.scale = (1.8, 2.0, 2.2)

    bpy.ops.mesh.primitive_cube_add(size=1, location=(-14, 1.1, 5.0))
    tx = bpy.context.active_object
    tx.name = "GRID_TRANSFORMER_01"
    tx.scale = (2.2, 2.2, 2.4)
