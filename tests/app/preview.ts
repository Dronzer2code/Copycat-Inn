import { boot } from '../../src/app/boot.ts';
import { createSignalHub } from '../../src/signals/index.ts';
import { createSim } from '../../src/sim/index.ts';
import type { RoomId, WorldView } from '../../src/shared/contracts.ts';
import { FakeAudio, FakeView } from './fakes.ts';

const CELL: Record<RoomId, [number, number]> = { moon: [0, 0], quilt: [1, 0], attic: [2, 0], hearth: [1, 1], pantry: [2, 1] };

class FlatWorld extends FakeView {
  private readonly canvas: HTMLCanvasElement;
  private roomOf: Partial<Record<string, RoomId | null>> = {};
  constructor(canvas: HTMLCanvasElement) { super(); this.canvas = canvas; }
  private box(col: number, row: number): [number, number, number, number] {
    const w = this.canvas.width * 0.16, h = w * 0.74;
    return [this.canvas.width / 2 + (col - 1.5) * w, this.canvas.height * 0.3 + row * h, w - 8, h - 8];
  }
  override resize(w: number, h: number): void {
    this.canvas.width = w; this.canvas.height = h;
    const c = this.canvas.getContext('2d')!;
    const sky = c.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#1e2a4a'); sky.addColorStop(0.7, '#6d78a8'); sky.addColorStop(1, '#eaf1fa');
    c.fillStyle = sky; c.fillRect(0, 0, w, h);
    for (let col = 0; col < 3; col++) for (let row = 0; row < 2; row++) { c.fillStyle = ['#c98a5a', '#d9a066', '#b87850'][(col + row) % 3]!; c.fillRect(...this.box(col, row)); }
  }
  override render(snapshot: Parameters<WorldView['render']>[0]): void {
    this.roomOf = Object.fromEntries((snapshot?.guests ?? []).map((g) => [g.id, g.room]));
  }
  override anchor(target: Parameters<WorldView['anchor']>[0] = { door: true }): { x: number; y: number } | null {
    const room = 'room' in target ? target.room : 'guest' in target ? this.roomOf[target.guest] : null;
    const [x, y, w, h] = this.box(...(room ? CELL[room] : ([0, 1] as [number, number])));
    return { x: x + w / 2, y: y + h * 0.45 };
  }
}

boot({ createSignalHub, createSim, createWorldView: (canvas) => new FlatWorld(canvas), createAudio: () => new FakeAudio() });
