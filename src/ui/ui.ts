/** The DOM layer. Builds one screen at a time and patches it per frame. */
import { TUNING } from '../sim/tuning.ts';
import { NIGHT_GUESTS } from '../shared/contracts.ts';
import type { GuestId, NightId, NightResult, RoomId, ScreenId, Settings, SignalState } from '../shared/contracts.ts';
import type {
  Dialog, FeedbackTone, Intent, LightsOutModel, Need, NightModel, PawInput, ScreenContext, SetupModel, StudyModel, UiPort,
} from '../app/ports.ts';
import { GUEST_NAMES, neighbourNote, neighboursOf, ROOM_NAMES } from '../app/guide.ts';
import { isUnlocked } from '../app/save.ts';
import { ICONS, KEEPSAKES, mirrorFace, portrait } from './art.ts';
import type { IconName, Mood } from './art.ts';
import { CONSENT, FAILURES, HILLS, NOT_MEDICAL, SETUP } from './copy.ts';
import { h, setAttr, setText, setVar, svg } from './dom.ts';
import { StudyPanel } from './study.ts';

type Act = (intent: Intent) => void;
const NIGHTS: readonly NightId[] = [1, 2, 3];
const RACK: readonly RoomId[] = ['moon', 'quilt', 'attic', 'hearth', 'pantry'];
const ALL_GUESTS: readonly GuestId[] = ['pip', 'bramble', 'olive', 'tofu', 'mochi'];
const STAR_RULES = TUNING.stars;
const FEEDBACK_MS = 2400;

const icon = (name: IconName, cls = 'icon'): SVGSVGElement => svg(ICONS[name], cls);
const face = (id: GuestId, mood: Mood = 'awake', cls = 'face'): SVGSVGElement => svg(portrait(id, mood), cls);

function stars(count: number): HTMLElement {
  const row = h('span.stars', { role: 'img', 'aria-label': `${count} of 3 stars` });
  for (let i = 1; i <= 3; i++) row.append(icon('star', i <= count ? 'star on' : 'star'));
  return row;
}

/** A small landscape drawn from the saved breath skyline. */
function skylineArt(values: readonly number[]): SVGSVGElement {
  const n = Math.max(2, values.length);
  const pts = Array.from({ length: n }, (_, i) => [(i / (n - 1)) * 200, 47 - (values[i] ?? 0) * 30] as const);
  const ridge = pts.slice(1).map(([x, y], i) => { const [px, py] = pts[i]!; const m = (px + x) / 2; return `C${m.toFixed(1)} ${py.toFixed(1)} ${m.toFixed(1)} ${y.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`; }).join(' ');
  return svg(`<svg viewBox="0 8 200 44" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><rect width="200" height="60" fill="#f6cfa6"/><circle cx="156" cy="20" r="9" fill="#fff1cf"/><path d="M0 60 L0 ${pts[0]![1].toFixed(1)} ${ridge} L200 60z" fill="#7284ad" stroke="#eaf1fa" stroke-width="2.4" stroke-linejoin="round"/><path d="M0 60 V49 q50-7 100-1 t100-3 v15z" fill="#eaf1fa"/></svg>`, 'skyline');
}

/** Felt letters, each cut and sewn on by hand. */
function logo(): SVGSVGElement {
  const letters: [string, number, number, number, string][] = [
    ['C', 48, 92, -6, '#fbebd3'], ['o', 106, 95, 4, '#ffc978'], ['p', 157, 90, -3, '#fbebd3'], ['y', 207, 93, 5, '#f2a3a0'],
    ['c', 253, 90, -4, '#fbebd3'], ['a', 300, 94, 3, '#ffc978'], ['t', 341, 90, -5, '#fbebd3'],
    ['I', 212, 182, -4, '#f2a3a0'], ['n', 254, 184, 4, '#fbebd3'], ['n', 306, 181, -3, '#ffc978'],
  ];
  const layer = (attrs: string, dy = 0): string => letters.map(([c, x, y, r, fill]) =>
    `<text x="${x}" y="${y + dy}" transform="rotate(${r} ${x} ${y})" text-anchor="middle" ${attrs.replace('FILL', fill)}>${c}</text>`).join('');
  return svg(`<svg viewBox="0 0 380 206" role="img" aria-label="Copycat Inn">
    <g stroke-linejoin="round" stroke-linecap="round">
      <path d="M83 57 L85 33 L103 47z M112 47 L131 35 L131 59z" fill="#5a3524" stroke="#5a3524" stroke-width="13"/>
      ${layer('fill="#3a2119" stroke="#3a2119" stroke-width="19"', 6)}
      ${layer('fill="#5a3524" stroke="#5a3524" stroke-width="18"')}
      <path d="M85 55 L87 38 L101 48z M113 48 L128 40 L129 57z" fill="#ffc978" stroke="#ffc978" stroke-width="4"/>
      <path d="M89 51 L90 44 L96 48.500z M118 49 L125 45 L125 52z" fill="#f2a3a0"/>
      ${layer('fill="FILL" stroke="FILL" stroke-width="8"')}
      ${layer('fill="none" stroke="#96603c" stroke-width="4.4" stroke-dasharray="6 5" stroke-linecap="butt"')}
      ${layer('fill="FILL"')}
    </g>
    <g transform="translate(74 116) rotate(-14) scale(1.150)" color="#c8505a"><g fill="#5a3524" stroke="#5a3524" stroke-width="9" stroke-linejoin="round">${PAW}</g><g fill="#c8505a">${PAW}</g></g>
  </svg>`, 'logo');
}
const PAW = '<path d="M24 23 c7 0 13 7 13 13 c0 5-4 6-7 5 c-4-1.500-8-1.500-12 0 c-3 1-7 0-7-5 c0-6 6-13 13-13z"/><ellipse cx="10" cy="21" rx="4.200" ry="5.600"/><ellipse cx="38" cy="21" rx="4.200" ry="5.600"/><ellipse cx="18.500" cy="12" rx="4.400" ry="6.200"/><ellipse cx="29.500" cy="12" rx="4.400" ry="6.200"/>';

