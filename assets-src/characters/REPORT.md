# Copycat Inn character delivery

## Purpose

Use the six self-contained files in `public/models/` for the five guests. Swap the two Pip files at the floor pivot. The curl has tucked feet, a scarf and paws framing the face. Its height is 0.46 m to preserve the scale of the head and nose when Pip rolls up. The brief gives an upright height only. The eyes remain animatable in the curl.

## Runtime contract

Each file contains the following nodes and morphs plus the extra nodes listed in the inventory.

- `Root` is at the floor between the feet. The model faces +Z, with +Y up. Joint transforms are translations in metres. The viewer's right is the guest's left.
- `Root > Body` has the `inhale` target. Peak lateral expansion is 16% at weight 1, tapering toward the neck and feet. Curl expands mostly sideways and backward to keep the face clear.
- `Body > ArmL, ArmR, LegL, LegR, Tail, Head` holds the individual pivot nodes. Olive uses the arms as wings.
- `Head > EarL, EarR, Face` holds the ears or tufts and expression geometry. `Face` has `blinkL`, `blinkR`, `smile`, `surprise` and `sleepy`. Traverse all primitives under Face and set influences by name. A loader can split the four materials into child meshes. No skeleton or animation clips are required.
- Use weights from 0 to 1. For the sleeping pose set both blinks and sleepy to 1. Sleepy shapes the resting mouth and, except on Olive, lowers the brows. Closure is independent so the player can still wink or blink halfway. The smile lifts the cheeks and opens a dark mouth with a coral tongue.
- Each GLB has four Principled materials. Preserve `COLOR_0` (source attribute `Color`) for sRGB-derived tints, gradients and short-range ambient occlusion. The bake uses 28 deterministic hemisphere rays per vertex, with reduced shadow on moving folds and lining. The wool surface is smooth with high roughness. There are no simulated fibres, textures or compression extensions.

## Inventory

All rows include the common nodes and six morphs described above. Bounds are glTF world-space minima and maxima in metres, rounded to three decimals, at rest.

| GLB | Triangles | Bytes | Extra nodes and parents | Min (X, Y, Z) | Max (X, Y, Z) |
|---|---:|---:|---|---|---|
| pip.glb | 7,940 | 289,148 | None | −0.215, 0, −0.223 | 0.227, 0.550, 0.184 |
| curl.glb | 7,854 | 327,588 | None | −0.234, 0, −0.261 | 0.241, 0.460, 0.233 |
| bramble.glb | 7,306 | 257,332 | Head > CapTip | −0.390, 0, −0.366 | 0.548, 1.250, 0.337 |
| olive.glb | 7,060 | 242,408 | Head > Specs | −0.337, 0, −0.311 | 0.337, 0.750, 0.272 |
| tofu.glb | 7,228 | 260,320 | EarL > EarTipL and EarR > EarTipR | −0.173, 0, −0.152 | 0.173, 0.650, 0.162 |
| mochi.glb | 7,832 | 266,880 | Tail > Tail2 > Tail3 | −0.189, 0, −0.226 | 0.353, 0.600, 0.166 |

## Known limitations

| Asset | Visual and motion limits |
|---|---|
| Pip | Rear quills are individually tapered pieces. Their six-sided outlines can show at close range. The scarf end hangs away from the belly in profile. |
| Curl | The face opening reveals the eyes as well as the nose. The ears and tail are tucked inside the quill silhouette. Quills can obscure the far cheek from oblique views. The swap to standing is a separate game transition. |
| Bramble | The swelling belly covers more of the inner arms at full inhale. The pompom is a separate pivot near the ear. A large inward swing can pass through the ear. |
| Olive | The rims are opaque with open centres. They overlap part of the blush and sit close to the smile at full weight. Sleepy without blinks has a subtle effect on the beak area. |
| Tofu | The two rigid ear sections overlap. At a 24° tip bend a crease is visible at the joint. The pyjama sleeves cover more of the paws from the side. |
| Mochi | One continuous cream patch wraps under the eyes and around the jaw. Each side has a single rounded downward point. Maximum lateral projection beyond the head at the same height is 18.3 mm. The large tail extends on the guest's left. Allow clearance on that side. Its three rounded segments have visible joins, especially at the cream tip, and strong rotations can bring the tail into the head. |

## Rebuild and verify

Run from the repository root using the local Python with bpy 5.3.1. Use one process at a time. Replace the guest and view names to select a different file or pose.

```powershell
.tools/python/tools/python.exe -B assets-src/characters/make.py pip publish
.tools/python/tools/python.exe -B assets-src/characters/make.py pip verify front
.tools/python/tools/python.exe -B assets-src/characters/audit.py
```

- `lib/clay.py` builds profile meshes and bakes colour. `lib/face.py` builds the shared eyelids, eye domes, cheeks and mouth. `lib/cast.py` defines individual silhouettes, clothing and pivot placement.
- `publish` builds one guest, writes a staging GLB, re-imports it into a fresh scene, verifies joint parents, floor, facing, bounds, counts, attributes and keys, then replaces the matching shipping file. `verify` imports the existing shipping file. With neither flag, views render the source model. `draft` reduces resolution and samples for iteration.
- Final QA views are `front`, `three_quarter`, `side`, `smile`, `blink`, `inhale` and `sleepy` under `qa/assets/<guest>_<view>.png`. Cycles CPU uses four threads, 480 × 480 and 16 samples. Additional test poses include `wink`, `surprise`, `mix`, `maximum`, `beam` and `bend`. Extra drafts in that folder can represent earlier iterations.
- `audit.py` reads the packed indices, colours and sparse morph deltas directly. It checks independent blinks, finite target values, maximum lateral expansion and coverage of the closed eye and highlight vertices by the head, lids or lash line from +Z. It does not test every possible camera or animation.
- Visual review used Blender studio lighting. In-game lighting, motion driven by a live camera, and the exact game camera at 3 m were outside this asset-only review.

## Review results

All six shipping files passed re-import and the packed-file audit. For each file the front-view closure test found 0 of 214 eye and catchlight vertices exposed. Both blink channels move only their own side. All six reached 16% maximum lateral expansion.

Each model went through at least three rounds of changes and visual inspection. All 42 required 480 px final views were opened and reviewed after GLB re-import. Key changes included Pip's quill spacing and lid colour, curl's breathing clearance, Bramble's ear lining and hat sweep, Olive's frame spacing and wing feathers, Tofu's ear overlaps and collar clearance, and Mochi's fitted cheek patch and tail taper.
