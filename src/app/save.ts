import type { GuestId, NightId, Settings } from '../shared/contracts.ts';
import type { NightRecord, SaveData } from './ports.ts';
import { defaultStudy, readStudy } from './study.ts';

export const SAVE_KEY = 'copycat-inn';
export const SKYLINE_SAMPLES = 64;

const GUESTS: readonly GuestId[] = ['pip', 'bramble', 'olive', 'tofu', 'mochi'];
const NIGHTS: readonly NightId[] = [1, 2, 3];

export function defaultSave(reducedMotion = false): SaveData {
  return { version: 1, nights: {}, settings: { muted: false, volume: 0.7, reducedMotion }, study: defaultStudy() };
}

type Loose = Record<string, unknown>;
const isObject = (v: unknown): v is Loose => typeof v === 'object' && v !== null && !Array.isArray(v);
const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

function readNight(v: unknown): NightRecord | null {
  if (!isObject(v)) return null;
  const { stars, keepsakes, skyline } = v;
  if (stars !== 1 && stars !== 2 && stars !== 3) return null;
  return {
    stars,
    keepsakes: Array.isArray(keepsakes) ? GUESTS.filter((g) => keepsakes.includes(g)) : [],
    skyline: Array.isArray(skyline)
      ? skyline.slice(0, SKYLINE_SAMPLES).map((n) => (typeof n === 'number' && Number.isFinite(n) ? clamp01(n) : 0))
      : [],
  };
}

function readSettings(v: unknown, base: Settings): Settings {
  if (!isObject(v)) return base;
  return {
    muted: typeof v['muted'] === 'boolean' ? v['muted'] : base.muted,
    volume: typeof v['volume'] === 'number' && Number.isFinite(v['volume']) ? clamp01(v['volume']) : base.volume,
    reducedMotion: typeof v['reducedMotion'] === 'boolean' ? v['reducedMotion'] : base.reducedMotion,
  };
}

/** Keeps every readable part of a damaged save and drops the rest. Never throws. */
export function parseSave(text: string | null, reducedMotion = false): SaveData {
  const save = defaultSave(reducedMotion);
  if (!text) return save;
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return save;
  }
  if (!isObject(raw) || raw['version'] !== 1) return save;
  save.settings = readSettings(raw['settings'], save.settings);
  save.study = readStudy(raw['study']);
  const nights = raw['nights'];
  if (isObject(nights)) {
    for (const n of NIGHTS) {
      const record = readNight(nights[n]);
      if (record) save.nights[n] = record;
    }
  }
  return save;
}

/** The first night not finished yet, or 1 when all are done. */
export function nextNight(save: SaveData): NightId {
  return NIGHTS.find((n) => !save.nights[n]) ?? 1;
}

/** A night can be opened when it is finished or is the next one. */
export function isUnlocked(save: SaveData, night: NightId): boolean {
  return night === 1 || save.nights[night] !== undefined || save.nights[(night - 1) as NightId] !== undefined;
}

export interface SaveStore {
  load(): SaveData;
  write(save: SaveData): void;
  erase(): void;
}

/** Storage can be blocked or full. The game then still runs, it just does not remember. */
export function createSaveStore(storage: () => Storage, prefersReducedMotion: () => boolean): SaveStore {
  return {
    load() {
      let text: string | null = null;
      try {
        text = storage().getItem(SAVE_KEY);
      } catch { /* storage blocked: start fresh */ }
      return parseSave(text, prefersReducedMotion());
    },
    write(save) {
      try {
        storage().setItem(SAVE_KEY, JSON.stringify(save));
      } catch { /* storage blocked or full: keep playing */ }
    },
    erase() {
      try {
        storage().removeItem(SAVE_KEY);
      } catch { /* nothing stored */ }
    },
  };
}
