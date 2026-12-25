import { createRequire } from 'node:module';
import type { SdkBinding, SdkLike } from './session.ts';
import type { DecodedMetrics } from './decode.ts';

const require = createRequire(import.meta.url);

export function sdkVersion(): string {
  try {
    return (require('@smartspectra/node-sdk/package.json') as { version: string }).version;
  } catch {
    return 'missing';
  }
}

/** Loads the native runtime on first use, so the page and Paw Mode work on machines where it cannot load. */
export async function loadSmartSpectra(): Promise<SdkBinding> {
  const sdk = (await import('@smartspectra/node-sdk')).default as unknown as typeof import('@smartspectra/node-sdk');
  const messages = (await import('@smartspectra/node-sdk/messages')).default as unknown as { decodeMetrics(buf: Uint8Array): unknown };
  return {
    create: (apiKey) => new sdk.SmartSpectraSDK({
      apiKey,
      requestedMetrics: [...sdk.breathingMetrics, sdk.MetricType.PULSE_RATE, ...sdk.faceMetrics],
      enableTelemetry: false,
      // Native logs bypass our redaction, so they stay off. Errors still arrive as events.
      logLevel: sdk.SmartSpectraLogLevel.kNone,
    }) as unknown as SdkLike,
    decode: (buf) => messages.decodeMetrics(buf) as DecodedMetrics,
  };
}
