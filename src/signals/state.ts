import type { SignalSource, SignalState } from '../shared/contracts.ts';

export function idleState(source: SignalSource = 'none'): SignalState {
  return {
    source, tracking: 'off', hint: null,
    breath: { ready: false, level: 0, phase: 'none' },
    smile: 0, surprise: 0, eyesClosed: false, talking: false, pulseBpm: null,
  };
}