export class Ui implements UiPort {
  private readonly act: Act;
  private readonly stage = h('main.stage', { tabindex: '-1' });
  private readonly modal = h('div.modal');
  private readonly badge = h('div.badge');
  private gain = '1.0';
  private readonly toasts = h('div.toasts', { 'aria-hidden': 'true' });
  private readonly live = h('div.sr', { role: 'status', 'aria-live': 'polite' });
  private readonly dim = h('div.dim');

  private night: NightHud | null = null;
  private study: StudyPanel | null = null;
  private setupView: { root: HTMLElement; update: (m: SetupModel, s: MediaStream | null) => void } | null = null;
  private lights: ((m: LightsOutModel) => void) | null = null;
  private postcardNote: HTMLElement | null = null;
  private source: 'none' | 'camera' | 'paw' | null = null;
  private mirror: { mouth: SVGPathElement; eyes: SVGPathElement; root: HTMLElement } | null = null;
  private settings: Settings = { muted: false, volume: 0.7, reducedMotion: false };
  private focusBefore: Element | null = null;
  private liveFlip = false;
  private opened = false;

  constructor(root: HTMLElement, act: Act) {
    this.act = act;
    root.append(this.dim, this.stage, this.toasts, this.modal, this.badge, this.live);
    // A clicked button would keep the focus and swallow Space, which is a breath in Paw Mode and Pause on a Snow Day. Keyboard presses have detail 0.
    root.addEventListener('click', (e) => {
      if ((this.night || this.study?.running) && e.detail > 0 && e.target instanceof Element) e.target.closest('button')?.blur();
    });
    // The torn-paper edge used by .paper in style.css.
    root.append(svg('<svg width="0" height="0" aria-hidden="true" class="defs"><filter id="torn" x="-4%" y="-4%" width="108%" height="108%"><feTurbulence type="fractalNoise" baseFrequency=".014" numOctaves="2" seed="11"/><feDisplacementMap in="SourceGraphic" scale="11" xChannelSelector="R" yChannelSelector="G"/></filter></svg>'));
  }

  // ---------- small builders ----------

  private button(cls: string, label: string, intent: Intent, lead?: IconName, note?: string): HTMLButtonElement {
    return h(`button.${cls}` as 'button', { onclick: () => this.act(intent) },
      lead && icon(lead), h('span.label', null, label, note ? h('small', null, note) : null));
  }

  private iconButton(name: IconName, label: string, intent: Intent, hint?: string): HTMLButtonElement {
    return h('button.peg', { 'aria-label': label, title: hint ? `${label} (${hint})` : label, onclick: () => this.act(intent) }, icon(name));
  }

  // ---------- screens ----------

  setScreen(screen: ScreenId, ctx: ScreenContext): void {
    this.night = null;
    this.study?.dispose();
    this.study = null;
    this.setupView = null;
    this.lights = null;
    this.postcardNote = null;
    document.body.dataset['screen'] = screen;
    this.toasts.replaceChildren();
    const el = {
      title: () => this.title(ctx),
      consent: () => this.consent(ctx),
      setup: () => this.setupScreen(),
      night: () => this.nightScreen(ctx),
      lightsOut: () => this.lightsOutScreen(),
      morning: () => this.morning(ctx),
      guestbook: () => this.guestbook(ctx),
      snowday: () => (this.study = new StudyPanel(this.act, ctx.study, this.settings)).root,
    }[screen]();
    this.stage.replaceChildren(el);
    const first = el.querySelector<HTMLElement>('[data-first]');
    // The very first screen leaves the focus alone: nothing has been pressed yet.
    if (!this.modal.firstChild && this.opened) (first ?? this.stage).focus({ preventScroll: true });
    this.opened = true;
  }

  private title(ctx: ScreenContext): HTMLElement {
    const camera = this.button('felt.berry.big', 'Play with my camera', { type: 'playCamera' }, 'camera', ctx.online ? 'on your own computer' : ctx.cameraSupported ? 'smile, blink and breathe' : 'needs Chrome or Edge');
    camera.dataset['first'] = '';
    const nights = h('div.windows', { role: 'group', 'aria-label': 'Choose a night' });
    for (const n of NIGHTS) {
      const open = isUnlocked(ctx.save, n);
      const record = ctx.save.nights[n];
      nights.append(h('button.window', {
        disabled: !open, 'aria-pressed': String(ctx.night === n),
        'aria-label': `Night ${n}${record ? `, ${record.stars} of 3 stars` : open ? '' : ', opens after the night before'}`,
        onclick: () => this.act({ type: 'pickNight', night: n }),
      }, h('span.pane'), h('span.window-name', null, `Night ${n}`), record ? stars(record.stars) : h('span.window-note', null, open ? 'ready' : 'dark')));
    }
    return h('section.screen.title', { 'aria-label': 'Front door' },
      h('div.title-col', null,
        h('h1', null, logo()),
        h('p.tagline', null, 'Five sleepless animals. They catch whatever your face and breath do.'),
        h('div.choices', null, camera, this.button('felt.moss', 'Play in Paw Mode', { type: 'playPaw' }, 'paw', 'keyboard or touch, no camera'),
          this.button('snow-entry', 'Snow Day', { type: 'snowday' }, 'clock', 'study timer with lofi')),
        nights,
        h('div.links', null,
          this.button('link', 'Guestbook', { type: 'guestbook' }, 'book'),
          this.button('link', 'Settings', { type: 'openSettings' }, 'gear'))));
  }

