/** Names, morphs and budgets from docs/ART_DIRECTION.md. Also used by scripts/check-assets.mjs. */
import type { GuestId, RoomId } from '../shared/contracts.ts';

export type ModelName = 'inn' | 'props' | 'study' | 'curl' | GuestId;

export const GUESTS: readonly GuestId[] = ['pip', 'bramble', 'olive', 'tofu', 'mochi'];
export const ROOMS: readonly RoomId[] = ['hearth', 'pantry', 'moon', 'quilt', 'attic'];
export const MODELS: readonly ModelName[] = [
  'inn', 'props', 'study', 'pip', 'curl', 'bramble', 'olive', 'tofu', 'mochi',
];

/** Order used for every per-room uniform array. Column = index % 3, floor = index / 3. */
export const ROOM_SLOTS = ['entry', 'hearth', 'pantry', 'moon', 'quilt', 'attic'] as const;
export type SlotName = (typeof ROOM_SLOTS)[number];

export const FACE_MORPHS = ['blinkL', 'blinkR', 'smile', 'surprise', 'sleepy'] as const;
export const MORPHS = [...FACE_MORPHS, 'inhale'] as const;
export type MorphName = (typeof MORPHS)[number];

const RIG = ['Root', 'Body', 'Head', 'EarL', 'EarR', 'ArmL', 'ArmR', 'LegL', 'LegR', 'Tail'];

export interface ModelSpec {
  nodes: readonly string[];
  morphs: readonly MorphName[];
  maxTriangles: number;
  maxBytes: number;
  maxMaterials?: number;
  /** Mesh primitives outside the named moving nodes. */
  maxStaticPrimitives?: number;
  moving?: readonly string[];
  height?: number;
}

const guest = (height: number, ...extra: string[]): ModelSpec => ({
  nodes: [...RIG, ...extra],
  morphs: MORPHS,
  maxTriangles: 8000,
  maxBytes: 600 * 1024,
  maxMaterials: 6,
  height,
});

/** In building order. All share one origin on the ground. */
export const SNOWMAN_PARTS = [
  'SnowmanBase', 'SnowmanMiddle', 'SnowmanHead', 'SnowmanFace', 'SnowmanArms', 'SnowmanScarf', 'SnowmanHat',
] as const;

export const SPECS: Readonly<Record<ModelName, ModelSpec>> = {
  pip: guest(0.55),
  bramble: guest(1.25, 'CapTip'),
  olive: guest(0.75, 'Specs'),
  tofu: guest(0.65, 'EarTipL', 'EarTipR'),
  mochi: guest(0.6, 'Tail2', 'Tail3'),
  curl: { nodes: [], morphs: [], maxTriangles: 8000, maxBytes: 600 * 1024, maxMaterials: 6 },
  inn: {
    nodes: [
      'Door', 'FireAnchor', 'Mobile', 'Smoke', 'DoorStep', 'StairBottom', 'StairTop',
      ...ROOMS.flatMap((r) => [`Bed_${r}`, `Stand_${r}`, `Lamp_${r}`]),
    ],
    morphs: [],
    maxTriangles: 40000,
    maxBytes: 2.5 * 1024 * 1024,
    maxStaticPrimitives: 25,
    moving: ['Door', 'Mobile'],
  },
  props: {
    nodes: [
      'Tree1', 'Tree2', 'Tree3', 'LampPost', 'Fence', 'Mug', 'Pillow', 'Candle', 'Guestbook',
      'KeepAcorn', 'KeepHoneyJar', 'KeepFeather', 'KeepCarrot', 'KeepBell',
      ...ROOMS.map((r) => `Blanket_${r}`),
    ],
    morphs: [],
    maxTriangles: 12000,
    maxBytes: 2 * 1024 * 1024,
  },
  study: {
    nodes: ['StudyClock', 'ClockHand', 'ClockAnchor', ...SNOWMAN_PARTS, 'Snowball', 'Sled', 'SnowFort'],
    morphs: [],
    maxTriangles: 9000,
    maxBytes: 400 * 1024,
  },
};

export const KEEPSAKES: Readonly<Record<GuestId, string>> = {
  pip: 'KeepAcorn',
  bramble: 'KeepHoneyJar',
  olive: 'KeepFeather',
  tofu: 'KeepCarrot',
  mochi: 'KeepBell',
};

/** Room shell dimensions from the art contract. */
export const COLUMN_PITCH = 3.36;
export const ROOM_WIDTH = 3.2;
export const ROOM_HEIGHT = 2.4;
export const ROOM_DEPTH = 2.6;

export function slotOf(room: RoomId): number {
  return ROOM_SLOTS.indexOf(room);
}

export class AssetError extends Error {
  readonly file: string;
  constructor(file: string, detail: string) {
    super(`3D model "${file}" could not be used: ${detail}`);
    this.file = file;
    this.name = 'AssetError';
  }
}
