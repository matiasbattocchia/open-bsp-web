import { Bmp } from "../px/bmp.ts";
import { Screen, type View, MAIN } from "../px/screen.ts";
import type { Box, Layout } from "./layout.ts";

export type Hot = { id: string; x: number; y: number; w: number; h: number };
export type Crab = { x: number; y: number; vx: number; vy: number; mode: string; step: number };

/** Everything a place needs to draw itself this frame. */
export class World {
  s: Screen; v: View; L: Layout; stars: number; forks: number;
  /** seconds, journey position in screens, scroll span of each place */
  t = 0; p = 0; idle = 0; doze = false; at: Record<string, number> = {};
  crab: Crab = { x: 0, y: 0, vx: 0, vy: 0, mode: "walk", step: 0 };
  hots: Hot[] = []; poked = new Map<string, number>(); count = new Map<string, number>(); found = new Set<string>();
  /** how much night there is: stars and clouds dissolve by it */
  dark = 0;
  /** places the visitor has lit, chosen, or pointed at */
  say: { x: number; y: number; text: string; kind: "" | "no" | "talk" }[] = [];
  lit: number[][] = []; way = 0; wayAt = -9; mouse: [number, number] = [-999, -999]; still = false;
  private kept = new Map<string, unknown>();
  constructor(s: Screen, v: View, L: Layout, stars: number, forks: number) {
    this.s = s;
    this.v = v;
    this.L = L;
    this.stars = stars;
    this.forks = forks;
  }
  /** Bakes once, on first sight. */
  keep<T>(k: string, f: () => T): T {
    let r = this.kept.get(k) as T | undefined;
    if (r === undefined) this.kept.set(k, (r = f()));
    return r;
  }
  box(id: string): Box { return this.L.b[id]; }
  main() { this.s.plane(this.v, 1, MAIN); return this.s; }
  sees(x: number, w: number, y = this.v.cy, h = this.v.H) {
    return x < this.v.cx + this.v.W && x + w > this.v.cx && y < this.v.cy + this.v.H && y + h > this.v.cy;
  }
  /** Keeps big clouds from sitting behind the first headline. */
  wideTitle(i: number, y: number) { return this.L.wide ? i < 2 && y < -70 : i < 2 && y < -50; }
  hot(id: string, x: number, y: number, w: number, h: number) {
    this.hots.push({ id, x: x + this.s.ox, y: y + this.s.oy, w, h });
  }
  since(id: string) { return this.t - (this.poked.get(id) ?? -999); }
  times(id: string) { return this.count.get(id) ?? 0; }
  poke(id: string) { this.poked.set(id, this.t); this.count.set(id, this.times(id) + 1); this.found.add(id.split(":")[0]); }
  hit(x: number, y: number) {
    for (let i = this.hots.length - 1; i >= 0; i--) {
      const h = this.hots[i];
      if (x >= h.x && y >= h.y && x < h.x + h.w && y < h.y + h.h) return h.id;
    }
    return null;
  }
}
/** The sprite upside down in anything wet (rows of mirrored sky), with a ripple. */
export function reflect(w: World, b: Bmp, x: number, y: number, rows: number, wet: (c: number) => boolean) {
  const s = w.s; const keep = s.at; s.at = 16;
  for (let j = 0; j < rows; j++) {
    const sy = b.h - 1 - j;
    if (sy < 0) break;
    if (j > rows * 0.6 && (j & 1)) continue;
    const dx = Math.round(Math.sin(j * 0.9 + w.t * 3) * (j / 14));
    for (let i = 0; i < b.w; i++) {
      const c = b.d[sy * b.w + i];
      if (c && wet(s.get(x + i + dx, y + j))) s.put(x + i + dx, y + j, c);
    }
  }
  s.at = keep;
}
