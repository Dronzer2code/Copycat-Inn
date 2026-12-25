# MVP.md - Copycat Inn

## PURPOSE

Defines the minimum version that must exist before submission, and the cut order if time runs short. Product definition: `docs/PRD.md`.

## MUST SHIP

1. Node backend plus web page: `npm start` builds, serves `http://127.0.0.1:4173` and opens it. Verified on Windows 11 x64 with Edge or Chrome.
2. Title, Consent, Camera Setup, Night, Lights Out, Morning and Guestbook screens.
3. Five guests and the inn as authored GLB assets (no primitive placeholders in the shipped build).
4. Five guest mechanics, room assignment and neighbour contagion.
5. Three nights.
6. SmartSpectra signals: breathing trace, smile, blink, eyes closed, talking, pulse.
7. Paw Mode with the same game logic.
8. Music, sound effects, mute, reduced motion.
9. Morning skyline from recorded breath, and postcard export.
10. Unit tests for signal processing and simulation; automated browser playthrough of all three nights.
11. `README.md` with setup steps and a Consent and Data Handling section.

## SHOULD SHIP

- Surprise expression makes the whole inn hop.
- Guests leave a small keepsake on the shelf after each night.

## OUT OF SCOPE

- Electron, installers, public hosting of camera mode, multiplayer, accounts, cloud storage, any use of LLM Insights, macOS or Linux verification, mobile.

## CUT ORDER

Cut from the top first: keepsakes, surprise hop, Night 3 sequence length.
MUST NOT cut: consent, tracking-loss handling, Paw Mode labelling, asset quality.

## DONE

`docs/SCORECARD.md` is at least 95%, and no open defect is rated Blocker or Major.
