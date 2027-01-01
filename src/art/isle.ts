// The turtle that carries a harbour, and the island at the end.
import { Bmp, bay, clamp, grid, hash, lerp, make, noise } from "../px/bmp.ts";
import { R } from "../px/palette.ts";
import { planks } from "./huts.ts";
const { wood, sand, teal, tang, coral, violet, lamp, white, steel, ink, leaf, blue, server, led } = R;

const box = (b: Bmp, x: number, y: number, w: number, h: number, ramp: number[], roof: number[], seed: number) => { // a harbour house
  b.rect(x, y, w, h, (i, j) => ramp[clamp(Math.floor(4 - ((i - x) / w) * 2 + ((j - y) % 5 === 0 ? -0.8 : 0)), 0, 5)]);
  const e = 4;
  for (let j = 0; j < 11; j++) {
    const half = lerp(w * 0.2, w / 2 + e, j / 10);
    b.rect(x + w / 2 - half, y - 11 + j, half * 2, 1, roof[clamp(4 - (j >> 2) + (j % 3 === 0 ? -1 : 0), 0, 5)]);
  }
  b.hl(x - e, y, w + e * 2, roof[0]);
  for (let j = y + 5; j < y + h - 8; j += 11)
    for (let i = x + 4; i < x + w - 5; i += 8) {
      const on = hash(i, j, seed) > 0.25;
      b.rect(i - 1, j - 1, 5, 7, wood[0]);
      b.rect(i, j, 3, 5, on ? lamp[2] : blue[1]);
      if (on) b.put(i, j, lamp[3]);
    }
};
/** Quay, houses, light, crane. The deck is row 70; the turtle's back rises to meet it. */
export const QUAY = 70;
export const harbour = make(214, 84, (b) => {
  box(b, 24, 38, 26, 32, coral, violet, 1);
  box(b, 52, 28, 22, 42, [...R.white, white[3], white[3]], tang, 2);
  box(b, 77, 42, 28, 28, teal, coral, 3);
  for (let y = 14; y < 70; y++) {
    const half = Math.round(lerp(5, 9, (y - 14) / 56)), st = Math.floor(y / 9) & 1;
    for (let x = -half; x < half; x++) {
      const k = (x + half) / (2 * half);
      b.put(166 + x, y, st ? tang[clamp(Math.floor(4 - k * 3), 1, 4)] : white[clamp(Math.floor(3.6 - k * 2.2), 0, 3)]);
    }
  }
  b.rect(158, 11, 16, 3, wood[1]);
  b.rect(161, 3, 10, 8, lamp[2]);
  b.rect(163, 4, 4, 6, lamp[4]);
  b.poly([[159, 3], [173, 3], [166, -2]], violet[2]);
  b.rect(182, 30, 4, 40, wood[2]);
  b.vl(182, 30, 40, wood[4]);
  b.line(184, 32, 206, 20, wood[3], 3);
  b.line(184, 30, 206, 18, wood[5]);
  b.line(184, 46, 194, 27, wood[1], 2);
  b.vl(205, 20, 22, sand[4]);
  b.rect(200, 42, 11, 9, wood[3]);
  b.hl(200, 42, 11, wood[5]);
  b.hl(200, 46, 11, wood[1]);
  for (const [x, y] of [
    [106, 62],
    [190, 60],
    [198, 63]
  ]) { b.rect(x, y, 9, 70 - y, wood[3]); b.hl(x, y, 9, wood[5]); b.vl(x + 8, y, 70 - y, wood[1]); }
  b.outline(true);
  planks(b, 4, QUAY, 206, 7, wood, 4, false, 4);
  b.hl(4, QUAY, 206, wood[6]);
  b.hl(4, QUAY + 6, 206, wood[0]);
  for (let x = 12; x < 210; x += 22) { b.rect(x, QUAY + 7, 4, 7, wood[1]); b.vl(x, QUAY + 7, 7, wood[3]); }
});
/** The turtle under it. Flippers are redrawn for every stroke. */
const SHELL = [ink[1], teal[1], leaf[2], leaf[3], leaf[4], leaf[5], leaf[6]];
/** Plastron, carapace, moss and barnacles: they never change, so they are painted once. */
const BX = 125, BY = 38;
const back = make(250, 80, (b) => {
  const x = BX, y = BY;
  // plastron, then the carapace
  b.ell(x, y + 14, 112, 22, teal[0]);
  b.ell(x, y + 13, 110, 20, (i, j) => sand[clamp(Math.floor(4.6 - ((j - y) / 34) * 2.4 + (Math.abs((i - x) % 26) < 1 ? -1.4 : 0)), 1, 5)]);
  b.ell(x, y, 121, 34, ink[0]);
  b.ell(x, y, 119, 32, (i, j) => {
    const nx = (i - x) / 119, ny = (j - y) / 32, px = Math.asin(clamp(nx, -1, 1)) * 3.5, py = Math.asin(clamp(ny, -1, 1)) * 1.5;
    let a = 9, c = 9;
    for (let r = -2; r < 3; r++)
      for (let q = -7; q < 8; q++) {
        const dx = px - (q + (r & 1 ? 0.5 : 0)) * 0.94, dy = (py - r * 0.8) * 1.05, d = Math.hypot(dx, dy);
        if (d < a) { c = a; a = d; } else if (d < c) c = d;
      }
    const e = c - a, v = 3.7 - ny * 1.5 - nx * 0.8 + (e < 0.07 ? -2.4 : e < 0.17 ? 0.7 : Math.abs(e - 0.42) < 0.05 ? -0.7 : 0);
    return SHELL[clamp(Math.floor(v + (bay(i, j) - 0.5) * 0.5), 0, 6)];
  });
  for (let i = -118; i < 118; i += 1) {
    const yy = y + Math.sqrt(Math.max(0, 1 - (i / 119) ** 2)) * 30;
    b.put(x + i, Math.round(yy), SHELL[(i + 200) % 13 < 2 ? 1 : 6]);
    b.put(x + i, Math.round(yy) + 1, SHELL[3]);
  }
  // moss where the sea reaches, barnacles
  for (let i = -110; i < 110; i++) {
    const l = noise(i / 7, 2) * 8;
    for (let k = 0; k < l; k++)
      b.put(x + i, Math.round(y - Math.sqrt(1 - (i / 119) ** 2) * 32 + k), leaf[k > l - 2 ? 2 : k < 2 ? 4 : 3]);
  }
  for (let i = 0; i < 9; i++) b.ball(x - 90 + i * 22 + hash(i, 1) * 9, y + 14 + hash(i, 2) * 9, 3, 2.4, [...white]);
});
export function turtle(b: Bmp, x: number, y: number, t: number, nod: number, blink: boolean) {
  const stroke = Math.sin(t * 1.1), S = teal;
  const flipper = (px: number, py: number, len: number, wd: number, a: number, far: boolean) => {
    const c = Math.cos(a), n = Math.sin(a), poly: number[][] = [];
    for (const side of [1, -1])
      for (let i = 0; i <= 8; i++) {
        const u = side > 0 ? i / 8 : 1 - i / 8,
          bend = u * u * len * 0.2,
          hw = wd * (0.55 + 0.5 * Math.sin(Math.PI * Math.min(1, u * 1.1))) * Math.sqrt(1 - u * u * u) * (side > 0 ? 1 : 0.62);
        poly.push([px + c * len * u + n * bend - n * hw * side, py + n * len * u - c * bend + c * hw * side]);
      }
    b.poly(poly.map(([i, j]) => [i, j + 1.5]), S[0]);
    b.poly(poly, (i, j) => {
      const u = Math.hypot(i - px, j - py) / len, k = hash(Math.floor((i * c + j * n) / 6), Math.floor((-i * n + j * c) / 5), 5);
      return S[clamp(Math.floor((far ? 1.6 : 3) + (k > 0.55 ? 0.9 : 0) - u * 0.7 + (bay(i, j) - 0.5) * 0.4), 0, 5)];
    });
  };
  flipper(x + 62, y + 14, 62, 15, 1.0 - stroke * 0.42, true); flipper(x - 88, y + 10, 34, 10, 2.5 + stroke * 0.25, true);
  // tail and neck
  b.poly([[x - 112, y + 4], [x - 134, y + 9], [x - 108, y + 14]], S[2]);
  const hx = x + 146, hy = y - 2 + nod;
  for (let i = 0; i < 34; i++) {
    const u = i / 34, r = lerp(17, 12, u), px = lerp(x + 100, hx - 8, u), py = lerp(y + 6, hy + 2, u);
    b.vl(Math.round(px), Math.round(py - r), Math.round(r * 2), S[2]);
    b.vl(Math.round(px), Math.round(py - r), 6, S[4]);
    b.vl(Math.round(px), Math.round(py - r) + 6, 7, S[3]);
    b.vl(Math.round(px), Math.round(py + r) - 7, 7, sand[4]);
    if (i % 7 === 0) b.vl(Math.round(px), Math.round(py - r), Math.round(r * 2), S[1]);
  }
  b.blit(back, Math.round(x) - BX, Math.round(y) - BY);
  // head
  b.ell(hx, hy, 23, 18, S[0]);
  b.ball(hx, hy, 22, 17, S, { hi: 5 });
  for (let i = 0; i < 12; i++)
    b.rect(Math.round(hx - 14 + hash(i, 1) * 24), Math.round(hy - 13 + hash(i, 2) * 14), 3, 2, S[i & 1 ? 2 : 5]);
  b.poly([[hx + 14, hy + 1], [hx + 25, hy + 3], [hx + 20, hy + 9], [hx + 6, hy + 13], [hx + 4, hy + 8]], sand[5]);
  b.line(hx + 6, hy + 7, hx + 23, hy + 5, S[0]);
  b.ell(hx + 8, hy - 4, 5, 5, S[0]);
  if (blink) {
    b.ell(hx + 8, hy - 4, 4, 4, S[3]);
    b.hl(hx + 5, hy - 3, 7, S[0]);
  } else {
    b.ell(hx + 8, hy - 4, 4, 4, white[3]);
    b.rect(hx + 8, hy - 5, 3, 4, ink[0]);
    b.put(hx + 8, hy - 5, white[3]);
    b.hl(hx + 4, hy - 8, 8, S[1]);
  }
  flipper(x + 46, y + 18, 76, 19, 1.28 + stroke * 0.5, false); flipper(x - 74, y + 16, 44, 12, 2.2 - stroke * 0.3, false);
}
/** The customer's boat. It comes with its own flag and leaves with it. */
export const boat = make(96, 78, (b) => {
  b.poly([
    [2, 44],
    [94, 40],
    [80, 76],
    [14, 76]
  ], (x, y) => blue[clamp(Math.floor(5 - (y - 42) / 9 - (x > 70 ? 1 : 0) + ((y - 42) % 7 === 0 ? -1 : 0)), 1, 6)]);
  b.line(2, 44, 93, 40, white[3], 2);
  b.line(4, 47, 92, 43, blue[1]);
  b.rect(12, 66, 72, 3, coral[3]);
  b.rect(20, 22, 32, 22, (x) => white[x < 32 ? 3 : x < 44 ? 2 : 1]);
  b.rect(17, 18, 38, 4, coral[3]);
  b.hl(17, 18, 38, coral[5]);
  b.rect(25, 27, 9, 8, lamp[2]);
  b.rect(38, 27, 9, 8, lamp[2]);
  b.vl(29, 27, 8, wood[1]);
  b.vl(42, 27, 8, wood[1]);
  b.vl(66, 2, 40, wood[2]);
  b.vl(67, 2, 40, wood[4]);
  for (const x of [56, 78, 86]) { b.ell(x, 50, 3, 3, ink[0]); b.ell(x, 50, 2, 2, steel[3]); }
  b.rect(76, 32, 12, 10, wood[3]);
  b.hl(76, 32, 12, wood[5]);
  b.outline(true);
});
/** Pelican skipper with the phone that stays in service. */
export const skipper = [0, 1].map((k) => grid([
  "....wwww....",
  "...wwwwww...",
  "...wwkwww...",
  "...wwwwyyyyy",
  "....wwwyyyy.",
  "....ww.yy...",
  "...www......",
  "..wwwwww.ggg",
  ".wswwwwwwgcg",
  ".wsswwww.gcg",
  ".wsssww..ggg",
  "..wwww......",
  k ? "...y.y......" : "...yy.......",
  k ? "..yy.yy....." : "..yyyy......",
], { w: white[3], s: white[1], k: ink[0], y: lamp[1], g: ink[1], c: led[1] }));

