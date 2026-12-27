# Lane B: tree and lakeside preview

Local verification, 2026-12-27. [Gate and lake, 1600 x 900](preview-gate.png) | [Tree, 1440 x 960](tree.png) | [Original scene](comparison/web-v1.png)

The entrance and warung signs are both visible from the lakeside path. The water reflects the striped awning, mosque dome, buildings and trees. The new tree has gaps between sprays, a forked trunk and a leafy silhouette instead of solid canopy volumes. I inspected the final studio render and both desktop and portrait browser captures.

## Tree

[tree_v2.py](tree_v2.py) generates a single ground-pivot, Y-up [GLB mesh](tree.glb) with two primitives. The script enforces **6,500 triangles maximum**. The 12 leaders fork into 36 branches and 108 terminal shoots, with 720 two-triangle leaf cards. Swept wood and roots use 3,906 triangles; foliage uses 1,440.

| Standalone tree | Triangles | Vertex records | Materials | Embedded images | GLB bytes |
|---|---:|---:|---:|---:|---:|
| v1 | 4,934 | 13,238 | 6 | 0 | 459,148 |
| v2 | **5,346** | **6,170** | **2** | **2** | **552,848** |

Both PNGs are original, seeded procedural maps made inside Blender: 256 x 512 bark and 512 x 512 RGBA leaf sprays. I decoded the embedded images and checked the leaf alpha range (0 to 255), coverage at cutoff 0.32 (36.69%), `MASK`, double-sided rendering and `COLOR_0` tint. The alpha channel and color share one sampler. Blender warned about sampler selection on that shared image; the exported links and rendered cutouts checked out. The kit's `textured_materials` counter requires all three base, normal and metallic/roughness maps. The tree uses two base maps and scalar roughness, so that specific counter reads zero.

`qa.inspect` passed the indexed geometry, normals, UVs, pivot, image and triangle checks. Bounds: 7.9867 x 7.2398 x 7.7497 m (XYZ). Two Blender 4.5.18 runs produced identical GLB hashes. All seven GLB hashes match `qa.json`; the combined file records this tree's source digest. `sha256sum -c SHA256SUMS` passed. Lane B did not edit the shared generator, manifest, QA data or other GLBs.

## Scene

- [preview.html](preview.html) uses Three.js r180, a 1.71 m camera height above road level, a low warm directional sun outside the frame, a cloud and ridge sky shader, environment lighting, exponential haze and ACES tone mapping. Drag pans the view; double-click resets it. Portrait framing moves the viewpoint back under a tree.
- A 2048 x 2048 contact mask projected with a second UV set anchors the wheels, buildings, curbs, lamps and trees. A separate 2048 x 2048 directional shadow map captures leaf cutouts. This applies the [Windland ground-shadow approach](https://tympanus.net/codrops/2022/04/25/case-study-windland-an-immersive-three-js-experience/) using a generated footprint mask, not a Cycles light bake. Cycles CPU rendered only the tree studio PNG (12 samples).
- Paving repeats every 1.80 m, grass every 2.51 m and wood every 1.50 m. Base color, tangent normals and green-channel roughness come from the local [Poly Haven CC0 sets](TEXTURES.md). Fourteen trees share two instanced draws. Shoreline planting, stones, path lights and a short deck frame the water.
- The lake uses a mirrored camera at 64% linear resolution, projected UVs, animated ripple distortion and view-dependent reflectance. The reflection refreshes on camera moves and resizes. Between moves the retained depth buffer lets the water render alone. Reduced motion and `?still` freeze ripples.

## Browser verification

[shot.mjs](shot.mjs) ran Playwright with local Chrome 159 and ANGLE SwiftShader. It captured the canvas, checked luminance and exposure, tested a drag with waves frozen, and failed on page exceptions, console errors or failed requests. Both saved frames passed. A separate agent-browser Chrome 157 session checked animated water and resize on loopback.

| View | Main calls | Main triangles | Reflection calls | Reflection triangles | Errors |
|---|---:|---:|---:|---:|---:|
| v1 1280 x 720 ([baseline](CODEX-A-REPORT.md)) | 259 | 217,720 | none | none | 0 |
| Current 1280 x 720, animated | 171 | 234,765 | 169 | 234,675 | 0 |
| Current 1600 x 900, saved | 171 | 234,765 | 169 | 234,675 | 0 |
| Current 390 x 844, DPR 2 | 168 | 234,281 | 167 | 234,279 | 0 |

Counts are per `renderer.info.render` pass, not total GPU work. Main-view calls dropped 34% while triangles rose 7.8% versus v1 with different assets and framing. At desktop size a full camera change costs 340 calls and 469,440 triangles across the main and mirror passes, excluding shadow/environment setup. **Ripple-only updates: 1 call, 2 triangles** on both viewports. No hardware FPS claim: SwiftShader took about 16 s to submit the initial scene in the final run.

- The 160 x 90 luminance sample returned mean / standard deviation 110 / 55 desktop and 95 / 48 portrait. Both had 0.00% samples at or above 252/255. Both drag checks changed the rendered pixels.
- Two live frames per viewport differed only in the water region. Using grayscale absolute RGB difference > 2, 49,889 pixels changed at 1280 x 720 and 107,014 at 780 x 1688. No console errors or page exceptions were reported.
- Limits: the windows remain opaque, the ground contact mask is approximate, and some cards and planting look angular at close range. The scene is still a stylized interpretation, not a photographic site match. No publish, deployment, paid service or system installation.

## Reproduce

From `blender-pipeline/`, using the existing portable Blender, Node 24, Playwright and Chrome:

```sh
~/blender-nightshift-test-disposable/blender-4.5.18-linux-x64/blender --background --factory-startup --python-exit-code 1 --python tree_v2.py
node shot.mjs
sha256sum -c SHA256SUMS
```

For an isolated tree rebuild append `-- --out /tmp/relife-tree-check`. The capture script uses a temporary loopback server, saves the desktop PNG here and writes the portrait check to the OS temp directory as `relife-preview-mobile.png`. `node shot.mjs --serve` runs the interactive preview on loopback only; stop it with Ctrl+C.

## Lane B SHA-256

```text
fa4f653b0a0559448918aa1edb02114d56aa6e405c58d777c057a8b8efb97632  tree_v2.py
101afa30ad7a66f50a700ed635d80dca75a2efd41ad6b7c027c8203f392a0057  tree.glb
e8c3ba7a82c89f8381aea979fbe8af165e7e7792afaf49de59bb55223d19586f  tree.png
ed2d9b82834e0210f86614f5aa695281929323b32801708110bfb8f4602c3a27  preview.html
871f03d907dbac8585e752b48fffa76e0541151ad7c8c9fe2cd72665b6c9e9a3  shot.mjs
c395ae3f68df5e81fe656bef4c1f5a702b3e7ce5f560f55dccc2b426f7ecaebd  preview-gate.png
```
