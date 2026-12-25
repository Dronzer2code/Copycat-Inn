import type { CopyFace, GameEvent, GuestId, NightResult, RoomId } from '../shared/contracts.ts';
import { feltPiano, glide, musicBox, puff, thump } from './instruments.ts';
import type { Mixer } from './mixer.ts';
import { DOOR_PAN, panOf } from './place.ts';
import { speak } from './voices.ts';

/** Two notes per face, always the same, so that Mochi's game can also be played by ear. All fit F major. */
const FACE_TUNE: Record<CopyFace, readonly number[]> = {
  smile: [84, 89], blink: [86, 86], breath: [77, 81], eyesClosed: [81, 74],
};
const STEPS: Record<GuestId, { everyS: number; hz: number; level: number }> = {
  pip: { everyS: 0.17, hz: 190, level: 0.08 },
  bramble: { everyS: 0.46, hz: 74, level: 0.24 },
  olive: { everyS: 0.3, hz: 150, level: 0.09 },
  tofu: { everyS: 0.34, hz: 125, level: 0.12 },
  mochi: { everyS: 0.22, hz: 165, level: 0.09 },
};

/** Every short sound in the game, one per event. */
export class Effects {
  private readonly m: Mixer;
  private readonly roomOf = new Map<GuestId, RoomId>();
  private stepS = 0;
  private left = false;
  private lastSparkleAt = -1;

  constructor(m: Mixer) { this.m = m; }

  reset(): void { this.roomOf.clear(); }

  private pan(id: GuestId): number { return panOf(this.roomOf.get(id)); }

  handle(e: GameEvent): void {
    const { m } = this;
    const t = m.now + 0.01;
    switch (e.type) {
      case 'knock': return this.knock(t, e.guest);
      case 'roomAssigned': {
        this.roomOf.set(e.guest, e.room);
        const o = { pan: panOf(e.room) };
        glide(m, 'pop', { path: [260, 620], lengthS: 0.09, level: 0.2, partials: [1, 0.15] }, t, o);
        musicBox(m, 77, t + 0.07, 0.1, { bus: 'sfx', ...o });
        musicBox(m, 84, t + 0.17, 0.1, { bus: 'sfx', ...o });
        return;
      }
      case 'arrived': {
        const pan = panOf(e.room);
        thump(m, e.guest === 'bramble' ? 70 : 110, t, e.guest === 'bramble' ? 0.3 : 0.16, 0.22, { pan });
        puff(m, { from: 900, to: 300, lengthS: 0.35, level: 0.12, attackS: 0.03 }, t, { pan });
        speak(m, e.guest, 'hello', t + 0.4, pan);
        return;
      }
      case 'caught': return this.sparkle(t, e.what, this.pan(e.guest));
      case 'uncurled': {
        const pan = this.pan('pip');
        [77, 81, 84, 89].forEach((n, i) => musicBox(m, n, t + i * 0.09, 0.1, { bus: 'sfx', pan }));
        speak(m, 'pip', 'happy', t + 0.42, pan);
        return;
      }
      case 'gagStart': return this.gag(t, e.index);
      case 'gagSurvived': {
        const pan = this.pan('tofu');
        // A small, defeated "oh".
        glide(m, 'tofu', { path: [760, 700, 480], lengthS: 0.35, level: 0.09, partials: [1, 0.5, 0.22, 0.12, 0.05], lowpass: 2600 }, t, { pan });
        [81, 84 + e.index * 2].forEach((n, i) => musicBox(m, n, t + 0.3 + i * 0.12, 0.1, { bus: 'sfx', pan }));
        return;
      }
      case 'gagFailed': speak(m, 'tofu', 'giggle', t + 0.05, this.pan('tofu'), 1.25); return;
      case 'copyShow': this.face(t, e.face, 0.1); return;
      case 'copyOk': {
        const pan = this.pan('mochi');
        [77, 79, 81, 84, 89].slice(0, e.step + 1).slice(-3).forEach((n, i) => musicBox(m, n, t + i * 0.08, 0.1, { bus: 'sfx', pan }));
        speak(m, 'mochi', 'happy', t + 0.26, pan);
        return;
      }
      case 'copyMiss': {
        const pan = this.pan('mochi');
        [81, 77].forEach((n, i) => musicBox(m, n, t + i * 0.16, 0.06, { bus: 'sfx', pan }));
        speak(m, 'mochi', 'giggle', t + 0.1, pan, 0.8);
        return;
      }
      case 'giggleSpread': speak(m, e.to, 'giggle', t + 0.12, this.pan(e.to), 0.8); return;
      case 'drowsy': speak(m, e.guest, 'sleepy', t + 0.2, this.pan(e.guest), 0.9); return;
      case 'stirred': {
        const pan = this.pan(e.guest);
        speak(m, e.guest, 'stir', t, pan);
        puff(m, { from: 500, to: 1100, lengthS: 0.28, level: 0.1, attackS: 0.05 }, t + 0.06, { pan });
        return;
      }
      case 'asleep': {
        const pan = this.pan(e.guest);
        [84, 81, 77, 72].forEach((n, i) => musicBox(m, n, t + 0.1 + i * 0.2, 0.1 - i * 0.012, { bus: 'sfx', pan }));
        speak(m, e.guest, 'sleepy', t + 0.5, pan, 0.6);
        return;
      }
      case 'innHop': return this.hop(t);
      case 'allAsleep': [53, 60, 65, 69, 72, 77].forEach((n, i) => musicBox(m, n + 12, t + 0.4 + i * 0.13, 0.085, { bus: 'sfx' })); return;
      case 'chime': return this.chime(t);
      case 'morning': return this.morning(t, e.result);
    }
  }

