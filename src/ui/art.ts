/** Hand-drawn pictures: guest portraits and signal icons. Presentation attributes only, so a strict CSP is fine. */
import type { GuestId } from '../shared/contracts.ts';

export type Mood = 'awake' | 'drowsy' | 'asleep' | 'smile';

const INK = '#2b1d1a';

function eyes(x: number, y: number, r: number, mood: Mood, lid: string): string {
  return [32 - x, 32 + x].map((cx) => {
    if (mood === 'asleep') {
      return `<path d="M${cx - r} ${y} q${r} ${r * 1.1} ${r * 2} 0" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>`;
    }
    const ball = `<ellipse cx="${cx}" cy="${y}" rx="${r}" ry="${r * 1.12}" fill="${INK}"/><circle cx="${cx - r * 0.3}" cy="${y - r * 0.38}" r="${r * 0.34}" fill="#fff"/><circle cx="${cx + r * 0.35}" cy="${y + r * 0.4}" r="${r * 0.16}" fill="#fff" opacity=".8"/>`;
    if (mood !== 'drowsy') return ball;
    return `${ball}<path d="M${cx - r - 0.9} ${y + 0.6} v-${r * 0.6} a${r + 0.9} ${r * 1.1} 0 0 1 ${2 * r + 1.8} 0 v${r * 0.6} z" fill="${lid}"/><path d="M${cx - r - 0.9} ${y + 0.6} h${2 * r + 1.8}" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>`;
  }).join('');
}

