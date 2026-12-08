"""
DIMORA AI Blender post-processing worker.

This script processes a GLB that already exists. It does NOT generate a 3D
model from an image. Run it with Blender's Python environment:

  blender -b --python blender_worker.py -- --input source.glb --output polished.glb

Only the input and output paths are accepted. No arbitrary Python is received
from the website or from remote users.
"""

import argparse
import sys
from pathlib import Path

import bpy


MAX_INPUT_BYTES = 500 * 1024 * 1024


def parse_args():
    argv = sys.argv
    argv = argv[argv.index("--") + 1:] if "--" in argv else []
    parser = argparse.ArgumentParser(description="DIMORA GLB post-processing")
    parser.add_argument("--input", required=True, help="Path to an existing .glb or .gltf file")
    parser.add_argument("--output", required=True, help="Destination .glb file")
    return parser.parse_args(argv)


def main():
    args = parse_args()
    source = Path(args.input).expanduser().resolve()
    destination = Path(args.output).expanduser().resolve()

    if source.suffix.lower() not in {".glb", ".gltf"}:
        raise ValueError("Input must be a .glb or .gltf file")
    if destination.suffix.lower() != ".glb":
        raise ValueError("Output must use the .glb extension")
    if not source.is_file():
        raise FileNotFoundError("Input model was not found")
    if source.stat().st_size > MAX_INPUT_BYTES:
        raise ValueError("Input model exceeds the 500 MB safety limit")
    if source == destination:
        raise ValueError("Output must be a different file; the source is never overwritten")

    destination.parent.mkdir(parents=True, exist_ok=True)

    # Start with an empty scene so unrelated open Blender projects are untouched.
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(source))

    mesh_objects = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]
    if not mesh_objects:
        raise RuntimeError("The imported file contains no mesh objects")

    # Non-destructive visual cleanup: smooth polygon shading and weighted normals.
    for obj in mesh_objects:
        for polygon in obj.data.polygons:
            polygon.use_smooth = True

        if not any(mod.type == "WEIGHTED_NORMAL" for mod in obj.modifiers):
            modifier = obj.modifiers.new(name="DIMORA Weighted Normals", type="WEIGHTED_NORMAL")
            modifier.keep_sharp = True
            modifier.weight = 50

    bpy.ops.object.select_all(action="DESELECT")
    for obj in mesh_objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = mesh_objects[0]

    bpy.ops.export_scene.gltf(
        filepath=str(destination),
        export_format="GLB",
        use_selection=False,
        export_apply=True,
    )

    if not destination.is_file() or destination.stat().st_size == 0:
        raise RuntimeError("Blender did not produce a valid output file")

    print(f"DIMORA_RESULT={destination}")


if __name__ == "__main__":
    main()
