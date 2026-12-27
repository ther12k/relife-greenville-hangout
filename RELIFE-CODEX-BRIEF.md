# Relife Greenville Lakesville Hangout — laptop Codex brief (2026-12-27)

Rizky: continue on laptop Codex (two Codex profiles), update CCS first
(done: codex-9router profile now provider=ccs -> ccs.halodev.dpdns.org/v1,
bare gpt-6.2-sol / gpt-6.3-astra, verified CCS-SOL-OK + CCS-ASTRA-OK;
plain codex verified CODEX-OK). Add YouTube reference (below).
Compare 3D-gen with Sculta or another engine (below).

## Context

- Target: realistic web (Three.js) hangout, Relife Greenville Lakesville
  backdrop: white/teal gate, cream 2-storey red-brick houses dark roofs,
  lake, Masjid Al Barakah, warung kopdar, golden hour. Not a race.
- Live https://dust-crown.rizeva.my.id/hangout.html sha256 68785507,
  Rizky score 15/100 visual far. NO publish/deploy/new URL without Rizky.
- Blender bpy kit v1 in blender-pipeline/ (gate/house/masjid/warung/
  motorbike/tree GLB, combined 5.57MB 86k tris, checksums OK).
  B-bot verdict: clean but stylized miniature — flat palette, GLB images=0
  (no PBR textures), chunky proportions, oversaturated teal, blob tree.
- In-scene preview: blender-pipeline/preview.html + shot.mjs
  (259 calls / 217k tris / 0 console errors, SwiftShader screenshot).
- Blender portable: ~/blender-nightshift-test-disposable/blender-4.5.18-linux-x64/blender
  Laptop RTX 2050 4GB. No sudo/system install/spend.

## YouTube / references

- How to Bake Lighting with Blender for Three.js (Wawa Sensei):
  https://www.youtube.com/watch?v=w2XvGYxQiOk
  (bake Cycles lighting to texture, UV packing, export GLB for Three)
- Cellscape procedural buildings/cities for Blender (3-min tutorial):
  https://www.youtube-nocookie.com/embed/V7iQdIy7Gps?rel=0
- forbidden-city-3d (MIT) GPT+Blender bpy procedural GLB pattern:
  https://github.com/keyelifeai/forbidden-city-3d
- Windland case study (Blender city, baked ground shadows, Draco GLB 1.2MB):
  https://tympanus.net/codrops/2022/04/25/case-study-windland-an-immersive-three-js-experience/
Do not claim you watched a video unless you actually fetched its
transcript/content; cite the technique you applied.

## Engine / 3D-gen comparison to evaluate (Codex A report section)

1. Blender bpy procedural (current): full control, PBR/bake/animation,
   heavy stack, agent scripting brittle, quality depends on script detail.
2. Sculta (pure-Rust headless modeling for AI agents, GPL-3.0, CLI/WASM/MCP,
   declarative pipe language, GLB export, studio PNG, no GPU):
   fast/parametric/watertight, but polyhedral CAD-style — no sculpting,
   no photoreal render/bake, PBR factors only. Try it for ONE asset
   (gate) if npx sculta-3d works without system install; screenshot +
   tris/bytes vs Blender gate. GPL note for any shipped code.
3. Image-to-3D gen: Hunyuan3D-2mini-Turbo quantized + TripoSR ONNX both
   already proven fit on this RTX 2050 (2026-12-25); TRELLIS.2 needs
   24GB — not laptop. Gen gives organic props/characters, but messy
   topology/UV, no exact signage/architecture control, heavy cleanup.
   Recommendation expected: Blender hero architecture + gen only for
   organic props/avatar base, Sculta for fast parametric props if proven.
   Godot/Unity/Unreal runtime: web export payload/realism tradeoff vs
   Three streaming — one paragraph, evidence-based.

## Lane A — plain codex (Sol): materials realism

Own: blender-pipeline/generate.py materials + gate/house/masjid/warung/
motorbike GLB/PNG regeneration. Do NOT touch tree*, preview.html, shot.mjs.
- PBR CC0 textures (Poly Haven/ambientCG: paving, brick, plaster, roof,
  grass, wood) applied in Blender so GLBs carry real maps; record source
  + license per texture in blender-pipeline/TEXTURES.md.
- Desaturate palette toward photo reference, slimmer gate/house proportions,
  window glass reflection, roof tile detail.
- Regenerate, qa.json/sha update, studio PNGs, CODEX-A-REPORT.md with
  before/after metrics + Sculta/engine comparison section above.

## Lane B — codex-ccs (Astra): tree + scene realism

Own: blender-pipeline/tree_v2.py (new), tree.glb/tree.png, preview.html,
shot.mjs, preview-gate.png. Do NOT touch generate.py or other GLBs.
- Non-blob tree: branching trunk + alpha-card foliage clusters (or detailed
  canopy), GLB with texture, tris budget stated.
- Preview scene: believable sky/sun (no blown disc), ground contact
  shadows, paving/grass scale + roughness variation, lake reflection,
  fog depth, eye-level hero camera gate+lake+warung.
- Screenshot proof + CODEX-B-REPORT.md with metrics (calls/tris/errors).

Both lanes: verify before claiming done (hashes, screenshot viewed,
console errors). Report exact blockers instead of stalling.