function mouth(y: number, mood: Mood): string {
  const d = mood === 'smile' ? `M26.5 ${y - 1} q5.5 7 11 0` : `M29 ${y} q1.5 2 3 0 q1.5 2 3 0`;
  return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`;
}
const blush = (x: number, y: number, r = 3.6): string =>
  `<ellipse cx="${32 - x}" cy="${y}" rx="${r}" ry="${r * 0.66}" fill="#f2a3a0" opacity=".9"/><ellipse cx="${32 + x}" cy="${y}" rx="${r}" ry="${r * 0.66}" fill="#f2a3a0" opacity=".9"/>`;

const DRAW: Record<GuestId, (m: Mood) => string> = {
  pip: (m) => `
    <path d="M32 5 l4 5 5.5-3.4 2 6 6.4-1 0 6.4 6 1.8-2.2 6 5 4-4 5 3 5.6-5.6 3.2 .6 6.2-6.4 .4-2 6-6.3-1.600H26l-6.3 1.6-2-6-6.4-.4 .6-6.2-5.6-3.2 3-5.6-4-5 5-4-2.2-6 6-1.8 0-6.4 6.4 1 2-6 5.5 3.400z" fill="#7a4f3a" stroke="#5c3828" stroke-width="1.6" stroke-linejoin="round"/>
    <circle cx="17" cy="22" r="4.6" fill="#a8745a"/><circle cx="47" cy="22" r="4.6" fill="#a8745a"/>
    <path d="M32 24 c4-6 17-3 17 10 c0 11-8 17-17 17 s-17-6-17-17 c0-13 13-16 17-10z" fill="#fbebd3"/>
    ${eyes(8.5, 35, 3.7, m, '#e8cfae')}${blush(12.5, 41.5)}<ellipse cx="32" cy="39.5" rx="3" ry="2.3" fill="${INK}"/>${mouth(44, m)}
    <path d="M17 50 q15 9 30 0 l1.5 5 q-16.5 9-33 0z" fill="#c8505a"/><path d="M41 54 l5 7.5-7 .5-2-6z" fill="#b0404c"/>`,
  bramble: (m) => `
    <circle cx="14" cy="24" r="7.5" fill="#b9793f"/><circle cx="50" cy="24" r="7.5" fill="#b9793f"/><circle cx="14" cy="24" r="4" fill="#e6b07a"/><circle cx="50" cy="24" r="4" fill="#e6b07a"/>
    <path d="M32 15 c14 0 23 9 23 22 s-10 22-23 22 S9 50 9 37 s9-22 23-22z" fill="#c98a4b"/>
    <ellipse cx="32" cy="46" rx="11" ry="8.5" fill="#f3d3a4"/>
    ${eyes(11, 36, 3.6, m, '#b9793f')}${blush(17, 43.5, 4)}<ellipse cx="32" cy="41.5" rx="4" ry="2.8" fill="${INK}"/>${mouth(47, m)}
    <path d="M13 24 C15 9 27 3 39 6 C49 8.5 55 15 57 25 C52 20 48 18.5 44 19 C36 15 22 16 13 24z" fill="#5b7fa8"/><path d="M23 10.5 l5 6 M32 5.7 l5.5 10 M43 7.6 l2.5 10.8" stroke="#fbebd3" stroke-width="3.4"/>
    <path d="M12 25.5 Q28 14 47 20.5" stroke="#fbebd3" stroke-width="5" stroke-linecap="round" fill="none"/><circle cx="57" cy="28" r="4.6" fill="#fbebd3"/>`,
  olive: (m) => `
    <path d="M13 6 q6 2 11 9 l-13 6z M51 6 q-6 2-11 9 l13 6z" fill="#8f6238"/>
    <path d="M32 11 c15 0 23 10 23 24 s-9 25-23 25 S9 49 9 35 s8-24 23-24z" fill="#ad7a48"/>
    <path d="M32 24 c3-6 21-7 21 9 c0 10-10 16-21 20 c-11-4-21-10-21-20 c0-16 18-15 21-9z" fill="#fbe6c4"/>
    ${eyes(10, 33, 6, m, '#d9a870')}${blush(15.5, 43.5, 3)}
    <circle cx="22" cy="33" r="9" fill="none" stroke="#d8a23a" stroke-width="2"/><circle cx="42" cy="33" r="9" fill="none" stroke="#d8a23a" stroke-width="2"/><path d="M31 32 q1-1.2 2 0" stroke="#d8a23a" stroke-width="2" fill="none"/>
    <path d="M28.5 40 h7 l-3.5 6.500z" fill="#ff8a4c" stroke="#d96a30" stroke-width="1" stroke-linejoin="round"/>
    <path d="M22 54 q2.5 3 5 0 q2.5 3 5 0 q2.5 3 5 0 q2.5 3 5 0" stroke="#fbe6c4" stroke-width="2" fill="none" stroke-linecap="round"/>`,
  tofu: (m) => `
    <path d="M22 27 C13 20 12 4 18 3 C25 2 28 15 28 25z M42 27 C51 20 53 7 47 4 C40 1 36 15 36 25z" fill="#f7ead6" stroke="#dfcbb0" stroke-width="1.4"/>
    <path d="M22 22 C17 17 16 8 18.5 7.5 C22 7 24 15 24.5 22z M42 22 C47 17 48.5 10 46 8.5 C42.5 7 40 15 39.5 22z" fill="#f2a3a0"/>
    <path d="M32 20 c14 0 21 8 21 18 s-8 17-21 17 S11 48 11 38 s7-18 21-18z" fill="#fdf5e8" stroke="#dfcbb0" stroke-width="1.4"/>
    ${eyes(10, 37, 4, m, '#ecdcc3')}${blush(15.5, 44)}<path d="M29.5 40.5 h5 l-2.5 2.800z" fill="#e07f86" stroke="#e07f86" stroke-width="1.4" stroke-linejoin="round"/>${mouth(45.5, m)}
    <path d="M15 53 q17 8 34 0 l2 8 H13z" fill="#e0a83c"/><circle cx="32" cy="59" r="1.5" fill="#fbebd3"/>`,
  mochi: (m) => `
    <path d="M11 30 L10 11 L26 20z M53 30 L54 11 L38 20z" fill="#e8793a" stroke="#e8793a" stroke-width="3" stroke-linejoin="round"/>
    <path d="M32 18 c13 0 23 8 23 19 c0 9-12 20-23 20 S9 46 9 37 c0-11 10-19 23-19z" fill="#f08a48"/>
    <path d="M9.5 38 c8-3 17 0 22.5 6 c5.5-6 14.5-9 22.5-6 c-1 9-12 19-22.5 19 S10.5 47 9.5 38z" fill="#fdf1df"/>
    ${eyes(10.5, 36, 3.8, m, '#d96f33')}${blush(16.5, 43.5, 3.4)}<ellipse cx="32" cy="43.5" rx="3" ry="2.2" fill="${INK}"/>${mouth(48, m)}
    <path d="M14 25 C15 11 24 7 32 7 s17 4 18 18 C40 19.5 24 19.5 14 25z" fill="#3f9a94"/><path d="M12.5 26.5 Q32 15 51.5 26.5" stroke="#2f7a76" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M15 25 l1-3 M21 22.3 l.7-3 M28 20.8 l.3-3 M36 20.8 l-.3-3 M43 22.3 l-.7-3 M49 25 l-1-3" stroke="#6cc0ba" stroke-width="1.4" stroke-linecap="round"/><circle cx="32" cy="5.5" r="4.5" fill="#fbebd3"/>`,
};