  private consent(ctx: ScreenContext): HTMLElement {
    const agree = this.button('felt.berry', 'Turn on my camera', { type: 'agree' }, 'camera');
    agree.dataset['first'] = '';
    const noKey = ctx.health && !ctx.health.hasKey;
    return h('section.screen.middle', { 'aria-labelledby': 'consent-h' },
      h('div.paper.consent', null,
        h('h2', { id: 'consent-h' }, 'Before the camera wakes up'),
        h('ul.facts', null, ...CONSENT.map((c) => h('li', null, icon(c.icon), h('div', null, h('h3', null, c.title), h('p', null, c.text))))),
        h('p.fine', null, NOT_MEDICAL),
        noKey ? h('p.notice', { role: 'note' }, 'No Presage API key was found on the server, so the camera cannot start yet. Paw Mode works right now.') : null,
        h('div.row', null, agree,
          this.button('felt.moss', ctx.nightWaits ? 'Carry on in Paw Mode' : 'Play without a camera', { type: 'playPaw' }, 'paw'),
          this.button('link.dark', ctx.nightWaits ? 'Back to the night' : 'Back', { type: 'decline' }))));
  }

  private setupScreen(): HTMLElement {
    const video = h('video.preview', { playsinline: true, 'aria-label': 'Your camera, mirrored' });
    video.muted = true;
    const title = h('h2');
    const text = h('p.setup-text', { 'aria-live': 'polite' });
    const thread = h('div.thread');
    const pip = h('div.setup-pip', { 'aria-hidden': 'true' }, face('pip'));
    const skip = this.button('link.dark', 'Skip this step', { type: 'skipStep' });
    skip.hidden = true;
    const root = h('section.screen.setup', { 'aria-label': 'Camera setup' },
      h('div.mirror-frame', null, video, h('div.mirror-wait', null, icon('camera'))),
      h('div.paper.setup-note', null, pip, h('div', null, title, text, thread,
        h('div.row', null, skip, this.button('link.dark', 'Use Paw Mode instead', { type: 'playPaw' })))));
    let mood: Mood = 'awake';
    this.setupView = {
      root,
      update: (m, stream) => {
        if (video.srcObject !== stream) {
          video.srcObject = stream;
          if (stream) void video.play().catch(() => { /* the preview is a nicety */ });
        }
        setAttr(root, 'data-step', m.step);
        setAttr(root, 'data-live', stream ? '' : null);
        setText(title, SETUP[m.step].title);
        setText(text, m.hint ?? SETUP[m.step].text);
        setVar(thread, '--p', m.progress.toFixed(2));
        setText(skip.querySelector('.label')!, m.step === 'find' ? 'Start anyway' : 'Skip this step');
        skip.hidden = !m.canSkip;
        const next: Mood = m.step === 'smile' && m.progress > 0.35 ? 'smile' : 'awake';
        if (next !== mood) {
          mood = next;
          pip.replaceChildren(face('pip', mood));
        }
      },
    };
    return root;
  }

  setSetup(model: SetupModel, stream: MediaStream | null): void {
    this.setupView?.update(model, stream);
  }

  private nightScreen(ctx: ScreenContext): HTMLElement {
    this.night = new NightHud(this.act, ctx, this.button('felt.berry.knock', 'Open the door', { type: 'openDoor' }, 'door'),
      this.iconButton('pause', 'Pause', { type: 'pause' }, 'Esc'));
    return this.night.root;
  }

  setNight(model: NightModel): void {
    this.night?.update(model);
  }

  private lightsOutScreen(): HTMLElement {
    const title = h('h2');
    const text = h('p');
    const thread = h('div.thread.light');
    const hold = h('button.felt.dusk', null, icon('eyesClosed'), h('span.label', null, 'Hold to close your eyes', h('small', null, 'or hold Space')));
    holdable(hold, (on) => this.act({ type: 'holdEyes', on }));
    const root = h('section.screen.lights', { 'aria-label': 'Lights out' }, h('div.lights-text', null, title, text), h('div.lights-hold', null, thread, hold));
    this.lights = (m) => {
      setAttr(root, 'data-phase', m.phase);
      setText(title, { close: 'Lights out', wait: 'Shhh…', open: 'Good morning' }[m.phase]);
      setText(text, {
        close: m.unseen ? 'The inn cannot see you just now. Rest anyway, the chime will come.'
          : 'Everyone is asleep. Close your eyes until the chime, about four seconds.',
        wait: 'Stay like that. Listen for the chime.',
        open: m.paw ? 'Let go to open your eyes.' : 'Open your eyes.',
      }[m.phase]);
      setVar(thread, '--p', m.progress.toFixed(2));
    };
    return root;
  }

  setStudy(model: StudyModel): void {
    this.study?.update(model);
  }

  setLightsOut(model: LightsOutModel): void {
    this.lights?.(model);
  }

  private morning(ctx: ScreenContext): HTMLElement {
    const r = ctx.result;
    const next = ctx.night < 3
      ? this.button('felt.berry', `On to night ${ctx.night + 1}`, { type: 'nextNight' }, 'door')
      : this.button('felt.berry', 'Read the guestbook', { type: 'guestbook' }, 'book');
    next.dataset['first'] = '';
    this.postcardNote = h('p.fine', { role: 'status' });
    return h('section.screen.morning', { 'aria-labelledby': 'morning-h' },
      h('div.paper.morning-card', null,
        h('h2', { id: 'morning-h' }, ctx.night === 3 ? 'The whole inn slept' : 'Everyone slept in'),
        r ? this.reasons(r) : null,
        r && r.keepsakes.length > 0
          ? h('div.keeps', null, h('span.hand', null, r.keepsakes.length < NIGHT_GUESTS[r.night].length ? 'From guests who slept right through' : 'Left on the pillows'),
            h('ul', null, ...r.keepsakes.map((g) => h('li', { title: `${GUEST_NAMES[g]} left ${KEEPSAKES[g].name}` }, svg(KEEPSAKES[g].art), h('span.sr', null, `${GUEST_NAMES[g]} left ${KEEPSAKES[g].name}`)))))
          : null,
        h('p.hand', null, ctx.save.nights[ctx.night]?.skyline.length
          ? HILLS[ctx.breathFrom] : 'No breath was recorded last night, so these are ordinary hills.'),
        h('div.row', null, next, this.button('felt.honey', 'Save postcard', { type: 'savePostcard' }, 'card')),
        this.postcardNote,
        h('div.row.quiet', null,
          ctx.night < 3 ? this.button('link.dark', 'Guestbook', { type: 'guestbook' }) : this.button('link.dark', 'Play night 1 again', { type: 'nextNight' }),
          this.button('link.dark', 'Front door', { type: 'home' }))));
  }