// ---- island ----
/** The hornero, who builds its own house of mud: looking out (2) and in song (2). Faces left. */
const H = { b: R.terra[2], d: R.terra[1], o: R.terra[3], r: tang[2], c: sand[6], w: white[3], k: ink[0] };
export const hornero = [
  grid([
    "...bbbb.......rr",
    "..bwkbbb.....rr.",
    "kkbbbbbbb...rro.",
    "..ccbbbbbbbbro..",
    "..cccboooodbo...",
    "..cccccoooddb...",
    "...cccccddd.....",
    "....cccccc......",
    ".....k..k.......",
    "....kk.kk......."
  ], H),
  grid([
    "................",
    "...bbbb.........",
    "..bwkbbb......r.",
    "kkbbbbbbbb..rrr.",
    "..ccbbbbbbbrro..",
    "..cccboooodbo...",
    "..cccccoooddb...",
    "...ccccccdd.....",
    ".....k..k.......",
    "....kk.kk......."
  ], H),
  grid([
    "k..bbbb.........",
    ".kbwkbbb........",
    "kkbbbbbb........",
    "..ccbbbb.dd.....",
    "..cccbbbddoob...",
    "..ccccbbbbobbrr.",
    "...ccccccbb..rrr",
    "....cccccc.....r",
    ".....k..k.......",
    "....kk.kk......."
  ], H),
  grid([
    "k..bbbb.........",
    ".kbwkbbb........",
    "kkbbbbbb........",
    "..ccbbbbbb......",
    "..cccbbbbbbb....",
    "..ccccboooobbrr.",
    "...cccccooddo.rr",
    "....ccccc.dd....",
    ".....k..k.......",
    "....kk.kk......."
  ], H),
];
export const note = grid(["..ww.", "..w.w", "..w..", ".ww..", "www..", ".w..."], { w: white[3] });
export const butterfly = (c: number) => [
  grid(["cc.cc", "cckcc", ".ckc.", "cc.cc"], { c, k: ink[0] }),
  grid([".c.c.", ".ckc.", "..k..", ".c.c."], { c, k: ink[0] })
];
const oven = make(24, 18, (b) => {
  b.ball(11.5, 11, 10.5, 9.5, R.terra, { dither: 1.1, lo: 1, hi: 5 });
  for (let i = 0; i < 14; i++) b.hl(3 + hash(i, 1, 4) * 15, 4 + hash(i, 2, 4) * 11, 2, R.terra[i & 1 ? 2 : 5]);
  b.ell(8, 11.5, 4, 5, ink[0]);
  b.vl(11, 8, 8, R.terra[1]); b.vl(12, 8, 8, R.terra[4]);
  for (let x = 0; x < 24; x++) { b.del(x, 16); b.del(x, 17); }
  b.outline(true);
});
const bougainvillea = make(48, 60, (b) => {
  for (const [x, y, rx, ry] of [[15, 15, 13, 7], [26, 11, 11, 7], [33, 18, 9, 8], [38, 28, 6, 8], [40, 39, 4, 7], [39, 49, 2.6, 6]])
    b.ell(x, y, rx, ry, (i, j) => {
      const u = (j - y) / ry, lit = 3.2 - u * 1.3 - ((i - x) / rx) * 0.7 + (bay(i, j) - 0.5) * 1.1, bloom = noise(i / 2.6, j / 2.2, 21) + hash(i, j, 21) * 0.16;
      return bloom > 0.5 ? coral[clamp(Math.floor(lit + 0.6), 2, 5)] : leaf[clamp(Math.floor(lit), 1, 4)];
    });
  b.outline(true);
});

