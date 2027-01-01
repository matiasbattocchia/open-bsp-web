// The coral city. Each coral is built in three passes, shadow, flesh and light, so clusters stay clean.
import { Bmp, bay, clamp, hash, lerp, make, noise, rng } from "../px/bmp.ts";
import { R } from "../px/palette.ts";
const { coral, tang, violet, teal, blue, lamp, leaf, white, sand, ink } = R;

type Seg = [number, number, number, number, number, number]; // x0 y0 r0 x1 y1 r1
/** Tubes drawn dark, then mid, then lit: overlaps read as volume, not as noise. */
export function tubes(b: Bmp, segs: Seg[], ramp: number[], _tip = 0) {
  const pass = (k: number, ox: number, oy: number, c: number) => segs.forEach(([x0, y0, r0, x1, y1, r1]) => {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
    for (let i = 0; i <= n; i++) {
      const u = i / n, r = lerp(r0, r1, u) * k;
      const x = lerp(x0, x1, u) + ox * lerp(r0, r1, u), y = lerp(y0, y1, u) + oy * lerp(r0, r1, u);
      if (r < 0.9) b.put(Math.round(x), Math.round(y), c); else b.ell(x, y, r, r, c);
    }
  });
  pass(1.12, 0, 0, ramp[1]); pass(0.9, -0.1, -0.05, ramp[2]); pass(0.66, -0.28, -0.12, ramp[3]); pass(0.32, -0.42, -0.2, ramp[4]);

}
export function branchSegs(x: number, y: number, ang: number, len: number, r: number, depth: number, rnd: () => number, out: Seg[] = [], tips: number[][] = []): { segs: Seg[]; tips: number[][] } {
  const bend = (rnd() - 0.5) * 0.5,
    mx = x + Math.cos(ang) * len * 0.5,
    my = y + Math.sin(ang) * len * 0.5,
    a2 = ang + bend,
    ex = mx + Math.cos(a2) * len * 0.5,
    ey = my + Math.sin(a2) * len * 0.5,
    r2 = Math.max(0.8, r * 0.78);
  out.push([x, y, r, mx, my, (r + r2) / 2], [mx, my, (r + r2) / 2, ex, ey, r2]);
  if (depth <= 0) { tips.push([ex, ey]); return { segs: out, tips }; }
  const n = rnd() > 0.72 ? 3 : 2;
  for (let i = 0; i < n; i++)
    branchSegs(ex, ey, a2 + (i - (n - 1) / 2) * (0.85 + rnd() * 0.3) + (rnd() - 0.5) * 0.3 - (a2 + Math.PI / 2) * 0.22, len * (0.68 + rnd() * 0.2), r2, depth - 1, rnd, out, tips);
  return { segs: out, tips };
}
export const branch = (w: number, h: number, seed: number, ramp = coral, r = 5, depth = 4) => make(w, h, (b) => {
  const { segs, tips } = branchSegs(w / 2, h, -Math.PI / 2, h * 0.3, r, depth, rng(seed));
  tubes(b, segs, ramp);
  for (const [x, y] of tips) { b.ell(x, y, 1.4, 1.4, ramp[5]); b.put(Math.round(x - 0.4), Math.round(y - 1), ramp[6]); }
  b.outline(false);
});
export const tubeCoral = (w: number, h: number, seed: number, ramp = violet) => make(w, h, (b) => {
  const n = Math.round(w / 9),
    list = Array.from({ length: n }, (_, i) => ({
      x: 2 + (i / Math.max(1, n - 1)) * (w - 14) + (hash(i, 1, seed) - 0.5) * 5,
      w: 8 + Math.floor(hash(i, 2, seed) * 5),
      t: (0.12 + 0.62 * Math.abs(i / Math.max(1, n - 1) - 0.5) * 2 * (0.5 + 0.6 * hash(i, 3, seed))) * h
    })).sort((p, q) => p.t - q.t);
  for (const q of list) {
    const x = Math.round(q.x), y = Math.round(q.t) + 3;
    b.rect(x - 1, y, q.w + 2, h - y, ramp[0]);
    b.col(x, y, q.w, h - y, ramp.slice(1, 6), 0.3, 0.3);
    for (let j = y + 5; j < h; j += 6) b.hl(x + 1, j + (hash(j, q.w) > 0.5 ? 1 : 0), q.w - 2, ramp[2]);
    b.ell(x + q.w / 2 - 0.5, y, q.w / 2 + 1, 3, ramp[0]);
    b.ell(x + q.w / 2 - 0.5, y, q.w / 2, 2.4, ramp[5]);
    b.ell(x + q.w / 2 - 0.5, y + 0.4, q.w / 2 - 1.6, 1.4, ramp[0]);
  }
});
export const brain = (w: number, h: number, seed: number, ramp = teal) => make(w, h + 1, (b) => {
  b.ball(w / 2, h, w / 2 - 1, h - 2, ramp, { hi: 5 });
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const c = b.get(x, y);
      if (!c) continue;
      const v = Math.sin(noise(x / 9, y / 7, seed) * 26);
      if (v > 0.45) b.put(x, y, Math.max(ramp[0], c - 1)); else if (v < -0.8) b.put(x, y, Math.min(ramp[6], c + 1));
    }
  b.rect(0, h, w, 1, 0);
  b.outline(true);
});
export const fan = (w: number, h: number, seed: number, ramp = violet) => make(w, h, (b) => {
  const cx = w / 2;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const dx = (x - cx) / (w / 2), dy = (h - y) / h, a = Math.atan2(dx * 0.9, dy), r = Math.hypot(dx * 0.86, dy);
      if (r > 0.93 + 0.07 * Math.sin(a * 9 + seed) || r < 0.08 || Math.abs(a) > 1.35) continue;
      const rib = Math.abs(((a * 13 + Math.sin(r * 9 + seed) * 0.7) % 1) + (a < 0 ? 1 : 0)),
        ring = (r * 17 + Math.sin(a * 11) * 0.8) % 1,
        on = rib < 0.36 || ring < 0.34;
      if (!on) continue;
      b.put(x, y, ramp[clamp(Math.floor(2 + r * 3.4 + (rib < 0.36 ? 0.6 : 0) - dx * 0.8), 1, 6)]);
    }
  tubes(b, [
    [cx, h, 3, cx, h - 10, 2],
    [cx, h - 8, 2, cx - w * 0.16, h * 0.4, 1],
    [cx, h - 8, 2, cx + w * 0.14, h * 0.34, 1]
  ], ramp);
});
export const shelfCoral = (w: number, h: number, seed: number, ramp = tang) => make(w, h, (b) => {
  b.col(w / 2 - 4, 6, 8, h - 6, ramp.slice(0, 4), 0.3);
  const n = Math.max(2, Math.round(h / 13));
  for (let i = n - 1; i >= 0; i--) {
    const y = 5 + i * ((h - 10) / n),
      rx = (w / 2 - 2) * (0.55 + 0.45 * hash(i, 1, seed)) * (i === 0 ? 0.8 : 1),
      cx = w / 2 + (hash(i, 2, seed) - 0.5) * (w - 2 * rx) * 0.8;
    b.ell(cx, y + 3, rx, 4.4, ramp[0]);
    b.ell(cx, y + 2, rx, 3.8, ramp[2]);
    b.ell(cx, y, rx, 3.4, (x, yy) => ramp[clamp(Math.floor(4.4 - ((x - cx) / rx) * 1.2 + (yy - y) * -0.2 + (hash(x >> 1, yy, seed) > 0.8 ? 0.8 : 0)), 2, 6)]);
  }
});
/** A tower of the coral city: lumpy storeys, lit windows. */
export const tower = (w: number, h: number, seed: number, ramp = coral) => make(w, h, (b) => {
  let y = h; const n = Math.max(2, Math.round(h / 26)); const cx = w / 2;
  for (let i = 0; i < n; i++) {
    const u = i / n,
      sh = Math.round(h / (n + 0.8)),
      half = Math.round((w / 2 - 2) * lerp(1, 0.46, u) * (0.88 + 0.2 * hash(i, 1, seed)));
    y -= sh;
    for (let j = 0; j < sh; j++) {
      const bulge = half - Math.round(Math.pow(Math.abs(j / sh - 0.5) * 2, 3) * 3);
      for (let x = -bulge; x < bulge; x++) {
        const k = (x + bulge) / (2 * bulge),
          v = 1 - Math.abs(k - 0.3) / (k < 0.3 ? 0.66 : 0.84),
          pit = hash((cx + x) >> 1, (y + j) >> 1, seed) > 0.93 ? -1 : 0;
        b.put(Math.round(cx + x), y + j, ramp[clamp(Math.floor(0.6 + v * 4.4 + pit + (bay(x, j) - 0.5) * 0.5), 0, 5)]);
      }
    }
    b.ell(cx - 0.5, y + sh - 1, half + 1.5, 2.4, (x) => ramp[x < cx ? 5 : 3]);
    b.hl(Math.round(cx - half), y + sh + 1, half * 2, ramp[1]);
    const cols = Math.max(1, Math.floor(half / 5));
    for (let c = 0; c < cols; c++) {
      const wx = Math.round(cx + (c - (cols - 1) / 2) * 9 - 1), wy = y + Math.round(sh * 0.42), on = hash(c, i, seed + 3) > 0.32;
      b.rect(wx - 1, wy, 5, 8, ramp[0]);
      b.hl(wx, wy - 1, 3, ramp[0]);
      b.rect(wx, wy + 1, 3, 6, on ? lamp[2] : ink[1]);
      if (on) b.put(wx, wy + 1, lamp[3]);
    }
  }
  const top = Math.round((w / 2 - 2) * 0.5);
  b.ball(cx - 0.5, y, top, Math.min(y - 1, top * 1.2), ramp, { hi: 6 });
  b.outline(true);
});