  /** Each star says what it was for, or what would earn it next time. */
  private reasons(r: NightResult): HTMLElement {
    const beside = STAR_RULES.goodNeighbours[r.night], giggles = STAR_RULES.strayGiggles[r.night];
    const cosy = r.goodNeighbours >= beside, quiet = r.strayGiggles <= giggles;
    const nodded = `${r.goodNeighbours || 'No one'} nodded off beside a sleeper`;
    const heard = r.strayGiggles === 0 ? 'Not one stray giggle' : r.strayGiggles === 1 ? 'One stray giggle' : `${r.strayGiggles} stray giggles`;
    const rows: [boolean, string][] = [
      [true, 'Everyone fell asleep'],
      [cosy, cosy ? nodded : `${nodded}. Try for ${beside}.`],
      [quiet, quiet ? heard : `${heard}. Try for ${giggles} or fewer.`],
    ];
    return h('ul.reasons', { 'aria-label': `${r.stars} of 3 stars` }, ...rows.map(([on, text]) =>
      h('li', null, icon('star', on ? 'star on' : 'star'), h('span', null, text), h('span.sr', null, on ? ' (star earned)' : ' (no star)'))));
  }

  postcard(state: 'busy' | 'saved' | 'failed'): void {
    if (!this.postcardNote) return;
    setText(this.postcardNote, {
      busy: 'Licking the stamp…', saved: 'Saved with your downloads.', failed: 'The postcard smudged. Please try again.',
    }[state]);
  }

  private guestbook(ctx: ScreenContext): HTMLElement {
    const { save } = ctx;
    const kept = new Set(NIGHTS.flatMap((n) => save.nights[n]?.keepsakes ?? []));
    const page = (n: NightId): HTMLElement => {
      const rec = save.nights[n];
      const open = isUnlocked(save, n);
      return h('article.entry', null,
        h('header', null, h('h3', null, `Night ${n}`), rec ? stars(rec.stars) : null),
        rec ? skylineArt(rec.skyline) : h('div.skyline.empty', null, open ? 'No one has slept here yet' : 'Still snowed in'),
        this.withDisabled(this.button('link.dark', rec ? 'Host it again' : 'Host this night', { type: 'replayNight', night: n }), !open));
    };
    const back = this.button('felt.berry', 'Close the book', { type: 'home' }, 'door');
    back.dataset['first'] = '';
    return h('section.screen.middle', { 'aria-labelledby': 'book-h' },
      h('div.book', null,
        h('div.leaf.left', null, h('h2', { id: 'book-h' }, 'Guestbook'), page(1), page(2)),
        h('div.leaf.right', null, page(3),
          h('div.shelf', null, h('h3', null, 'Keepsakes'),
            h('ul', null, ...ALL_GUESTS.map((g) => kept.has(g)
              ? h('li', { title: `From ${GUEST_NAMES[g]}: ${KEEPSAKES[g].name}` }, svg(KEEPSAKES[g].art), h('span', null, GUEST_NAMES[g]))
              : h('li.missing', null, h('i', { 'aria-hidden': 'true' }, '?'), h('span', null, GUEST_NAMES[g]))))),
          h('div.row', null, back))));
  }

  private withDisabled(b: HTMLButtonElement, off: boolean): HTMLButtonElement {
    b.disabled = off;
    return b;
  }

  // ---------- dialogs ----------

  setDialog(dialog: Dialog | null, ctx: ScreenContext): void {
    const open = this.modal.firstChild !== null;
    if (!open && dialog) this.focusBefore = document.activeElement;
    this.stage.inert = dialog !== null;
    document.body.toggleAttribute('data-dialog', dialog !== null);
    if (!dialog) {
      this.modal.replaceChildren();
      const back = this.focusBefore instanceof HTMLElement && this.focusBefore.isConnected ? this.focusBefore : null;
      (this.night ? this.stage : back ?? this.stage).focus({ preventScroll: true });
      this.focusBefore = null;
      return;
    }
    const content = this.dialogContent(dialog, ctx);
    const sheet = h(`div.paper.sheet.${dialog.kind}`, { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'dialog-h' }, ...content);
    this.modal.replaceChildren(sheet);
    (sheet.querySelector<HTMLElement>('[data-first]') ?? sheet.querySelector<HTMLElement>('button'))?.focus({ preventScroll: true });
  }

