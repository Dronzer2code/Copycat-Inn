/** Teaches by doing: turns the snapshot into one picture and a few words, and speaks up only when the player is stuck. */
import type { GameEvent, GameSnapshot, GuestId, GuestSnapshot, RoomId } from '../shared/contracts.ts';
import { ROOM_ADJACENCY } from '../shared/contracts.ts';
import type { GuideModel, Need } from './ports.ts';

export const GUEST_NAMES: Readonly<Record<GuestId, string>> = {
  pip: 'Pip', bramble: 'Bramble', olive: 'Olive', tofu: 'Tofu', mochi: 'Mochi',
};
export const ROOM_NAMES: Readonly<Record<RoomId, string>> = {
  moon: 'Moon Room', quilt: 'Quilt Room', attic: 'Attic', hearth: 'Hearth Room', pantry: 'Pantry',
};

const INTRO_S = 7;
const STUCK_S = 12;

interface Lesson { need: Need; key: string; intro: string; stuck: string }

const FACE_WORDS = {
  smile: 'smile', blink: 'blink once', breath: 'take a deep breath', eyesClosed: 'close your eyes',
} as const;

function lessonFor(g: GuestSnapshot): Lesson | null {
  if (g.phase !== 'awake' && g.phase !== 'drowsy') return null;
  switch (g.id) {
    case 'pip':
      return g.uncurl < 1
        ? { need: 'smile', key: 'smile', intro: 'Pip is shy. Try a smile.', stuck: 'Keep a gentle smile until Pip peeks out.' }
        : { need: 'breath', key: 'breath', intro: 'Now breathe slowly together.', stuck: 'Easy breath in, long breath out. Pip follows you.' };
    case 'bramble':
      return {
        need: 'breath', key: 'breath', intro: 'Bramble breathes when you do. Nice and slow.',
        stuck: 'Easy breath in, long breath out. No hurry.',
      };
    case 'olive':
      return g.sleepiness < 0.8 - 1e-6
        ? { need: 'blink', key: 'blink', intro: 'Olive copies your blinks. Blink lazily.', stuck: 'Blink, pause, blink again. Each one makes Olive heavier.' }
        : { need: 'eyesClosed', key: 'rest', intro: 'Nearly there. Rest your eyes closed.', stuck: 'Keep your eyes closed for a slow count of two.' };
    case 'tofu':
      return {
        need: 'still', key: 'still', intro: 'Tofu wants a laugh. Keep a straight face!',
        stuck: 'No smiling, no talking. Outlast three silly faces.',
      };
    case 'mochi': {
      const face = g.copy?.sequence[g.copy.step];
      if (!g.copy || !face) return { need: 'watch', key: 'watch', intro: 'Watch Mochi closely.', stuck: 'Watch Mochi closely.' };
      const key = `${g.copy.step}:${face}`;
      return g.copy.showing
        ? { need: 'watch', key: `watch:${key}`, intro: 'Watch what Mochi does.', stuck: 'Watch what Mochi does.' }
        : { need: face, key, intro: `Your turn: ${FACE_WORDS[face]}.`, stuck: `Copy Mochi: ${FACE_WORDS[face]}.` };
    }
  }
}

export class Guide {
  private key = '';
  private shownS = 0;
  private quietS = 0;

  reset(): void {
    this.key = '';
    this.shownS = 0;
    this.quietS = 0;
  }

  update(snapshot: GameSnapshot, events: readonly GameEvent[], dtS: number): GuideModel | null {
    const guest = snapshot.guests.find((g) => g.id === snapshot.attending);
    const lesson = guest ? lessonFor(guest) : null;
    if (!guest || !lesson) {
      this.key = '';
      return null;
    }
    const key = `${guest.id}/${lesson.key}`;
    if (key !== this.key) {
      this.key = key;
      this.shownS = 0;
      this.quietS = 0;
    } else if (!snapshot.frozen) {
      this.shownS += dtS;
      this.quietS += dtS;
    }
    const progressed = events.some((e) =>
      (e.type === 'caught' && e.guest === guest.id) || e.type === 'gagSurvived' || e.type === 'copyOk' || e.type === 'uncurled');
    if (progressed) this.quietS = 0;

    const stuck = this.quietS >= STUCK_S;
    // Mochi's turn is a sequence, so its words stay up; everyone else goes quiet once taught.
    const mode = stuck ? 'stuck' : this.shownS < INTRO_S || guest.id === 'mochi' ? 'intro' : 'quiet';
    return { guest: guest.id, need: lesson.need, text: stuck ? lesson.stuck : lesson.intro, mode };
  }
}

export interface Neighbour { room: RoomId; guest: GuestId; asleep: boolean }

export function neighboursOf(room: RoomId, snapshot: GameSnapshot): Neighbour[] {
  return ROOM_ADJACENCY[room].flatMap((r) => {
    const guest = snapshot.roomOf[r];
    if (!guest) return [];
    return [{ room: r, guest, asleep: snapshot.guests.find((g) => g.id === guest)?.phase === 'asleep' }];
  });
}

/** One line under the key rack that says what living next door would mean. */
export function neighbourNote(guest: GuestId, room: RoomId, snapshot: GameSnapshot): string {
  const near = neighboursOf(room, snapshot);
  if (near.length === 0) return `${ROOM_NAMES[room]}: nobody next door.`;
  const names = near.map((n) => `${GUEST_NAMES[n.guest]} (${n.asleep ? 'asleep' : 'awake'})`).join(' and ');
  const awake = near.filter((n) => !n.asleep).map((n) => GUEST_NAMES[n.guest]);
  const base = `${ROOM_NAMES[room]}: next to ${names}.`;
  if (guest === 'tofu') return `${base} Big laughs may wake ${near.map((n) => GUEST_NAMES[n.guest]).join(' and ')}.`;
  if (awake.length === 0) return `${base} Sleepers next door are soothing.`;
  if (awake.length === 1 && awake[0] === 'Tofu') return `${base} Tofu's jokes travel through walls.`;
  return base;
}
