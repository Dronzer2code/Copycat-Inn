import type { ScreenId } from '../shared/contracts.ts';

/** Allowed moves from docs/PROCESS_FLOW.md, plus "leave to the front door" from anywhere. */
const MOVES: Readonly<Record<ScreenId, readonly ScreenId[]>> = {
  title: ['consent', 'night', 'guestbook', 'snowday'],
  consent: ['setup', 'title', 'night'],
  setup: ['night', 'title', 'consent'],
  night: ['lightsOut', 'title', 'setup', 'consent'],
  lightsOut: ['morning', 'title', 'setup', 'consent'],
  morning: ['night', 'guestbook', 'title'],
  guestbook: ['title', 'night', 'consent'],
  snowday: ['title'],
};

export function canMove(from: ScreenId, to: ScreenId): boolean {
  return MOVES[from].includes(to);
}