/** His own place: the server shell grown into a house. */
export const house = make(118, 122, (b) => {
  b.rect(10, 30, 96, 88, server[0]);
  b.rect(12, 32, 92, 84, server[2]);
  b.rect(12, 32, 92, 4, server[4]);
  b.vl(12, 32, 84, server[3]);
  b.rect(100, 36, 4, 80, server[1]);
  for (let r = 0; r < 3; r++) {
    const y = 40 + r * 13;
    b.rect(17, y, 82, 10, server[0]);
    for (let j = 0; j < 22; j++) { b.rect(20 + j * 3, y + 3, 1, 4, server[3]); }
    b.rect(88, y + 3, 3, 3, lamp[2]);
  }
  b.rect(38, 82, 22, 34, wood[1]);
  b.ell(48.5, 83, 11, 8, wood[1]);
  b.rect(40, 84, 18, 32, tang[2]);
  b.ell(48.5, 84, 9, 6, tang[2]);
  b.rect(40, 84, 3, 32, tang[4]);
  b.ell(48.5, 86, 5, 5, lamp[2]);
  b.put(55, 101, lamp[3]);
  b.rect(71, 86, 22, 18, ink[0]);
  b.rect(73, 88, 18, 14, (x, y) => lamp[clamp(Math.floor(3.4 - (y - 88) / 6 + bay(x, y) * 0.6), 1, 3)]);
  b.vl(82, 88, 14, ink[0]);
  b.hl(73, 95, 18, ink[0]);
  b.rect(69, 104, 26, 4, wood[3]);
  b.hl(69, 104, 26, wood[5]);
  for (let i = 0; i < 7; i++) {
    b.vl(71 + i * 3, 100 + (i & 1), 4, leaf[3]);
    b.put(71 + i * 3, 99 + (i & 1), [coral[4], lamp[2], violet[4]][i % 3]);
  }
  b.outline(true); b.rect(8, 116, 102, 4, wood[2]); b.hl(8, 116, 102, wood[4]);
  // a garden on the roof: the hornero's mud oven in the grass, and a bougainvillea over the edge
  b.blit(oven, 24, 13);
  for (let x = 9; x < 108; x++) {
    const h = 2 + noise(x / 3, 1, 8) * 4 + (hash(x, 2, 8) > 0.72 ? 3 : 0), d = 5 + noise(x / 4, 3, 8) * 3;
    for (let y = Math.round(29 - h); y < 31 + d; y++)
      b.put(x, y, leaf[clamp(Math.floor(y < 29 ? 2.4 + ((29 - y) / h) * 2.4 : 3 - ((y - 29) / d) * 1.8 + (bay(x, y) - 0.5) * 1.2), 1, 5)]);
  }
  for (const [x, l] of [[10, 25], [13, 14], [20, 7], [31, 5], [58, 6]])
    for (let k = 0; k < l; k++) {
      const X = x + Math.round(Math.sin(k / 3 + x) * 0.8);
      b.put(X, 32 + k, leaf[k > l - 4 ? 4 : 2]);
      if (k % 3 === 1) b.put(X + (k & 1 ? 1 : -1), 32 + k, leaf[3]);
    }
  for (const [x, c] of [[15, lamp[2]], [52, white[3]], [59, lamp[2]], [66, white[3]]]) { b.put(x, 23, c); b.hl(x - 1, 24, 3, c); b.put(x, 25, c); b.put(x, 24, tang[3]); }
  b.blit(bougainvillea, 68, 10);
});
export const tank = (level: number) => make(54, 64, (b) => { // the project: a cistern in three drums
  for (let k = 2; k >= 0; k--) {
    const y = 8 + k * 17;
    b.col(4, y, 46, 17, teal.slice(0, 6), 0.3, 0.4);
    b.ell(26.5, y + 16, 23, 5, teal[1]);
    b.ell(26.5, y + 15, 22.5, 4, teal[2]);
    const on = level * 3 > 2 - k;
    b.rect(12, y + 8, 14, 3, ink[0]);
    b.rect(13, y + 9, Math.round(12 * clamp(level * 3 - (2 - k))), 1, led[1]);
    b.rect(38, y + 8, 3, 3, on ? led[1] : steel[1]);
  }
  b.ell(26.5, 8, 23, 6, teal[1]);
  b.ell(26.5, 7, 22, 5, teal[5]);
  b.ell(26.5, 8, 19, 3.6, level > 0.95 ? led[1] : teal[2]);
  b.outline(true);
});
export const bucket = make(34, 34, (b) => {
  for (let y = 10; y < 33; y++) {
    const half = lerp(14, 10, (y - 10) / 23);
    b.rect(17 - half, y, half * 2, 1, (x) => steel[clamp(Math.floor(5 - ((x - 17 + half) / (half * 2)) * 3 + (y % 9 === 0 ? -1.4 : 0)), 1, 5)]);
  }
  b.ell(16.5, 10, 14, 4, steel[5]);
  b.ell(16.5, 10, 12.4, 3, ink[1]);
  for (let a = 0; a <= 20; a++) {
    const u = (a / 20) * Math.PI;
    b.put(Math.round(16.5 - Math.cos(u) * 14), Math.round(10 - Math.sin(u) * 9), steel[3]);
  }
  b.rect(14, 0, 6, 2, wood[4]);
  b.outline(true);
});
export const barrel = make(74, 84, (b) => {
  for (let y = 6; y < 80; y++) {
    const u = (y - 6) / 74, half = 26 + Math.sin(u * Math.PI) * 8;
    for (let x = -Math.round(half); x < half; x++) {
      const k = (x + half) / (2 * half),
        st = Math.floor(Math.asin(clamp(x / half, -1, 1)) * 4.5),
        hoop = Math.abs(u - 0.13) < 0.035 || Math.abs(u - 0.87) < 0.035 || Math.abs(u - 0.38) < 0.03 || Math.abs(u - 0.62) < 0.03,
        ed = Math.abs((Math.asin(clamp(x / half, -1, 1)) * 4.5) % 1) < 0.12;
      b.put(37 + x, y, hoop ? steel[clamp(Math.floor(4.6 - k * 3.4), 0, 5)] : wood[clamp(Math.floor(5 - Math.abs(k - 0.3) * 5 + (hash(st, 1) - 0.5) - (ed ? 1.4 : 0) - (noise(y / 9, x * 0.8, 3) > 0.7 ? 0.7 : 0)), 0, 6)]);
    }
  }
  b.ell(36.5, 7, 26, 5, wood[5]);
  b.ell(36.5, 7, 23, 3.8, ink[1]);
  b.rect(33, 58, 7, 6, steel[1]);
  b.rect(35, 62, 3, 6, steel[3]);
  b.outline(true);
});
export const pierDeck = (w: number) => make(w, 60, (b) => {
  for (let x = 8; x < w - 6; x += 46) {
    b.col(x, 4, 7, 56, wood.slice(0, 5), 0.3, 0.3);
    b.rect(x - 1, 40, 9, 2, sand[3]);
    for (let y = 30; y < 58; y++) if (hash(x, y) > 0.5) b.put(x + Math.floor(hash(y, x) * 7), y, leaf[2]);
  }
  planks(b, 0, 0, w, 7, wood, 7, false, 6);
  for (let x = 0; x < w; x += 9) b.vl(x, 0, 6, wood[1]);
  b.hl(0, 0, w, wood[6]);
  b.hl(0, 6, w, wood[0]);
});
export const hammock = make(70, 34, (b) => {
  b.rect(2, 0, 4, 34, wood[3]);
  b.vl(2, 0, 34, wood[5]);
  b.rect(64, 0, 4, 34, wood[3]);
  b.vl(64, 0, 34, wood[5]);
  for (let x = 6; x < 64; x++) {
    const u = (x - 6) / 58, y = 4 + Math.sin(u * Math.PI) * 17;
    for (let k = 0; k < Math.sin(u * Math.PI) * 6 + 1; k++)
      b.put(x, Math.round(y + k), Math.floor(x / 5) & 1 ? white[2] : coral[3]);
  }
});
export const plug = (on: boolean) => make(40, 18, (b) => {
  b.rect(0, 4, 15, 10, ink[0]);
  b.rect(1, 5, 13, 8, tang[3]);
  b.hl(1, 5, 13, tang[5]);
  b.hl(1, 12, 13, tang[1]);
  const dx = on ? 0 : 7;
  b.rect(15, 6, on ? 0 : 5, 2, steel[5]);
  b.rect(15, 10, on ? 0 : 5, 2, steel[5]);
  b.rect(16 + dx, 2, 15, 14, ink[0]);
  b.rect(17 + dx, 3, 13, 12, violet[3]);
  b.hl(17 + dx, 3, 13, violet[5]);
  b.hl(17 + dx, 14, 13, violet[1]);
});

