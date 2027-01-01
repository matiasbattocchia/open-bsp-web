// The paper plane that takes the crab from the harbour to his island. It is drawn from its folds in every
// frame, so that it can open, bank and close without a single turned pixel.
import { bay } from "../px/bmp.ts";
import { R } from "../px/palette.ts";
import type { Screen } from "../px/screen.ts";

const { white, blue, tang, teal, lamp, wood, ink } = R;
type P = [number, number];

/** `open` 0..1 unfolds it; `pitch` is how many pixels the nose rises. */
export function glider(s: Screen, x: number, y: number, open: number, pitch: number, t: number) {
  const at = (u: number, v: number): P => [Math.round(x + u * open), Math.round(y + v * open - (u / 56) * pitch)];
  const nose = at(58, 0), crease = at(-46, -3), far = at(-56, -19), near = at(-64, 13), keel = at(-34, 24), root = at(-38, 5);
  s.poly([nose, crease, far], blue[5]);
  s.poly([nose, root, keel], blue[3]);
  s.poly([nose, crease, near], white[3]);
  // the near wing turns away from the moon towards its tail
  for (let i = 0; i < 46 * open; i++) {
    const u = -64 + i, top = at(u, -3 + Math.max(0, (-46 - u) * 0.9)), low = at(u, 13 - (u + 64) * 0.107);
    for (let j = top[1]; j < low[1]; j++) if (bay(top[0], j) > i / 40) s.put(top[0], j, white[2]);
  }
  // airmail edges
  for (let i = 0; i < 9; i++) {
    const a = at(-46 - i * 2, -3 + i * 1.78), c = [tang[3], white[3], teal[4]][i % 3];
    s.rect(a[0], a[1], 4, 2, c);
  }
  s.line(...nose, ...far, white[3]);
  s.line(...nose, ...crease, blue[4]);
  s.line(...nose, ...near, blue[2]);
  s.line(...nose, ...keel, ink[1]);
  if (open < 0.9) return;
  // a lamp swings from the nose
  const [lx, ly] = at(50, 2), sway = Math.round(Math.sin(t * 2.2) * 1.5);
  s.line(lx, ly, lx + sway, ly + 6, wood[4]);
  s.rect(lx + sway - 2, ly + 7, 5, 6, ink[0]);
  s.rect(lx + sway - 1, ly + 8, 3, 4, lamp[3]);
  s.put(lx + sway, ly + 9, lamp[4]);
}
