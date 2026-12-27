# Lane A · Materials and engine comparison

The gate, house, Masjid Al Barakah, warung and motorbike have embedded Poly Haven CC0 base-color, normal and roughness maps. The house saves 5,016 triangles by putting the mortar joints in the brick maps and replacing its standing seams with slope-aligned tile courses and modeled hip caps. The gate piers narrow from 1.18 m to 0.94 m and the overall gate height drops from 5.96 m to 5.585 m, with 4.425 m below the fascia at the lanes. The house is 1.15 m lower and has a tighter roof overhang and thinner porch supports. [Texture sources and licenses](TEXTURES.md)

The palette uses muted teal paint, cream plaster, red-brown brick and a dark tile roof. I used a Lakesville listing's exterior reference collage for the pale mosque dome and the developer's video thumbnails for neighborhood color context. The specific white-and-teal gate and two-storey dark-roof house follow the brief. They are stylized architectural interpretations, with simplified roof and facade forms. Tinted windows reflect the environment through a low-roughness, clear-coated opaque material. The browser's original backlight leaves the kiosk panes dark. [Lakesville listing](https://properti123.com/properti-jual/27558-relife-greenville-cluster-lakesville-blok-n-15-rt-06-rw-13-kel-cikarageman-kec-setu-kab-bekasi-17320) · [Developer video thumbnail](https://i.ytimg.com/vi/5FwQPqwnljk/hqdefault.jpg)

## Asset metrics

GLB file sizes are exact bytes. Image counts represent unique embedded image payloads within each file.

| Asset | Triangles v1 → current | Bytes v1 → current | Images v1 → current | Current SHA-256 prefix |
|---|---:|---:|---:|---|
| [Gate](gate.png) | 7,024 → 6,632 | 541,372 → 1,337,988 | 0 → 9 | `c549ad6243b7` |
| [House](house.png) | 15,828 → 10,812 | 1,236,176 → 2,764,496 | 0 → 15 | `06bc8b4c7079` |
| [Masjid](masjid.png) | 32,268 → 32,568 | 1,934,956 → 2,493,168 | 0 → 6 | `0bb3f0dc8211` |
| [Warung](warung.png) | 16,456 → 16,456 | 1,061,340 → 1,747,120 | 0 → 9 | `341ca012c5b2` |
| [Motorbike](motorbike.png) | 9,576 → 9,576 | 351,880 → 427,644 | 0 → 3 | `d168ec72cd82` |
| [Combined](combined.png) | 86,086 → 81,390 | 5,572,656 → 7,593,512 | 0 → 23 | `7d4b1979cc14` |

The combined GLB includes Lane B's tree (`101afa30ad7a…`). Its 5,346 triangles and two textures carried through Blender's round trip, which added 10 exported vertex records at attribute seams. The separate tree and preview files were handled by Lane B. The combined binary is about 7.59 MB, up 36.3% from v1. Embedded images account for 2.54 MB. [Full GLB metrics and digests](qa.json) · [Checksum manifest](SHA256SUMS)

## Screenshot and file verification

- Rendered and inspected the six Lane A studio PNGs in Blender 4.5.18 using denoised Cycles CPU at 1020 × 680 and 16 samples. The house studio view shows the roof courses, continuous mortar and reflected balcony rails. The warung view shows wood grain and the scooter close-up shows saddle grain. [Gate](gate.png) · [House](house.png) · [Masjid](masjid.png) · [Warung](warung.png) · [Motorbike](motorbike.png) · [Combined](combined.png)
- Ran the same original Three.js scene and camera at 1280 × 720 in local Chromium with SwiftShader. Both snapshots use the v1 tree and a fixed random seed for the scene's procedural ground. Swapping the five Lane A GLBs reduced draw calls from **259 to 250** and rendered triangles from **217,720 to 187,532**. Both captures had **0 console errors or JS exceptions**. The backlit comparison makes the slimmer frame and rooflines legible. Inspect the studio close-ups for the material maps. [v1 browser capture](comparison/web-v1.png) · [Lane A browser capture](comparison/web-lane-a.png)
- Validated the delivered GLBs with `python3 qa.py` and the files with `sha256sum -c SHA256SUMS`. The GLBs embed all texture data. The generator also reproduced the same five standalone GLB hashes in independent runs. This work ran locally.

## Authoring and generation engines

