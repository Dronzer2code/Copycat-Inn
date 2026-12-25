# Copycat Inn environment handoff

## Purpose and files

Use this report to place guests, light the set and load individual props. The reference documents are `docs/ART_DIRECTION.md` and `docs/PRD.md`. Coordinates below are glTF world coordinates in metres, in X, Y, Z order. +Y is up. +Z faces the viewer. The cutaway opens towards +Z. All root nodes have identity rotation and unit scale.

| File | Bytes | Triangles | Primitives | Nodes | Bounds, minimum to maximum |
|---|---:|---:|---:|---:|---|
| `public/models/inn.glb` | 910,488 | 39,158 | 7 | 25 | (−5.938, −0.720, −3.538) to (5.938, 7.574, 1.510) |
| `public/models/props.glb` | 285,020 | 11,592 | 21 | 19 | (−0.989, −0.236, −0.675) to (0.989, 2.292, 0.675) |

Inn limits are 40,000 triangles, 2,500,000 bytes and 25 static primitives. The prop limit is 12,000 triangles. Three static primitives belong to Lodge. Door and Mobile each have two. The prop library has 19 independent meshes. LampPost and Candle each have two primitives. Each other prop has one. Each GLB is self-contained and has no cameras, lights, animation clips, morph targets, texture files or compression extensions.

## Inn placements

The ground floor origin is the middle of the front edge. Floors are at 0 and 2.56. Rooms have 3.2 × 2.4 × 2.6 nominal interiors, 0.16 walls and 0.16 floor assemblies including the planks. Decorative mouldings project inward. The entry is the reception area. There are five sleeping rooms.

| Mesh node | Position | Use |
|---|---|---|
| Lodge | (0, 0, 0) | Static set |
| Door | (−4.110, 0.010, −2.320) | Hinge on viewer’s left. Rotate about local Y from 0 to −π/2 radians to open inward toward +Z |
| Mobile | (−2.530, 4.960, −1.470) | Ceiling pivot of the three stars |

| Empty | Position |
|---|---|
| DoorStep | (−3.360, 0, 0.085) |
| StairBottom | (−2.325, 0, −1.590) |
| StairTop | (−2.325, 2.560, −1.590) |
| Smoke | (−1.370, 7.540, −1.840) |
| FireAnchor | (−1.074, 0.240, −1.920) |
| Stand_entry | (−3.360, 0, −0.540) |
| Lamp_entry | (−4.551, 1.919, −2.120) |
| Bed_hearth | (0.290, 0.490, −1.690) |
| Stand_hearth | (0.290, 0, −0.540) |
| Lamp_hearth | (−1.180, 1.880, −2.120) |
| Bed_pantry | (3.160, 0.490, −1.690) |
| Stand_pantry | (3.160, 0, −0.540) |
| Lamp_pantry | (4.530, 1.460, −2.120) |
| Bed_moon | (−3.805, 3.050, −1.690) |
| Stand_moon | (−3.805, 2.560, −0.540) |
| Lamp_moon | (−2.180, 4.186, −2.120) |
| Bed_quilt | (0, 3.050, −1.690) |
| Stand_quilt | (0, 2.560, −0.540) |
| Lamp_quilt | (−1.200, 3.940, −2.120) |
| Bed_attic | (3.190, 3.050, −1.690) |
| Stand_attic | (3.190, 2.560, −0.540) |
| Lamp_attic | (2.160, 4.000, −2.120) |

## Walkability and routing

