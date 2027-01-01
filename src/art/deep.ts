// The cable station and the coral that forks.
import { Bmp, bay, clamp, hash, lerp, make, noise, rng } from "../px/bmp.ts";
import { PUL, R } from "../px/palette.ts";
import { branchSegs, tubes } from "./reef.ts";
const { steel, ink, lamp, led, blue, coral, server } = R;

const bolts = (b: Bmp, x: number, y: number, w: number, h: number) => {
  for (const [i, j] of [
    [2, 2],
    [w - 4, 2],
    [2, h - 4],
    [w - 4, h - 4]
  ]) { b.rect(x + i, y + j, 2, 2, steel[5]); b.put(x + i + 1, y + j + 1, steel[1]); }
};
/** The bezel of the big screen; the text inside is the page's. */
export const monitor = (w: number, h: number) => make(w + 36, h + 54, (b) => {
  const X = 18, Y = 24;
  b.rect(X - 14, Y - 12, w + 28, h + 26, ink[0]);
  b.rect(X - 13, Y - 11, w + 26, h + 24, (x, y) => steel[clamp(Math.floor(3.6 - ((x - X) / w) * 1.6 - ((y - Y) / h) * 0.6 + (bay(x, y) - 0.5) * 0.4), 1, 4)]);
  b.hl(X - 13, Y - 11, w + 26, steel[5]);
  b.vl(X - 13, Y - 11, h + 24, steel[4]);
  b.hl(X - 13, Y + h + 12, w + 26, steel[1]);
  b.rect(X - 6, Y - 5, w + 12, h + 10, ink[0]);
  b.rect(X - 5, Y - 4, w + 10, h + 8, ink[0]);
  for (let y = 0; y < h + 6; y += 2) b.hl(X - 4, Y - 3 + y, w + 8, ink[1]);
  b.rect(X - 5, Y + h + 4, w + 10, 1, steel[4]);
  bolts(b, X - 13, Y - 11, w + 26, h + 24);
  b.vl(X + 12, 2, 11, steel[2]);
  b.vl(X + 13, 2, 11, steel[4]);
  b.ell(X + 12.5, 3, 2.4, 2.4, coral[4]);
  b.vl(X + 20, 6, 7, steel[3]);
  for (const x of [
    X + 14,
    X + w - 22
  ]) { b.rect(x, Y + h + 13, 9, 17, steel[2]); b.vl(x, Y + h + 13, 17, steel[4]); b.vl(x + 8, Y + h + 13, 17, steel[1]); }
});
/** The station: a pressure dome with a lit port, on legs. */
export const dome = make(150, 122, (b) => {
  for (const x of [16, 52, 92, 126]) {
    b.col(x, 96, 8, 24, steel.slice(0, 5), 0.3);
    b.rect(x - 3, 117, 14, 4, steel[2]);
    b.hl(x - 3, 117, 14, steel[4]);
  }
  b.ball(75, 78, 66, 62, steel, { hi: 5, dither: 0.6 });
  b.rect(0, 92, 150, 30, 0);
  for (const x of [16, 52, 92, 126]) {
    b.col(x, 96, 8, 24, steel.slice(0, 5), 0.3);
    b.rect(x - 3, 117, 14, 4, steel[2]);
    b.hl(x - 3, 117, 14, steel[4]);
  }
  b.rect(6, 88, 138, 9, steel[2]);
  b.hl(6, 88, 138, steel[5]);
  b.hl(6, 96, 138, steel[0]);
  for (let x = 12; x < 140; x += 10) { b.put(x, 92, steel[5]); b.put(x + 1, 93, steel[0]); }
  for (let y = 18; y < 88; y++)
    for (const q of [-0.62, 0, 0.62]) {
      const hw = Math.sqrt(Math.max(0, 1 - ((y - 78) / 62) ** 2)) * 66;
      b.put(Math.round(75 + hw * q), y, steel[1]);
      b.put(Math.round(75 + hw * q) + 1, y, steel[4]);
    }
  for (let x = 14; x < 136; x++) { b.put(x, 54, steel[1]); b.put(x, 55, steel[4]); }
  b.ell(75, 62, 23, 23, ink[0]);
  b.ell(75, 62, 22, 22, steel[3]);
  b.ell(75, 62, 18, 18, ink[0]);
  b.ell(75, 62, 17, 17, (x, y) => lamp[clamp(Math.floor(3.2 - Math.hypot(x - 70, y - 56) / 8 + bay(x, y) * 0.8), 0, 4)]);
  b.vl(75, 45, 34, steel[1]);
  b.hl(58, 62, 35, steel[1]);
  for (let i = 0; i < 12; i++)
    b.rect(Math.round(75 + Math.cos(i * 0.5236) * 20), Math.round(62 + Math.sin(i * 0.5236) * 20), 1, 1, steel[5]);
  for (const x of [26, 114]) { b.ell(x, 72, 7, 7, ink[0]); b.ell(x, 72, 5, 5, lamp[2]); b.ell(x - 1, 71, 2, 2, lamp[3]); }
  b.rect(68, 8, 14, 10, steel[2]);
  b.hl(68, 8, 14, steel[4]);
  b.rect(72, 2, 6, 6, coral[3]);
  b.hl(72, 2, 6, coral[5]);
  b.outline(true);
});
export const cabinet = (w: number, h: number, seed: number) => make(w, h, (b) => {
  b.rect(0, 0, w, h, server[0]);
  b.rect(1, 1, w - 2, h - 2, server[2]);
  b.hl(1, 1, w - 2, server[4]);
  b.vl(1, 1, h - 2, server[3]);
  for (let y = 4; y < h - 6; y += 6) {
    b.rect(3, y, w - 6, 4, server[0]);
    for (let x = 5; x < w - 10; x += 2) b.put(x, y + 2, server[3]);
    const k = hash(y, seed);
    b.put(w - 6, y + 1, k > 0.6 ? lamp[2] : led[1]);
    b.put(w - 6, y + 2, k > 0.3 ? led[1] : R.glow[2]);
  }
});
export const lampPost = make(18, 74, (b) => {
  b.rect(8, 12, 3, 60, steel[2]);
  b.vl(8, 12, 60, steel[4]);
  b.rect(5, 70, 9, 4, steel[2]);
  b.hl(5, 70, 9, steel[4]);
  b.rect(5, 3, 9, 10, ink[0]);
  b.rect(6, 4, 7, 8, lamp[2]);
  b.rect(7, 5, 3, 5, lamp[4]);
  b.rect(3, 1, 13, 2, steel[3]);
  b.hl(3, 1, 13, steel[5]);
});
/** A cable along points; `run` lights it with the turning entries of the palette. */
export function cable(b: Bmp, p: number[][], run: boolean, tone = 0) {
  for (const pass of [0, 1]) {
    let k = 0;
    for (let i = 0; i + 1 < p.length; i++) {
      const [x0, y0] = p[i], [x1, y1] = p[i + 1], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
      for (let j = 0; j < n; j++, k++) {
        const x = Math.round(lerp(x0, x1, j / n)), y = Math.round(lerp(y0, y1, j / n));
        if (!pass)
          b.rect(x - 1, y - 1, 4, 4, ink[0]);
        else {
          b.put(x, y, run ? PUL + ((k >> 2) & 7) : blue[4 + tone]);
          b.put(x, y + 1, run ? PUL + ((k >> 2) & 7) : blue[2 + tone]);
        }
      }
    }
  }
}
export const hang = (x0: number, y0: number, x1: number, y1: number, sag: number, n = 12) => Array.from({ length: n + 1 }, (_, i) => {
  const u = i / n;
  return [lerp(x0, x1, u), lerp(y0, y1, u) + Math.sin(u * Math.PI) * sag];
});

