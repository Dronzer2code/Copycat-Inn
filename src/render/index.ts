import type { WorldView } from '../shared/contracts.ts';
import { createFileSource } from './assets.ts';
import { InnWorld } from './world.ts';

export function createWorldView(canvas: HTMLCanvasElement): WorldView {
  return new InnWorld(canvas, createFileSource(import.meta.env.BASE_URL));
}
