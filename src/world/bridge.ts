// The WhatsApp Web bridge: a gorge between the station and the coral, and a rope bridge that bottles cross by themselves.
import { clamp, make, noise } from "../px/bmp.ts";
import { R } from "../px/palette.ts";
import * as D from "../art/deep.ts";
import { bottleUp } from "../art/shore.ts";
import { rock } from "../art/rock.ts";
import { signboard } from "./beach.ts";
import { AB, type Layout } from "./layout.ts";
import type { World } from "./world.ts";
const { ink, wood, violet, blue } = R;

/** How far the deck hangs below the abyss floor at x; 0 on firm ground. */
export const dip = (L: Layout, x: number) => {
  const [a, b] = L.gorge, u = (x - a) / (b - a);
  return u <= 0 || u >= 1 ? 0 : Math.sin(u * Math.PI) * (L.wide ? 12 : 7);
};
/** Distance from the nearer wall of the gorge, above 0 inside it; the walls lean in as they go down. */
export const chasm = (L: Layout, x: number, down: number) => {
  const lean = down * 0.14 + noise(down / 9, 3, 21) * 5;
  return Math.min(x - L.gorge[0] - lean, L.gorge[1] - lean - x);
};

export function bridge(w: World) {
  const { L, t } = w, [a, b] = L.gorge, s = w.main(); if (!w.sees(w.box("bridge").x - 20, b + 30 - w.box("bridge").x)) return;
  // two smokers at the bottom of the gorge
  [0.3, 0.62].forEach((u, i) => {
    const x = Math.round(a + (b - a) * u), top = AB + 24 + i * 9;
    s.blit(w.keep("vent" + i, () => make(26, 60, (c) => rock(c, 0, 0, 26, 60, (X, y) => 4 + y * 0.16 + noise(y / 5, i) * 3 - Math.abs(X - 13), {
      ramp: violet,
      cell: 8,
      seed: i + 1,
      depth: 40
    }))), x - 13, top);
    for (let k = 0; k < 14; k++) {
      const q = (t * 0.3 + k / 14) % 1;
      s.ell(x + Math.sin(k + q * 5 + t) * (2 + q * 9), top - q * 84, 1 + q * 3, 1 + q * 3, q > 0.6 ? blue[1] : violet[1]);
    }
  });
  signboard(w, "bridge", L.wide ? { posts: [0.14, 0.78], drop: AB - w.box("bridge").y - w.box("bridge").h - 1 } : { rope: 150 });
  // the far rope, and what crosses on it
  const high = (x: number) => AB - 27 + dip(L, x) * 1.5;
  for (let x = a; x < b; x += 12) s.vl(x, Math.round(high(x)), Math.round(AB + dip(L, x) - high(x)), wood[2]);
  for (let x = a - 4; x <= b + 4; x++) { s.put(x, high(x), wood[4]); s.put(x, high(x) + 1, wood[1]); }
  for (let i = 0; i < 4; i++) {
    const u = (t * 0.045 + i / 4) % 1, x = Math.round(a + 6 + (b - a - 12) * u), y = Math.round(high(x));
    s.rect(x - 1, y - 1, 3, 3, ink[0]);
    s.blit(bottleUp, x - 3, y + 2);
  }
  for (const x of [a - 6, b + 3]) post(w, x, 30);
  for (let x = a - 6; x < b + 6; x += 6) {
    const y = Math.round(AB - 1 + dip(L, x + 3)), q = (x - a) / 6 | 0;
    s.rect(x, y - 1, 6, 5, ink[0]);
    s.rect(x, y, 5, 3, wood[q % 5 === 2 ? 2 : 3]);
    s.hl(x, y, 5, wood[q % 5 === 2 ? 4 : 5]);
  }
}
const post = (w: World, x: number, h: number) => {
  const { s } = w;
  s.rect(x - 1, AB - h - 1, 5, h + 4, ink[0]);
  s.rect(x, AB - h, 3, h + 2, wood[3]);
  s.vl(x, AB - h, h + 2, wood[5]);
};

/** The near rope passes in front of whoever is on the deck. */
export function bridgeFront(w: World) {
  const { L } = w, [a, b] = L.gorge, s = w.main(); if (!w.sees(a - 10, b - a + 20, AB - 20, 60)) return;
  const low = (x: number) => AB - 8 + dip(L, x) * 1.25;
  for (let x = a + 6; x < b; x += 12) s.vl(x, Math.round(low(x)), 9, wood[3]);
  for (let x = a - 4; x <= b + 4; x++) { s.put(x, low(x), wood[5]); s.put(x, low(x) + 1, wood[1]); }
  for (const x of [a - 6, b + 3]) post(w, x, 10);
}
export function bridgeGlow(w: World) {
  const [a, b] = w.L.gorge, s = w.main(), m = (a + b) / 2;
  if (!w.sees(a - 240, b - a + 330, AB - 190, 270)) return;
  s.light(m, AB - 12, clamp((b - a) * 0.62, 50, 130), 0.75);
  s.light(m, AB + 40, 60, 0.6);
  const q = w.box("bridge"); s.light(q.x + q.w / 2, q.y + q.h / 2, q.w * 0.72, 0.95);
}
/** Cables from the station hang under the deck. */
export const under = (L: Layout, y: number, i: number) => D.hang(L.gorge[0] + 2, y, L.gorge[1] - 2, y, 20 + i * 4, 14);
