import { Bmp, bay, clamp, fbm, hash, noise } from "../px/bmp.ts";
import { R } from "../px/palette.ts";

export type RockOpt = { ramp?: number[]; cell?: number; seed?: number; tone?: number; squash?: number; depth?: number };
/**
 * Broken rock: every stone is a facet with its own tilt, a lit upper-left edge and a dark seam.
 * `inside(x, y)` gives the distance into the mass (<= 0 is outside); stone sinks into shadow with it.
 */
export function rock(b: Bmp, x0: number, y0: number, w: number, h: number, inside: (x: number, y: number) => number, o: RockOpt = {}) {
  const ramp = o.ramp ?? R.rock, S = o.cell ?? 17, V = S * (o.squash ?? 0.72), seed = o.seed ?? 1;
  // stones and slow noise are worked out once per cell, not once per pixel
  const gx0 = Math.floor((x0 - 5) / S) - 1,
    gy0 = Math.floor((y0 - 5) / V) - 1,
    gw = Math.ceil((w + 10) / S) + 4,
    gh = Math.ceil((h + 10) / V) + 4,
    px = new Float32Array(gw * gh),
    py = px.slice(),
    ph = px.slice();
  for (let v = 0; v < gh; v++)
    for (let u = 0; u < gw; u++) {
      const i = v * gw + u;
      px[i] = u + gx0 + 0.15 + hash(u + gx0, v + gy0, seed) * 0.7;
      py[i] = v + gy0 + 0.15 + hash(u + gx0, v + gy0, seed + 9) * 0.7;
      ph[i] = hash(u + gx0, v + gy0, seed + 5);
    }
  const cw = Math.ceil(w / 3) + 1, wobX = new Float32Array(cw), wobY = new Float32Array(cw), big = new Float32Array(cw);
  for (let y = y0; y < y0 + h; y++) {
    if ((y - y0) % 3 === 0)
      for (let i = 0; i < cw; i++) {
        const x = x0 + i * 3;
        wobX[i] = (noise(x / 9, y / 9, seed) - 0.5) * 7;
        wobY[i] = (noise(x / 9, y / 9, seed + 1) - 0.5) * 7;
        big[i] = (fbm(x / 60, y / 40, seed + 3) - 0.5) * 2;
      }
    for (let x = x0; x < x0 + w; x++) {
      const q = inside(x, y); if (q <= 0) continue;
      const k = ((x - x0) / 3) | 0,
        m = (x - x0) / 3 - k,
        wx = (x + wobX[k] + (wobX[k + 1] - wobX[k]) * m) / S,
        wy = (y + wobY[k] + (wobY[k + 1] - wobY[k]) * m) / V,
        gx = Math.floor(wx) - gx0,
        gy = Math.floor(wy) - gy0;
      let a = 99, c = 99, ax = 0, ay = 0, ah = 0;
      for (let j = -1; j < 2; j++)
        for (let i = -1; i < 2; i++) {
          const n = (gy + j) * gw + gx + i, dx = wx - px[n], dy = wy - py[n], d = dx * dx + dy * dy;
          if (d < a) { c = a; a = d; ax = dx; ay = dy; ah = ph[n]; } else if (d < c) c = d;
        }
      const seam = Math.sqrt(c) - Math.sqrt(a);
      let t = 2.5 + (ah - 0.5) * 1.7 - (ax * 0.9 + ay * 1.5) * 1.35 + big[k] + (o.tone ?? 0);
      if (seam < 0.09) t -= 1.7; else if (seam < 0.2 && ax + ay < -0.15) t += 0.9;
      t -= Math.min(2.6, Math.max(0, q - 8) / (o.depth ?? 46)); if (q < 2.4) t += 1.3;
      b.put(x, y, ramp[clamp(Math.floor(t + (bay(x, y) - 0.5) * 0.55), 0, ramp.length - 1)]);
    }
  }
}
/** Remembers a per-row edge, which the pixels of that row then share. */
export const perRow = (f: (y: number) => number) => {
  let at = NaN, v = 0;
  return (y: number) => { if (y !== at) { at = y; v = f(y); } return v; };
};
/** Remembers a per-column height. */
export const perCol = (f: (x: number) => number) => {
  const m = new Map<number, number>();
  return (x: number) => { let v = m.get(x); if (v === undefined) m.set(x, (v = f(x))); return v; };
};
/** A slab cut flat and polished so that it can carry carved type. */
export function slab(b: Bmp, x: number, y: number, w: number, h: number) {
  const { rock: r } = R;
  b.rect(x, y, w, h, (i, j) => (noise(i / 18, j / 5, 4) > 0.74 ? r[1] : r[0]));
  b.rect(x, y, w, 2, r[0]);
  b.hl(x - 1, y - 1, w + 2, R.ink[0]);
  b.vl(x - 1, y - 1, h + 2, R.ink[0]);
  b.hl(x, y + h, w + 1, r[4]);
  b.vl(x + w, y, h + 1, r[3]);
  for (let i = 0; i < 14; i++) {
    const e = hash(i, 1, w);
    const px = i & 1 ? x + Math.floor(e * w) : hash(i, 3) > 0.5 ? x : x + w - 1,
      py = i & 1 ? (hash(i, 3) > 0.5 ? y : y + h - 1) : y + Math.floor(e * h);
    b.rect(px - 1, py - 1, 3, 2, r[2]);
  }
}
