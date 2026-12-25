/** Types shared by the app controller and the DOM layer. No DOM imports here, so the controller stays testable in Node. */
import type {
  CameraFailure, CopyFace, GameSnapshot, GuestId, NightId, NightResult, RoomId, ScreenId, Settings, SignalState,
} from '../shared/contracts.ts';

/** Everything the player can ask for through the UI. */
export type Intent =
  | { type: 'playCamera' }
  | { type: 'playPaw' }
  | { type: 'agree' }
  /** Back from the consent screen: to the paused night if there is one, else to the front door. */
  | { type: 'decline' }
  | { type: 'home' }
  | { type: 'skipStep' }
  | { type: 'pickNight'; night: NightId }
  | { type: 'openDoor' }
  | { type: 'chooseRoom'; room: RoomId }
  | { type: 'previewRoom'; room: RoomId | null }
  | { type: 'attend'; guest: GuestId }
  | { type: 'pause' }
  | { type: 'resume' }
  | { type: 'openSettings' }
  | { type: 'closeSettings' }
  | { type: 'settings'; patch: Partial<Settings> }
  | { type: 'erase' }
  | { type: 'stopCamera' }
  | { type: 'retryCamera' }
  | { type: 'nextNight' }
  | { type: 'replayNight'; night: NightId }
  | { type: 'guestbook' }
  | { type: 'savePostcard' }
  | { type: 'paw'; input: PawInput }
  | { type: 'pawBlink' }
  | { type: 'holdEyes'; on: boolean }
  | { type: 'reload' };

export type PawInput = Partial<{ inhale: boolean; smile: boolean; eyesClosed: boolean; surprise: boolean }>;

/**
 * Codes the contract does not have. denied: the camera prompt was refused. no-picture: an open camera never sent one.
 * browser: this browser cannot hand over camera frames. unsupported: the SDK does not run on this computer.
 */
export type FailureReason = CameraFailure | 'denied' | 'no-picture' | 'browser' | 'unsupported';

export type Dialog =
  | { kind: 'pause' }
  | { kind: 'settings' }
  /** away: the inn did it because the page was hidden. then: what the player can go back to. */
  | { kind: 'cameraOff'; away: boolean; then: 'night' | 'setup' | 'menu' }
  | { kind: 'failure'; reason: FailureReason }
  | { kind: 'fatal'; detail: string }
  | { kind: 'gpuLost' };

export type SetupStep = 'starting' | 'find' | 'neutral' | 'smile' | 'breath' | 'done';

export interface SetupModel {
  step: SetupStep;
  hint: string | null;
  /** 0..1 progress of the current step. */
  progress: number;
  canSkip: boolean;
}

/** What the attended guest needs, as a picture plus a few words. */
export type Need = CopyFace | 'still' | 'watch' | 'none';
export interface GuideModel {
  guest: GuestId;
  need: Need;
  text: string;
  /** intro: full words. quiet: picture only. stuck: a more explicit tip. */
  mode: 'intro' | 'quiet' | 'stuck';
}

export interface NightModel {
  snapshot: GameSnapshot;
  signal: SignalState;
  guide: GuideModel | null;
  /** Guest waiting for a room, or null. */
  choosing: GuestId | null;
  knocking: GuestId | null;
  hoverRoom: RoomId | null;
  /** True for the short pause between the last guest falling asleep and Lights Out. */
  settling: boolean;
  anchors: {
    guest: { x: number; y: number } | null;
    door: { x: number; y: number } | null;
  };
}

export type LightsOutPhase = 'close' | 'wait' | 'open';
export interface LightsOutModel {
  phase: LightsOutPhase;
  progress: number;
  signal: SignalState;
  paw: boolean;
  /** The camera cannot see the player. The chime comes anyway. */
  unseen: boolean;
}

/** Whose breathing drew the morning hills. */
export type BreathFrom = 'camera' | 'paw' | 'both';

export interface NightRecord { stars: 1 | 2 | 3; keepsakes: GuestId[]; skyline: number[] }
export interface SaveData {
  version: 1;
  nights: Partial<Record<NightId, NightRecord>>;
  settings: Settings;
}

export interface ScreenContext {
  save: SaveData;
  night: NightId;
  paw: boolean;
  stream: MediaStream | null;
  result: NightResult | null;
  health: { hasKey: boolean } | null;
  /** False in browsers that cannot hand over camera frames. */
  cameraSupported: boolean;
  /** A night is waiting behind this screen. */
  nightWaits: boolean;
  breathFrom: BreathFrom;
}

export type FeedbackTone = 'warm' | 'sleepy' | 'oops' | 'news';

export interface UiPort {
  setScreen(screen: ScreenId, ctx: ScreenContext): void;
  setNight(model: NightModel): void;
  setSetup(model: SetupModel, stream: MediaStream | null): void;
  setLightsOut(model: LightsOutModel): void;
  setDialog(dialog: Dialog | null, ctx: ScreenContext): void;
  /** Permanent source badge: camera-on indicator, Paw Mode label, or nothing. */
  setSource(source: 'none' | 'camera' | 'paw', signal: SignalState): void;
  setSettings(s: Settings): void;
  feedback(text: string, tone: FeedbackTone, icon: Need | 'star' | 'zzz' | 'giggle' | 'door' | 'surprise'): void;
  announce(text: string): void;
  postcard(state: 'busy' | 'saved' | 'failed'): void;
}