- The four timber arches are centred on X = ±1.68. Their curved undersides rise from 1.45 to 1.697 above the floor. The clear span includes Z = −1.05 to −0.06 with extra depth for a one-metre guest. Floorboards continue through both sets of arches. The smaller hearth chair and inset rug sit behind the lane.
- For same-floor travel, interpolate X at Z = −0.540 between Stand points. For a floor change, follow the front lane to X = −2.325, turn towards the rear to StairBottom, climb vertically to StairTop, return to Z = −0.540 and follow the upper lane. Reverse this path to descend. Use a climbing animation while centred in the hatch. StairTop is over the opening.
- The ladder runs up the back edge of the hatch. The floor cut measures 1.070 × 1.080, with approximately 1.014 × 1.052 clear inside the flush trim. The climbing line is 0.645 from the wall centre and 0.565 from its near face. Read Bed_moon, Stand_moon, StairBottom, StairTop, Lamp_entry and Lamp_moon from the revised model. These six positions changed.
- Door swings inward on its original left hinge as seen from the open front. The rear wall and casing form a through-opening approximately 1.48 wide and 1.95 high at X = −3.360. The snowbank is outside. The sky comes from the game world. Keep the opening clear while the door moves. With the door fully open, the centre line runs along Z at X = −3.360 to Stand_entry. DoorStep retains its original location at the front exterior steps.

## Prop placements

All 19 nodes have position (0, 0, 0). Extract or clone by name and place each separately. The combined library bounds describe the stored nodes at their common origin. The preview script lays them out for inspection.

| Nodes | Pivot |
|---|---|
| Tree1, Tree2, Tree3, LampPost, Fence | Ground plane |
| Mug, Pillow, Candle, Guestbook | Lower contact plane |
| KeepAcorn, KeepHoneyJar, KeepFeather, KeepCarrot, KeepBell | Lower contact plane |
| Blanket_hearth, Blanket_pantry, Blanket_moon, Blanket_quilt, Blanket_attic | Centre of fold at mattress height. The front hem hangs below the origin |

For a folded throw use the matching Bed position plus roughly (0, 0, 0.56). The throw is an optional separate mesh covering the front of the mattress. Hide it for standing guests. The integrated pillows remain on the beds.

## Build and inspection

Run one command at a time from the workspace root. Blender 5.3.1 is the bundled Python module. The build scripts use local `assets-src/environment/lib/` only for project code. They stage a binary, re-import it, check the required names, transforms, triangle count and vertex colours, and print node names, morph names and bounds before atomically replacing the output in the same directory. Run the independent check after building both files.

```powershell
.tools/python/tools/python.exe assets-src/environment/inn.py
.tools/python/tools/python.exe assets-src/environment/props.py
.tools/python/tools/python.exe assets-src/environment/check.py
.tools/python/tools/python.exe .tools/walkcheck.py
.tools/python/tools/python.exe assets-src/environment/preview.py inn front
.tools/python/tools/python.exe assets-src/environment/preview.py props front
```

Pass one view per invocation on low-memory machines. Both assets accept `front`, `three_quarter` and `side`. Inn also accepts `entry`, `hearth`, `pantry`, `moon`, `quilt`, `attic` and `door_open`. Props accepts `detail` for the five keepsakes. PNGs are in `qa/assets/<asset>_<view>.png`. Previews use the re-imported files, Cycles CPU, four threads, 16 samples and 480 × 480 pixels.

The geometry builder uses rounded profiles, swept cords, softened furniture edges, shaped cushions and layered drifts. A seeded hemisphere ray bake over a BVH multiplies linear colour gradients by local ambient occlusion. The inn uses 24 rays per vertex and props use 28. Props are baked individually. The glTF channel is normalized 16-bit COLOR_0, named Color in the Blender verification scene. Wool is matte. Honeylight and WinterGlass use emission.

## Validation and review

Both final files re-imported in Blender 5.3.1. All required names and pivots were present. No shape keys were imported. The geometry opens towards +Z, with front steps at positive Z and the door near the negative-Z back wall. The prop fronts include the mug heart and honey label.

`check.py` compares every re-imported triangle bound with the open volume above each Bed and Stand point, allowing 0.0001 at the contact surface. The test uses width 1.0, height 1.25 and depth 1.0, centred horizontally on the anchor. All 11 volumes passed. A ray at each anchor hit the support surface at the expected height. Entry has no Bed or Blanket.

