/** Snow Day: the timer card. It is there when it is wanted and gets out of the way when it is not. */
import type { Settings } from '../shared/contracts.ts';
import type { Intent, StudyModel, StudySettings } from '../app/ports.ts';
import { STUDY_LIMITS } from '../app/study.ts';
import { ICONS } from './art.ts';
import type { IconName } from './art.ts';
import { h, setAttr, setText, svg } from './dom.ts';

const QUIET_AFTER_MS = 5000;
const TITLE = 'Copycat Inn';
const icon = (name: IconName): SVGSVGElement => svg(ICONS[name], 'icon');
const plural = (n: number, word: string): string => `${n} ${word}${n === 1 ? '' : 's'}`;

const STEPPERS: readonly { key: keyof StudySettings; name: string; unit: string }[] = [
  { key: 'focusMin', name: 'Focus', unit: 'min' }, { key: 'breakMin', name: 'Short break', unit: 'min' }, { key: 'rounds', name: 'Rounds', unit: '' },
];

export function studyTitle(m: StudyModel | null): string {
  if (m?.view === 'done') return `Session over · ${TITLE}`;
  if (m?.view !== 'running') return TITLE;
  return `${m.time} ${m.running ? (m.phase === 'focus' ? 'Focus' : 'Break') : 'Paused'}`;
}

function totalText({ focusMin, breakMin, rounds }: StudySettings): string {
  const all = focusMin * rounds + breakMin * (rounds - 1);
  const hours = Math.floor(all / 60), minutes = all % 60;
  return `${[hours ? `${hours} h` : '', minutes ? `${minutes} min` : ''].filter(Boolean).join(' ')} in all`;
}

/** Digits in cells of one width, because the font has none of its own. */
function clockFace(cls: string): { el: HTMLElement; set: (time: string) => void } {
  const el = h(`div.${cls}` as 'div', { 'aria-hidden': 'true' });
  return {
    el,
    set: (time) => {
      while (el.childElementCount > time.length) el.lastElementChild!.remove();
      while (el.childElementCount < time.length) el.append(h('span'));
      [...time].forEach((c, i) => {
        const cell = el.children[i] as HTMLElement;
        setText(cell, c);
        cell.classList.toggle('colon', c === ':');
      });
    },
  };
}

export class StudyPanel {
  readonly root: HTMLElement;
  private readonly act: (intent: Intent) => void;
  private readonly card = h('div.paper.study-card');
  private readonly mini = clockFace('mini');
  private view: StudyModel['view'] | null = null;
  private fill: (m: StudyModel) => void = () => { /* nothing on the card yet */ };
  private settings: Settings;
  private showSound: (() => void) | null = null;
  private quietTimer: ReturnType<typeof setTimeout> | undefined;
  private at = '';

  constructor(act: (intent: Intent) => void, model: StudyModel, settings: Settings) {
    this.act = act;
    this.settings = settings;
    this.root = h('section.screen.snowday', { tabindex: '-1', 'aria-label': 'Snow Day' }, this.card, this.mini.el);
    for (const type of ['pointermove', 'pointerdown', 'keydown', 'wheel'] as const) window.addEventListener(type, this.wake, { passive: true });
    this.update(model);
    this.wake();
  }

  get running(): boolean { return this.view === 'running'; }

  dispose(): void {
    clearTimeout(this.quietTimer);
    for (const type of ['pointermove', 'pointerdown', 'keydown', 'wheel'] as const) window.removeEventListener(type, this.wake);
    document.title = TITLE;
  }

  setSettings(s: Settings): void {
    this.settings = s;
    this.showSound?.();
  }

