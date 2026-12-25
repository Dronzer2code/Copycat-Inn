import type { RoomId } from '../shared/contracts.ts';

/** Left to right as the dollhouse is seen (docs/ART_DIRECTION.md): entry and moon, hearth and quilt, pantry and attic. */
const PAN: Record<RoomId, number> = { moon: -0.45, quilt: 0, hearth: 0, attic: 0.45, pantry: 0.45 };
export const DOOR_PAN = -0.5;

export const panOf = (room: RoomId | null | undefined): number => (room ? PAN[room] : DOOR_PAN);