// ---- the coral that forks ----
export type Limb = { x: number; y: number; dir: number; segs: ReturnType<typeof branchSegs>["segs"]; tips: number[][]; w: number; h: number; r: number; cache: (Bud | undefined)[] };
export type Bud = { b: Bmp; dx: number; dy: number };
/** One trunk, and side limbs until there are exactly `count` tips. */
export function forkTree(count: number, height: number, spread: number) {
  const r = rng(77), sway = (y: number) => Math.sin(y / 74) * 13 + Math.sin(y / 31 + 1) * 4, limbs: Limb[] = [];
  let left = count, i = 0;
  const n = Math.max(6, Math.round(height / 21));
  while (left > 0 && i < 400) {
    const row = i % n,
      y = 34 + row * ((height - 40) / n) + (i >= n ? 9 : 0),
      dir = ((i + (i / n | 0)) & 1) ? 1 : -1,
      u = y / height,
      want = Math.min(left, Math.max(1, Math.round((count / (n * 1.25)) * (0.7 + 0.6 * r()))));
    const len = spread * (0.17 + 0.12 * r()) * (1.1 - u * 0.35); let best: ReturnType<typeof branchSegs> | null = null;
    for (let d = 5; d >= 0; d--) {
      const t = branchSegs(0, 0, dir > 0 ? -0.62 - r() * 0.35 : -Math.PI + 0.62 + r() * 0.35, len, 4.2 - u * 1.4, d, r);
      best = t;
      if (t.tips.length <= want) break;
    }
    left -= best!.tips.length; limbs.push({ x: sway(y), y: -y, dir, ...best!, w: 0, h: 0, r: 4, cache: [] }); i++;
  }
  // the last limb gives back what it has too many of
  while (left < 0) { limbs[limbs.length - 1].tips.pop(); left++; }
  return { limbs, sway, height };
}
const GROW = 9;
/** Limb at one of nine stages of growth, baked when first needed. */
export function limbAt(l: Limb, g: number) {
  const k = clamp(Math.ceil(g * GROW), 0, GROW); if (!k) return null; const hit = l.cache[k]; if (hit) return hit;
  const u = k / GROW,
    reach = u * 1.02,
    far = Math.max(...l.segs.map((s) => Math.hypot(s[3], s[4]))),
    S = Math.ceil(far + 8) * 2,
    c = S / 2;
  const seg = l.segs.flatMap(([x0, y0, r0, x1, y1, r1]) => {
    const a = Math.hypot(x0, y0) / far, b = Math.hypot(x1, y1) / far;
    if (a >= reach) return [];
    const q = b <= reach ? 1 : (reach - a) / Math.max(0.001, b - a), z = lerp(0.55, 1, u);
    return [[
      c + x0,
      c + y0,
      Math.max(0.7, r0 * z),
      c + lerp(x0, x1, q),
      c + lerp(y0, y1, q),
      Math.max(0.7, lerp(r0, r1, q) * z)
    ]] as [number, number, number, number, number, number][];
  });
  const big = make(S, S, (b) => tubes(b, seg, coral)), q = big.trim();
  return (l.cache[k] = { b: make(q.w, q.h, (b) => b.blit(big, 0, 0, false, q.x0, q.y0, q.w, q.h)), dx: q.x0 - c, dy: q.y0 - c });
}
export const trunk = (height: number, sway: (y: number) => number) => make(80, height + 20, (b) => {
  for (let y = 0; y < b.h; y++) {
    const up = b.h - y,
      u = up / b.h,
      r = lerp(15, 4, u ** 0.8) + (up < 26 ? ((26 - up) / 26) ** 2 * 16 : 0) + noise(y / 9, 3) * 2,
      cx = 40 + sway(up);
    for (let x = -Math.round(r); x <= r; x++) {
      const k = (x + r) / (2 * r),
        v = 1 - Math.abs(k - 0.3) / (k < 0.3 ? 0.62 : 0.88),
        groove = Math.sin(k * 15 + noise(y / 16, 5) * 5) > 0.7 ? -0.8 : 0;
      b.put(Math.round(cx + x), y, coral[clamp(Math.floor(0.5 + v * 4.5 + groove + (bay(x, y) - 0.5) * 0.6), 0, 5)]);
    }
  }
  b.outline(false);
});