  private dialogContent(dialog: Dialog, ctx: ScreenContext): HTMLElement[] {
    const head = (text: string): HTMLElement => h('h2', { id: 'dialog-h' }, text);
    const first = (b: HTMLButtonElement): HTMLButtonElement => { b.dataset['first'] = ''; return b; };
    const cameraOffChoices = (d: Extract<Dialog, { kind: 'cameraOff' }>): HTMLButtonElement[] => {
      if (d.then === 'menu') return [first(this.button('felt.berry', 'All right', { type: 'resume' }, 'door'))];
      const paw = this.button('felt.moss', d.then === 'night' ? 'Carry on in Paw Mode' : 'Play in Paw Mode', { type: 'playPaw' }, 'paw');
      const camera = this.button('felt.berry', 'Turn the camera back on', { type: 'retryCamera' }, 'camera');
      const leave = this.button('link.dark', 'Leave for the front door', { type: 'home' });
      // Someone who pressed Stop wants to play without it. Someone who only looked away wants it back.
      return d.away ? [first(camera), paw, leave] : [first(paw), camera, leave];
    };
    switch (dialog.kind) {
      case 'pause':
        return [
          h('div.pause-side', null, head('Taking a breather'), h('p', null, 'The night waits for you.'), h('div.stack', null,
            first(this.button('felt.berry', 'Back to the inn', { type: 'resume' }, 'door')),
            this.button('felt.honey', 'Settings', { type: 'openSettings' }, 'gear'),
            ctx.paw ? this.button('felt.moss', 'Use my camera', { type: 'retryCamera' }, 'camera')
              : this.button('felt.moss', 'Switch to Paw Mode', { type: 'playPaw' }, 'paw'),
            this.button('link.dark', 'Leave for the front door', { type: 'home' }))),
          this.howTo(ctx.paw),
        ];
      case 'settings': return this.settingsContent(head, first);
      case 'cameraOff':
        return [
          head('The camera is off'),
          h('p', null, [
            dialog.away ? 'You were away for a while, so the inn turned your camera off.' : '',
            dialog.then === 'night' ? 'Your night is right where you left it.' : '',
          ].join(' ').trim()),
          h('div.stack', null, ...cameraOffChoices(dialog)),
        ];
      case 'failure': {
        const f = FAILURES[dialog.reason];
        const retry = this.button('felt.berry', 'Try the camera again', { type: 'retryCamera' }, 'camera');
        const paw = this.button('felt.moss', 'Play in Paw Mode', { type: 'playPaw' }, 'paw');
        return [
          head(f.title), h('p', null, f.text),
          h('div.stack', null, ...(f.retry ? [first(retry), paw] : [first(paw)]), this.button('link.dark', 'Leave for the front door', { type: 'home' })),
        ];
      }
      case 'gpuLost':
        return [
          head('The lanterns flickered'),
          h('p', null, 'The graphics driver took a break. The inn usually comes back by itself. If not, reload the page.'),
          h('div.stack', null, first(this.button('felt.berry', 'Reload', { type: 'reload' }))),
        ];
      case 'endStudy':
        return [
          head('Stop in the middle?'), h('p', null, 'This focus is not over yet. Its minutes still count, the round does not.'),
          h('div.stack', null, first(this.button('felt.berry', 'Keep going', { type: 'studyKeep' }, 'play')), this.button('felt.honey', 'End the session', { type: 'studyEndNow' }, 'door')),
        ];
      case 'fatal':
        return [
          head('The inn could not open'), h('p', null, dialog.detail),
          h('div.stack', null, first(this.button('felt.berry', 'Reload', { type: 'reload' }))),
        ];
    }
  }

  private howTo(paw: boolean): HTMLElement {
    const rows: [string, string][] = paw
      ? [['Space', 'hold to breathe in, let go to breathe out'], ['S', 'hold to smile'], ['B', 'tap to blink'], ['E', 'hold to close your eyes'], ['W', 'hold to gasp']]
      : [['Your face', 'smiles, blinks and closed eyes are caught'], ['Your breath', 'slow and easy works best']];
    rows.push(['1 to 5', 'give a guest a room'], ['← →', 'visit another guest'], ['M', 'sound on or off']);
    return h('dl.howto', null, ...rows.map(([k, v]) => h('div', null, h('dt', null, k), h('dd', null, v))));
  }

  private settingsContent(head: (t: string) => HTMLElement, first: (b: HTMLButtonElement) => HTMLButtonElement): HTMLElement[] {
    const s = this.settings;
    const volume = h('input', {
      type: 'range', min: '0', max: '100', step: '5', value: String(Math.round(s.volume * 100)), id: 'volume',
      oninput: () => this.act({ type: 'settings', patch: { volume: Number(volume.value) / 100 } }),
    });
    const toggle = (label: string, on: boolean, patch: (v: boolean) => Partial<Settings>): HTMLElement => {
      const box = h('input', { type: 'checkbox', checked: on, onchange: () => this.act({ type: 'settings', patch: patch(box.checked) }) });
      return h('label.toggle', null, h('span', null, label), box, h('i.switch', { 'aria-hidden': 'true' }));
    };
    const slot = h('div.erase');
    const ask = (): void => {
      const no = h('button.felt.honey', { onclick: () => idle(true) }, 'Keep it');
      slot.replaceChildren(h('p', null, 'Tear out every page? Stars, keepsakes, skylines and Snow Day times go for good.'),
        h('div.row', null, h('button.felt.berry', { onclick: () => { this.act({ type: 'erase' }); idle(true, true); } }, 'Erase it all'), no));
      no.focus();
    };
    const idle = (focus = false, done = false): void => {
      const b = h('button.link.dark', { onclick: ask }, icon('book'), h('span.label', null, 'Erase guestbook'));
      slot.replaceChildren(b, ...(done ? [h('p.fine', null, 'All pages erased.')] : []));
      if (focus) b.focus();
    };
    idle();
    return [
      head('Settings'),
      h('div.fields', null,
        h('label.slider', { for: 'volume' }, h('span', null, 'Volume'), volume),
        toggle('Mute all sound', s.muted, (muted) => ({ muted })),
        toggle('Reduced motion', s.reducedMotion, (reducedMotion) => ({ reducedMotion }))),
      slot,
      h('div.stack', null, first(this.button('felt.berry', 'Done', { type: 'closeSettings' }))),
    ];
  }

  // ---------- permanent badge ----------

