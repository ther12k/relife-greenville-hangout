# Relife Greenville road and terrain check

27 December 2026 · Cikarageman, Setu, Bekasi

The estate approaches from **Jl. MT Haryono** and splits around the mosque precinct. A second loop skirts the central green east of the mosque. It is **516 m** on mapped road centerlines, compared with the **220.27 m** game loop. Use the larger loop as the reference for the scene rebuild. The Lakesville streets branch east, Flowerville runs south, and Café Kopi Alam Al-Barakah belongs at the mosque. Historic footage establishes the pond’s shape and park edge. Its exact location and current shoreline remain unresolved.

[Road network diagram](map-road-network.png) · [Terrain profile](terrain-profile.png) · [Reference waypoints](track-v2.json) · [Existing game loop](TRACK.md)

## Scene corrections, weakest first

| Current scene | Map and footage findings | Rebuild decision |
| --- | --- | --- |
| Straight lane and a return behind the houses at X = −33 | The mapped east loop bends northeast around a long green, returns along the east and south edges and rejoins near the mosque-side junction. The west precinct has a separate circuit. | Replace the behind-house return with the mapped topology. Keep the long bends, open interior and separate west fork. |
| Blue canal alongside the gate | The 2021 aerial shows a compact elongated green pond with a scalloped bank, trees and recreation on its edge. The 2020 Lakesville drive shows a planted basin beside houses. The 2016 aerial shows a water or channel feature beside the mosque grounds. Google satellite also shows a narrow, recessed strip between the east return and houses, with unclear water status. OSM has no estate pond polygon in the reviewed extract. | Move the waterside scene away from the entrance composition. Use the 2021 aerial for the shape, green water and park edge. Treat the planted basin and mosque-side channel as separate visual references until the footage locations can be matched. |
| One Lakesville gate at the scene origin | The main monument belongs to the northwest approach. Lakesville is on the east side of the central green. A structure at the east connector is a plausible cluster entry, with its identity unconfirmed. | Give each gate its own approach. Use the white angled estate monument at the main entry and the white beam and fins with a brick pier for Lakesville. |
| Mosque and striped warung compressed into the gate block | Gallery to mosque is about 273 m straight-line. The mosque is about 51 m west of the candidate loop’s start and about 207 m from the possible east connector. The SMPIT campus is about 60 m southwest of the mosque. | Put the mosque and Café Kopi Alam Al-Barakah in the west precinct, with its red parasols on the forecourt. Use the short westward spur as the basis for a dismount approach. Move the school southwest of the mosque. |
| Y = 0 across the loop | Both elevation models show several metres of relief. Their readings differ by more than 5 m at one return station. | Fit a continuous road grade with broader rises and dips, smooth junctions and flush curb transitions. Use the DEM for terrain context. |
| Uniform dark asphalt and dense decorative planting | The drives show light gray interlocking concrete pavers, low curbs, hedges and a contrasting speed-control band. Satellite shows dense crowns on parts of the west approach and around the mosque, intermittent shade around the central green, and more exposed residential rows. | Use light gray batako on the filmed internal streets. Put mature canopy on the approach, at the precinct and along selected bends. Give the central open ground and housing rows sunny stretches. |