  /** Called while somebody is on the way to bed. */
  walk(id: GuestId, room: RoomId | null, progress: number, dtS: number): void {
    const s = STEPS[id];
    this.stepS += dtS;
    if (this.stepS < s.everyS) return;
    this.stepS = 0;
    this.left = !this.left;
    const pan = DOOR_PAN + (panOf(room) - DOOR_PAN) * progress;
    const t = this.m.now + 0.01;
    thump(this.m, s.hz * (this.left ? 1 : 1.12), t, s.level, 0.1, { pan, optional: true });
    puff(this.m, { from: 700, q: 0.7, lengthS: 0.06, level: s.level * 0.4 }, t, { pan, optional: true });
  }

  doorOpened(): void {
    const { m } = this;
    const t = m.now + 0.01;
    const pan = DOOR_PAN;
    glide(m, 'creak', { path: [210, 260, 235, 330], lengthS: 0.4, level: 0.035, partials: [1, 0.6, 0.5, 0.4, 0.3, 0.2], attackS: 0.06, lowpass: 1500 }, t, { pan });
    // A breath of the storm, then the shop bell.
    puff(m, { from: 420, to: 260, lengthS: 0.9, level: 0.2, attackS: 0.15 }, t + 0.05, { pan });
    musicBox(m, 89, t + 0.16, 0.06, { bus: 'sfx', pan });
    musicBox(m, 93, t + 0.27, 0.05, { bus: 'sfx', pan });
  }

  /** Lights Out: four falling steps towards sleep. */
  countdown(step: number): void {
    const note = [77, 74, 72, 69][step] ?? 69;
    const t = this.m.now + 0.01;
    feltPiano(this.m, note, t, 0.13, 1.8, { bus: 'sfx', wet: 0.5 });
    musicBox(this.m, note + 12, t + 0.02, 0.03, { bus: 'sfx', wet: 0.5 });
  }

  yawn(id: GuestId): void { speak(this.m, id, 'sleepy', this.m.now + 0.01, this.pan(id), 0.7); }

