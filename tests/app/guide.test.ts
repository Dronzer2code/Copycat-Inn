import { describe, expect, it } from 'vitest';
import { Guide, neighbourNote } from '../../src/app/guide.ts';
import { testSpeed } from '../../src/app/stepper.ts';
import type { GuestSnapshot } from '../../src/shared/contracts.ts';
import { guest, snapshot } from './fakes.ts';

const needOf = (g: GuestSnapshot): string | undefined => new Guide().update(snapshot({ guests: [g], attending: g.id }), [], 0)?.need;

describe('guide', () => {
  it('names what each guest needs now', () => {
    expect(needOf(guest({ id: 'pip', uncurl: 0.4 }))).toBe('smile');
    expect(needOf(guest({ id: 'pip' }))).toBe('breath');
    expect(needOf(guest({ id: 'bramble' }))).toBe('breath');
    expect(needOf(guest({ id: 'olive', sleepiness: 0.3 }))).toBe('blink');
    expect(needOf(guest({ id: 'olive', sleepiness: 0.8 }))).toBe('eyesClosed');
    expect(needOf(guest({ id: 'tofu' }))).toBe('still');
    expect(needOf(guest({ id: 'mochi', copy: { sequence: ['blink', 'smile'], step: 1, showing: true } }))).toBe('watch');
    expect(needOf(guest({ id: 'mochi', copy: { sequence: ['blink', 'smile'], step: 1, showing: false } }))).toBe('smile');
    expect(needOf(guest({ id: 'pip', phase: 'asleep' }))).toBeUndefined();
  });

  it('teaches, goes quiet, and speaks up again only when the player is stuck', () => {
    const guide = new Guide();
    const snap = snapshot({ guests: [guest({ id: 'bramble' })], attending: 'bramble' });
    const caught = { type: 'caught', guest: 'bramble', what: 'breath' } as const;
    expect(guide.update(snap, [], 1)?.mode).toBe('intro');
    guide.update(snap, [], 6);
    expect(guide.update(snap, [caught], 2)?.mode).toBe('quiet');
    expect(guide.update(snap, [], 13)?.mode).toBe('stuck');
    expect(guide.update(snap, [caught], 0.1)?.mode).toBe('quiet');
  });

  it('does not count time while the camera has lost the player', () => {
    const guide = new Guide();
    const snap = snapshot({ guests: [guest({ id: 'bramble' })], attending: 'bramble', frozen: true });
    guide.update(snap, [], 1);
    expect(guide.update(snap, [], 60)?.mode).toBe('intro');
  });

  it('describes the neighbours of a room', () => {
    const snap = snapshot({
      guests: [guest({ id: 'pip', phase: 'asleep' }), guest({ id: 'bramble' })], roomOf: { quilt: 'pip', pantry: 'bramble' },
    });
    expect(neighbourNote('olive', 'moon', snap)).toBe('Moon Room: next to Pip (asleep). Sleepers next door are soothing.');
    expect(neighbourNote('tofu', 'attic', snap)).toContain('may wake Pip and Bramble');
    expect(neighbourNote('olive', 'moon', snapshot())).toContain('nobody next door');
  });
});

it('allows the test speed only on this computer', () => {
  expect(testSpeed('127.0.0.1', '?speed=8')).toBe(8);
  expect(testSpeed('localhost', '?speed=8')).toBe(8);
  expect(testSpeed('copycat.example', '?speed=8')).toBe(1);
  expect(testSpeed('localhost', '?speed=0')).toBe(1);
  expect(testSpeed('localhost', '?speed=999')).toBe(1);
  expect(testSpeed('localhost', '')).toBe(1);
});