  setSource(source: 'none' | 'camera' | 'paw', signal: SignalState, light: { dim: boolean; gain: number }): void {
    // The edge of the screen becomes a lamp for the player's face.
    document.body.toggleAttribute('data-lamp', light.dim);
    const gain = light.gain.toFixed(1);
    if (gain !== this.gain) document.body.style.setProperty('--camera-gain', this.gain = gain);
    if (source !== this.source) {
      this.source = source;
      document.body.dataset['source'] = source;
      this.mirror = null;
      if (source === 'none') this.badge.replaceChildren();
      if (source === 'paw') {
        this.badge.replaceChildren(h('div.patch', { 'data-testid': 'paw-label' }, icon('paw'), h('span', null, h('b', null, 'Paw Mode'), h('span.sr', null, ': '), h('small', null, 'simulated signals'))));
      }
      if (source === 'camera') {
        const glass = svg('<svg viewBox="0 0 48 48" aria-hidden="true"><ellipse cx="24" cy="24" rx="18" ry="19" fill="#f8dcc0"/><path class="m-eyes" fill="none" stroke="#2b1d1a" stroke-width="3.400" stroke-linecap="round"/><path class="m-mouth" fill="none" stroke="#2b1d1a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>');
        const root = h('div.hand-mirror', { title: 'What the inn sees in you' }, glass);
        this.badge.replaceChildren(h('div.patch.live', { role: 'group', 'aria-label': 'Camera is on' }, root,
          h('span', null, h('b', null, h('i.lamp', { 'aria-hidden': 'true' }), 'Camera on')),
          h('button.stop', { onclick: () => this.act({ type: 'stopCamera' }), 'aria-label': 'Stop camera' }, 'Stop')));
        this.mirror = { root, eyes: glass.querySelector<SVGPathElement>('.m-eyes')!, mouth: glass.querySelector<SVGPathElement>('.m-mouth')! };
      }
    }
    if (this.mirror) {
      const f = mirrorFace(Math.round(signal.smile * 10) / 10, signal.eyesClosed, signal.surprise);
      setAttr(this.mirror.mouth, 'd', f.mouth);
      setAttr(this.mirror.eyes, 'd', f.eyes);
      setAttr(this.mirror.root, 'data-foggy', signal.tracking === 'ok' || signal.tracking === 'warming' ? null : '');
    }
  }

  setSettings(s: Settings): void {
    this.settings = s;
    this.study?.setSettings(s);
    document.documentElement.toggleAttribute('data-still', s.reducedMotion);
  }

  // ---------- transient messages ----------

  feedback(text: string, tone: FeedbackTone, name: Parameters<UiPort['feedback']>[2]): void {
    const toast = h('div.toast', { 'data-tone': tone }, icon(name), text);
    // One at a time: the newest is the one that matters.
    this.toasts.replaceChildren(toast);
    setTimeout(() => toast.remove(), FEEDBACK_MS);
  }

  announce(text: string): void {
    // A trailing space makes a repeated sentence count as a change.
    this.liveFlip = !this.liveFlip;
    this.live.textContent = this.liveFlip ? text : `${text}\u00a0`;
  }
}

/** Press-and-hold for pointer and keyboard. Always lets go, whatever interrupts it. */
function holdable(el: HTMLButtonElement, set: (on: boolean) => void): void {
  let on = false;
  const change = (next: boolean): void => {
    if (next === on) return;
    on = next;
    el.classList.toggle('held', on);
    set(on);
  };
  el.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    change(true);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) el.addEventListener(type, () => change(false));
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  el.addEventListener('keydown', (e) => {
    if (e.code !== 'Space' && e.code !== 'Enter') return;
    e.preventDefault();
    e.stopPropagation();
    change(true);
  });
  el.addEventListener('keyup', (e) => {
    if (e.code !== 'Space' && e.code !== 'Enter') return;
    e.preventDefault();
    e.stopPropagation();
    change(false);
  });
}

class NightHud {
  readonly root: HTMLElement;
  private readonly act: Act;
  private readonly guests = new Map<GuestId, { el: HTMLButtonElement; art: HTMLElement; state: string }>();
  private readonly tag: HTMLElement;
  private readonly tagName = h('b');
  private readonly tagThread = h('div.thread');
  private readonly door: HTMLButtonElement;
  private readonly note: HTMLElement;
  private readonly noteText = h('p');
  private readonly noteIcon = h('div.need');
  private readonly steps = h('div.steps', { 'aria-hidden': 'true' });
  private readonly rack: HTMLElement;
  private readonly rackTitle = h('h2');
  private readonly rackNote = h('p.rack-note', { 'aria-live': 'polite' });
  private readonly keys = new Map<RoomId, { el: HTMLButtonElement; hook: HTMLElement }>();
  private readonly lost = h('div.lost', { role: 'status', hidden: true }, icon('watch'), h('span'));
  private readonly paws = new Map<Need, HTMLButtonElement>();
  private noteKey = '';
  private rackKey = '';
  private stepKey = '';
  private joke = 0;

  constructor(act: Act, ctx: ScreenContext, door: HTMLButtonElement, pause: HTMLButtonElement) {
    this.act = act;
    this.door = door;
    door.hidden = true;
    this.tag = h('div.guest-tag', { hidden: true }, this.tagName, this.tagThread);
    this.note = h('div.paper.note', { hidden: true }, this.noteIcon, h('div', null, this.noteText, this.steps));

    const row = h('div.beds', { role: 'group', 'aria-label': 'Guests tonight' });
    const cluster = h('div.cluster', null, h('span.night-name', null, `Night ${ctx.night}`), row);
    this.guestRow = row;

    const board = h('div.board', { role: 'group', 'aria-label': 'Rooms' });
    board.append(svg('<svg class="yarn" viewBox="0 0 300 200" preserveAspectRatio="none" aria-hidden="true"><path data-a="moon" data-b="quilt" d="M50 58 Q100 78 150 58"/><path data-a="quilt" data-b="attic" d="M150 58 Q200 78 250 58"/><path data-a="quilt" data-b="hearth" d="M150 58 Q142 108 150 152"/><path data-a="attic" data-b="pantry" d="M250 58 Q258 108 250 152"/><path data-a="hearth" data-b="pantry" d="M150 152 Q200 172 250 152"/></svg>', 'yarn'));
    RACK.forEach((room, i) => {
      const hook = h('span.hook');
      const el = h('button.key', {
        'data-room': room,
        onclick: () => act({ type: 'chooseRoom', room }),
        onpointerenter: () => act({ type: 'previewRoom', room }),
        onpointerleave: () => act({ type: 'previewRoom', room: null }),
        onfocus: () => act({ type: 'previewRoom', room }),
        onblur: () => act({ type: 'previewRoom', room: null }),
      }, hook, h('span.key-name', null, h('kbd', null, String(i + 1)), ROOM_NAMES[room]));
      this.keys.set(room, { el, hook });
      board.append(el);
    });
    board.append(h('span.entry-door', { 'aria-hidden': 'true' }, icon('door')));
    this.rack = h('div.rack', { hidden: true }, h('div.rack-head', null, this.rackTitle), board, this.rackNote);

    this.root = h('section.screen.night', { 'aria-label': `Night ${ctx.night}` },
      cluster, h('div.corner', null, pause), this.lost, this.tag, door, this.note, this.rack, ctx.paw ? this.pads() : null);
  }