  /** Any sign of the player brings the controls back for a while. */
  private readonly wake = (e?: Event): void => {
    if (e?.type === 'pointermove') {
      // Browsers also report a move when only the page changed under a resting pointer.
      const { screenX, screenY } = e as PointerEvent;
      const at = `${screenX}/${screenY}`;
      if (at === this.at) return;
      this.at = at;
    }
    this.root.removeAttribute('data-quiet');
    clearTimeout(this.quietTimer);
    this.quietTimer = setTimeout(() => {
      this.root.setAttribute('data-quiet', '');
      // No key may press a button that has faded away. Tab starts again at the first one.
      if (this.root.hasAttribute('data-running') && this.card.contains(document.activeElement)) this.root.focus({ preventScroll: true });
    }, QUIET_AFTER_MS);
  };

  update(m: StudyModel): void {
    if (m.view !== this.view) {
      const hadFocus = this.card.contains(document.activeElement);
      this.view = m.view;
      this.showSound = null;
      this.card.replaceChildren(...{ ready: () => this.ready(), offer: () => this.offer(), running: () => this.timer(), done: () => this.done() }[m.view]());
      setAttr(this.root, 'data-view', m.view);
      if (hadFocus) this.card.querySelector<HTMLElement>('[data-first]')?.focus({ preventScroll: true });
    }
    this.fill(m);
    // Only a running clock may hide its controls.
    setAttr(this.root, 'data-running', m.view === 'running' && m.running ? '' : null);
    setAttr(this.root, 'data-phase', m.phase);
    // Afterwards it fades out with the last time it showed.
    if (m.view === 'running') this.mini.set(m.time);
    const title = studyTitle(m);
    if (document.title !== title) document.title = title;
  }

  private button(cls: string, label: string, intent: Intent, lead?: IconName): HTMLButtonElement {
    return h(`button.${cls}` as 'button', { onclick: () => this.act(intent) }, lead && icon(lead), h('span.label', null, label));
  }

  private first(b: HTMLButtonElement): HTMLButtonElement {
    b.dataset['first'] = '';
    return b;
  }

  // ---------- cards ----------

  private ready(): HTMLElement[] {
    const total = h('p.fine');
    const today = h('p.fine');
    let now: StudySettings;
    const rows = STEPPERS.map(({ key, name, unit }) => {
      const { min, max, step } = STUDY_LIMITS[key];
      const value = h('output', { 'aria-live': 'polite' });
      const knob = (sign: -1 | 1): HTMLButtonElement => h('button.knob', {
        'aria-label': `${sign < 0 ? 'Less' : 'More'}: ${name}`, onclick: () => this.act({ type: 'studySet', patch: { [key]: now[key] + sign * step } }),
      }, sign < 0 ? '−' : '+');
      const less = knob(-1), more = knob(1);
      return {
        el: h('div.stepper', { role: 'group', 'aria-label': name, 'data-key': key }, h('span', null, name), less, value, more),
        fill: () => {
          setText(value, unit ? `${now[key]} ${unit}` : String(now[key]));
          // Still focusable at the end of the range, so the keyboard does not lose its place.
          setAttr(less, 'aria-disabled', now[key] <= min ? 'true' : null);
          setAttr(more, 'aria-disabled', now[key] >= max ? 'true' : null);
        },
      };
    });
    this.fill = (m) => {
      now = m.settings;
      for (const r of rows) r.fill();
      setText(total, totalText(m.settings));
      today.hidden = m.today === 0;
      setText(today, `${plural(m.today, 'focus round')} today`);
    };
    return [
      h('h2', null, 'Snow Day'),
      h('p', null, 'You study, they play. Your camera stays off, so they only pretend to see you.'),
      h('div.steppers', null, ...rows.map((r) => r.el)),
      h('div.study-facts', null, total, today),
      h('div.row', null, this.first(this.button('felt.berry', 'Start', { type: 'studyStart' }, 'play')), this.button('link.dark', 'Front door', { type: 'home' })),
    ];
  }

