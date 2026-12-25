# SCORECARD.md - Copycat Inn

## PURPOSE

Honest comparison of the build with the owner's request and `docs/PRD.md`. Target: at least 95 of 100.

## RULES

- Points need evidence: a test result, a measurement, or a screenshot that was actually inspected.
- Unverified work scores 0, and the reason is written down. Partial work gets partial points.
- The builder of a part MUST NOT be the only one scoring it.
- Live-camera items can only be scored after a person plays on camera.

## CRITERIA

| ID | Requirement | Points | Evidence needed |
|---|---|---|---|
| A1 | Characters are cute, clean and expressive | 12 | Close-up screenshots of every guest and expression |
| A2 | Inn and lighting feel cozy and rich | 10 | Wide and close screenshots |
| A3 | No visual defects (clipping, popping, z-fighting) | 6 | Full playthrough captures |
| A4 | Light: 45 fps or better at 1920x1080 on Iris Xe, and within the TRD budgets | 6 | `npm run perf` |
| B1 | Fun: clear goals, humour, room choices matter | 12 | Independent review and owner play |
| B2 | Three complete nights, no dead ends | 8 | E2E run, sim tests |
| B3 | Learnable without reading instructions | 5 | Fresh review from screenshots |
| C1 | Live breath drives the world (person on camera) | 8 | Owner session |
| C2 | Live smile, blink, eyes closed work (person on camera) | 8 | Owner session |
| C3 | Live pulse visible in the hearth (person on camera) | 3 | Owner session |
| C4 | Lost tracking pauses honestly | 4 | Tests and owner session |
| D1 | Consent, stop control, no storage of video, key protected | 6 | Code review, network inspection |
| D2 | Paw Mode complete and labelled | 4 | E2E run |
| E1 | Audio is pleasant and responsive | 4 | Owner listening |
| E2 | README, docs, setup from a clean install | 4 | Clean `npm ci` and start |

## CURRENT STATE

Scored 2026-12-25 on the build that passed the checks below: **67 of 100. The 95 target is not met.** 24 of the missing points need a person on camera or a listener (C1, C2, C3, E1 and one point of C4). The rest need the owner's judgement or more evidence.

| ID | Points | Evidence, and what is missing |
|---|---|---|
| A1 | 11/12 | All five guests inspected close up. Not every guest was inspected in every expression inside the game |
| A2 | 10/10 | Title, wide, close, Lights Out, morning and phone-width captures inspected |
| A3 | 5/6 | No defects left in inspected stills. Motion has not been watched as video |
| A4 | 6/6 | 60 fps at 1920x1080 on Iris Xe, full resolution, wide and close-up; 106k triangles, 18 draw calls |
| B1 | 8/12 | Sim tests show that room choice matters; three jokes inspected. No person has judged the fun |
| B2 | 8/8 | Nights 1-3 finished in the browser by following only the on-screen notes; sim runs with missing signals always finish |
| B3 | 4/5 | Playable from the notes. No first-time player has tried it |
| C1 | 0/8 | Not tested on a person. Breath direction is an assumption (`src/signals/tuning.ts`) |
| C2 | 0/8 | Not tested on a person |
| C3 | 0/3 | Not tested on a person |
| C4 | 3/4 | Tests cover lost tracking, late data, unread breath and Lights Out. Not tested on a person |
| D1 | 5/6 | Independent review and tests; one consent bypass was found and fixed. SDK network traffic was not captured |
| D2 | 4/4 | Browser tests and captures; the label is always visible |
| E1 | 0/4 | Levels and clicks measured only. Nobody has listened |
| E2 | 3/4 | Clean `npm ci`, build and start passed on Windows without a key. macOS and Linux not tried |

Checks: 193 unit tests, 29 browser tests, `npm run perf`, `npm run assets:check`.

## OWNER SESSION

1. Run `npm start`, open `http://127.0.0.1:4173/?check=signals`, follow it, press Save.
2. Set `breath.polarity` from the result if it says -1, then play one night on camera with sound.
3. Score B1, B3, C1-C4 and E1 from that session.
