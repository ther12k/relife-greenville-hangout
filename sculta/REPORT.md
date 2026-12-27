# Sculta-first blockout trial

Sculta 0.4.7 passed strict evaluation for five standalone assets. Across the three direct Blender v2 comparisons, the Sculta GLBs used **25–88% fewer scene triangles** and **82–99% fewer bytes**. These are factor-only blockouts. Blender v2 includes embedded textures and more model detail, so the differences measure the delivered assets at their respective levels of detail. [Machine-readable metrics](metrics.json)

| Asset | Files | Size W × H × D (m) | Scene triangles | GLB bytes | PNG bytes |
| --- | --- | ---: | ---: | ---: | ---: |
| Estate gapura monument | [Source](monument.sculta) · [GLB](monument.glb) · [PNG](monument.png) | 12.10 × 2.71 × 4.60 | 2,768 | 155,876 | 109,356 |
| Lakesville cluster gate | [Source](gate_lakesville.sculta) · [GLB](gate_lakesville.glb) · [PNG](gate_lakesville.png) | 12.45 × 4.44 × 2.75 | 1,244 | 73,084 | 71,299 |
| Flowerville cluster gate | [Source](gate_flowerville.sculta) · [GLB](gate_flowerville.glb) · [PNG](gate_flowerville.png) | 10.99 × 4.68 × 2.64 | 1,432 | 84,024 | 79,434 |
| Kampung house row and road | [Source](kampung_row.sculta) · [GLB](kampung_row.glb) · [PNG](kampung_row.png) | 21.00 × 4.33 × 14.00 | 312 | 30,364 | 88,249 |
| Laguna estate house massing | [Source](house_laguna.sculta) · [GLB](house_laguna.glb) · [PNG](house_laguna.png) | 7.02 × 5.69 × 9.23 | 216 | 18,872 | 104,717 |

## Entrance and bicycle route

- The estate entrance asset is the low white-and-green gapura and its raked pavilion, contained on one verge footing. A trial placement 10.5 m to the right of the centerline of the approximately 8 m approach leaves 0.45 m between the footing and the road edge. Treat that offset as a blockout placement. The internal batako carriageway runs through the approach. [Entrance correction](../CORRECTION-2-GAPURA-TRACKING.md) · [Mapped road widths](../MAP-TERRAIN.md)
- Lakesville uses the reference white beam and fins, brick pier and teal sign. Its footing-to-footing opening is 7.21 m. Flowerville has a 7.13 m opening and uses a provisional design with cream piers and an olive sign. The central 7 m of both openings has 3.96 m of vertical clearance in the GLBs. Flowerville’s real gate appearance and exact placement remain unconfirmed. Fruitville is a cluster entrance in the correction and sits outside this trial’s asset list. [Reference frames](../references/README.md) · [Flowerville map notes](../MAP-TERRAIN.md)
- The kampung row gives three varied single-storey houses a 21 m × 4 m roadside strip, open at both ends. The houses and road width are blockout assumptions. In scene assembly, connect the estate street to the surrounding kampung roads and let the bicycle continue onto them. Use the mapped 516 m internal loop as the starting ride circuit, with a minimap breadcrumb, cumulative distance and live speed continuing onto the village connection. The tracking overlay and route connection are scene work. [Tracking correction](../CORRECTION-2-GAPURA-TRACKING.md) · [Loop data](../track-v2.json)
- The estate house blockout follows the Laguna silhouette with two storeys, a yellow projecting bay and a metal carport. [Laguna reference notes](../references/README.md)

## Blender v2 comparison

| Sculta asset | Blender v2 comparison | Triangles, Sculta / Blender | GLB bytes, Sculta / Blender |
| --- | --- | ---: | ---: |
| Estate gapura | [Monument](../blender-pipeline/v2/monument.glb) | 2,768 / 3,704 | 155,876 / 862,292 |
| Lakesville | [Lakesville gate](../blender-pipeline/v2/gate_lakesville.glb) | 1,244 / 2,028 | 73,084 / 1,712,880 |
| Flowerville | [Lakesville gate](../blender-pipeline/v2/gate_lakesville.glb), gate benchmark | 1,432 / 2,028 | 84,024 / 1,712,880 |
| Kampung row | [Older estate house](../blender-pipeline/v2/house_old.glb), single-house benchmark | 312 / 2,096 | 30,364 / 3,247,756 |
| Laguna | [Laguna house](../blender-pipeline/v2/house_laguna.glb) | 216 / 1,796 | 18,872 / 2,167,140 |

Scene triangle counts include every placed mesh, including reused geometry. The manifest also records stored triangles, material counts, PNG dimensions, timings and hashes. The Blender v2 kit has no Flowerville gate or kampung row equivalents, so those two rows provide scale context only. Sculta evaluation took 37–84 ms per asset, and the warm-cache npm invocation with both exports took 0.80–0.97 s per asset on this machine. [Blender v2 QA](../blender-pipeline/v2/qa.json) · [Trial metrics](metrics.json)

## Verification and rebuild

Strict evaluation returned zero warnings and marked all 57 named parts watertight with consistent winding. The GLB audit decoded the binary chunks and indexed triangles, applied instance transforms, checked finiteness and triangle area, and matched each part’s bounds and triangle count against Sculta’s output. All five GLBs use metres, Y up, street-facing fronts along +Z and ground at Y = 0. Each 1020 × 1020 RGB PNG passed integrity and full-decode checks and was reviewed visually. A second build produced byte-identical GLBs and PNGs. A before-and-after SHA-256 check passed for both previews and every file in the Blender v2 asset directory.

From the workspace root, using the locally cached npm package.

```sh
set -e
for source in sculta/*.sculta; do
  stem=${source%.sculta}
  npx --offline --yes sculta-3d@0.4.7 eval --scene --strict --json \
    --out "$stem.glb" --render "$stem.png" --size 1020 --view iso "$source"
done
```
