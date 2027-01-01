import { B4, Bmp, bay, clamp, noise, fbm, hash, make } from "./bmp.ts";
import { CLD, GLI, LUT, SEA, SKY, SUN, WAT, R } from "./palette.ts";

export const MAIN = 0, MID = 16, FAR = 32, FRONT = 48;

/** What the camera sees right now, in art pixels. */
export type View = {
  W: number; H: number; cx: number; cy: number; t: number;
  /** horizon and waterline as screen rows; sun or moon as screen point */
  hz: number; wl: number; sun: [number, number]; moon: boolean; stars: number;
  wide: boolean;
};

export class Screen extends Bmp {
  out: Uint32Array; wave: Int16Array;
  constructor(w: number, h: number, buffer?: ArrayBufferLike) {
    super(w, h);
    this.a = new Uint8Array(w * h);
    this.out = buffer ? new Uint32Array(buffer) : new Uint32Array(w * h);
    this.wave = new Int16Array(w);
  }
  /** World coordinates seen at parallax f; layers line up when the camera is home. */
  plane(v: View, f: number, at: number, hx = 0, hy = 0) {
    this.at = at;
    this.ox = -Math.round(hx + (v.cx - hx) * f);
    this.oy = -Math.round(hy + (v.cy - hy) * f);
    return this;
  }
  glass(at = MAIN) { this.at = at; this.ox = this.oy = 0; return this; }
  /** Lamp light: lifts what it touches towards its true colour, in dithered rings. World coordinates. */
  light(x: number, y: number, r: number, k = 1, only = -1) {
    r = Math.round(r); x = Math.round(x + this.ox); y = Math.round(y + this.oy); const A = this.a!, W = this.w;
    if (x + r < 0 || x - r >= W || y + r < 0 || y - r >= this.h) return;
    // distance squared to brightness in sixteenths, so that the inner loop is all integers
    const key = r * 100 + Math.round(k * 20); let f = falls.get(key);
    if (!f) {
      f = new Uint8Array(257);
      for (let i = 0; i <= 256; i++) f[i] = Math.max(0, Math.min(255, (1 - Math.sqrt(i / 256)) * k * 80));
      falls.set(key, f);
    }
    const rr = r * r, scale = 256 / rr;
    for (let j = Math.max(0, y - r); j < Math.min(this.h, y + r); j++) {
      const dy = (j - y) * (j - y), half = Math.sqrt(rr - dy) | 0, row = (j & 3) << 2, o = j * W;
      for (let i = Math.max(0, x - half), e = Math.min(W, x + half); i < e; i++) {
        const l = ((f[(((i - x) * (i - x) + dy) * scale) | 0] + B4[row | (i & 3)]) >> 4) * 3; if (l === 0) continue;
        const a = A[o + i], n = (a & 15) + l;
        if (only >= 0 && (a & 48) !== only) continue;
        A[o + i] = (a & 48) | (n > 15 ? 15 : n);
      }
    }
  }
  resolve(v: View) {
    const { w, h, d, out, wave } = this, a = this.a!;
    for (let y = 0; y < h; y++) {
      let o = y * w; const e = o + w;
      if (y < v.wl - 5) for (; o < e; o++) out[o] = LUT[(a[o] << 8) | d[o]];
      else if (y > v.wl + 5) for (; o < e; o++) out[o] = LUT[((a[o] | 64) << 8) | d[o]];
      else for (let x = 0; o < e; o++, x++) out[o] = LUT[((y >= wave[x] ? a[o] | 64 : a[o]) << 8) | d[o]];
    }
  }
}

const falls = new Map<number, Uint8Array>();

