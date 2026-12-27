# Relife Greenville entrance · Gapura v3

[Side-by-side reference and v3 comparison](monument-v3-comparison.png)

The estate entrance now has the white angled gapura on one planted verge and the pos satpam on the opposite verge. The 8 m batako approach stays open at both ends, without a front gate, arm or overhead beam. The ensemble GLB shows the placement independently of the project preview. [CORRECTION-2](../CORRECTION-2-GAPURA-TRACKING.md) · [Approach width and surface notes](../MAP-TERRAIN.md)

## Strict Sculta exports

| Asset | Files | Exported W × H × D | Scene triangles |
| --- | --- | ---: | ---: |
| Gapura v3 | [Source](monument.sculta) · [GLB](monument.glb) · [PNG](monument.png) | 16.93 × 4.22 × 3.32 m | 3,748 |
| Pos satpam | [Source](pos_satpam.sculta) · [GLB](pos_satpam.glb) · [PNG](pos_satpam.png) | 2.72 × 2.50 × 2.56 m | 1,320 |
| Entrance placement | [Site context source](entrance_context.sculta) · [GLB](entrance_v3.glb) · [PNG](entrance_v3.png) | 28.44 × 10.05 × 21.49 m | 14,116 |

The entrance scene adds low curbs, verge planting and a belt of mature tree crowns behind the gapura. The side-by-side image uses the strict entrance GLB and adds paver and foliage surface detail for the two comparison renders.

## Reference comparison

| Reference view | Frame description | V3 |
| --- | --- | --- |
| 02 · 2016 aerial tour · 00:01.0 | Across the batako, the long white sign wall rises toward the right and meets a narrow, slanted blue-gray glass strip. The green leaf rises above two lines of type. The broad white wing sits below a tall fin and descending edge, with dark tree canopy behind. | The 11.35 m wall spans roughly two-thirds of the monument. Green solid lettering reads `RELIFE GREENVILLE` and spaced `CILEUNGSI`. The leaf has an open outline and rising stem. Angled glazing, a tapered clerestory and the white wing continue the silhouette at the right. |
| 18 · Kaspia reel · 00:20.1 | The oblique view crops the left end of the wall and shows the depth of the white wing, its inset window, the tall white fin, low plants at the curb and trees towering behind. | The wing has depth behind its front face, a recessed window and a raised white fin. A short side path follows the planted verge edge. The canopy sits behind the monument and above the fin. |
| CORRECTION-2 · opposite-verge pos satpam | Both frames are framed toward the monument verge. Rizky’s correction places the guard post across the road. | The separate compact booth sits entirely on the facing verge, with its front window and `POS SATPAM` sign oriented toward the road. |

The contact sheet and opening of the 2016 tour informed the front proportions. The 2026 frame informed the recessed window and white fin finish. Absolute monument dimensions, depth, planting and the booth’s footprint, appearance and exact setback are modeling estimates. The booth placement follows CORRECTION-2. [Contact sheet and frame index](../references/README.md) · [2016 opening](https://www.youtube.com/watch?v=5FwQPqwnljk&t=1s) · [2026 Kaspia reel](https://www.instagram.com/reel/DdXwu24zz4f/)

## Placement and verification

The GLBs use metres and Y up. Standalone fronts face +Z. In the entrance GLB, X follows the road and Z runs across it. The road spans Z = −4.00 to +4.00 m. The gapura occupies Z = −9.22 to −5.90 m, and the pos occupies Z = +4.73 to +7.29 m, leaving about 1.90 m and 0.73 m between their closest points and the carriageway edges. The pos turns 180° to face the road.

Sculta 0.4.7 passed strict scene evaluation for all three exports. The GLB audit applied world transforms, checked finite indexed triangles and verified that every context and structure mesh clears the carriageway. All three PNGs decoded successfully. A second build reproduced the three GLBs and PNGs byte for byte. Existing preview files and the Blender v2 directory passed a before-and-after SHA-256 check.

Rebuild from the workspace root with the cached Sculta release. The optional argument is an absolute output directory.

```sh
bash sculta/build-entrance-v3.sh
```
