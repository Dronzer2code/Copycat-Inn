# PROCESS_FLOW.md - Copycat Inn

## PURPOSE

Defines the order of screens, the guest state machine and the signal lifecycle. Product rules: `docs/PRD.md`. Types: `src/shared/contracts.ts`.

## SCREEN FLOW

```mermaid
stateDiagram-v2
  [*] --> title
  title --> consent: Play with camera
  title --> night: Play in Paw Mode
  consent --> setup: Agree
  consent --> title: Not now
  setup --> night: face and breath ready
  setup --> night: switch to Paw Mode
  night --> lightsOut: all guests asleep
  lightsOut --> morning: eyes opened after chime
  morning --> night: next night
  morning --> guestbook
  title --> guestbook
  guestbook --> title
```

- `title`: the live 3D inn is the background. The camera is off.
- `consent`: states what is read, what leaves the device, what is stored. The camera starts only after Agree.
- `setup`: small preview, one hint at a time, a neutral-face capture (2 s), then "smile at Pip" as the first success. Target under 25 s.
- `lightsOut`: the scene dims; after 4 s of closed eyes a chime plays; opening the eyes reveals morning. If eyes cannot be read, holding Space does the same.

## GUEST FLOW

```mermaid
stateDiagram-v2
  [*] --> knocking
  knocking --> choosing: door opened
  choosing --> walking: player picks a room
  walking --> awake: reaches bed
  awake --> drowsy: sleepiness >= 0.6
  drowsy --> awake: stirred below 0.45
  drowsy --> asleep: sleepiness = 1
  asleep --> drowsy: giggles nearby or false ending
```

The next guest knocks when the previous one is `drowsy` or `asleep`, or after 45 s if fewer than two guests are wide awake.

## MECHANICS

Exact numbers live in `src/sim/tuning.ts`; this section states intent.

| Guest | Falls asleep through | Notes |
|---|---|---|
| `pip` | About 4 s of smiling uncurls it, then breathing together | Weak smiles count, more slowly. Never re-curls |
| `bramble` | Breathing together | One false ending: its own snore wakes it |
| `olive` | 0.055 per blink up to 0.8, then eyes closed for 2 s | Never drops below the last fifth reached. One false ending |
| `tofu` | Surviving three gags of 4.5, 5.5 and 6.5 s without a broad smile or talking | Each failure makes the retry shorter and easier; the fourth ends that gag. If ignored, it sets off neighbours every 12-18 s |
| `mochi` | Five copied faces, the last always eyes closed | After two misses the face gets easier; after four the point is given |

- Breath pays per second of breathing, capped at 8 s per breath and halved when rushed. Fast or held breathing MUST NOT pay more.
- Contagion is an event: a broad smile (0.6 or more) held for 1 s sets off neighbours one after another, and awake ones pass it on. A gentle smile never spreads. Sleeping neighbours first chuckle at no cost, then wake after about 1.6 s more, at most twice.
- Surprise makes the inn hop and cures giggles.
- Never stuck: undisturbed drowsy guests drift off, and an attended guest slowly tires after 45 s, or 11 s without progress.
- Lights Out completes without closed eyes after 5 s if eyes were never read, or 14 s if they were, plus a 6 s fill.
- Stars: one is guaranteed; one for 2, 2 and 3 guests (Nights 1, 2, 3) falling asleep next to a sleeper; one for at most 1, 1 and 2 stray giggles.

## SIGNAL LIFECYCLE

```text
off -> starting -> warming -> ok <-> lost -> off
```

- `lost`: progress freezes, guests idle and look around for the player, one hint shows. Resumes automatically.
- Stop Camera at any time: release the camera, offer Paw Mode, keep night progress.

## OUTPUTS

- Local save: nights finished, stars, keepsakes, settings, and per finished night a 64-value skyline. No video, pulse or raw trace.
- Postcard PNG: only when the player presses Save, as a normal browser download.
- "Erase guestbook" deletes all local data.
