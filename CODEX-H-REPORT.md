# Lane H: Relife Greenville riding preview v2

Verified locally on 2026-12-27. [Preview v2](blender-pipeline/preview-v2.html) starts on the motorbike at the west junction, facing northeast. The guided clockwise circuit measures **516.014 m on the map** and **516.374 m along the fitted road surface**. The northwest approach, mosque precinct, Lakesville and Flowerville are connected streets for free riding, outside the guided circuit.

[Spawn](blender-pipeline/proof-v2/spawn.png) | [Monument](blender-pipeline/proof-v2/monument.png) | [Mosque and cafe](blender-pipeline/proof-v2/mosque.png) | [Lake and playground](blender-pipeline/proof-v2/lake.png) | [Lakesville](blender-pipeline/proof-v2/lakesville.png) | [Estate map](blender-pipeline/proof-v2/map.png) | [Metrics and hashes](blender-pipeline/proof-v2/metrics.json)

## Ride locally

From the workspace root, run `node blender-pipeline/shot.mjs --v2 --serve` and open the printed loopback URL. The server reads local modules, models, textures and [track-v2.json](track-v2.json). No build or external map service is needed. Stop the foreground server with Ctrl+C.

| Input | Result |
| --- | --- |
| W / Up | Accelerate to 12 km/h. Hold Shift as well for 15 km/h. Slow zones cap speed at 6 km/h. |
| S / Down | Brake. Hold in free ride to reverse. |
| A / D or Left / Right | Steer off the guide onto the connected roads. |
| G | Toggle guidance. Rejoining stops at the nearest point on the central loop. |
| V | Switch motorbike and bicycle in place. |
| R | Return to the west junction and reset the camera. |
| Drag / double-click | Orbit the camera / recenter it. |
| Minimap | Open the estate map and choose one of ten starts. The ride pauses while the map is open. |

Touch supports simultaneous steering and throttle. Append `?site=monument`, `?site=gallery`, `?site=mosque`, `?site=court`, `?site=school`, `?site=lake`, `?site=lakesville`, `?site=houses` or `?site=flowerville` to open a specific location. The lake start uses an elevated view of the bank; double-click to return to the follow view.

## Layout