export function portrait(id: GuestId, mood: Mood = 'awake'): string {
  return `<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">${DRAW[id](mood)}</svg>`;
}

const line = (d: string, extra = ''): string =>
  `<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">${extra}<path d="${d}"/></svg>`;
const dots = (x1: number, x2: number, y: number, r = 2.6): string =>
  `<circle cx="${x1}" cy="${y}" r="${r}" fill="currentColor" stroke="none"/><circle cx="${x2}" cy="${y}" r="${r}" fill="currentColor" stroke="none"/>`;
const ring = '<circle cx="24" cy="24" r="19"/>';

export const ICONS = {
  smile: line('M14.5 27 q9.5 11 19 0', ring + dots(17.5, 30.5, 19)),
  still: line('M16.5 31 h15', ring + dots(17.5, 30.5, 20)),
  breath: line('M6 18 h21 a5.5 5.5 0 1 0-5.3-7 M6 26 h31 a5.5 5.5 0 1 1-5.3 7 M6 34 h15 a4.5 4.5 0 1 1-4.3 5.8'),
  blink: line('M6 21 q18 17 36 0 M24 30 v7 M12.5 27.5 l-4 5.5 M35.5 27.5 l4 5.5'),
  eyesClosed: line('M4 24 q7.5 8 15 0 M29 24 q7.5 8 15 0 M29 11 h7 l-7 6 h7', ''),
  watch: line('M4 24 q20-25 40 0 q-20 25-40 0z', '<circle cx="24" cy="24" r="6" fill="currentColor"/>'),
  surprise: line('M24 28.5 a4 5 0 1 0 .1 0z', ring + dots(17, 31, 18.5)),
  none: line('M24 24 h.1'),
  zzz: line('M8 24 h13 L8 40 h13 M27 8 h13 L27 24 h13'),
  giggle: line('M12.5 26 h23 q-2 12-11.5 12 s-9.5-2-11.5-12z M13 19.5 l4-3.5 4 3.5 M27 19.5 l4-3.5 4 3.5', ring),
  star: `<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false"><path d="M24 5 l5.8 12 13.2 1.8-9.6 9.2 2.4 13.200L24 34.8 12.2 41.200l2.4-13.200L5 18.8 18.2 17z" fill="currentColor" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/><path class="stitch" d="M24 10.5 l4.3 9 9.9 1.3-7.2 6.9 1.8 9.800L24 32.700l-8.8 4.8 1.8-9.8-7.2-6.9 9.9-1.300z" fill="none" stroke="#fff" stroke-opacity=".65" stroke-width="1.5" stroke-dasharray="3 2.6" stroke-linecap="round"/></svg>`,
  door: line('M13 42 V12 q0-6 6-6 h10 q6 0 6 6 v30 M7 42 h34', '<circle cx="29" cy="25" r="2" fill="currentColor" stroke="none"/>'),
  camera: line('M7 15 h22 q4 0 4 4 v11 q0 4-4 4 H9 q-4 0-4-4 V19 q0-4 4-4 M33 22 l10-6 v17 l-10-6'),
  paw: `<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false" fill="currentColor"><path d="M24 23 c7 0 13 7 13 13 c0 5-4 6-7 5 c-4-1.5-8-1.5-12 0 c-3 1-7 0-7-5 c0-6 6-13 13-13z"/><ellipse cx="10" cy="21" rx="4.2" ry="5.6"/><ellipse cx="38" cy="21" rx="4.2" ry="5.6"/><ellipse cx="18.5" cy="12" rx="4.4" ry="6.2"/><ellipse cx="29.5" cy="12" rx="4.4" ry="6.2"/></svg>`,
  pause: line('M17 12 v24 M31 12 v24'),
  play: line('M16 10 l22 14 l-22 14z'),
  skip: line('M12 11 l18 13 l-18 13z M36 11 v26'),
  clock: line('M24 14 v11 l7 5', '<circle cx="24" cy="25" r="17"/><path d="M19 4 h10"/>'),
  sound: line('M8 19 h7 l10-9 v28 l-10-9 h-7z M32 18 q5 6 0 12 M37 12 q10 12 0 24'),
  muted: line('M8 19 h7 l10-9 v28 l-10-9 h-7z M33 19 l9 10 M42 19 l-9 10'),
  gear: line('M24 5 v6 M24 37 v6 M5 24 h6 M37 24 h6 M10.5 10.5 l4.3 4.3 M33.2 33.2 l4.3 4.3 M37.5 10.5 l-4.3 4.3 M14.8 33.2 l-4.3 4.3', '<circle cx="24" cy="24" r="10"/>'),
  card: line('M7 11 h34 q2 0 2 2 v22 q0 2-2 2 H7 q-2 0-2-2 V13 q0-2 2-2z M24 17 v14 M31 18 h6 v6 h-6z M10 20 h8 M10 27 h6'),
  book: line('M24 13 q-8-6-18-4 v28 q10-2 18 4 q8-6 18-4 V9 q-10-2-18 4 v28'),
} as const;
export type IconName = keyof typeof ICONS;

