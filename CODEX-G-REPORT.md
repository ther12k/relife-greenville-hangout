# Lane G v2 asset report

Six standalone assets were rebuilt for the v2 scene in [blender-pipeline/v2](blender-pipeline/v2/). The models use metre-scale geometry, ground-level origins, glTF Y-up and street-facing fronts along +Z. The dimensions are modeled from the visible proportions and the road-width context in [MAP-TERRAIN.md](MAP-TERRAIN.md). They are estimates.

| Asset | Studio PNG | Tris | Reference features modeled |
| --- | --- | ---: | --- |
| [Estate monument](blender-pipeline/v2/monument.glb) | [PNG](blender-pipeline/v2/monument.png) | 3,704 | Low angled white wall, raised green estate lettering and small white raked pavilion, from frames 02 and 18. |
| [Lakesville gate](blender-pipeline/v2/gate_lakesville.glb) | [PNG](blender-pipeline/v2/gate_lakesville.png) | 2,028 | White crossbeam and vertical fins, orange-brick pier, small teal plaque, and roughly 7.3 m clear between supports, from frames 08 and 15. |
| [Masjid Al-Barakah](blender-pipeline/v2/masjid.glb) | [PNG](blender-pipeline/v2/masjid.png) | 20,596 | Plain white hall and dome, curved brown masonry screen, concrete fins and stepped entry. The silhouette follows archival frames 01, 03 and 06. |
| [Older house](blender-pipeline/v2/house_old.glb) | [PNG](blender-pipeline/v2/house_old.png) | 2,096 | One storey, cream walls, terracotta tile roof, brick panel, carport, lawn and paired wheel tracks, from frames 04 and 09. |
| [Laguna house](blender-pipeline/v2/house_laguna.glb) | [PNG](blender-pipeline/v2/house_laguna.png) | 1,796 | Two storeys, white walls, projecting yellow bay and a metal-framed carport, using frames 16 and 20. |
| [Café Kopi Alam Al-Barakah](blender-pipeline/v2/cafe.glb) | [PNG](blender-pipeline/v2/cafe.png) | 7,640 | Broad framed glazing, warm pendant bulbs, a fitted counter, and three red forecourt parasols with seating, using frames 13 and 14. |

The [frame contact sheet](references/contact-sheet.jpg) and [reference notes](references/README.md) guided the modeling. The café plan and rear elevations are inferred from limited coverage. The fit-out, planting details and asset footprints are modeled approximations. Footage also shows more individual variations in the older housing rows than a single reusable house model represents.

## Materials and scene handoff

The GLBs embed maps from the existing Poly Haven CC0 library. The generator regrades the paving albedo to light gray and roof tiles to terracotta, retaining the original normal and roughness maps. The six models include their own immediate footings or pads. [Texture provenance](blender-pipeline/TEXTURES.md)

For placement, the map handoff calls for a northwest approach monument under mature canopy, a separate Lakesville gate on the east side, and the mosque and café together in the west precinct. The route, roadway paving and grade, field planting, pond and playground edge belong to the scene assembly. Lane G verification covers the standalone kit. The original `preview.html` passed a before-and-after SHA-256 comparison. [Map and terrain handoff](MAP-TERRAIN.md)

## Verification

The model audit checks the GLB binary stream, standalone node names, finite positions and UVs, unit normals, nondegenerate triangles, ground-level pivots, embedded images and full PBR texture sets. PNG verification checks the full decode, 1020 × 680 RGB canvas and image variance. I also reviewed the six renders against the contact sheet. File hashes and measurements are recorded in [qa.json](blender-pipeline/v2/qa.json).

Build with Blender 4.5 LTS and verify with Python and Pillow, from the workspace root.

```sh
blender -b --factory-startup --python-exit-code 1 --python blender-pipeline/v2/generate.py
python3 blender-pipeline/v2/qa.py
```
