import os
import bpy

def export_all_assets(out_dir: str):
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(out_dir, "station.glb"),
        export_format="GLB",
        use_selection=False,
    )
