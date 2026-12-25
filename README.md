# Copycat Inn

A tiny snowed-in inn. Five animals who cannot sleep. And every one of them catches whatever your face and breath do.

Smile, and a shy hedgehog uncurls. Breathe slowly, and a bear's belly rises and falls with yours. Blink lazily, and an owl's eyelids get heavy. There is no "calm the bear" button: you become calm, and the bear catches it.

Copycat Inn is a small 3D browser game built with the [Presage SmartSpectra SDK](https://www.npmjs.com/package/@smartspectra/node-sdk). A Node program on your own computer runs the SDK, and the page draws the inn with Three.js. It can also be played without a camera.

## Play

Try it right now in Paw Mode: https://dronzer2code.github.io/Copycat-Inn/ (no camera there; camera play runs on your own computer, see below).

You need Node.js 22.18 or later and a browser with WebGL 2.

Camera play needs more, because of two limits:

- **Browser:** Chrome or Edge on a computer. Firefox and Safari cannot pass camera frames to the page the way the game reads them.
- **Computer:** one the SmartSpectra SDK runs on: Windows x64, macOS on Apple silicon, or Linux x64 or arm64 with glibc 2.35 or later.

Without either, the game says so and offers Paw Mode, which needs no camera, key or SDK.

```bash
npm install
```

For camera play, create a file named `.env` in this folder with your Presage API key:

```text
PRESAGE_API_KEY=your-key
```

Then:

```bash
npm start
```

This builds the page, starts the server on `http://127.0.0.1:4173` and opens your browser. Set `PORT` to use another port. Without a key the game still runs in Paw Mode.

## How a night goes

1. A guest knocks. Open the door.
2. Pick a room from the key rack. Yarn on the rack joins rooms that share a wall or floor, and moods travel along it.
3. The note in the corner shows what this guest catches. Do that, and they get sleepy.
4. When everyone is asleep, it is lights out. Close your eyes until the chime, then open them to morning.
5. The mountains outside are drawn from how you breathed that night. You can save them as a postcard.

There are three nights and no way to lose. Stars reward good neighbours and few stray giggles, never "good" breathing.

| Guest | Catches | What helps |
|---|---|---|
| Pip, hedgehog | Smiles | A warm smile, then slow breaths together |
| Bramble, bear | Breath | Slow, easy breathing |
| Olive, owl | Blinks | Lazy blinks, then resting your eyes closed |
| Tofu, bunny | Giggles | A straight face through three jokes |
| Mochi, fox kit | Everything | Copying a short row of faces |

## Snow Day, the study timer

**Snow Day** on the front page is a place to work, not a level. The five animals play in the snow, soft lofi plays, and a big clock runs a Pomodoro timer. You cannot control or click the animals there. The camera is off, so when they look up and wave they only pretend to see you.

Set the focus time (5 to 90 minutes), the short break (1 to 30) and the rounds (1 to 8), then press **Start**. Focus and break follow each other by themselves, with a bell in between. After five seconds without mouse or keys only a small time stays on screen.

- The timer follows the computer's clock, so it stays right in a hidden tab. The tab's title shows the time left.
- If the computer slept past the end of a part, the next part waits for you.
- After a reload you can carry on, as long as the current part is not over.

## Controls

| Key | Does |
|---|---|
| Mouse or touch | Open the door, pick a room, visit a guest |
| `Enter` | Open the door |
| `1` to `5` | Pick a room, in key rack order |
| `←` `→` | Visit another guest who is awake |
| `Esc` or `P` | Pause |
| `M` | Sound on or off |
| Hold `Space` at lights out | Same as closing your eyes |
| `Space` on a Snow Day | Pause or resume the timer |
| `Esc` on a Snow Day | End the session |

Paw Mode replaces the camera with simulated signals and says so on screen the whole time. Use the round buttons or these keys:

| Key | Simulates |
|---|---|
| Hold `Space` | Breathing in; let go to breathe out |
| Hold `S` | A smile |
| Tap `B` | A blink |
| Hold `E` | Closed eyes |
| Hold `W` | A gasp |

## How each signal is used

| SmartSpectra signal | In the game |
|---|---|
| Breathing trace | The guest you visit breathes with you. Full breaths put guests to sleep, and the night's trace becomes the morning skyline. |
| Expressions | A smile uncurls Pip. A broad one spoils Tofu's straight-face test and, held for a second, sets the neighbours giggling. Surprise makes the whole inn hop. |
| Blinking and eyelid landmarks | Olive's lids follow yours. Closed eyes end the night. |
| Talking | Counts as cracking during Tofu's jokes. |
| Pulse rate | The hearth fire and the background sound beat softly with your heart, only once a stable reading exists. It is never shown as a number. |

When the camera cannot see you, the night pauses and a hint says why. Lights Out is the exception: its chime comes even if the camera loses you with your eyes closed. A guest who needs a breath the camera cannot read waits with a still belly, and a hint asks for one. Missing signals are never filled in.

## Architecture in brief

```text
Browser                                      Node server on 127.0.0.1
  camera worker  -- raw frames (WebSocket) -->  SmartSpectra SDK
  signals        <-- measurements (JSON) -----  decoder
     |                                          holds the API key, serves the page
  sim (pure game rules, fixed 1/30 s step)
     |
  render (Three.js)   ui (DOM and CSS)   audio (Web Audio)
```

- `server/` starts the SDK, feeds it frames and turns its output into plain JSON.
- `src/signals/` turns measurements, or Paw Mode input, into smile, blink, breath and closed-eye signals.
- `src/sim/` holds the game rules. It knows nothing about the screen.
- `src/render/`, `src/audio/` and `src/ui/` show the result. `src/app/` connects everything.
- `src/shared/contracts.ts` defines the types between them.

More detail is in `docs/`.

## Consent and Data Handling

- The camera stays off until you press **Turn on my camera** on a screen that explains all of this.
- Video goes from the browser to the Node program on the same computer and nowhere else. It is never saved.
- The SmartSpectra SDK contacts Presage to check the API key. The game turns SDK telemetry off.
- While the camera is on, the SDK also [sends metric values to Presage by itself](https://github.com/Presage-Security/SmartSpectra/blob/main/docs/llm-insights/index.md): pulse rate, heart rate variability and breathing rate, for its LLM Insights service. It does so when each first becomes stable and then every 60 seconds. Presage documents no way to turn this off. The game never asks for or shows an insight. In Paw Mode nothing is sent.
- The API key stays in the Node program. It is never sent to the page.
- If the page is hidden for ten seconds, the camera turns off by itself. When you come back, the game says so and one press turns it on again.
- A camera-on sign with a **Stop** button is visible for as long as the camera runs, also above menus.
- Stars, keepsakes, settings and one 64-point skyline per finished night are kept in this browser's local storage. Snow Day keeps its timer settings, the number of focus rounds finished today, and the session that is running. No video, pulse or raw breathing trace is kept. **Settings > Erase guestbook** deletes all of it.
- Postcards are created only when you press **Save postcard**.
- Copycat Inn is a toy, not a medical device. It does not diagnose, treat or measure health.

The server only listens on `127.0.0.1`. Putting it on the internet would send video to that host, which this consent text does not cover.

## Troubleshooting

| Problem | Try |
|---|---|
| "The key is missing" | Check `.env`, then restart the server. |
| "Camera play needs Chrome or Edge" | Open the page in one of those, or play in Paw Mode. |
| "Camera play cannot run on this computer" | The SDK does not support this system. See the limits under Play. |
| "The camera is busy" | Close video calls and other camera apps. |
| "The camera is not allowed" | Allow the camera from the icon in the address bar. |
| It cannot see you | Add light from the front and keep face and shoulders in the mirror, about an arm's length away. |
| Breath takes a while | Sit still for about ten seconds. It needs a few breaths to learn your range. |
| Port is in use | Set `PORT` to another number. |
| Slow picture | Use a smaller window and close other tabs. |

## Development

```bash
npm run dev         # hot reload on http://127.0.0.1:5173
npm run typecheck
npm test            # unit tests
npm run test:e2e    # builds, then plays all three nights in Edge
```

The end-to-end tests use a small generated video, never a real webcam. They speed up Paw Mode and the Snow Day timer with `?speed=8`, which works only on this computer and never affects the camera. `tests/app/preview.html` shows the interface over a flat stand-in world on the dev server.

## Credits

- Vital signs and face signals: [Presage SmartSpectra SDK](https://www.npmjs.com/package/@smartspectra/node-sdk)
- 3D: [Three.js](https://threejs.org/); models made for this game with Blender scripts
- Lettering: [Fredoka](https://fontsource.org/fonts/fredoka), SIL Open Font License
- Music and sound, lofi included: generated in the browser with Web Audio for this game
