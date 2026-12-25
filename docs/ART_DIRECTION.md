# ART_DIRECTION.md - Copycat Inn

## PURPOSE

Binding specification for all 3D assets. Reader: the asset agent (Astra through Codex) and the render agent. Product context: a cozy game where animals in a snowed-in inn mirror the player's smile, blinks and breath, so **faces must read clearly and look lovable**.

## LOOK

- Handmade felt-and-clay miniature: chunky, rounded, soft bevels, slightly imperfect. Reference feeling: stop-motion dollhouse. No hard edges, no realism, no flat low-poly facets.
- Characters: head 45-50% of total height, eyes low and wide-set, large glossy dark eyes with a highlight, tiny muzzle, blush cheeks, short limbs.
- Smooth shading everywhere. Bevel every furniture edge.
- Palette (sRGB): night `#1E2A4A`, dusk `#4A5480`, snow `#EAF1FA`, honey light `#FFC978`, ember `#FF8A4C`, timber `#8A5A3C`, timber light `#C08A5A`, cream `#FBEBD3`, moss `#7E9B6B`, berry `#C8505A`, blush `#F2A3A0`.

## TECHNICAL CONTRACT

- Units: metres-like. glTF +Y up, characters face +Z. Origin at floor centre between the feet. Transforms applied.
- Format: `.glb` in `public/models/`, no Draco or Meshopt, no external files.
- Materials: at most 6 per character, Principled BSDF base colour, roughness and emission only. Use vertex colour attribute `Color` for gradients and baked ambient occlusion. Textures optional, 512 px maximum.
- Source: deterministic Python scripts run with `.tools/python/tools/python.exe`. Characters live in `assets-src/characters/`, environment and props in `assets-src/environment/`. Each folder has its own `lib/`; neither imports from the other. Cycles MUST use at most 4 threads.
- Scripts MUST print triangle count, node names and morph names, and MUST fail if a required name is missing.

## CHARACTERS

Files: `pip.glb`, `bramble.glb`, `olive.glb`, `tofu.glb`, `mochi.glb`. Budget: 8k triangles each, 600 KB per file.

Required nodes (exact names): `Root`, `Body`, `Head`, `EarL`, `EarR`, `ArmL`, `ArmR`, `LegL`, `LegR`, `Tail`. `olive` uses `ArmL`/`ArmR` as wings and `EarL`/`EarR` as tufts. Pivots at the joints. Hierarchy: `Root > Body > Head > Ears`; limbs and tail under `Body`.

Required morph targets on the head mesh or its face child meshes: `blinkL`, `blinkR`, `smile`, `surprise`, `sleepy`. On the body mesh: `inhale` (belly and chest swell by a clearly visible 12-18%).

- `blinkL` and `blinkR` at 1.0 MUST fully close the eye with a soft lid line and no visible eyeball.
- `smile` lifts mouth corners and cheeks and MUST be readable from 3 m.
- Morphs MUST combine without tearing.

| Guest | Height | Identity | Extra |
|---|---|---|---|
| `pip` | 0.55 | Hedgehog, cocoa quills, cream face, berry scarf | `curl.glb`: separate quill-ball version with peeking nose, same scale |
| `bramble` | 1.25 | Honey-brown bear, huge belly, striped nightcap | Nightcap pompom node `CapTip` |
| `olive` | 0.75 | Round tawny owl, large face disc, tiny spectacles | Node `Specs`; the largest eyes of the cast |
| `tofu` | 0.65 | Cream bunny, long ears, mustard pyjama top | `EarL`, `EarR` each with a second joint `EarTipL`, `EarTipR` |
| `mochi` | 0.60 | Fox kit, oversized fluffy tail, teal bobble hat | Tail in 3 joints `Tail`, `Tail2`, `Tail3` |

## ENVIRONMENT

`inn.glb`: cutaway dollhouse, open toward +Z, 3 columns by 2 floors. Budget 40k triangles, 2.5 MB. Merge static geometry by material: at most 25 mesh primitives in total, apart from the named moving nodes. Room interior 3.2 wide, 2.4 high, 2.6 deep; walls and floors 0.16 thick. Origin at ground level, centre column, front edge of the floor.

| Room | Column, floor | Character |
|---|---|---|
| `entry` | left, ground | Front door node `Door` (hinged), lantern, coat pegs, muddy mat |
| `hearth` | centre, ground | Fireplace with node `FireAnchor`, rug, armchair |
| `pantry` | right, ground | Jars, hanging herbs, bread |
| `moon` | left, upper | Round window, star mobile node `Mobile` |
| `quilt` | centre, upper | Patchwork, books, warm lamp |
| `attic` | right, upper | Sloped beams, trunk, skylight |

Walkability (guests up to 1.25 tall and 1.0 wide walk through the inn, so these are binding):

- Archway at the front of each of the 4 interior walls (x = +-1.68, both floors): opening from z = -1.05 to z = -0.06, 1.45 high above the floor. The front post trim at z = 0 may stay.
- A ladder or steep stair in `entry` and a hatch of about 1.0 x 1.0 in the `moon` floor, both around x = -2.35. `StairBottom` and `StairTop` MUST sit on it, at least 0.55 from the interior wall.
- A real opening of about 1.5 x 1.95 through the back wall behind `Door`. `Door` is hinged at its edge and swings inward; state the hinge side in `REPORT.md`.

Every sleeping room MUST have a distinct bed. Required empties: `Bed_<room>` (where the guest's origin rests, +Z facing the viewer), `Stand_<room>`, `Lamp_<room>`, `DoorStep`, `StairBottom`, `StairTop`. Include a snow-capped roof, chimney empty `Smoke`, gable sign shaped like a cat's paw, exterior steps and a snowy base with rounded edges.

`props.glb`: nodes `Tree1`, `Tree2`, `Tree3`, `LampPost`, `Fence`, `Mug`, `Pillow`, `Blanket_<room>`, `Candle`, `Guestbook`, `KeepAcorn`, `KeepHoneyJar`, `KeepFeather`, `KeepCarrot`, `KeepBell`. Budget 12k triangles.

## VALIDATION

For each asset the script MUST render previews with Cycles CPU to `qa/assets/<name>_{front,three_quarter,side}.png` (480 px, 16 samples, one render at a time because the computer has little free memory). For characters also `_smile`, `_blink`, `_inhale`, `_sleepy`. The asset agent MUST open and inspect every preview and fix: intersecting parts, floating parts, dead or crossed eyes, unreadable mouth, gaps at joints, flat shading. Existence of a file is not proof of quality.