  bird(): void {
    const { m } = this;
    const pan = m.rng() * 1.2 - 0.6;
    const base = 2300 + m.rng() * 900;
    let at = m.now + 0.02;
    for (let i = 2 + Math.floor(m.rng() * 3); i > 0; i--) {
      const up = m.rng() < 0.6 ? 1.25 : 0.82;
      glide(m, 'bird', { path: [base, base * up, base * 1.05], lengthS: 0.09, level: 0.022, partials: [1, 0.05] }, at, { pan, wet: 0.6, optional: true });
      at += 0.12 + m.rng() * 0.08;
    }
  }

  private knock(t: number, id: GuestId): void {
    const big = id === 'bramble';
    // Each guest knocks at their own size and speed; Tofu cannot resist a rhythm.
    const beats = id === 'tofu' ? [0, 0.24, 0.36, 0.48, 0.72] : big ? [0, 0.34, 0.68] : [0, 0.17, 0.34];
    for (const b of beats) {
      thump(this.m, big ? 95 : 165, t + b, big ? 0.38 : 0.24, 0.13, { pan: DOOR_PAN });
      puff(this.m, { from: big ? 500 : 950, q: 1.4, lengthS: 0.05, level: 0.22 }, t + b, { pan: DOOR_PAN });
    }
  }

  private sparkle(t: number, what: CopyFace, pan: number): void {
    const { m } = this;
    if (what === 'blink') {
      for (const [at, hz] of [[0, 1150], [0.07, 900]] as const) {
        glide(m, 'tick', { path: [hz, hz * 0.8], lengthS: 0.035, level: 0.09, partials: [1, 0.3], attackS: 0.002 }, t + at, { pan });
      }
    }
    // Many catches close together share one sparkle, or it would turn into a slot machine.
    if (t - this.lastSparkleAt < 0.6) return;
    this.lastSparkleAt = t;
    const notes = { smile: [89, 93, 96], blink: [96], breath: [84, 89], eyesClosed: [84, 81] }[what];
    notes.forEach((n, i) => musicBox(m, n, t + 0.03 + i * 0.07, 0.038, { bus: 'sfx', pan, wet: 0.5, optional: true }));
  }

  private face(t: number, face: CopyFace, level: number): void {
    const { m } = this;
    const pan = this.pan('mochi');
    FACE_TUNE[face].forEach((n, i) => musicBox(m, n, t + i * 0.16, level, { bus: 'sfx', pan }));
    if (face === 'breath') puff(m, { from: 350, to: 1100, lengthS: 0.8, level: 0.09, attackS: 0.5 }, t, { pan });
    else speak(m, 'mochi', 'hello', t + 0.34, pan, 0.6);
  }

  /** Tofu trying not to laugh at its own joke, which is the hardest part to sit through. */
  snicker(): void {
    const { m } = this;
    const t = m.now + 0.01;
    const o = { pan: this.pan('tofu') };
    puff(m, { from: 1500, to: 700, q: 1.2, lengthS: 0.22, level: 0.1, attackS: 0.02 }, t, o);
    [0.2, 0.31, 0.44, 0.75].forEach((at, i) => {
      const hz = 700 + (i % 2) * 90 + m.rng() * 40;
      glide(m, 'tofu', { path: [hz, hz * 1.2, hz], lengthS: 0.08, level: 0.08, partials: [1, 0.5, 0.22, 0.12, 0.05], lowpass: 1100 }, t + at, o);
    });
  }