- [Roads and terrain](blender-pipeline/layout-v2.js) retain all 42 waypoint entries, including the closing point. The west junction is `(0, 0)` in local X/Z metres, east is +X and south is +Z. The route passes the north bend at about 174 m, the southwest fork at 426 m and the return tie-in at 502 m. The 20 connected road polylines total 3,126.56 m. The side roads use the same 27 December [OpenStreetMap](https://www.openstreetmap.org/copyright) extract as the [map research](MAP-TERRAIN.md).
- [Paving](blender-pipeline/surfaces-v2.js) follows the terrain with light grey interlocking batako, low curbs, junction openings and contrasting traffic bands. The approach is 8 m wide and the central loop is 7 m wide. A 2.2 m guide strip fits inside the shared road.
- The continuous terrain fit gives relative heights of `0.00, 4.50, 0.50, 1.52, 2.98, 1.78, 0.00 m` at horizontal stations `0, 90, 180, 270, 360, 450, 516 m`. The peak on the loop is 4.50 m above spawn; the steepest sampled segment is 8.40%. These are design values, not surveyed grades. The two surface models disagree on the return.
- [Landmark placement](blender-pipeline/estate-v2.js) separates the shaded northwest monument and Gallery from the east gate. The mosque and red-parasol Cafe Kopi Alam Al-Barakah share the west forecourt. From the mosque anchor, the Gallery is 273.35 m away, spawn 50.77 m, SMPIT 59.65 m southwest and the east gate 208.70 m away. There is a basketball court by the west circuit and another at the school.
- The scene loads [all six Lane G GLBs](CODEX-G-REPORT.md), plus the existing tree, motorbike and bicycle. It places 45 older houses, 38 Laguna houses and 259 trees. The park has a scalloped green pond, playground, footpath and bike racks. The [footage corrections](CORRECTIONS-VS-YOUTUBE.md) informed the materials and silhouettes.

The pond beside the east return is an interpretation of the aerial footage, not a confirmed water polygon. The east connector's gate identity, real access rules and current shoreline remain unverified. The Gallery, school, courts and housing rows are representative geometry, not surveyed building footprints. Free ride constrains vehicles to roads and simple obstacle bounds; it does not enforce real one-way rules. There is no walking, dismounting, rider avatar or independent wheel/pedal animation.

## Verification

The [runtime](blender-pipeline/preview-v2.js) reuses [ride.js](blender-pipeline/ride.js) and [controls.js](blender-pipeline/controls.js) with support for ground height and location labels. The original `blender-pipeline/preview.html` and `track-v2.json` were unchanged. The existing `SHA256SUMS` checks passed, as did the six GLB hash comparisons against [Lane G's manifest](blender-pipeline/v2/qa.json).

```sh
node --test blender-pipeline/ride.test.mjs blender-pipeline/layout-v2.test.mjs
node blender-pipeline/shot.mjs --v2
```

The second command needs Playwright and Chromium or Chrome. This machine used `NODE_PATH=/home/rizky/.npm/_npx/41fe9c7fffa5f917/node_modules` for the cached Playwright package. The [browser checks](blender-pipeline/verify-v2.mjs) advance a controlled simulation clock via `?verify` and exercise the keyboard, touch pads and map. Normal preview mode uses the live clock.

- **9/9 Node tests passed**, including all four original ride tests. From rest at 60 steps/s, cruise wrapped in 163.88 simulated seconds and maximum input in 134.97 s. Both observed the 6 km/h pond and fork limits.
- **3,159 paving probes passed** across 1,053 segments, sampling the center and both 1.1 m offsets. No missing surfaces or obstructions; maximum height error was 0.845 mm.
- **Desktop:** switched vehicles on the rise without displacement, continued by bicycle through the north bend and wrapped from 516.115 to 0.741 m. A separate free ride crossed the Lakesville gate at 6 km/h and rejoined the guide at rest at 270.974 m. Map selection, reset and camera drag passed.
- **Mobile:** touch throttle covered 2.716 m in 1.6 simulated seconds. Adding steering left the guide, then braking reduced speed from 12 to 4.8 km/h in 0.5 s. Touch reset, vehicle switching and location selection passed.

Chrome 159.0.8154.112, ANGLE SwiftShader, 1280 x 720 desktop and 390 x 844 emulated portrait at DPR 2 with renderer DPR capped at 1.5. No page exceptions, console errors, HTTP errors or failed requests. Canvas samples exclude the HUD. I inspected all 15 PNGs and checked the 14 ride frames against their recorded SHA-256 hashes; the map is a separate UI capture. These tests do not measure hardware FPS or physical-phone performance.

| View | Main calls / triangles | Reflection calls / triangles | Canvas luma mean / SD |
| --- | ---: | ---: | ---: |
| [Spawn](blender-pipeline/proof-v2/spawn.png) | 96 / 559,192 | 0 / 0 | 129 / 56 |
| [Monument](blender-pipeline/proof-v2/monument.png) | 60 / 343,254 | 0 / 0 | 128 / 53 |
| [Mosque](blender-pipeline/proof-v2/mosque.png) | 124 / 421,072 | 0 / 0 | 151 / 49 |
| [Lake](blender-pipeline/proof-v2/lake.png) | 100 / 540,640 | 100 / 541,210 | 133 / 36 |
| [Lakesville](blender-pipeline/proof-v2/lakesville.png) | 87 / 551,476 | 82 / 551,054 | 151 / 56 |
| [Mobile spawn](blender-pipeline/proof-v2/mobile-spawn.png) | 62 / 424,580 | 0 / 0 | 145 / 52 |
| [Mobile Lakesville](blender-pipeline/proof-v2/mobile-lakesville.png) | 79 / 515,914 | 0 / 0 | 175 / 39 |

Additional views: [Rise](blender-pipeline/proof-v2/rise.png) | [North bend](blender-pipeline/proof-v2/north-bend.png) | [Gallery](blender-pipeline/proof-v2/gallery.png) | [School](blender-pipeline/proof-v2/school.png) | [Basketball](blender-pipeline/proof-v2/court.png) | [Houses](blender-pipeline/proof-v2/houses.png) | [Flowerville](blender-pipeline/proof-v2/flowerville.png).

Local only. No deployment, paid service or privileged installation.