The unmodified `.tools/walkcheck.py` printed `RESULT PASS` on the revised inn. In addition, `check.py` swept the full guest box against re-imported triangle bounds for all 15 pairs of Stand points along the routes above, both with the door shut and at −90°. All passed. The open-door approach from (−3.360, 0, −3.200) to Stand_entry passed as well. A mesh intersection test sampled the door swing against the set in 1° increments from 0° through −90° with no collisions.

I rendered and inspected the revised front, three_quarter, entry, moon and hearth views. The additional door_open preview shows the inward swing, night sky and snow beyond the threshold. The other room close-ups and side preview are from the earlier art pass.

The visual passes included the following changes.

- Replaced the exposed roof backing, furnished the bare walls, differentiated the beds and added snow, warm windows and trim.
- Added the moon scene, pawprints, hanging scarf, mantel clock, pantry labels, reading stack, brass fittings and gable lights.
- Moved the armchair onto feet, moved the headboards clear of guests, corrected plank seams under the stands and exposed the attic pillow and front bed trim.
- Reshaped the snow caps on the trees, piped the pillow, stitched the throws and refined the small keepsake markings. Adjusted the inspection layouts to make the loose objects readable from the side.

## Limitations for integration

- The inn is a front-facing stage. Partitions still hide some furniture at steep angles. Exterior windows and the skylight are scenic inserts. The door and hatch have real openings.
- Route checks cover the stated guest box and waypoints. They exclude animated tails, loose blankets, simultaneous guests and guests crossing the moving door’s sweep. Wait for the swing to finish before crossing. Use Stand points for resting guests. Avoid diagonal shortcuts through furniture or the open hatch.
- The throws are shallow folded accessories. They do not conform to a guest's body. The smallest stitches, rounded tips, fire shapes and star points have visibly simplified silhouettes in extreme close-ups. The herb and leaf shapes are stylized. No fibre simulation or image textures are included.
- Lamps, window panes and flame tips have constant emission grouped by material. The renderer must supply lighting for moving glows and room-specific dimming. The previews include temporary lights. Smoke begins slightly inside the chimney rim. Offset a smoke sprite upward by about 0.04 if needed.
- AO is baked for the closed door and resting mobile. It stays fixed as those parts move. Runtime performance and placement with the five character GLBs were not measured here.


## Study mode

`public/models/study.glb` contains **8,974 triangles, 219,652 bytes, 13 primitives and 13 direct scene children**. All use +Y up and +Z forward. The only nonzero translation belongs to the empty. Colours, baked AO and lighting materials follow props.glb. There are no lights, textures, clips or morphs.

| Nodes | Origin and placement | Triangles |
|---|---|---:|
| StudyClock | Ground below post, height 2.300 m | 2,716 |
| ClockAnchor | Empty at (0, 1.556, 0.212) relative to the clock placement | 0 |
| ClockHand | Hub centre at local zero. Place at ClockAnchor, rotate about Z from +Y. Negative angles advance clockwise. | 316 |
| SnowmanBase, SnowmanMiddle, SnowmanHead, SnowmanFace, SnowmanArms, SnowmanScarf, SnowmanHat | Shared ground centre. Give all seven the same placement. Completed height 1.348 m. | 4,246 |
| Snowball | Ball centre, 0.120 m above ground at rest | 164 |
| Sled | Ground under frame. Runners span about 0.9 m. Allow another 0.19 m ahead for the rope. | 960 |
| SnowFort | Ground centre, wall about 1.75 × 0.45 m, flag reaches 0.834 m | 572 |

Build with `.tools/python/tools/python.exe assets-src/environment/study.py`. The script stages in public/models, re-imports, validates the hand sweep and publishes with os.replace. To render one view append `--view clock`, replacing clock with snowman, items, all, distance, front, three_quarter or side. All eight previews were inspected. The 9 m check used a 45° square camera. The game must position the separate nodes before display.

