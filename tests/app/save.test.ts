import { describe, expect, it } from 'vitest';
import { createSaveStore, defaultSave, isUnlocked, nextNight, parseSave, SAVE_KEY } from '../../src/app/save.ts';

describe('save', () => {
  it.each([null, '', '{', '[]', 'null', '7', '{"version":2}', '{"version":1,"nights":[],"settings":4}'])('survives %s', (text) => {
    expect(parseSave(text)).toEqual(defaultSave());
  });

  it('keeps the good parts of a damaged save', () => {
    const save = parseSave(JSON.stringify({
      version: 1,
      nights: { 1: { stars: 2, keepsakes: ['pip', 'dragon'], skyline: [0.5, 9, 'x', null] }, 2: { stars: 11 }, 9: { stars: 1 } },
      settings: { muted: true, volume: 'loud' },
    }));
    expect(save.nights).toEqual({ 1: { stars: 2, keepsakes: ['pip'], skyline: [0.5, 1, 0, 0] } });
    expect(save.settings).toEqual({ muted: true, volume: 0.7, reducedMotion: false });
  });

  it('round-trips, erases, and tolerates blocked storage', () => {
    const data = new Map<string, string>();
    const storage = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: (k: string) => void data.delete(k) } as unknown as Storage;
    const store = createSaveStore(() => storage, () => true);
    const save = store.load();
    expect(save.settings.reducedMotion).toBe(true);
    save.nights[1] = { stars: 3, keepsakes: ['pip'], skyline: [0, 1] };
    store.write(save);
    expect(store.load()).toEqual(save);
    store.erase();
    expect(data.has(SAVE_KEY)).toBe(false);

    const blocked = createSaveStore(() => { throw new Error('denied'); }, () => false);
    expect(blocked.load()).toEqual(defaultSave());
    expect(() => { blocked.write(save); blocked.erase(); }).not.toThrow();
  });

  it('unlocks nights in order', () => {
    const save = defaultSave();
    expect([nextNight(save), isUnlocked(save, 1), isUnlocked(save, 2)]).toEqual([1, true, false]);
    save.nights[1] = { stars: 1, keepsakes: [], skyline: [] };
    expect([nextNight(save), isUnlocked(save, 2), isUnlocked(save, 3)]).toEqual([2, true, false]);
  });
});