/** Kelp, redrawn each frame along a slow wave. */
export function kelp(b: Bmp, x: number, y: number, h: number, t: number, seed: number, ramp = leaf) {
  for (let i = 0; i < h; i++) {
    const u = i / h,
      px = Math.round(x + Math.sin(i * 0.045 + t * 0.9 + seed) * u * 9 + Math.sin(i * 0.11 - t * 0.6 + seed) * u * 3),
      py = y - i;
    b.put(px, py, ramp[2]);
    b.put(px + 1, py, ramp[1]);
    if (i % 7 === 3 && i > 4) {
      const side = (i / 7) & 1 ? 1 : -1, l = 9 - Math.floor(u * 4);
      for (let k = 1; k < l; k++) {
        const yy = py - Math.round(k * 0.5 + Math.sin(t * 1.2 + i) * 0.8 * (k / l));
        b.put(px + side * k + (side > 0 ? 1 : 0), yy, ramp[k > l - 3 ? 5 : 4]);
        if (k < l - 2) b.put(px + side * k + (side > 0 ? 1 : 0), yy + 1, ramp[3]);
      }
    }
  }
}
export function anemone(b: Bmp, x: number, y: number, t: number, seed: number, ramp = coral, n = 13, l = 15) {
  b.ball(x, y, 9, 5, violet, { hi: 4 });
  for (const back of [1, 0])
    for (let i = 0; i < n; i++) {
      if ((i & 1) === back) continue;
      const a = -Math.PI * (0.1 + (0.8 * i) / (n - 1));
      let px = x + ((i / (n - 1)) * 14 - 7), py = y - 3;
      for (let k = 0; k < l; k++) {
        const s = a + Math.sin(t * 1.6 + i * 0.7 + k * 0.22 + seed) * 0.35 * (k / l);
        px += Math.cos(s);
        py += Math.sin(s);
        const c = k > l - 3 ? ramp[6] : back ? ramp[2] : ramp[k < 3 ? 3 : 4];
        b.put(Math.round(px), Math.round(py), c);
        if (!back && k < l - 1) b.put(Math.round(px) + 1, Math.round(py), ramp[3]);
      }
    }
}
export const clam = (open: number) => make(26, 22, (b) => {
  const lift = Math.round(open * 9);
  b.ell(13, 17, 11, 4, violet[1]);
  for (let x = 2; x < 24; x++) {
    const s = Math.sin(((x - 2) / 22) * Math.PI), hh = Math.round(s * 5), rib = (x % 4) < 2 ? 1 : 0;
    for (let j = 0; j < hh; j++) b.put(x, 16 + j, blue[clamp(3 + rib - (j >> 1), 0, 6)]);
    for (let j = 0; j < Math.round(s * 7) + 1; j++) b.put(x, 14 - lift - j, blue[clamp(4 + rib - (x > 16 ? 1 : 0), 0, 6)]);
  }
  if (lift > 2) {
    b.rect(4, 15 - lift, 18, lift, ink[0]);
    b.hl(5, 15, 16, coral[3]);
    b.hl(4, 16, 18, coral[4]);
    b.ball(13, 14, 3, 3, white);
  }
  b.outline(true);
});
export const wreck = (w: number, h: number) => make(w, h, (b) => { // the hull that became a sorting hall
  const { wood } = R;
  for (let x = 0; x < w; x++) {
    const u = x / w, top = 6 + Math.sin(u * Math.PI) * -4 + 4, bot = h;
    for (let y = Math.round(top); y < bot; y++) {
      const pl = (y - Math.round(top)) % 9,
        c = pl === 0 ? 4 : pl === 8 ? 0 : 2 + (noise(x / 14, y, 3) > 0.66 ? -1 : 0) + (x % 46 === 0 ? -1 : 0);
      b.put(x, y, wood[clamp(c, 0, 6)]);
    }
  }
});
export { sand };
