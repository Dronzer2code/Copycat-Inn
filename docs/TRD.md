# TRD.md - Copycat Inn

## PURPOSE

Defines HOW Copycat Inn is implemented. Behaviour: `docs/PRD.md`. Flow: `docs/PROCESS_FLOW.md`. Assets: `docs/ART_DIRECTION.md`. The binding type contract is `src/shared/contracts.ts`; if this file and the contract disagree, the contract wins.

## STACK

- Backend: Node.js 22.18 or later (runs TypeScript directly), `node:http`, `ws`. No framework.
- Frontend: a web page for current Chrome or Edge. Vite 8, TypeScript 7 (strict), Three.js 0.188 (WebGL2). DOM and CSS over one canvas. No UI framework, no physics engine.
- Tests: Vitest 5; Playwright 1.66 using the installed Edge (`channel: 'msedge'`).
- `@smartspectra/node-sdk` pinned to exactly `3.5.0`. It has no browser build, so a Node backend is mandatory.
- Assets: Blender 5.3 through the `bpy` module in `.tools/python/tools`, scripts in `assets-src/`, output in `public/models/*.glb`.
- Electron is NOT used. Owner decision, 2026-12-25: keep it light, Node backend plus web.

## ARCHITECTURE

```text
Browser (src/)                                   Node backend (server/) on 127.0.0.1:4173
  camera worker: getUserMedia -> VideoFrame  --- binary NV12 frames (ws) --->  SmartSpectraSDK.sendFrame
  signals/  SignalHub (camera | paw | replay) <-- JSON RawSignalPacket ------  decodeMetrics
     |  SignalState + SignalEvent                  serves dist/ and /api/health
  sim/      pure deterministic GameSim             holds the API key
     |  GameSnapshot + GameEvent
  render/ Three.js view    ui/ DOM    audio/ Web Audio
```

Rules:

- `src/sim/` MUST NOT import Three.js, DOM or audio, and MUST be deterministic given (seed, commands, signals, dt).
- `render/`, `ui/` and `audio/` read `GameSnapshot` and `GameEvent`. They MUST NOT change game state except through `GameCommand`.
- The browser owns the camera, so the browser permission prompt applies and the setup preview needs no server round trip. Capture at 640x480, 30 fps, or whatever the camera insists on. A Web Worker reads frames with `MediaStreamTrackProcessor` and `VideoFrame.copyTo`, and sends them over `ws`. It drops frames when `bufferedAmount` exceeds two frames.
- Backend: `sdk.useCustomInput()`, `sdk.start()`, then `sdk.sendFrame(buf, w, h, stride, PixelFormat.kNV12, tsUs)`. Timestamps MUST strictly increase. One active session; a second one is refused.
- The API key is read by the backend from `PRESAGE_API_KEY`, then `.env`, then `.env.txt` (`PRESAGE_KEY=` or `PRESAGE_API_KEY=`). It MUST NOT be sent to the browser or logged.
- SDK 3.5.0 aborts its process when the frame size changes while it tracks a face (seen live 2026-12-25). One SDK instance MUST only receive one frame size; `server/session.ts` replaces the instance on a change. `server/supervise.ts` restarts the server process after a native crash, or after 8 s without a heartbeat, because the SDK can also deadlock the main thread (seen live, cause inside the SDK).
- The camera is opened at 640x480 and sent as is; larger pictures are halved in `src/signals/nv12.ts`. MUST NOT scale through a canvas or open at 1280x720: with the game drawing, only 12 to 20 of 30 frames a second got through (measured 2026-12-25). `INN_LOG_CAMERA=1` prints the camera's numbers once a second.
- SDK 3.5.0 stops below about 20 fps (measured: 15 fps stops after 10 s, 20 fps runs). Webcams often fall to 15 fps in dim light. `src/signals/light.ts` holds the exposure at 1/32 s where the camera allows it, brightens the frames, and turns on the on-screen lamp. MUST NOT repeat or invent frames to reach the rate, because that would defeat the SDK's own quality check.
- The backend binds to `127.0.0.1` only, checks the WebSocket `Origin` and `Host`, and sends a strict Content-Security-Policy. Because of this binding, video never leaves the computer. Hosting it publicly would send video to that host and needs a new consent text; it is out of scope.

