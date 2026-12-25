# PRD.md - Copycat Inn

## PURPOSE

Defines WHAT Copycat Inn is, WHY it exists, and WHAT it must do.
Related: `docs/MVP.md` (minimum scope), `docs/TRD.md` (technical design), `docs/PROCESS_FLOW.md` (runtime flow), `docs/ART_DIRECTION.md` (3D assets), `docs/SCORECARD.md` (acceptance scoring). Documentation rules: `AGENT.md`.

## CONTEXT

- Target: DEV "Presage SmartSpectra SDK Challenge: Round Two", category **Best Game or Interactive Experience** ("A game, toy, or interactive experience where live human signals change what happens on screen").
- Deadline: 2026-12-27 23:59 PST (2026-12-28 07:59 UTC). One entry per person.
- Judging criteria (no published weights): Use of Underlying Technology; Usability and User Experience; Originality and Creativity.
- Owner requirement: a complete, flawless, fun, cute and cozy 3D game. Weak 3D is not acceptable.

### Research findings that shaped the design

- Round One had no "Interactive" category. Its closest category, "Most Creative or Delightful Use", was won by Mizzle, Breathblown and Desk Puppy.
- Winner pattern: the signal is a material or a relationship, not a number on a dashboard; each signal has one clear job; missing signal pauses the experience and is never faked; consent is explicit; a labelled no-camera mode exists; the session yields a keepsake.
- Round Two is crowded with breath-steers-an-object games (lantern, kite, plane, ferry, lighthouse, fishing, archer) and heartbeat stealth or horror. Copycat Inn MUST NOT read as one of these.

## PRODUCT

The player is the innkeeper of a tiny snowed-in inn, shown as a cutaway 3D dollhouse. The guests are animals who cannot sleep. **Every guest catches whatever the player's face and breath do.** The player does not press a button to calm a bear; the player becomes calm and the bear catches it.

Core idea: moods are contagious, including between neighbouring rooms.

## USERS

- Primary: one adult at a laptop with a webcam, session of 3 to 12 minutes.
- Secondary: challenge judges, who may have no key or camera and need Paw Mode.

## GUESTS

| ID | Guest | Catches | Player action | Payoff |
|---|---|---|---|---|
| `pip` | Pip, hedgehog | Smiles | Hold a warm smile, then breathe together | Uncurls from a ball and beams back |
| `bramble` | Bramble, bear | Breath | Breathe slowly together | Belly rises with the live breath trace, then snores |
| `olive` | Olive, owl | Blinks | Blink lazily, then rest eyes closed | Lids get heavier with each blink |
| `tofu` | Tofu, bunny | Giggles | Keep a straight face through three gags | Gives up being silly and flops asleep |
| `mochi` | Mochi, fox kit | Everything | Copy a short sequence of faces | Copies back and curls up in its own tail |

## REQUIREMENTS

- R1. MUST use live SmartSpectra breathing trace, expressions, blinking and pulse; each MUST visibly change the 3D world.
- R2. MUST let the player assign each arriving guest to one of five rooms.
- R3. MUST spread moods between adjacent rooms: smiles and giggles stir awake neighbours, sleeping guests make neighbours drowsier.
- R4. MUST contain three nights: Night 1 (`pip`, `bramble`, `olive`), Night 2 (`bramble`, `tofu`, `pip`, `olive`), Night 3 (all five).
- R5. MUST end each night with Lights Out: the player closes their eyes, hears a chime, and opens them to morning.
- R6. MUST build the morning mountain skyline from the breath recorded that night, and offer it as a PNG postcard saved only on request.
- R7. MUST have no fail state. A rating of 1 to 3 stars reflects room choices and stray giggles, never health or breathing "quality".
- R8. MUST ask for explicit camera consent, show a camera-on indicator, and offer Stop Camera at all times.
- R9. MUST offer Paw Mode (keyboard), permanently labelled as simulated input.
- R10. MUST pause progress and show a plain-language hint when tracking is lost. MUST NOT invent signal data.
- R11. MUST have original music and sound with a mute control, and a reduced-motion setting.
- R12. Characters MUST show a visible mirrored reaction within 250 ms of the game receiving a face signal.
- R13. Snow Day: a non-interactive study mode with a Pomodoro timer, soft generated lofi, and the guests playing in the snow. MUST keep the camera off (owner request, 2026-12-25).

## CONSTRAINTS

- MUST NOT make diagnosis, treatment or health claims, or reward breath holding or fast breathing.
- MUST NOT record, store or upload video. MUST set `enableTelemetry: false`.
- The consent screen MUST say that the SDK itself sends pulse, heart rate variability and breathing values to Presage's LLM Insights about once a minute. Presage documents no opt-out (checked 2026-12-25). MUST NOT claim that no AI service is involved.
- MUST stay light: Node backend plus web page, no Electron, budgets in `docs/TRD.md`.
- MUST NOT expose the API key to the browser, logs, repository or screenshots.
- MUST NOT show raw vitals as a dashboard.
- MUST run at 45 fps or better at 1920x1080 on Intel Iris Xe (target 60).

## SUCCESS

Score of at least 95% in `docs/SCORECARD.md`, with every live-signal item verified by a person on camera.
