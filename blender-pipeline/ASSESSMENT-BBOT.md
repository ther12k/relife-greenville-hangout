# B-bot assessment — Blender kit v1 (2026-12-27 17:46 WIB)

Verified: `sha256sum -c SHA256SUMS` all OK; live hangout.html still
sha256 68785507… (69,470 B, unchanged — nothing deployed).
GLBs: gate fe7e9373 / house 823d88e9 / masjid 32d4eea2 / warung 8aebaeac /
motorbike 50178594 / tree 7a9043b3 / combined 1421e19d (5,572,656 B,
86,086 tris).

Honest visual verdict from gate/combined/house/warung PNGs: clean geometry,
readable signage, but **stylized miniature/diorama, not realistic yet**.
Flat palette only (GLB images=0, no PBR texture maps), chunky proportions,
oversaturated teal, blob tree canopy, studio-grey previews with no ground
contact/sky/scale cues. Rizky target is realistic web; live score 15/100.

Next slice:
1. In-scene Three preview (preview.html + shot.mjs): eye-level gate camera,
   golden hour, fog, paving/grass/lake, placed houses/masjid/warung/bikes —
   judge in context before regenerating.
2. PBR CC0 textures (Poly Haven/ambientCG) for paving/brick/plaster/roof/
   grass, carried inside the GLBs.
3. Non-blob trees, desaturated palette, slimmer gate/house proportions.
4. Meshopt/Draco + KTX2 compression, per-zone streaming budget.
5. Polish three hero views only: gate, lake bend, warung kopdar.
   Screenshot → Rizky score → iterate. No publish/deploy without Rizky.