## SDK FACTS (3.5.0)

Verified on the development PC on 2026-12-25 with synthetic frames: the key authenticates, status reaches `kRunning` (3) in about 2 s, and a frame without a face yields validation code 1.

- `requestedMetrics`: `[...breathingMetrics, PULSE_RATE, ...faceMetrics]`.
- Events: `processingStatus(status)`, `validationStatus(code, tsUs, hint)`, `metrics(buf, tsUs)`, `error(code, message, retryable)`.
- Fields: `breathing.upperTrace[]`, `breathing.rate[]`, `cardio.pulseRate[]`, `face.expression[].scores[]` (type 5 HAPPY, 8 SURPRISE; confidence 0-100), `face.blinking[]`, `face.talking[]`, `face.landmarks[]`.
- `metrics` arrives in batches; every sample has its own microsecond timestamp.

Reported by other builders (`dev.to`), NOT yet verified here:

- Chest trace about 30 samples/s, about 60 ms late; pulse after about 15 s; breathing rate stable after 30-60 s and often marked unstable.
- The blink flag can miss blinks closer than about 1 s; combining it with eyelid distance from landmarks fixes this.
- Expressions and landmarks are only sent while framing validation passes (shoulders visible).
- Dim rooms prevent measurement from starting.

## SIGNAL PROCESSING (`src/signals/`)

- Breath level: rolling 5th-95th percentile over 12 s, mapped to 0..1, then One Euro filter. Phase from slope with hysteresis. A breath event is trough-peak-trough with duration 1.5-12 s and minimum depth.
- `breath.ready` after 2 full breaths or 12 s of valid trace. It MUST NOT wait for `breathing.rate`.
- Smile: happy confidence minus the neutral baseline captured in Camera Setup, attack 120 ms, release 250 ms.
- Blink: SDK flag OR eyelid-ratio drop, merged within 250 ms. `eyesClosed` after 700 ms closed.
- Stale data: no packet for 1500 ms sets `tracking: 'lost'`; the sim then freezes progress.

## SIMULATION (`src/sim/`)

- Fixed step of 1/30 s with interpolation in the view.
- Room adjacency: `moon-quilt`, `quilt-attic`, `quilt-hearth`, `attic-pantry`, `hearth-pantry`.
- Only the attended guest catches the player's full signal. Neighbours catch smiles at 35% strength.
- Tuning values live only in `src/sim/tuning.ts`.

## RENDERING (`src/render/`)

- One perspective camera, vertical FOV 28. Wide dollhouse view; attended guest is framed so its face is at least 25% of screen height.
- Light by design. One shadow-casting key light (1024 map, updated only when casters move), hemisphere fill, at most 3 unshadowed point lights. ACES tone mapping.
- Instanced snow. No full-screen post-processing passes: glow is done with additive sprites, vignette with CSS. Adaptive pixel ratio from 1.25 down to 0.75 when frame time exceeds 20 ms for 1 s. Rendering pauses when the tab is hidden.
- Guest faces are driven by morph targets, never by texture swaps.
- Budgets in the wide view: 120 draw calls, 130k triangles, 8 MB of assets, 300 KB of gzipped JavaScript, 400 MB of browser memory.

## FAILURE HANDLING

| Condition | Behaviour |
|---|---|
| Backend unreachable, key missing, authentication failure, credits exhausted | Plain message; offer Paw Mode |
| No camera, or camera in use | Name the problem; Retry and Paw Mode |
| Validation code not OK | One short hint (light, distance, shoulders) |
| `kSustainedLowFrameRate` or retryable error | Stop, explain, offer Retry; no automatic restart loop |
| WebGL context lost | Restore or show Reload |
| Asset fails to load | Blocking error naming the file |

## VALIDATION

- `npm run typecheck`, `npm test`, `npm run test:e2e`, `npm run perf`, `npm run assets:check`.
- Live camera behaviour can only be verified by a person. It MUST be reported as unverified until then.
