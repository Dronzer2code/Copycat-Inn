import type { CameraMessage } from '../shared/contracts.ts';

/** `unsupported` is not in the shared contract yet: the SDK's native part does not load on this computer. */
export type ServerMessage = CameraMessage | { type: 'failure'; reason: 'unsupported'; retryable: false };

/** Frame heights to choose from, best first. Widths are in camera.ts. */
export const FRAME_HEIGHTS = [720, 540, 480] as const;
export type FrameHeight = (typeof FRAME_HEIGHTS)[number];

/** Page -> camera worker. */
export type ToWorker =
  | { type: 'open'; url: string; frames: ReadableStream<VideoFrame>; timeOrigin: number }
  | { type: 'stop' };

/** Camera worker -> page. */
export type FromWorker =
  | { type: 'server'; message: ServerMessage }
  /** Frames really sent over the last few seconds. */
  | { type: 'frames'; fps: number; width: number; height: number }
  /** The connection cannot carry the current size at full frame rate; the camera should deliver this height. */
  | { type: 'shrink'; height: FrameHeight }
  | { type: 'closed' }
  /** The first frame arrived. */
  | { type: 'picture' }
  /** No more frames will come. `error` is null when the track simply ended. */
  | { type: 'ended'; error: string | null }
  | { type: 'unreadable'; detail: string };
