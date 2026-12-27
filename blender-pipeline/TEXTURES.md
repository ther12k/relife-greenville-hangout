# Texture sources and licenses

All seven sets use Poly Haven's CC0 1.0 assets. Each row identifies the source of the three files with that prefix in `textures/`. The design references in the report are separate from these material files. [Poly Haven license](https://polyhaven.com/license)

| Local prefix | Use in GLBs | Repeat in metres | License and asset |
|---|---|---:|---|
| `paving` | Gate island and pier footings, house landing, masjid and warung bases | 1.80 | CC0 1.0 · [Herringbone Pavement 04](https://polyhaven.com/a/herringbone_pavement_04) |
| `brick` | House running-bond facade | 1.70 | CC0 1.0 · [Brick Wall 07](https://polyhaven.com/a/brick_wall_07) |
| `plaster` | Gate, house and masjid wall finish and trim, warung painted trim | 1.00 | CC0 1.0 · [White Plaster Rough 01](https://polyhaven.com/a/white_plaster_rough_01) |
| `roof` | House hip-roof tile courses | 1.50 | CC0 1.0 · [Grey Roof Tiles 02](https://polyhaven.com/a/grey_roof_tiles_02) |
| `grass` | Ground cover in the gate planter beds | 2.51 | CC0 1.0 · [Grass Ground](https://polyhaven.com/a/grass_ground) |
| `wood` | House door and slats, warung panels, counter and stools | 1.50 | CC0 1.0 · [Wood Planks](https://polyhaven.com/a/wood_planks) |
| `vinyl` | Motorbike saddle grain, using leather as a visual proxy | 0.40 | CC0 1.0 · [Brown Leather](https://polyhaven.com/a/brown_leather) |

Source maps were fetched at 1K using the asset API and checked against its published MD5 values. The local `-base.jpg` maps use sRGB and muted color grading. Brick and roof albedo are 768 px. Other albedo maps are 512 px except the 256 px saddle set. The `-normal.jpg` maps use tangent-space OpenGL normals from the PNG source, sampled as linear data at the same resolutions as the albedo maps. The `-mr.png` maps store quantized linear roughness in green with blue and red fixed at zero for dielectric materials. Blender embeds the maps and shares identical images within each GLB. The UVs repeat in scene metres. [Poly Haven API](https://api.polyhaven.com/)
