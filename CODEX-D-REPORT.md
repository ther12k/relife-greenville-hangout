# Lane D: Lakesville riding

Verified locally on 2026-12-27. The [preview](blender-pipeline/preview.html) starts on the motorbike at `[-2.85, 0, 23]`, facing -Z. Holding forward completes the **220.2729 m** loop through the west gate and back along the planted return. Steering leaves the guide for free riding on the paved surfaces. There are no forced stops, lap counters or timers.

[Spawn](blender-pipeline/ride-proof/spawn.png) | [Gate](blender-pipeline/ride-proof/gate.png) | [Warung storefront](blender-pipeline/ride-proof/warung-approach.png) | [Lake](blender-pipeline/ride-proof/lake.png) | [Recorded metrics and PNG hashes](blender-pipeline/ride-proof/metrics.json)

## Run locally

From the workspace root, run `node blender-pipeline/shot.mjs --serve` and open the printed loopback URL. The server reads the root [track.json](track.json) and local Three.js, GLBs and textures. Append `?scenic` for the earlier lakeside camera. Stop the server with Ctrl+C.

| Input | Action |
|---|---|
| W or Up | Accelerate to 12 km/h. Hold Shift with forward for up to 15 km/h. |
| S or Down | Brake. In free ride, keep holding to back up at up to 4 km/h. |
| A/D or Left/Right | Steer and leave the guide. |
| G or route button | Toggle guidance. Rejoining places the vehicle at rest on the nearest route point. |
| V or vehicle button | Switch motorbike and bicycle in place. Without `bicycle.glb`, the button is hidden and V does nothing. |
| R or reset button | Return to spawn and reset the view. |
| Drag / double-click | Look around / recenter the follow camera. |

Touch controls support simultaneous steering and throttle, braking, route selection, reset and vehicle switching. The camera is 1.71 m above road level and shortens its follow distance near obstructions.

## Route checks

- [Ride logic](blender-pipeline/ride.js) uses 442 segments, accumulated 3D length, linear interpolation, and a wrapping distance cursor. The duplicate endpoint closes the last segment. Normal cruise from rest wrapped in **76.43 simulated seconds** at 60 steps/s. Maximum input wrapped in **65.72 s**. The crossing and gate peaks were each **6 km/h** at the lake, gate, warung and mosque, including the overlapping gate and warung limits.
- The browser crossed the gate at `[-2.85, 0, -0.018]` at 6 km/h, switched to Lane E's bicycle after the mosque check, then wrapped to 0.247 m at 12 km/h. Free riding reached the other side of the road, stopped at the parked scooter and successfully rejoined. Bounds probes also identified the kiosk, water, house, warung and mosque.
- The matte return ribbon has 602 triangles, 1.1 m offsets and 8 mm visual lift. Both edges of each intersecting panel determine the west sidewalk openings: Z `-50.87..-46.09` and `32.09..36.87` m. All **884 edge samples** cleared the obstacle bounds. All 24 edge samples over the sidewalk were at street grade. Ray tests confirmed six ramp transitions to 0.078 m and clearance at all three crossings. Rack pads stay off the ride strip.
- [Controls](blender-pipeline/controls.js) were checked with keyboard input and emulated two-finger touch. Touch moved 2.72 m, then steered off the guide. Braking reduced speed from 12 to 4.8 km/h in 0.5 s. Reset and the touch vehicle switch passed. A separate run simulated the server's missing-bicycle response (HTTP 204): V kept the motorbike active and W moved it 1.07 m in 1 s.

## Browser evidence

Playwright, Chrome 159.0.8154.112, ANGLE SwiftShader. Desktop 1280 x 720; portrait 390 x 844 at DPR 2. **Zero page exceptions, console errors, HTTP errors or failed requests** across desktop, portrait and motor-only runs. I inspected all ten PNGs and verified their SHA-256 hashes against the recorded metrics.

| View | Main calls / triangles | Mirror calls / triangles | Canvas luma mean / SD |
|---|---:|---:|---:|
| [Spawn](blender-pipeline/ride-proof/spawn.png) | 194 / 296,417 | 192 / 296,307 | 83 / 58 |
| [Lake crossing](blender-pipeline/ride-proof/lake.png) | 124 / 230,987 | 122 / 254,849 | 110 / 69 |
| [Gate approach](blender-pipeline/ride-proof/gate.png) | 182 / 292,247 | 176 / 290,281 | 99 / 57 |
| [Warung crossing](blender-pipeline/ride-proof/warung.png) | 132 / 256,861 | 126 / 255,127 | 78 / 62 |
| [North bend](blender-pipeline/ride-proof/north-bend.png) | 33 / 144,812 | 0 / 0 | 93 / 69 |
| [Green return](blender-pipeline/ride-proof/return.png) | 152 / 240,947 | 149 / 240,845 | 100 / 54 |
| [South bend](blender-pipeline/ride-proof/south-bend.png) | 73 / 189,849 | 73 / 193,363 | 112 / 69 |
| [Free ride facing warung](blender-pipeline/ride-proof/warung-approach.png) | 141 / 262,341 | 138 / 262,239 | 102 / 64 |
| [Mobile spawn](blender-pipeline/ride-proof/mobile-spawn.png) | 131 / 248,615 | 0 / 0 | 86 / 60 |
| [Mobile turn](blender-pipeline/ride-proof/mobile-turn.png) | 146 / 272,837 | 146 / 273,087 | 94 / 70 |

Counts are per render pass; the mirror is skipped when the lake bounds are outside the view. The 160 x 90 canvas samples exclude the HUD. No sample reached 252/255 luminance. Between consecutive captures 84.34% to 99.44% of desktop samples and 85.80% on mobile changed by more than 3 in at least one RGB channel.

## Reproduce

```sh
node --test blender-pipeline/ride.test.mjs
node blender-pipeline/shot.mjs --ride
```

All four Node tests passed. The [browser checks](blender-pipeline/verify-ride.mjs) use `?still&verify` to freeze ripples and advance the simulation clock under keyboard and touch input, without setting vehicle poses. A separate live Chrome session checked forward movement, coasting and switching. These are functional checks, not hardware FPS or physical-phone measurements. The existing `SHA256SUMS` checks passed from `blender-pipeline/`; Lane B's saved `preview-gate.png` and the GLBs were not modified.

The vehicles are static meshes moving as units, without an avatar, articulated wheels or pedals. Collision uses simple bounds. Crossings have curb cuts and rack pads, but walking and dismount gameplay are not enabled. No deployment, publishing, paid service or system installation.
