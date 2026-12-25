/** The owner's signal check at /?check=signals. Not linked from the game. */
import './page.css';
import type { CameraMessage } from '../../shared/contracts.ts';
import { CONSENT, FAILURES, NOT_MEDICAL } from '../../ui/copy.ts';
import { createSignalHub, SignalError } from '../index.ts';
import { SignalCheck, TEXT } from './check.ts';
import type { CheckReport } from './report.ts';

const root = document.querySelector<HTMLElement>('#check')!;
let check: SignalCheck | null = null;
const hub = createSignalHub({ keys: null, tap: (message: CameraMessage) => check?.see(message) });
let sound: AudioContext | null = null;
let loop = 0;

function h<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', props: Partial<HTMLElementTagNameMap[K]> = {}, ...children: Node[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  Object.assign(el, props);
  if (text) el.textContent = text;
  el.append(...children);
  return el;
}
function show(...children: Node[]): void {
  root.replaceChildren(...children);
  root.querySelector<HTMLElement>('h1')?.focus();
}
const title = (text: string) => h('h1', text, { tabIndex: -1 });
const button = (text: string, onclick: () => void) => h('button', text, { type: 'button', onclick });

function chime(): void {
  if (!sound) return;
  const gain = sound.createGain();
  gain.connect(sound.destination);
  gain.gain.setValueAtTime(0.25, sound.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, sound.currentTime + 1.2);
  for (const hz of [660, 990]) {
    const tone = sound.createOscillator();
    tone.frequency.value = hz;
    tone.connect(gain);
    tone.start();
    tone.stop(sound.currentTime + 1.2);
  }
}

function consent(): void {
  show(
    title('Signal check'),
    h('p', 'About two minutes, one person, sound on. It shows whether the camera reads you well enough for the game, and which way your breathing trace points.'),
    ...CONSENT.map((c) => h('section', '', {}, h('h2', c.title), h('p', c.text))),
    h('section', '', {}, h('h2', 'What this check saves'), h('p', 'Nothing, unless you press Save at the end. Then a small file with the results you see goes into the qa folder of this project. No video, no face points, no pulse number.')),
    h('p', NOT_MEDICAL),
    h('div', '', { className: 'row' }, button('Turn on my camera', () => void start()), h('a', 'Back to the inn', { href: '/' })),
  );
}

async function start(): Promise<void> {
  sound ??= new AudioContext();
  void sound.resume();
  show(title('Opening the camera'), h('p', 'If the browser asks, choose Allow. Starting takes a few seconds.'), button('Stop', stop));
  const mine = check = new SignalCheck({ captureNeutral: (ms) => hub.captureNeutral(ms), chime });
  try {
    await hub.useCamera();
  } catch (error) {
    if (mine === check) failed(error instanceof SignalError ? error.reason : 'unknown');
    return;
  }
  if (mine === check) run(mine);
}

function failed(reason: string): void {
  end();
  const words = (FAILURES as Partial<Record<string, { title: string; text: string }>>)[reason]
    ?? { title: 'This computer cannot read the camera signals', text: `Use Chrome or Edge on a supported computer. (${reason})` };
  show(title(words.title), h('p', words.text), h('div', '', { className: 'row' }, button('Try again', () => void start()), button('Back', consent)));
}

function run(mine: SignalCheck): void {
  const video = h('video', '', { muted: true, playsInline: true, srcObject: hub.stream });
  void video.play().catch(() => undefined);
  const heading = title('');
  const text = h('p');
  const count = h('p', '', { className: 'count' });
  const hint = h('p', '', { className: 'hint' });
  hint.setAttribute('role', 'status');
  const bar = h('progress', '', { max: 1, value: 0 });
  const pad = h('button', 'Breathe in', { type: 'button', className: 'pad', hidden: true });
  pad.onpointerdown = (e) => { pad.setPointerCapture(e.pointerId); mine.hold(true, performance.now()); };
  pad.onpointerup = pad.onpointercancel = () => mine.hold(false, performance.now());
  show(h('p', 'Camera on', { className: 'live' }), video, heading, text, count, bar, hint, pad, button('Stop camera', stop));

  let shown = '';
  const frame = (): void => {
    if (mine !== check) return;
    loop = requestAnimationFrame(frame);
    const now = performance.now();
    hub.update(now);
    if (hub.failure) return failed(hub.failure);
    mine.update(now, hub.state, hub.drainEvents(), hub);
    if (mine.step === 'done') { const report = mine.report(); end(); return results(report); }
    if (shown !== mine.step) {
      shown = mine.step;
      root.dataset['step'] = shown;
      heading.textContent = TEXT[mine.step].title;
      text.textContent = TEXT[mine.step].text;
      pad.hidden = mine.step !== 'breath';
    }
    count.textContent = mine.step === 'breath' ? `${mine.breathsHeld} of 6` : mine.step === 'blinks' ? `${mine.blinksSeen} seen` : '';
    bar.value = mine.progress;
    hint.textContent = hub.state.hint ?? '';
  };
  frame();
}