  private readonly guestRow: HTMLElement;

  private pads(): HTMLElement {
    const pad = (need: Need, label: string, key: string, input: keyof PawInput | null): HTMLButtonElement => {
      const el = h('button.pad', { 'data-pad': need, 'aria-label': input ? `Hold to ${label.toLowerCase()} (key ${key})` : `${label} (key ${key})` },
        icon(need === 'none' ? 'surprise' : need), h('span.pad-name', null, label), h('kbd', { 'aria-hidden': 'true' }, key));
      if (input) holdable(el, (on) => this.act({ type: 'paw', input: { [input]: on } }));
      else {
        el.addEventListener('pointerdown', (e) => { e.preventDefault(); this.act({ type: 'pawBlink' }); });
        // Keyboard and assistive clicks have detail 0; pointer clicks were handled above.
        el.addEventListener('click', (e) => { if (e.detail === 0) this.act({ type: 'pawBlink' }); });
      }
      this.paws.set(need, el);
      return el;
    };
    return h('div.pads', { role: 'group', 'aria-label': 'Paw Mode controls' },
      pad('breath', 'Breathe in', 'Space', 'inhale'), pad('smile', 'Smile', 'S', 'smile'), pad('blink', 'Blink', 'B', null),
      pad('eyesClosed', 'Close eyes', 'E', 'eyesClosed'), pad('none', 'Gasp', 'W', 'surprise'));
  }

  update(m: NightModel): void {
    const { snapshot, signal, guide } = m;
    this.updateGuests(m);

    const attended = snapshot.guests.find((g) => g.id === snapshot.attending);
    const awake = attended && (attended.phase === 'awake' || attended.phase === 'drowsy');
    this.tag.hidden = !awake || !m.anchors.guest || m.choosing !== null;
    if (awake && m.anchors.guest) {
      setText(this.tagName, GUEST_NAMES[attended.id]);
      setVar(this.tagThread, '--p', attended.sleepiness.toFixed(2));
      place(this.tag, m.anchors.guest);
    }

    this.door.hidden = m.knocking === null;
    if (m.knocking) {
      setText(this.door.querySelector('.label')!, `${GUEST_NAMES[m.knocking]} is knocking. Open up!`);
      this.door.classList.toggle('free', m.anchors.door === null);
      if (m.anchors.door) place(this.door, m.anchors.door);
      else this.door.style.transform = '';
    }

    this.updateRack(m);

    const showNote = guide !== null && m.choosing === null && !m.settling;
    this.note.hidden = !showNote;
    if (guide) {
      const key = `${guide.guest}/${guide.need}/${guide.mode}/${guide.text}`;
      if (key !== this.noteKey) {
        this.noteKey = key;
        this.noteIcon.replaceChildren(face(guide.guest, guide.need === 'smile' ? 'smile' : 'awake'), h('span.need-icon', null, icon(guide.need)));
        setText(this.noteText, guide.text);
        setAttr(this.note, 'data-mode', guide.mode);
        setAttr(this.note, 'data-guest', guide.guest);
        setAttr(this.note, 'data-need', guide.need);
      }
      // The picture answers the player live: it swells with the breath and glows with a smile.
      const echo = guide.need === 'breath' ? signal.breath.level
        : guide.need === 'smile' || guide.need === 'still' ? signal.smile : signal.eyesClosed ? 1 : 0;
      setVar(this.noteIcon, '--echo', echo.toFixed(2));
    }
    this.updateSteps(attended);
    // Pads light up for keys too, so keyboard players see what they are holding.
    const active: Partial<Record<Need, boolean>> = {
      breath: signal.breath.phase === 'inhale', smile: signal.smile > 0.4, eyesClosed: signal.eyesClosed, none: signal.surprise > 0.4,
    };
    for (const [need, el] of this.paws) {
      el.classList.toggle('wanted', showNote && need === guide?.need);
      el.classList.toggle('lit', active[need] === true);
    }

    // Paw Mode never loses the player, so this is about the camera only.
    const camera = signal.source === 'camera';
    const lost = camera && snapshot.frozen;
    const breathless = camera && !lost && showNote && guide?.need === 'breath' && !signal.breath.ready;
    this.lost.hidden = !lost && !breathless;
    if (lost) setText(this.lost.lastElementChild as HTMLElement, signal.hint ?? 'Where did you go? The night waits.');
    else if (breathless) {
      setText(this.lost.lastElementChild as HTMLElement,
        signal.hint ?? `${GUEST_NAMES[guide.guest]} cannot feel your breath yet. Sit still, shoulders in view.`);
    }
  }

