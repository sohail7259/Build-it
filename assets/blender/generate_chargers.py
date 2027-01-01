import bpy

def create_chargers_and_bays():
    specs = [
        ("CHARGER_DC_01", "PARKING_BAY_01", -7.5),
        ("CHARGER_DC_02", "PARKING_BAY_02", -2.5),
        ("CHARGER_AC_01", "PARKING_BAY_03", 2.5),
        ("CHARGER_AC_02", "PARKING_BAY_04", 7.5),
    ]
    for cid, bid, x in specs:
        bpy.ops.mesh.primitive_cube_add(size=1, location=(x, 1.0, -1.5))
        ch = bpy.context.active_object
        ch.name = cid
        ch.scale = (0.75, 2.0, 0.55)

        bpy.ops.mesh.primitive_cube_add(size=1, location=(x, 0.015, 2))
        bay = bpy.context.active_object
        bay.name = bid
        bay.scale = (3.4, 0.03, 5.4)