  /** Three jokes, each sillier than the last. */
  private gag(t: number, index: number): void {
    const { m } = this;
    const o = { pan: this.pan('tofu') };
    const spring = (at: number, hz: number, level: number): void =>
      glide(m, 'boing', { path: [hz, hz * 2.1, hz * 1.6], lengthS: 0.5, level, partials: [1, 0.4, 0.25, 0.1], vibratoHz: 17, vibratoCents: 170, lowpass: 1800 }, t + at, o);
    if (index === 0) {
      spring(0, 150, 0.17);
      speak(m, 'tofu', 'happy', t + 0.55, o.pan);
    } else if (index === 1) {
      // Slide whistle up, a suspicious pause, and all the way down.
      glide(m, 'whistle', { path: [520, 1500], lengthS: 0.6, level: 0.085, partials: [1, 0.08, 0.04], vibratoHz: 7, vibratoCents: 35, attackS: 0.04 }, t, o);
      glide(m, 'whistle', { path: [1500, 380], lengthS: 0.8, level: 0.085, partials: [1, 0.08, 0.04], vibratoHz: 7, vibratoCents: 35, attackS: 0.04 }, t + 1, o);
      thump(m, 90, t + 1.85, 0.24, 0.2, o);
      speak(m, 'tofu', 'happy', t + 2.15, o.pan);
    } else {
      // A very proud fanfare on a comb and paper, a wrong last note, then everything falls over.
      const kazoo = [1, 0.8, 0.7, 0.6, 0.45, 0.35, 0.2, 0.12];
      ([[0, 349, 0.14], [0.17, 349, 0.14], [0.34, 349, 0.14], [0.51, 466, 0.42], [1.05, 494, 0.75]] as const).forEach(([at, hz, lengthS]) =>
        glide(m, 'kazoo', { path: [hz * 0.96, hz, hz], lengthS, level: 0.055, partials: kazoo, vibratoHz: 6, vibratoCents: 30, lowpass: 2600, attackS: 0.03 }, t + at, o));
      spring(1.95, 110, 0.19);
      [0, 0.13, 0.3].forEach((d, i) => thump(m, 150 - i * 25, t + 2.4 + d, 0.18, 0.16, o));
      speak(m, 'tofu', 'happy', t + 3, o.pan);
    }
  }

  private hop(t: number): void {
    const { m } = this;
    glide(m, 'boing', { path: [90, 240], lengthS: 0.22, level: 0.2, partials: [1, 0.4, 0.25, 0.1], lowpass: 900 }, t);
    thump(m, 52, t + 0.32, 0.42, 0.35);
    puff(m, { from: 260, lengthS: 0.35, level: 0.22, attackS: 0.006 }, t + 0.32);
    // All the cups on the pantry shelf.
    for (let i = 0; i < 5; i++) {
      musicBox(m, [101, 98, 103, 96, 100][i]!, t + 0.36 + i * 0.05 + m.rng() * 0.03, 0.03, { bus: 'sfx', pan: 0.45, optional: true });
    }
  }

  private chime(t: number): void {
    const { m } = this;
    // One round bell with a slow bloom; partials of a real small bell, gently out of line.
    ([[1, 0.16, 5], [2.0, 0.07, 3.6], [2.76, 0.035, 2.4], [5.4, 0.012, 1.2]] as const).forEach(([ratio, level, lengthS]) =>
      glide(m, 'bell', { path: [523 * ratio, 523 * ratio], lengthS, level, partials: [1], attackS: 0.008 }, t, { wet: 0.6 }));
    musicBox(m, 77, t + 0.5, 0.06, { bus: 'sfx' });
    musicBox(m, 84, t + 1, 0.05, { bus: 'sfx' });
  }

  private morning(t: number, result: NightResult): void {
    const { m } = this;
    [65, 69, 72, 77, 81].forEach((n, i) => musicBox(m, n, t + i * 0.12, 0.08, { bus: 'sfx' }));
    for (let i = 0; i < result.stars; i++) {
      const at = t + 1 + i * 0.42;
      musicBox(m, [84, 89, 93][i]!, at, 0.12, { bus: 'sfx', pan: (i - 1) * 0.3 });
      musicBox(m, [77, 81, 84][i]!, at + 0.02, 0.07, { bus: 'sfx', pan: (i - 1) * 0.3 });
    }
  }
}