// ---- air ----
const SEAW = 1500, SEAH = 280;
let sea: Uint8Array | null = null, rough: Uint8Array;
function bakeSea() {
  sea = new Uint8Array(SEAW * SEAH); rough = new Uint8Array(SEAW * SEAH);
  for (let r = 0; r < SEAH; r++) {
    const e = r < 60 ? r : 60 + (r - 60) * 0.22,
      z = 900 / (e + 5),
      sx = 0.16 * Math.pow(e + 5, -0.78),
      sy = r < 60 ? z * 0.16 : (900 / 65) * 0.16 - (r - 60) * 0.1;
    for (let x = 0; x < SEAW; x++) {
      sea[r * SEAW + x] = Math.floor((noise(x * sx * 0.9, sy, 3) * 1.6 + noise(x * sx * 2.6, sy * 2.4, 5) * 0.8) * 16) & 15;
      rough[r * SEAW + x] = noise(x * sx * 2.2, sy * 2, 9) * 255;
    }
  }
}
/** How the glow round the sun falls off, by squared distance in 1/256ths of its reach. */
const halo = Float32Array.from({ length: 257 }, (_, i) => (1 - Math.sqrt(i / 256)) ** 2);
export function drawSky(s: Screen, v: View, height = 215) {
  if (!sea) bakeSea();
  const { w, d } = s,
    a = s.a!,
    [sx, sy] = v.sun,
    low = Math.min(s.h, v.hz, v.wl + 6),
    reach = v.moon ? 60 : 150,
    gain = v.moon ? 2.4 : 4.6;
  const scale = 256 / (reach * reach), last = SKY + 15;
  for (let y = 0; y < low; y++) {
    const q = clamp(1 - (v.hz - y) / height),
      base = SKY + Math.pow(q, v.wide ? 1.5 : 1.9) * 15.4,
      o = y * w,
      dy = (y - sy) * 1.25;
    a.fill(FAR, o, o + w);
    for (let x = 0; x < 4; x++) {
      const c = Math.min(last, Math.floor(base + bay(x, y)));
      for (let i = o + x; i < o + w; i += 4) d[i] = c;
    }
    if (Math.abs(dy) >= reach) continue;
    const half = Math.sqrt(reach * reach - dy * dy), row = (y & 3) << 2;
    for (let x = Math.max(0, Math.ceil(sx - half)), e = Math.min(w, sx + half); x < e; x++) {
      const dx = x - sx, c = (base + halo[((dx * dx + dy * dy) * scale) | 0] * gain + B4[row | (x & 3)] / 16) | 0;
      d[o + x] = c > last ? last : c;
    }
  }
}
export function drawSun(s: Screen, v: View, r: number) {
  const [x, y] = v.sun, low = v.hz; s.glass(FAR);
  for (let j = -r; j < r; j++) {
    const yy = Math.round(y + j); if (yy >= low) break; const half = Math.round(Math.sqrt(r * r - (j + 0.5) * (j + 0.5)));
    for (let i = -half; i < half; i++) {
      if (!v.moon && yy > low - r * 0.62 && (low - yy) % 7 === 0 && Math.abs(i) < half - 2 - ((low - yy) * 5) % 11) continue;
      const q = v.moon ? 0.72 - fbm((i + 90) / 9, (j + 90) / 9, 4) * 0.6 + (-(i + j) / r) * 0.2 : 0.96 - ((j + r) / (2 * r)) * 0.9;
      s.put(x + i, yy, SUN + clamp(Math.floor(q * 4 + (bay(x + i, yy) - 0.5) * 0.9), 0, 3));
    }
  }
}
/** Sea from the horizon down to `to`, with the path of light under the sun. */
export function drawSea(s: Screen, v: View, to: number, sunR: number) {
  const { w, d } = s, a = s.a!, y0 = Math.max(0, v.hz), y1 = Math.min(s.h, to), sx = v.sun[0];
  for (let y = y0; y < y1; y++) {
    const r = Math.min(SEAH - 1, y - v.hz),
      o = y * w,
      off = Math.floor(Math.max(0, v.cx) * (0.05 + r * 0.0026)) % (SEAW - w),
      src = r * SEAW + off;
    a.fill(FAR, o, o + w);
    for (let x = 0; x < w; x++) d[o + x] = SEA + sea![src + x];
    // under the sun, calm patches answer with light; rough ones only near the middle of the path
    const reach = sunR * (0.85 + r * 0.012), soft = sunR * (0.5 + r * 0.02), core = reach * 0.4, fall = reach * 0.6 + soft;
    for (let x = Math.max(0, Math.ceil(sx - core - fall)), e = Math.min(w, sx + core + fall); x < e; x++) {
      const q = 1 - (Math.abs(x - sx) - core) / fall;
      if (q * 228 > rough[src + x]) d[o + x] += GLI - SEA;
    }
  }
  if (v.hz >= 0 && v.hz < s.h)
    for (let x = 0; x < w; x++) if (hash(x >> 2, 1) > 0.25) d[v.hz * w + x] = SKY + (Math.abs(x - sx) < sunR * 1.6 ? 15 : 12);
}

