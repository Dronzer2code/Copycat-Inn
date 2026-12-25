import type { CameraMessage } from '../shared/contracts.ts';

/** `unsupported` is not in the shared contract yet: the SDK's native part does not load on this computer. */
export type ServerMessage = CameraMessage | { type: 'failure'; reason: 'unsupported'; retryable: false };

export type ExposureState = 'auto' | 'short' | 'no control';

/** Page -> camera worker. */
export type ToWorker =
  | { type: 'open'; url: string; frames: ReadableStream<VideoFrame>; timeOrigin: number }
  /** What was done about the exposure, for the server's log. */
  | { type: 'exposure'; state: ExposureState }
  | { type: 'stop' };

/** Camera worker -> page. */
export type FromWorker =
  | { type: 'server'; message: ServerMessage }
  /** Frames really sent over the last few seconds. */
  | { type: 'frames'; fps: number; width: number; height: number }
  /** Once a second: what the camera itself delivers, and its brightness before any correction. */
  | { type: 'light'; cameraFps: number; luma: number | null; gain: number }
  | { type: 'closed' }
  /** The first frame arrived. */
  | { type: 'picture' }
  /** No more frames will come. `error` is null when the track simply ended. */
  | { type: 'ended'; error: string | null }
  | { type: 'unreadable'; detail: string };