  private offer(): HTMLElement[] {
    const text = h('p');
    this.fill = (m) => {
      const what = m.phase === 'focus' ? `focus ${m.round} of ${m.settings.rounds}` : 'the break';
      setText(text, m.running ? `The clock kept going. ${m.time} left of ${what}.` : `The clock was paused with ${m.time} left of ${what}.`);
    };
    return [
      h('h2', null, 'Back in the snow?'), text,
      h('div.row', null, this.first(this.button('felt.berry', 'Carry on', { type: 'studyCarryOn' }, 'play')), this.button('link.dark', 'Set a new timer', { type: 'studyAgain' })),
    ];
  }

  private timer(): HTMLElement[] {
    const what = h('h2');
    const face = clockFace('time');
    const spoken = h('span.sr', { role: 'timer', 'aria-live': 'off' });
    const next = h('p.fine');
    const toggle = this.first(this.button('felt.berry', 'Pause', { type: 'studyToggle' }, 'pause'));
    let playing = true;
    this.fill = (m) => {
      setText(what, m.phase === 'focus' ? `Focus ${m.round} of ${m.settings.rounds}` : 'Break');
      face.set(m.time);
      setText(spoken, `${m.time} left`);
      setText(next, m.welcomeBack ? 'Welcome back. This part waits until you are ready.'
        : !m.running ? 'Paused. The snow can wait.'
        : m.phase === 'break' ? `Then focus ${m.round + 1} of ${m.settings.rounds}`
        : m.round === m.settings.rounds ? 'The last one' : `Then a ${m.settings.breakMin} minute break`);
      if (playing !== m.running) {
        playing = m.running;
        setText(toggle.querySelector<HTMLElement>('.label')!, playing ? 'Pause' : m.welcomeBack ? 'Start' : 'Resume');
        toggle.querySelector('.icon')!.replaceWith(icon(playing ? 'pause' : 'play'));
      }
    };
    return [
      what, face.el, spoken, next,
      h('div.row', null, toggle, this.button('link.dark', 'Skip', { type: 'studySkip' }, 'skip'), this.button('link.dark', 'End', { type: 'studyEnd' })),
      this.sound(),
    ];
  }

  private sound(): HTMLElement {
    const mute = h('button.mute', { onclick: () => this.act({ type: 'settings', patch: { muted: !this.settings.muted } }) });
    const volume = h('input', {
      type: 'range', min: '0', max: '100', step: '5', 'aria-label': 'Music volume',
      // Moving the slider of a muted inn means that music is wanted.
      oninput: () => this.act({ type: 'settings', patch: { volume: Number(volume.value) / 100, muted: false } }),
    });
    let muted: boolean | null = null;
    this.showSound = () => {
      const s = this.settings;
      const value = String(Math.round(s.volume * 100));
      if (volume.value !== value) volume.value = value;
      if (muted === s.muted) return;
      muted = s.muted;
      mute.replaceChildren(icon(muted ? 'muted' : 'sound'));
      setAttr(mute, 'aria-label', muted ? 'Turn the sound on' : 'Mute');
      setAttr(mute, 'title', muted ? 'Turn the sound on (M)' : 'Mute (M)');
    };
    this.showSound();
    return h('div.study-sound', null, mute, volume);
  }

  private done(): HTMLElement[] {
    const text = h('p');
    const today = h('p.fine');
    this.fill = ({ finished, today: count }) => {
      const parts = finished ? [finished.rounds ? plural(finished.rounds, 'round') : '', plural(finished.minutes, 'minute')] : [];
      setText(text, `${parts.filter(Boolean).join(', ')}. The snowman thanks you.`);
      today.hidden = count === 0;
      setText(today, `${plural(count, 'focus round')} today`);
    };
    return [
      h('h2', null, 'Mittens off'), text, today,
      h('div.row', null, this.first(this.button('felt.berry', 'Again', { type: 'studyAgain' }, 'clock')), this.button('felt.honey', 'Front door', { type: 'home' }, 'door')),
    ];
  }
}