**Blender bpy.** Use it for the hero architecture. This pass exercised metre-scale geometry, custom UVs, real PBR maps, clear coat, lettering and Cycles studio rendering. Blender supports Cycles light bakes and glTF animation for later work. It carries a heavier runtime, and version-sensitive scripting matters. For example, the standard Mix node with RGBA multiplication preserved base-color tints in this export, and QA caught external references when the exporter was configured to retain original texture paths. Asset quality still depends on reference fidelity, geometry and shader choices. [Blender baking manual](https://docs.blender.org/manual/en/5.0/render/cycles/baking.html) · [Forbidden City procedural bpy and Three.js example, MIT](https://github.com/keyelifeai/forbidden-city-3d)

**Sculta 0.4.7.** The pure-Rust polyhedral engine worked locally through the npm WASM CLI and supports native CLI and MCP workflows. The declarative gate produced two lanes, a kiosk, bevels and extruded lettering. Strict evaluation passed all 22 named parts as watertight, with no warnings. The gate is a multi-part assembly. One warm-cache run took 0.63 s wall time for npm invocation, strict evaluation, GLB export and 1020 px studio PNG. The engine itself reported 63 ms for evaluation. The software renderer and GLB use material factors, with no photographic maps, sculpting or light baking exercised. The test omits Blender's foliage, emblem and light fixtures, so the file-size delta also reflects detail and export choices. Sculta fits layout and small parametric props where dimensions and watertight parts matter. The npm package declares GPL-3.0-or-later. Any future distribution of its CLI, WASM or modified engine code should account for the GPL's license, notices and corresponding-source requirements. The experiment artifacts contain the authored pipe script and outputs. [Sculta CLI documentation](https://github.com/wrong-nebula/sculta/blob/v0.4.7/docs/reference/cli.md) · [npm package](https://www.npmjs.com/package/sculta-3d/v/0.4.7) · [GPL license](https://github.com/wrong-nebula/sculta/blob/v0.4.7/LICENSE)

| Gate build | Scene triangles | GLB bytes | Embedded images | Evidence |
|---|---:|---:|---:|---|
| Blender v1 | 7,024 | 541,372 | 0 | [In scene](comparison/web-v1.png) |
| Blender Lane A | 6,632 | 1,337,988 | 9 | [Cycles studio](gate.png) |
| Sculta WASM | 3,636 | 207,584 | 0 | [CPU studio](comparison/sculta-gate.png) · [GLB](comparison/sculta-gate.glb) · [Pipe](comparison/sculta-gate.sculta) |

Sculta's scene count includes instances. Its shared mesh payload stores 3,580 triangles. The source is reproducible from the pipeline directory.

```sh
npx --yes sculta-3d@0.4.7 eval --scene --strict --json \
  --out comparison/sculta-gate.glb --render comparison/sculta-gate.png \
  --size 1020 comparison/sculta-gate.sculta
```

**Image-to-3D.** The brief records successful laptop runs of quantized Hunyuan3D-2mini-Turbo and TripoSR ONNX on 2026-12-25. This pass verified the RTX 2050's 4,096 MiB and used the prior model runs as evidence. Microsoft's TRELLIS.2 upstream requirement is at least 24 GB. Use the laptop-fit generators for organic props or an avatar base, with cleanup for topology, UVs and material seams and retopology or rigging as needed. Use Blender for exact letters, dimensions and rooflines. [Hunyuan model zoo](https://github.com/Tencent-Hunyuan/Hunyuan3D-2/blob/main/docs/source/modelzoo.md) · [TripoSR upstream](https://github.com/VAST-AI-Research/TripoSR) · [TRELLIS.2 requirements](https://github.com/microsoft/TRELLIS.2#installation)

**Web runtime.** Keep Three.js for this browser hangout. The existing loader can request each GLB separately and supports Draco geometry and KTX2 textures if the decoders are configured. Godot 4 web bundles a WebAssembly runtime and uses the WebGL 2 Compatibility renderer, narrowing the renderer options available in a browser. Unity Web downloads a Wasm runtime plus build data and can defer assets with Addressables. Unreal Pixel Streaming exposes native renderer features to the browser over WebRTC and shifts GPU rendering, video encoding and signaling to the host, adding bandwidth and input-latency considerations. These are documented differences in delivery, with local comparative measurements limited to the Three.js asset swap. [Three.js GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html) · [Godot web export](https://docs.godotengine.org/en/4.4/tutorials/export/exporting_for_web.html) · [Unity Web and Addressables](https://learn.unity.com/tutorial/getting-started-with-unity-web?version=6.0) · [Unreal Pixel Streaming](https://dev.epicgames.com/documentation/unreal-engine/overview-of-pixel-streaming-in-unreal-engine)

## Reference techniques

- Wawa Sensei's Blender-to-Three.js baking tutorial and the Blender manual describe transferring Cycles lighting through a UV texture. The applied pipeline here is UV-mapped image export inside GLB and browser verification. Static lighting remains a separate bake step because the material UVs tile. [YouTube](https://www.youtube.com/watch?v=w2XvGYxQiOk) · [Tutorial page](https://wawasensei.dev/pt/tuto/how-to-bake-lighting)
- Cellscape documents rule-based procedural buildings and Wave Function Collapse for street variety. The kit uses parameterized bpy assets at authored dimensions. [Three-minute tutorial](https://www.youtube-nocookie.com/embed/V7iQdIy7Gps?rel=0) · [Cellscape documentation](https://blenderprocedural.github.io/cellscape/index.html)
- Windland paired a 2048 × 2048 baked ground-shadow texture with a 1.2 MB Draco-compressed model. That case study informs later one-shot ground baking and geometry compression. Lane A's numbers are for the delivered uncompressed geometry and embedded JPEG/PNG maps. [Windland case study](https://tympanus.net/codrops/2022/04/25/case-study-windland-an-immersive-three-js-experience/)
