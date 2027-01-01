// The rock face, from the beach to the sea floor, and the hoist that lowers the messages.
import { hash, make, noise } from "../px/bmp.ts";
import { R } from "../px/palette.ts";
import { perRow, rock, slab } from "../art/rock.ts";
import * as Reef from "../art/reef.ts";
import * as H from "../art/huts.ts";
import { grid } from "../px/bmp.ts";
import { cargo } from "./beach.ts";
import { FL, WL } from "./layout.ts";
import type { World } from "./world.ts";
const { ink, sand, lamp, leaf, wood, steel, white, coral, rock: stone } = R;

const face = perRow((y: number) => 6 - noise(y / 34, 3, 2) * 20 - noise(y / 9, 4, 2) * 4 - (y > WL ? -Math.min(26, (y - WL) * 0.06) : 0));
const fossil = grid([
  "...aaaa...",
  ".aabbbbaa.",
  ".ab.aa.ba.",
  "ab.abba.ba",
  "ab.ab.a.ba",
  "ab.abaa.ba",
  ".ab....ba.",
  ".aabbbbaa.",
  "...aaaa..."
], { a: stone[5], b: stone[4] });

export function cliff(w: World) {
  const { L, v } = w;
  if (v.cx > L.edge + 60 || !w.sees(L.edge - v.W - 40, v.W + 160, 0, FL)) return;
  const s = w.main(), x0 = Math.floor(L.edge - v.W * (L.wide ? 0.75 : 1)) - 30, wd = L.edge + 30 - x0;
  const b = w.keep("cliff", () => make(wd, FL + 70, (c) => {
    rock(c, 0, 0, wd, c.h, (x, y) => {
      const q = L.edge + face(y) - x0 - x;
      return y < 14 ? 0 : Math.min(q, y - 6);
    }, { depth: 60, cell: 19, seed: 3 });
    const n = w.box("numbers");
    slab(c, n.x - x0 - 9, n.y - 9, n.w + 18, n.h + 18);
    c.blit(fossil, n.x - x0 + n.w * 0.3, n.y - 30);
    for (let i = 0; i < 9; i++)
      c.blit(Reef.brain(20 + (i * 7) % 18, 10 + (i * 5) % 9, i, [
        R.teal,
        R.coral,
        R.violet
      ][i % 3]), wd - 60 - hash(i, 1) * 50, WL + 60 + i * 42);
  }));
  s.blit(b, x0, 0);
}
/** Boulders where the sand stops, so that the beach ends in rock and not in a line: right edge, middle, radii. */
const RIM = [[4, -36, 14, 12], [-26, -22, 9, 7], [6, -12, 23, 17], [3, 14, 17, 13]];
function rim(w: World) {
  if (w.v.cy > 40) return;
  RIM.forEach(([right, y, rx, ry], i) => {
    const stone = w.keep("rim" + i, () => make(rx * 2, ry * 2, (c) => rock(c, 0, 0, c.w, c.h, (px, py) => (1 - Math.hypot((px + 0.5 - rx) / rx, (py + 0.5 - ry) / ry)) * ry + noise(px / 6, py / 6 + i * 9) * 3 - 1.5, {
      depth: 9,
      cell: 22,
      seed: 11 + i,
      tone: 0.6
    })));
    w.s.blit(stone, w.L.edge + right - rx * 2, y - ry);
  });
}
/** Drawn after the rock: plants, the hoist and its line of cargo. */
export function hoist(w: World) {
  const { L, v, t } = w;
  const x = L.hoist;
  if (!w.sees(x - 60, 120)) return;
  const s = w.main(), foot = L.b.table.y - 36, top = L.rope + 4;
  rim(w);
  if (v.cy < FL)
    for (let i = 0; i < 16; i++) {
      const y = 26 + i * 17, ex = L.edge + face(y) - 1;
      if (!w.sees(ex - 12, 24, y, 20) || y > WL - 20) continue;
      for (let k = 0; k < 9 + hash(i, 2) * 12; k++) {
        const px = ex + Math.round(Math.sin(k * 0.3 + t + i) * k * 0.12) + (k > 6 ? 1 : 0), c = leaf[k > 10 ? 4 : 3];
        s.put(px, y + k, c);
        if (k % 3 === 0) { s.put(px + 1, y + k, leaf[4]); s.put(px + 2, y + k + 1, leaf[5]); s.put(px - 1, y + k + 1, leaf[2]); }
      }
      if (i % 4 === 1) {
        s.put(ex + 2, y + 9, coral[5]);
        s.put(ex + 1, y + 10, coral[4]);
        s.put(ex + 3, y + 10, coral[4]);
        s.put(ex + 2, y + 11, lamp[2]);
      }
    }
  // jib and wheel
  if (v.cy < 0) { s.line(L.pulley, top + 26, x, top - 2, wood[3], 3); s.line(L.pulley, top + 24, x, top - 4, wood[5]); }
  if (w.sees(x - 10, 20, top - 10, 20)) {
    s.ell(x, top, 6, 6, ink[0]);
    s.ell(x, top, 5, 5, steel[3]);
    s.ell(x, top, 2, 2, ink[1]);
    for (let k = 0; k < 3; k++) {
      const a = t * 2 + (k * 6.283) / 3;
      s.put(x + Math.round(Math.cos(a) * 4), top + Math.round(Math.sin(a) * 4), steel[5]);
    }
  }
  for (let y = Math.max(top + 5, v.cy); y < Math.min(foot, v.cy + v.H); y++) {
    s.put(x - 5, y, y % 4 ? sand[3] : ink[2]);
    s.put(x + 5, y, (y + 2) % 4 ? sand[4] : ink[2]);
  }
  const gap = 62, n = Math.ceil((foot - top) / gap);
  for (let i = 0; i < n; i++) {
    const y = top + 10 + ((i * gap + t * 22) % (n * gap));
    if (y > foot - 12 || !w.sees(x - 12, 24, y - 10, 30)) continue;
    cargo(s, i % 3, x + 5, y + 4);
    s.blit(H.crate, x - 3, y);
    s.put(x + 5, y - 1, ink[0]);
    if (y > WL && (Math.floor(t * 6) + i) % 3)
      for (let k = 0; k < 3; k++) s.put(x + 2 + ((k * 5 + i) % 9), y - 8 - ((t * 20 + k * 11) % 24), R.teal[6]);
  }
  if (w.sees(x - 30, 60, WL - 6, 12))
    for (let k = -14; k < 15; k++) if (hash(k, Math.floor(t * 8)) > 0.6) s.put(x + k, WL - 2 - (hash(k, 3) * 4 | 0), white[3]);
  const n2 = w.box("numbers"), fx = Math.round(n2.x + n2.w * 0.3), fy = n2.y - 30, q = w.since("fossil");
  w.hot("fossil", fx - 2, fy - 2, 14, 13);
  if (q < 2.5)
    for (let k = 0; k < 14; k++) {
      const a = k * 0.45 + 0.4, r = 5 + q * 9 + (k % 3) * 2;
      if (q * 6 > k * 0.6) s.put(fx + 5 + Math.cos(a + q * 2) * r, fy + 4 + Math.sin(a + q * 2) * r, lamp[2 + (k % 3)]);
    }

}