/** Keepsakes left behind by each guest. */
export const KEEPSAKES: Record<GuestId, { name: string; art: string }> = {
  pip: { name: 'an acorn', art: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M12 21 q0 17 12 23 q12-6 12-23z" fill="#c08a5a"/><path d="M9 21 q0-11 15-11 t15 11 q-15 5-30 0z" fill="#7a4f3a"/><path d="M24 10 q0-5 4-6" stroke="#5c3828" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M17 25 q0 9 5 13" stroke="#e6b98a" stroke-width="2.5" fill="none" stroke-linecap="round"/></svg>' },
  bramble: { name: 'a honey jar', art: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M12 15 h24 q5 5 5 13 q0 15-7 15 H14 q-7 0-7-15 q0-8 5-13z" fill="#ffc978"/><path d="M7.2 29 q8 5 16 0 t17.6 0 q0 14-7 14 H14 q-7 0-6.8-14z" fill="#f0a23c"/><rect x="10" y="7" width="28" height="9" rx="4" fill="#c8505a"/><path d="M14 20 q-3 4-3 8" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".8"/></svg>' },
  olive: { name: 'a feather', art: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M38 5 C18 7 9 20 13 35 C30 37 41 25 38 5z" fill="#ad7a48"/><path d="M38 5 C30 14 18 25 8 43" stroke="#fbe6c4" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M27 17 l1-8 M21 24 l-2-8 M25 20 l9 1 M19 27 l10 3" stroke="#fbe6c4" stroke-width="1.8" stroke-linecap="round"/></svg>' },
  tofu: { name: 'a carrot', art: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M31 11 q8 4 6 11 Q24 38 8 42 Q11 25 24 12 q3-2 7-1z" fill="#ff8a4c"/><path d="M22 20 l5 4 M17 28 l5 4 M31 24 l-3-3" stroke="#d96a30" stroke-width="2.2" stroke-linecap="round"/><path d="M32 14 q-2-8 3-10 M34 14 q3-6 9-5 M35 16 q6-1 8 4" stroke="#7e9b6b" stroke-width="3.6" fill="none" stroke-linecap="round"/></svg>' },
  mochi: { name: 'a little bell', art: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 8 q12 0 13 15 q0 9 4 12 H7 q4-3 4-12 Q12 8 24 8z" fill="#ffc978"/><path d="M7 35 h34" stroke="#d8a23a" stroke-width="4" stroke-linecap="round"/><circle cx="24" cy="40" r="4" fill="#a8745a"/><circle cx="24" cy="7" r="3" fill="none" stroke="#c8505a" stroke-width="3"/><path d="M17 15 q-2 4-2 9" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".8"/></svg>' },
};

/** The hand mirror: a small face that shows what the inn currently catches from the player. */
export function mirrorFace(smile: number, eyesClosed: boolean, surprise: number): { mouth: string; eyes: string } {
  const lift = 1 + smile * 8;
  const mouthPath = surprise > 0.5 && smile < 0.5
    ? 'M24 28 a3.5 4 0 1 0 .1 0z'
    : `M${16 - smile * 1.5} ${30 - smile * 1.5} Q24 ${30 + lift} ${32 + smile * 1.5} ${30 - smile * 1.5}`;
  return {
    mouth: mouthPath,
    eyes: eyesClosed ? 'M12.5 20 q4 4 8 0 M27.5 20 q4 4 8 0' : 'M16.5 18 v3.5 M31.5 18 v3.5',
  };
}