/** Space marks a breath in, whatever has focus. Otherwise it would press the Stop button. */
function onSpace(e: KeyboardEvent): void {
  if (e.key !== ' ' || check?.step !== 'breath') return;
  e.preventDefault();
  if (!e.repeat) check.hold(e.type === 'keydown', performance.now());
}
window.addEventListener('keydown', onSpace, true);
window.addEventListener('keyup', onSpace, true);
window.addEventListener('blur', () => check?.hold(false, performance.now()));

function end(): void {
  cancelAnimationFrame(loop);
  check = null;
  delete root.dataset['step'];
  void hub.stop();
}
function stop(): void { end(); consent(); }

const HINT_NAMES: Readonly<Record<number, string>> = {
  0: 'all well', 1: 'no face', 2: 'several faces', 3: 'not centred', 4: 'wrong distance', 5: 'too dark', 6: 'too bright', 7: 'chest not visible',
  10: 'camera adjusting', 11: 'frame rate too low', 12: 'too much movement', 13: 'too close', 14: 'too far', 15: 'face too high', 16: 'face too low', 17: 'not facing forward',
};

function results(r: CheckReport): void {
  const { polarity } = r.breath;
  const rows: [string, boolean, string][] = [
    ['Rest face', r.rest.pass, r.rest.pass ? 'learned' : 'not steady'],
    ['Smile', r.smile.pass, r.smile.reactionMs === null ? 'not seen' : `seen after ${(r.smile.reactionMs / 1000).toFixed(1)} s`],
    ['Blinks', r.blinks.pass, `${r.blinks.counted} counted, ${r.blinks.asked} asked`],
    ['Eyes closed', r.eyesClosed.pass, `${(r.eyesClosed.heldMs / 1000).toFixed(1)} s seen${r.eyesClosed.reopened ? '' : ', opening not seen'}`],
    ['Breaths', r.breath.pass, `${r.breath.counted} counted, ${r.breath.asked} asked`],
    ['Straight face', r.straightFace.pass, `${Math.round(r.straightFace.smilingShare * 100)}% read as smiling, ${r.straightFace.talkingShare === null ? 'talking was never reported' : `${Math.round(r.straightFace.talkingShare * 100)}% as talking`}`],
  ];
  const table = h('table', '', {}, ...rows.map(([name, pass, detail]) => {
    const row = h('tr', '', {}, h('th', name), h('td', pass ? 'Pass' : 'Fail', { className: pass ? 'pass' : 'fail' }), h('td', detail));
    row.dataset['pass'] = String(pass);
    return row;
  }));
  const facts = h('ul', '', {},
    h('li', r.delayMs === null ? 'Typical delay: not measured' : `Typical delay: ${r.delayMs} ms`),
    h('li', r.camera ? `Camera: ${r.camera.fps.toFixed(1)} frames per second at ${r.camera.width} x ${r.camera.height}` : 'Camera: frame rate not measured'),
    h('li', `Pulse: ${r.pulse}`),
    h('li', r.breath.readyAfterS === null ? 'Breathing was never ready' : `Breathing ready after ${r.breath.readyAfterS.toFixed(0)} s`),
    h('li', `Presage hints: ${r.validation.map((v) => `${HINT_NAMES[v.code] ?? `code ${v.code}`} ${v.seconds.toFixed(0)} s`).join(', ') || 'none'}`));
  const verdict = h('p', polarity === null
    ? `Breath direction: unclear (${r.breath.rising} breaths rose, ${r.breath.falling} fell, ${r.breath.unclear} unclear). Run the check again and sit still.`
    : `Breath direction: polarity should be ${polarity}. In src/signals/tuning.ts, set breath.polarity to ${polarity}.`, { className: 'verdict' });
  verdict.dataset['polarity'] = String(polarity);
  const saved = h('p', '', { className: 'saved' });
  saved.setAttribute('role', 'status');
  const save = button('Save these results', () => {
    save.disabled = true;
    fetch('/api/check', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(r) })
      .then(async (res) => { if (!res.ok) throw new Error(String(res.status)); saved.textContent = `Saved as ${(await res.json() as { file: string }).file}`; })
      .catch(() => { save.disabled = false; saved.textContent = 'Could not save. Is the server still running?'; });
  });
  show(title('What the camera caught'), table, facts, verdict,
    h('p', 'The camera is off. These results are only on this page until you save them.'),
    h('div', '', { className: 'row' }, save, button('Check again', () => void start()), h('a', 'Back to the inn', { href: '/' })), saved);
}

consent();