type CloudOpt = { flat?: number; lit?: number; n?: number };
/** Heaps of cloud, lit from under by a low sun. */
export const cloud = (w: number, h: number, seed: number, o: CloudOpt = {}) => make(w, h, (b) => {
  const n = o.n ?? Math.round(w / 7), c: number[][] = [];
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5 + (hash(i, 1, seed) - 0.5) * 1.2) / n,
      env = Math.pow(Math.sin(Math.PI * clamp(u, 0.03, 0.97)), 0.7) * (0.5 + 0.5 * noise(u * 5, 0, seed)),
      r = Math.max(2, env * h * (0.28 + 0.26 * hash(i, 2, seed)));
    c.push([u * w, h * (o.flat ?? 0.86) - r * 0.55 - env * h * 0.42 * hash(i, 3, seed), r]);
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let z = -1, nx = 0, ny = 0; const wob = (noise(x / 3, y / 3, seed) - 0.5) * 1.6;
    for (const [cx, cy, r] of c) {
      const dx = x - cx + wob, dy = (y - cy) * 1.1 + wob, q = r * r - dx * dx - dy * dy;
      if (q > 0) { const zz = Math.sqrt(q) + r * 0.2; if (zz > z) { z = zz; nx = dx / r; ny = dy / r; } }
    }
    if (z < 0 || y > h * (o.flat ?? 0.86) + Math.sin(x / 5) * 1.2) continue;
    const l = 0.42 + ny * 0.5 + nx * 0.26 + (y / h - 0.5) * 0.35 + (o.lit ?? 0);
    b.d[y * w + x] = CLD + clamp(Math.floor(l * 7 + (bay(x, y) - 0.5) * 0.7), 0, 6);
  }
});
/** Long flat streaks near the horizon. */
export const streak = (w: number, seed: number, lit = 0) => make(w, 9, (b) => {
  for (let k = 0; k < 4; k++) {
    const cx = w * (0.3 + 0.4 * hash(k, 5, seed)), l = w * (0.2 + 0.28 * hash(k, 6, seed)), y = 1 + k * 2;
    for (let x = Math.max(0, cx - l); x < Math.min(w, cx + l); x++) {
      const u = 1 - Math.abs(x - cx) / l;
      if (u * 3 < hash(x >> 1, k, seed)) continue;
      b.put(x, y, CLD + clamp(Math.floor(3 + lit + u * 3), 0, 6));
      if (u > 0.3 + noise(x / 9, k, seed) * 0.3) b.put(x, y + 1, CLD + clamp(Math.floor(2 + lit + u * 3), 0, 6));
    }
  }
});

// ---- water ----
/** The body of water below the waterline: depth in dithered bands and slow shafts of light. */
export function drawWater(s: Screen, v: View, depth: number, rays: number) {
  const { w, h, d } = s, a = s.a!, t = v.t;
  for (let x = 0; x < w; x++) {
    const X = x + v.cx;
    s.wave[x] = Math.round(v.wl + Math.sin(X / 23 + t * 1.4) * 1.5 + Math.sin(X / 9 - t * 1.9) * 1);
  }
  const y0 = Math.max(0, v.wl - 4); if (y0 >= h) return;
  // the shafts lean, so one line of noise read at a slant gives all of them
  const lean = 0.42, n = w + Math.ceil((h - v.wl) * lean) + 4, x0 = v.cx * 0.6 + Math.max(0, -v.wl) * lean, on = rays > 0.03;
  if (on) {
    if (shafts.length < n) shafts = new Int16Array(n + 64);
    for (let i = 0; i < n; i++) {
      const u = (i + x0) / 34, r = noise(u, t * 0.16, 21) + noise(u * 2.3, t * 0.23, 22) * 0.5;
      shafts[i] = r > 0.86 ? Math.round((r - 0.86) * 144) : 0;
    }
  }
  for (let y = y0; y < h; y++) {
    const o = y * w, edge = y < v.wl + 5, row = (y & 3) << 2, q = Math.round(((y - v.wl) / depth) * 240 * 64);
    const fade = on ? Math.round(rays * clamp(1 - (y - v.wl) / 330) * 64) : 0,
      off = Math.max(0, Math.floor((y - Math.max(0, v.wl)) * lean));
    if (edge) {
      for (let x = 0; x < w; x++) {
        if (y < s.wave[x]) continue;
        const k = (q - shafts[x + off] * fade + B4[row | (x & 3)] * 64) >> 10;
        d[o + x] = WAT + (k < 0 ? 0 : k > 15 ? 15 : k); a[o + x] = FAR;
      }
      continue;
    }
    a.fill(FAR, o, o + w);
    for (let x = 0; x < 4; x++) {
      const k = (q + B4[row | x] * 64) >> 10, c = WAT + (k < 0 ? 0 : k > 15 ? 15 : k);
      for (let i = x; i < w; i += 4) d[o + i] = c;
    }
    if (fade > 1) for (let x = 0; x < w; x++) {
      const ray = shafts[x + off]; if (ray === 0) continue;
      const k = (q - ray * fade + B4[row | (x & 3)] * 64) >> 10;
      d[o + x] = WAT + (k < 0 ? 0 : k > 15 ? 15 : k);
    }
  }
}
let shafts = new Int16Array(0);
/** Foam and the lit skin of the water, over everything that stands in it. */
export function drawSurface(s: Screen, v: View) {
  if (v.wl < -6 || v.wl > s.h + 6) return; s.glass(MAIN);
  for (let x = 0; x < s.w; x++) {
    const X = x + v.cx, y = s.wave[x], n = noise(X / 11, v.t * 0.8, 31);
    s.put(x, y, n > 0.62 ? R.white[3] : R.teal[5]);
    if (n > 0.4) s.put(x, y + 1, R.teal[4]);
    if (n > 0.75) s.put(x, y + 2, R.teal[4]); else if (((X + (v.t * 6 | 0)) & 7) < 2) s.put(x, y + 3, R.teal[4]);
  }
}