  private updateSteps(g: NightModel['snapshot']['guests'][number] | undefined): void {
    let key = '';
    let marks: { done: boolean; now: boolean; icon?: IconName }[] = [];
    if (g?.id === 'tofu') {
      // There is no gag between two jokes; the marks stay where they were.
      const at = this.joke = g.gag?.index ?? this.joke;
      marks = [0, 1, 2].map((i) => ({ done: i < at, now: i === at }));
    } else if (g?.id === 'mochi' && g.copy) {
      const { step, sequence, showing } = g.copy;
      marks = sequence.map((f, i) => ({ done: i < step, now: i === step, ...(i < step || (i === step && showing) ? { icon: f } : {}) }));
    }
    key = marks.map((x) => `${x.done ? 1 : 0}${x.now ? 1 : 0}${x.icon ?? ''}`).join('|');
    if (key === this.stepKey) return;
    this.stepKey = key;
    this.steps.replaceChildren(...marks.map((x) => h('i', { 'data-done': x.done, 'data-now': x.now }, x.icon ? icon(x.icon) : null)));
  }

  private updateGuests(m: NightModel): void {
    for (const g of m.snapshot.guests) {
      let entry = this.guests.get(g.id);
      if (!entry) {
        const art = h('span.bed-art');
        const el = h('button.bed', { 'data-guest': g.id, onclick: () => this.act({ type: 'attend', guest: g.id }) }, art);
        entry = { el, art, state: '' };
        this.guests.set(g.id, entry);
        this.guestRow.append(el);
      }
      const here = m.snapshot.attending === g.id;
      const state = `${g.phase}/${here}`;
      if (state === entry.state) continue;
      entry.state = state;
      const mood: Mood = g.phase === 'asleep' ? 'asleep' : g.phase === 'drowsy' ? 'drowsy' : 'awake';
      entry.art.replaceChildren(face(g.id, mood), ...(g.phase === 'asleep' ? [icon('zzz', 'zzz')] : g.phase === 'knocking' ? [icon('door', 'zzz')] : []));
      const words = { away: 'on the way', knocking: 'at the door', choosing: 'waiting for a room', walking: 'walking to bed', awake: 'awake', drowsy: 'getting sleepy', asleep: 'asleep' }[g.phase];
      setAttr(entry.el, 'aria-label', `${GUEST_NAMES[g.id]}, ${words}`);
      setAttr(entry.el, 'title', `${GUEST_NAMES[g.id]}: ${words}`);
      setAttr(entry.el, 'data-phase', g.phase);
      setAttr(entry.el, 'aria-pressed', String(here));
      entry.el.disabled = g.phase !== 'awake' && g.phase !== 'drowsy';
    }
  }

  private updateRack(m: NightModel): void {
    const { choosing, hoverRoom, snapshot } = m;
    this.rack.hidden = choosing === null;
    if (!choosing) { this.rackKey = ''; return; }
    const key = `${choosing}/${hoverRoom}/${RACK.map((r) => `${snapshot.roomOf[r]}${snapshot.guests.find((g) => g.id === snapshot.roomOf[r])?.phase}`).join()}`;
    if (key === this.rackKey) return;
    this.rackKey = key;
    setText(this.rackTitle, `A room for ${GUEST_NAMES[choosing]}?`);
    for (const [room, { el, hook }] of this.keys) {
      const tenant = snapshot.roomOf[room];
      const asleep = snapshot.guests.find((g) => g.id === tenant)?.phase === 'asleep';
      hook.replaceChildren(tenant ? face(tenant, asleep ? 'asleep' : 'awake') : svg(KEY_ART, 'key-art'), ...(tenant && asleep ? [icon('zzz', 'zzz')] : []));
      setAttr(el, 'data-taken', tenant ? '' : null);
      setAttr(el, 'aria-disabled', tenant ? 'true' : null);
      setAttr(el, 'data-hot', room === hoverRoom && !tenant ? '' : null);
      const near = neighboursOf(room, snapshot).map((n) => `${GUEST_NAMES[n.guest]} ${n.asleep ? 'asleep' : 'awake'}`);
      setAttr(el, 'aria-label', tenant ? `${ROOM_NAMES[room]}, taken by ${GUEST_NAMES[tenant]}` : `${ROOM_NAMES[room]}, ${near.length ? `next to ${near.join(' and ')}` : 'nobody next door'}`);
    }
    for (const strand of this.rack.querySelectorAll<SVGPathElement>('.yarn path')) {
      const { a, b } = strand.dataset as { a: RoomId; b: RoomId };
      const other = a === hoverRoom ? b : b === hoverRoom ? a : null;
      setAttr(strand, 'data-hot', other && hoverRoom && !snapshot.roomOf[hoverRoom] ? (snapshot.roomOf[other] ? 'guest' : 'empty') : null);
    }
    setText(this.rackNote, hoverRoom && !snapshot.roomOf[hoverRoom] ? neighbourNote(choosing, hoverRoom, snapshot)
      : choosing === 'tofu' ? 'Tofu is a joker. Sleepers next door may giggle.'
      : Object.keys(snapshot.roomOf).length === 0 ? 'Pick a key. Yarn joins rooms that share a wall or floor.' : 'Moods travel along the yarn. Sleepers calm their neighbours.');
  }
}

const KEY_ART = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 4 v6" stroke="#4a2c1e" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="15" r="7" fill="none" stroke="#e8b04a" stroke-width="5"/><path d="M24 22 v20 M24 33 h7 M24 40 h8" stroke="#e8b04a" stroke-width="5" stroke-linecap="round"/><path d="M19.500 11.500 a6 6 0 0 1 4-2.500" stroke="#fff1cf" stroke-width="1.800" stroke-linecap="round" fill="none"/></svg>';

/** Keeps an anchored label inside the window, clear of the top bar. */
function place(el: HTMLElement, at: { x: number; y: number }): void {
  const w = el.offsetWidth / 2 + 10;
  const x = Math.min(window.innerWidth - w, Math.max(w, at.x));
  const y = Math.min(window.innerHeight - 24, Math.max(96 + el.offsetHeight, at.y));
  el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
}
