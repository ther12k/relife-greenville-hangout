# Lakesville neighborhood loop

[Track map](track-map.png) · [Route data](track.json) · [Video references](references/README.md)

A 220.27 m one-way bicycle loop for the Lakesville hangout. Spawn on the lake approach, ride through the west opening of the gate, pass the residential frontage, then turn onto a planted return behind the west houses. The lake, warung and mosque are places to park and walk to. Keep free roam and skip laps, leaderboards, timing and compulsory stops.

The 2017 developer film shows casual cycling on shared paving. The 2020 Lakesville drive shows low curbs, parked scooters, planted bends and speed control at the park. Those details inform the paving, sightlines and crossing treatments. The loop and landmark spacing are original game design in the existing scene’s coordinates. [Daily Life at 00:50.9](https://www.youtube.com/watch?v=jzM6-oiUzdA&t=50s) · [Lakesville drive at 04:27.1](https://www.youtube.com/watch?v=M-IEWGJious&t=267s)

## Ride layout

| Location | Design |
| --- | --- |
| Spawn and lake approach | Spawn at `[-2.85, 0, 23]` heading along −Z. At 12 m the lake crossing leads to the east sidewalk and an overlook at `[7.05, 0.078, 11]`. Put a small rack in the west verge and keep a clear walking strip at the overlook. |
| Lakesville gate | The route passes the gate origin at 23 m through the west opening. Use an unpainted shared lane with a contrasting block-paving band ahead of the gate. Preserve the gate sightline. |
| Warung kopdar | At 29 m, the dismount connector crosses at Z = −6. Add a small rack on the west verge and continue along the paved apron to the warung. The final stop is the seating apron outside the kiosk. |
| Masjid Al Barakah | At 44 m, walk across at Z = −21, then along the east verge to a rack and forecourt approach. Keep parking outside the entry path and leave room for people gathering. |
| Green return | Use flush connections off the existing road near both ends. Curve behind the houses onto X = −33, then return to spawn. Frame the path with intermittent tree shade and open verges at both bends. |

Use a 2.2 m ride strip, nominal 7 m corner radii and a 12 km/h cruise target. Use 6 km/h through the gate and crossing zones, with a 15 km/h overall cap. The ideal travel time at cruise and slow-zone targets is about 75 seconds before stops. Use low-profile curb transitions and paving changes to make the crossings legible. The three short eastbound connections are walking links. Add curb cuts and footpaths before enabling them.

Give riders eye-level views at the gate and through the canopy. Preserve clear sight triangles at crossings, set benches and racks outside the ride strip, and set a planted barrier along the water side of the overlook. Small wet patches after rain can pick up light between the block joints. Keep the ride surface matte overall.

## Route integration

- `track.json` uses meters in the preview’s Three.js coordinate frame, with `+Y` up, map-up `−Z` and the gate at the origin. Ride points are ordered `[x,y,z]` and the final point repeats the spawn. Use linear interpolation along the sampled centerline and accumulated 3D segment length for the distance cursor. Wrap the distance at the loop length.
- The path points are spaced at most 0.51 m apart. Build a ribbon with 1.1 m lateral offsets, omit the duplicate endpoint when building periodic geometry, and give rendered paving a small height offset. The northern bend starts before the west tie-in, so sample the full ribbon when rebuilding curbs, sidewalk patches and terrain there and on the southern approach.
- The JSON’s three `dismountPathXZ` polylines describe planned paths at street level. Resolve heights from the finished surfaces. The lake sidewalk and warung apron are 0.078 m in the source scene. Provide flush grade transitions and collision clearance at the rack pads and toward the mosque.
- The authored lane is flat at Y = 0. The two returns cut across preview sidewalk and lawn regions, so the route needs local surface geometry and curb breaks before it is rideable in Three.js. If trees, props or buildings move, recheck both edges of the full route and the dismount approaches.

I checked the rendered map against the JSON, including route direction, three crossings and the spawn. I also checked the sampled ribbon against the gate opening, schematic house bounds, tree centers and the preview water edge. Runtime riding and the proposed paving, ramps and collision geometry are pending integration.
