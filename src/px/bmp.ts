import { R, darker, type Ramp } from "./palette.ts";

/** 4x4 ordered-dither thresholds, 0..15. */
export const B4 = new Uint8Array([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]);
export const bay = (x: number, y: number) => B4[((y & 3) << 2) | (x & 3)] / 16;
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const span = (v: number, a: number, b: number) => clamp((v - a) / (b - a));

export const hash = (x: number, y = 0, s = 0) => {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
export const noise = (x: number, y = 0, s = 0) => {
  const xi = Math.floor(x), yi = Math.floor(y), u = smooth(x - xi), v = smooth(y - yi);
  return lerp(lerp(hash(xi, yi, s), hash(xi + 1, yi, s), u), lerp(hash(xi, yi + 1, s), hash(xi + 1, yi + 1, s), u), v);
};
export const fbm = (x: number, y = 0, s = 0) => noise(x, y, s) * 0.55 + noise(x * 2.1, y * 2.1, s + 7) * 0.3 + noise(x * 4.3, y * 4.3, s + 13) * 0.15;
export const rng = (seed: number) => {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

type Fill = number | ((x: number, y: number) => number);
export type BallOpt = { lx?: number; ly?: number; dither?: number; lo?: number; hi?: number };

/** An indexed picture. The screen is one too, with a second plane of light and depth in `a`. */
export class Bmp {
  w: number; h: number; d: Uint8Array; a: Uint8Array | null = null;
  /** plane and light written with every pixel, and the camera offset */
  at = 0; ox = 0; oy = 0;
  /** opaque runs of each row, found on first use; `live` pictures are redrawn every frame and skip it */
  live = false; private runs: Int32Array | null = null; private rowAt: Int32Array | null = null;
  constructor(w: number, h: number) { this.w = w; this.h = h; this.d = new Uint8Array(w * h); }
  put(x: number, y: number, c: number) {
    x = (x + this.ox) | 0; y = (y + this.oy) | 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h || c === 0) return;
    const i = y * this.w + x; this.d[i] = c; if (this.a) this.a[i] = this.at;
  }
  get(x: number, y: number) {
    x = (x + this.ox) | 0;
    y = (y + this.oy) | 0;
    return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.d[y * this.w + x];
  }
  del(x: number, y: number) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[(y | 0) * this.w + (x | 0)] = 0; }
  rect(x: number, y: number, w: number, h: number, c: Fill) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    const x0 = Math.max(x, -this.ox),
      x1 = Math.min(x + w, this.w - this.ox),
      y0 = Math.max(y, -this.oy),
      y1 = Math.min(y + h, this.h - this.oy);
    if (typeof c === "number") {
      if (x1 <= x0) return;
      for (let j = y0; j < y1; j++) {
        const o = (j + this.oy) * this.w + this.ox;
        this.d.fill(c, o + x0, o + x1);
        if (this.a) this.a.fill(this.at, o + x0, o + x1);
      }
    } else for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) this.put(i, j, c(i, j));
  }
  hl(x: number, y: number, n: number, c: number) { this.rect(x, y, n, 1, c); }
  vl(x: number, y: number, n: number, c: number) { this.rect(x, y, 1, n, c); }
  line(x0: number, y0: number, x1: number, y1: number, c: number, t = 1) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
    for (; ;) {
      if (t === 1) this.put(x0, y0, c); else this.rect(x0 - (t >> 1), y0 - (t >> 1), t, t, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * e;
      if (e2 >= dy) { e += dy; x0 += sx; }
      if (e2 <= dx) { e += dx; y0 += sy; }
    }
  }
  ell(cx: number, cy: number, rx: number, ry: number, c: Fill) {
    for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) {
      const v = (y - cy) / (ry || 1), h = Math.sqrt(Math.max(0, 1 - v * v)) * rx, a = Math.ceil(cx - h), b = Math.floor(cx + h);
      if (h < 1.2 && ry > 2.5) continue;
      if (typeof c === "number") this.rect(a, y, b - a + 1, 1, c); else for (let x = a; x <= b; x++) this.put(x, y, c(x, y));
    }
  }
  poly(p: number[][], c: Fill) {
    const ys = p.map((q) => q[1]), y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys));
    for (let y = y0; y <= y1; y++) {
      const xs: number[] = [];
      for (let i = 0; i < p.length; i++) {
        const [ax, ay] = p[i], [bx, by] = p[(i + 1) % p.length], yy = y + 0.01;
        if (ay <= yy !== by <= yy) xs.push(ax + ((yy - ay) / (by - ay)) * (bx - ax));
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        const a = Math.round(xs[i]), b = Math.round(xs[i + 1]);
        if (typeof c === "number") this.rect(a, y, b - a, 1, c); else for (let x = a; x < b; x++) this.put(x, y, c(x, y));
      }
    }
  }
  /** A lit ellipsoid, cut into flat steps of its ramp. */
  ball(cx: number, cy: number, rx: number, ry: number, ramp: number[], o: BallOpt = {}) {
    const lx = o.lx ?? -0.45,
      ly = o.ly ?? -0.62,
      lz = Math.sqrt(Math.max(0, 1 - lx * lx - ly * ly)),
      d = o.dither ?? 0,
      lo = o.lo ?? 0,
      hi = o.hi ?? ramp.length - 1;
    this.ell(cx, cy, rx, ry, (x, y) => {
      const nx = (x - cx) / rx, ny = (y - cy) / ry, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
      const v = clamp((nx * lx + ny * ly + nz * lz) * 0.62 + 0.36);
      return ramp[clamp(Math.floor(lo + v * (hi - lo + 1) + (bay(x, y) - 0.5) * d), lo, hi)];
    });
  }
  /** Upright cylinder shading across x. */
  col(x: number, y: number, w: number, h: number, ramp: number[], light = 0.3, d = 0) {
    this.rect(x, y, w, h, (i, j) => {
      const u = (i - x + 0.5) / w, v = 1 - Math.abs(u - light) / (u < light ? light + 0.35 : 1.05 - light);
      return ramp[clamp(Math.floor(v * ramp.length + (bay(i, j) - 0.5) * d), 0, ramp.length - 1)];
    });
  }
  blit(s: Bmp, x: number, y: number, flip = false, sx = 0, sy = 0, sw = s.w, sh = s.h) {
    x = Math.round(x) + this.ox; y = Math.round(y) + this.oy;
    const x0 = Math.max(0, -x),
      x1 = Math.min(sw, this.w - x),
      y0 = Math.max(0, -y),
      y1 = Math.min(sh, this.h - y),
      D = this.d,
      A = this.a,
      at = this.at,
      src = s.d;
    if (x1 <= x0 || y1 <= y0) return;
    if (!flip && !s.live && s.d.length > 400) {
      if (!s.runs) s.scan(); const R = s.runs!, L = s.rowAt!, lo = x0 + sx, hi = x1 + sx;
      for (let j = y0; j < y1; j++) {
        const row = sy + j, base = (y + j) * this.w + x - sx, from = row * s.w;
        for (let k = L[row]; k < L[row + 1]; k += 2) {
          let a = R[k], b = R[k + 1];
          if (b <= lo) continue;
          if (a >= hi) break;
          if (a < lo) a = lo;
          if (b > hi) b = hi;
          if (b - a > 14)
            D.set(src.subarray(from + a, from + b), base + a);
          else for (let q = a; q < b; q++) D[base + q] = src[from + q];
          if (A) A.fill(at, base + a, base + b);
        }
      }
      return;
    }
    for (let j = y0; j < y1; j++) {
      let o = (y + j) * this.w + x + x0, i = (sy + j) * s.w + sx + (flip ? sw - 1 - x0 : x0); const step = flip ? -1 : 1;
      for (let k = x0; k < x1; k++, o++, i += step) { const c = src[i]; if (c) { D[o] = c; if (A) A[o] = at; } }
    }
  }
  private scan() {
    const { w, h, d } = this, out: number[] = [], at = new Int32Array(h + 1);
    for (let y = 0,
      i = 0; y < h; y++) {
      at[y] = out.length;
      const e = i + w;
      while (i < e) {
        while (i < e && !d[i]) i++;
        if (i === e) break;
        const a = i;
        while (i < e && d[i]) i++;
        out.push(a - y * w, i - y * w);
      }
    }
    at[h] = out.length; this.rowAt = at; this.runs = Int32Array.from(out);
  }
  /** Dissolve by ordered dither: 0 hidden, 1 whole. */
  fade(s: Bmp, x: number, y: number, k: number, flip = false) {
    if (k >= 1) return this.blit(s, x, y, flip); if (k <= 0 || x + this.ox > this.w || x + this.ox + s.w < 0) return;
    x = Math.round(x); y = Math.round(y);
    for (let j = 0; j < s.h; j++)
      for (let i = 0; i < s.w; i++) {
        const c = s.d[j * s.w + (flip ? s.w - 1 - i : i)];
        if (c && bay(x + i, y + j) < k) this.put(x + i, y + j, c);
      }
  }
  /** Outline that takes the darkest tone of whatever it touches; lit edges can stay open. */
  outline(open = false, only?: number) {
    const { w, h, d } = this,
      s = d.slice(),
      at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : s[y * w + x]);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (s[y * w + x]) continue;
      const b = at(x, y + 1), l = at(x - 1, y), r = at(x + 1, y), t = at(x, y - 1), n = t || l || r || b;
      if (!n) continue;
      if (open && b && !t && !l && !r) continue;
      d[y * w + x] = only ?? darker(n, 9);
    }
    return this;
  }
  trim() {
    let x0 = this.w, y0 = this.h, x1 = 0, y1 = 0;
    this.d.forEach((c, i) => {
      if (c) {
        const x = i % this.w, y = (i / this.w) | 0;
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
    });
    return { x0, y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  }
}

export const make = (w: number, h: number, f: (b: Bmp) => void) => { const b = new Bmp(w, h); f(b); return b; };
/** A sprite written as rows of letters. */
export const grid = (rows: string[], map: Record<string, number>) => make(Math.max(...rows.map((r) => r.length)), rows.length, (b) => rows.forEach((r, y) => [...r].forEach((ch, x) => {
  if (ch !== "." && ch !== " ") b.d[y * b.w + x] = map[ch] ?? 1;
})));
export const flipV = (s: Bmp) => make(s.w, s.h, (b) => {
  for (let y = 0; y < s.h; y++) b.d.set(s.d.subarray(y * s.w, (y + 1) * s.w), (s.h - 1 - y) * s.w);
});
export const recolour = (s: Bmp, map: Map<number, number>) => make(s.w, s.h, (b) => s.d.forEach((c, i) => (b.d[i] = map.get(c) ?? c)));
export const reramp = (s: Bmp, from: Ramp, to: Ramp) => recolour(s, new Map(R[from].map((c, i) => [
  c,
  R[to][Math.min(i, R[to].length - 1)]
])));

const scale2 = (s: Bmp) => make(s.w * 2, s.h * 2, (b) => {
  const g = (x: number, y: number) => (x < 0 || y < 0 || x >= s.w || y >= s.h ? 0 : s.d[y * s.w + x]);
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
    const p = g(x, y), t = g(x, y - 1), l = g(x - 1, y), r = g(x + 1, y), d = g(x, y + 1), o = y * 2 * b.w + x * 2;
    b.d[o] = l === t && l !== d && t !== r ? t : p; b.d[o + 1] = t === r && t !== l && r !== d ? r : p;
    b.d[o + b.w] = l === d && l !== t && d !== r ? l : p; b.d[o + b.w + 1] = d === r && d !== l && r !== t ? r : p;
  }
});
/** Redraws a sprite at an angle: grown three times, turned, read back one pixel in eight. No pixel is ever tilted. */
export function turn(s: Bmp, deg: number, px: number, py: number, size: number) {
  const big = scale2(scale2(scale2(s))), a = (-deg * Math.PI) / 180, c = Math.cos(a), n = Math.sin(a), m = size >> 1;
  return make(size, size, (b) => {
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const dx = x + 0.5 - m,
          dy = y + 0.5 - m,
          u = Math.floor((dx * c - dy * n + px) * 8),
          v = Math.floor((dx * n + dy * c + py) * 8);
        if (u >= 0 && v >= 0 && u < big.w && v < big.h) b.d[y * size + x] = big.d[v * big.w + u];
      }
  });
}
