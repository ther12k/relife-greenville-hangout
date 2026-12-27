# Relife Greenville Lakesville · procedural street kit

Open `combined.glb` for the layout or `combined.png` for its studio view. The five Lane A models each have a standalone GLB and PNG. The tree has its own Lane B workflow. GLBs carry their images in the binary buffer. Blender builds use the local maps documented in [TEXTURES.md](TEXTURES.md).

## Build

Use Blender 4.5 LTS with its bundled glTF exporter and Cycles. Run from this directory in a fresh background process. The generator resets the in-memory scene and defaults to the separate `rebuild/` output directory.

```sh
blender --background --factory-startup --python-exit-code 1 --python generate.py -- \
  --out ./rebuild --tree-glb ./tree.glb --render all --width 1020 --samples 16
```

`--tree-glb` includes the delivered tree in the combined layout and copies its source GLB into the rebuild directory. The generator can also build the v1 procedural reference tree when that option is omitted. `--render` accepts `all`, `combined`, or any standalone asset stem. The studio uses a fitted orthographic camera, warm sun, cool skylight, matte floor and denoised Cycles CPU rendering. Studio lights, camera and floor are added after export.

## Geometry and materials

`generate.py` contains the asset builders, palette, texture bindings and layout. Units are metres. Blender Z-up becomes glTF Y-up. Building fronts face +Z in glTF and the motorbike points +X. Standalone pivots are at ground level. The combined file contains six movable meshes. Tiling UVs use world dimensions with separate slope-aligned projection for roof courses. Reflective window panes are opaque. Brickwork uses real color, roughness and normal maps over a low-poly facade.

## Verify

```sh
sha256sum -c SHA256SUMS
python3 qa.py
python3 qa.py ./rebuild
```

The dependency-free QA reads the GLB streams and checks positions, normals, UVs, non-degenerate triangles, materials, embedded images, ground height, standalone pivots and scene counts. The combined tree records the standalone tree's SHA-256. Its triangles must match the source, and the Blender round trip may split vertices at attribute seams. `qa.json` records metrics and hashes for the exact GLBs. See [CODEX-A-REPORT.md](CODEX-A-REPORT.md) for the delivered results and comparison.