[Local frame evidence](references/README.md) · [2016 aerial](https://www.youtube.com/watch?v=5FwQPqwnljk&t=83s) · [2020 Lakesville drive](https://www.youtube.com/watch?v=M-IEWGJious&t=267s) · [2021 lake aerial](https://www.youtube.com/watch?v=8S5JfWIyzE4&t=26s) · [Mosque café](https://www.youtube.com/watch?v=GKI5F8rmYew&t=25s)

## Roads, gates and landmarks

| Feature | Evidence |
| --- | --- |
| **Approach and west circuit** | OSM way 486937622 follows Jl. Raya Relife Greenville southeast from Jl. MT Haryono. The Gallery is on the approach, about 93 m straight-line from the junction. OSM ways 1324366406 and 715314430 define the clockwise one-way west circuit, corroborated by Google’s direction arrows. |
| **Central-green loop** | The candidate starts at the west junction, takes the northeast leg, rounds the north bend, follows the east and south edges, and closes via the short west connector. It follows seven connected OSM way segments and bypasses the mapped gate nodes. Riding permission and gate operations remain unconfirmed. |
| **Lakesville** | Google labels the cluster in the eastern residential grid. The grid shows connecting cross streets, returns and short spurs. A structure around −6.37676, 107.00782 spans the east connector and is a possible location for the gate seen in the drives. The diagram marks it as a satellite cue. |
| **Flowerville** | Google labels Jl. Flowerville 2 on the southern branch, where a spine serves short cross streets and block circuits. The drive footage confirms light paving. Cluster limits and the signed access point remain unconfirmed. |
| **Fruitville** | The developer and a Waze listing confirm the cluster name. The available OSM and Google views leave its streets and signed entry unlocated. |
| **Dead ends and barriers** | OSM shows degree-one spurs near the school, south of the east grid and farther down the southern branch. The extract shows gate nodes on northern and southern side links, with two northern links tagged as closed to access. Degree-one ends can also be mapping gaps. Cluster-wide one-gate operation and alternate pedestrian or service access remain unverified. |
| **School and sports** | OSM places SMPIT Insan Mandiri southwest of the mosque and maps two basketball pitches, one by the west circuit and one at the school. Google labels SDIT north of the approach. Public sources also mention futsal, archery and jogging. Their individual current footprints remain unconfirmed. |

[Google road map](https://www.google.com/maps/@?api=1&map_action=map&center=-6.3764%2C107.0064&zoom=17) · [Google satellite](https://www.google.com/maps/@?api=1&map_action=map&center=-6.3764%2C107.0064&zoom=17&basemap=satellite) · [OSM estate outline](https://www.openstreetmap.org/way/1096453573) · [OSM Marketing Gallery](https://www.openstreetmap.org/way/1096453584) · [Fruitville place listing](https://www.waze.com/live-map/directions/id/jawa-barat/relife-greenville-cileungsi%2C-cluster-fruitville?to=place.ChIJe1dLPS-XaS4R8tI6Zv6vPY4) · [Developer cluster names](https://www.youtube.com/watch?v=5FwQPqwnljk) · [Flowerville drive footage](https://www.youtube.com/watch?v=zTkGpDzqzWQ&t=53s) · [School site](https://sit-insanmandiri.sch.id/imgreenville/) · [Facility inventory](https://kfmap.asia/residential-township/relife-greenville-cileungsi-14309)

**Road widths and surfaces.** Clear zoom-19 satellite cross-sections gave about **8 m** on the estate approach, **6.5–7 m** on the east return, about **7 m** on a visible eastern residential street and about **10 m** on a short section of MT Haryono for context. These are approximate edge-to-edge readings at 0.30 m per image pixel. OSM has no width or surface tags on the candidate. The footage shows interlocking pavers at the entrance and in residential streets. Arterial material and unfilmed segments remain uncertain. Use these road widths as modeling inputs and keep the 2.2 m game ride strip within the shared roadway. [Entrance footage](https://www.youtube.com/watch?v=5FwQPqwnljk) · [Lakesville paver detail](https://www.youtube.com/watch?v=M-IEWGJious&t=156s)

## Terrain, drainage and shade

Copernicus **GLO-90** via Open-Meteo returned **53–69 m** at 72 grid points in the study window from 107.00300 to 107.00956° E and 6.37486 to 6.38060° S. The brief’s pin returned **53 m**, the Gallery area **67 m**, the mosque **54 m** and SMPIT **55 m**. The paired **GLO-30** Copernicus extraction returned **52.8–69.8 m** at the same grid locations. These products are surface models from the same source family. Grid values can include tree crowns, roofs, banks and roads. [Open-Meteo elevation API](https://open-meteo.com/en/docs/elevation-api) · [Copernicus DEM](https://doi.org/10.5270/ESA-c5d3d65) · [GLO-30 source tile](https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_S07_00_E107_00_DEM/Copernicus_DSM_COG_10_S07_00_E107_00_DEM.tif)

| Distance clockwise | GLO-90 elevation | GLO-30 elevation | GLO-90 mean grade from prior station |
| ---: | ---: | ---: | ---: |
| 0 m | 54 m | 54.1 m | — |
| 90 m | 60 m | 58.3 m | +6.7% |
| 180 m | 55 m | 54.4 m | −5.6% |
| 270 m | 55 m | 57.3 m | 0.0% |
| 360 m | 56 m | 58.2 m | +1.1% |
| 450 m | 54 m | 59.4 m | −2.2% |
| 516 m | 54 m | 54.1 m | 66 m interval below GLO-90 spacing |

The first rise and fall are visible in both models. Grade is elevation difference divided by horizontal distance over a 90 m window. The models disagree on parts of the return. Road grade, curb crossfall and drainage levels need local survey. [Terrain profile](terrain-profile.png)

**Drainage and flood history.** Google’s road map depicts a channel along the estate’s north side that bends west and south beyond the approach. The fitted landscape can use low planting and shallow falls toward basin edges. The imagery and DEM leave actual inlets, culverts, basin outlets and the hydraulic connection to Kali Sadang unresolved. The higher Gallery reading is local. An estate-wide raised-ground or “bebas banjir” claim has no basis in this check. Local reporting documents Kali Sadang overflow concerns in Cikarageman and names Relife among developments involved in mitigation talks. [2016 Kali Sadang reporting](https://posbekasi.com/2016/05/02/pengembang-perumahan-di-setu-tak-peduli-banjir-melanda-warga/) · [2022 village flood reporting](https://www.urbanjabar.com/news/pr-925151467/empat-titik-di-desa-cikarageman-rawan-banjir-pemdes-imbau-ketua-rt-rw-siaga) · [2025 drainage proposal](https://bekasi.pojoksatu.id/kabupaten-bekasi/1136545282/pju-dan-normalisasi-kali-jadi-usulan-warga-desa-cikarageman)

**Canopy.** Satellite shows the heaviest crowns on the northwest approach and around the mosque, with bands of trees along parts of the central green. The center is broadly open, and east and south housing rows have patchier cover. These are visual observations from one imagery set. The acquisition date and a reliable estate-wide canopy percentage were unavailable. [Google satellite](https://www.google.com/maps/@?api=1&map_action=map&center=-6.3764%2C107.0064&zoom=17&basemap=satellite) · [Shaded bend from the estate drive](https://www.youtube.com/watch?v=XVnBFXeoCC4&t=240s)

## Route handoff and verification

The reference JSON stores the closed OSM centerline in WGS84 and local X/Z metres, cumulative horizontal distance, and separate elevation samples. Its local origin is the west junction. X increases east and Z increases south. Key stations are **A** west junction at 0 m, **B** north bend at 174 m, **C** southwest fork at 426 m and **D** return tie-in at 502 m. The file uses a reference schema. To integrate this layout, rebuild the road and landmark placements, fit roadway Y, and regenerate the ride centerline and dismount paths against the finished surfaces. [Reference waypoints](track-v2.json)

I inspected Google’s road and satellite views at zooms 18–19 and aligned the OSM centerline over satellite for the candidate route. Google Street View coverage metadata showed a panorama within 2 m of the MT Haryono turn-in. The panorama imagery returned a permission error, and the reviewed coverage returned no points within 100 m of the mosque, west loop junction or named Lakesville area. Ground-level materials and gate designs come from timestamped video. Overpass used a bounding box from 6.385° S to 6.367° S and 106.997° E to 107.018° E, with base timestamp 2026-12-27 13:09 UTC. I checked the rendered diagrams for station order, closure, label legibility and agreement with the source data. [Street View panorama at the turn-in](https://www.google.com/maps/@?api=1&map_action=pano&pano=ssDZ5IZ3UpfrDu8cB6ARLg) · [OpenStreetMap contributors, ODbL](https://www.openstreetmap.org/copyright)
