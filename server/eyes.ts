/**
 * Eyelid opening from the SDK's face landmarks.
 *
 * Layout evidence: the native graph loads MediaPipe `face_landmark_with_attention.tflite`, whose output is the
 * 478-point Face Mesh (468 surface points plus 10 iris points), and Presage states 478 x/y pixel locations.
 * The .proto does not document the order, so each frame must also pass the anatomical checks below.
 */
export interface Point { x?: number | null; y?: number | null }

interface Eye { outer: number; inner: number; lids: readonly (readonly [upper: number, lower: number])[] }

const EYES: readonly Eye[] = [
  { outer: 33, inner: 133, lids: [[160, 144], [159, 145], [158, 153]] },
  { outer: 263, inner: 362, lids: [[387, 373], [386, 374], [385, 380]] },
];
const CHIN = 152;
const MIN_EYE_WIDTH_PX = 8;

/** Mean lid gap divided by eye width, or null when the points cannot be a Face Mesh. */
export function eyeOpenness(points: readonly Point[], frameWidth: number, frameHeight: number): number | null {
  if (points.length !== 478 && points.length !== 468) return null;

  // Documented as pixels. Other Face Mesh builds give 0..1, which needs the frame size to undo the aspect ratio.
  const outerX = Math.abs(points[EYES[0]!.outer]?.x ?? 0);
  const otherX = Math.abs(points[EYES[1]!.outer]?.x ?? 0);
  const normalised = outerX <= 2 && otherX <= 2;
  const sx = normalised ? frameWidth : 1;
  const sy = normalised ? frameHeight : 1;
  const at = (i: number) => ({ x: (points[i]?.x ?? NaN) * sx, y: (points[i]?.y ?? NaN) * sy });

  const left = at(EYES[0]!.outer);
  const right = at(EYES[1]!.outer);
  const span = Math.hypot(right.x - left.x, right.y - left.y);
  if (!(span > MIN_EYE_WIDTH_PX * 2)) return null;

  // "Down the face" is perpendicular to the eye line, on the chin's side, so a tilted head does not matter.
  const chin = at(CHIN);
  let downX = -(right.y - left.y) / span;
  let downY = (right.x - left.x) / span;
  const chinSide = (chin.x - (left.x + right.x) / 2) * downX + (chin.y - (left.y + right.y) / 2) * downY;
  if (!(Math.abs(chinSide) > span * 0.4)) return null;
  if (chinSide < 0) { downX = -downX; downY = -downY; }

  let gaps = 0;
  let widths = 0;
  for (const eye of EYES) {
    const outer = at(eye.outer);
    const inner = at(eye.inner);
    const width = Math.hypot(inner.x - outer.x, inner.y - outer.y);
    if (!(width >= MIN_EYE_WIDTH_PX) || width < span * 0.1 || width > span * 0.6) return null;
    let gap = 0;
    for (const [u, l] of eye.lids) {
      const upper = at(u);
      const lower = at(l);
      const along = (((upper.x + lower.x) / 2 - outer.x) * (inner.x - outer.x)
        + ((upper.y + lower.y) / 2 - outer.y) * (inner.y - outer.y)) / (width * width);
      if (!(along > 0 && along < 1)) return null;
      gap += (lower.x - upper.x) * downX + (lower.y - upper.y) * downY;
    }
    gaps += gap / eye.lids.length;
    widths += width;
  }
  const ratio = gaps / widths;
  return ratio > -0.1 && ratio < 1 ? Math.max(0, ratio) : null;
}
