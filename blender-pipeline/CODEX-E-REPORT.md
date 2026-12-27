# Lane E · City bicycle

The Lakesville bicycle is a teal step-through city bike with swept handlebars, a brown saddle and grips, 32 crossed spokes per wheel, gum sidewalls, pedals and an enclosed chain guard. It has full fenders, a front lamp, reflectors and a rear cargo rack. The uncompressed GLB uses 11 glTF PBR materials with color, metallic and roughness factors and clear coat on the enamel. [GLB](bicycle.glb) · [Studio PNG](bicycle.png) · [Blender source](bicycle.py)

| Export metric | Result |
|---|---:|
| Triangles | 7,860 of 8,000 |
| Exported vertices | 9,951 |
| Nodes and meshes | 1 node, 1 static mesh |
| Size, glTF X × Y × Z | 1.8297 × 1.1300 × 0.6020 m |
| Wheelbase | 1.110 m |
| GLB file size | 376,580 bytes |
| External dependencies | 0 |

The root node has an identity transform and sits at ground level between the wheels. Both tires touch glTF Y = 0. The front lamp is on +X and the rear reflector is on −X, matching the motorbike’s forward convention.

## Verification

- Ran the pipeline’s `qa.inspect()` against the exported binary. GLB structure, mesh streams, UVs, normals, triangle areas, PBR materials, ground height and pivot passed. The generator enforces the triangle budget before and after export.
- Two Blender 4.5.18 LTS runs produced byte-identical GLBs. SHA-256 is `cd9d6c33e96546a53f5fa8368095d55859e5c57321276ebcc6ff5d6f473b6e1a`.
- Reimported the GLB into a fresh Blender scene and rendered the studio PNG with Cycles CPU at 1200 × 800, 24 samples and denoising. Visually checked the silhouette, tire contact, spokes, pedals, chain guard and rack in the drive-side view. [Studio PNG](bicycle.png)

## Rebuild

Run from `blender-pipeline/` with Blender 4.5 LTS.

```sh
blender --background --factory-startup --python-exit-code 1 --python bicycle.py -- \
  --out ./rebuild-bicycle
```
