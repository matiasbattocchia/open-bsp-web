// The staff of the exchange and everyone who swims past it.
import { Bmp, bay, clamp, grid, hash, lerp, make } from "../px/bmp.ts";
import { R } from "../px/palette.ts";
const { coral, tang, violet, teal, blue, lamp, white, ink, steel, wood, glow, pinkglow, leaf, sand, rock } = R;

const SH = { a: coral[5], b: coral[4], c: coral[3], d: coral[2], k: ink[0], w: white[3] };
/** Shrimp porter, side on, facing right: two steps. */
export const shrimp = [
  grid([
    "..............c...c.",
    "..............c..c..",
    ".....bbaab...cc.c...",
    "...bbaaaaabbbbbc....",
    "..bbcbbcbbcbbakb....",
    ".cbccbccbccbbbbbbc..",
    ".cc..cc.ccbbbbb.....",
    "dc....d..c.dc.c.....",
    "d.....d.c..d...c....",
  ], SH),
  grid([
    "..............c..c..",
    "..............c.c...",
    ".....bbaab...ccc....",
    "...bbaaaaabbbbbc....",
    "..bbcbbcbbcbbakb....",
    ".cbccbccbccbbbbbbc..",
    ".cc..cc.ccbbbbb.....",
    "dc...d...c..c.dc....",
    "d...d...c..c...d....",
  ], SH),
];
const LI = { s: violet[4], S: violet[5], d: violet[2], m: violet[3], b: sand[5], B: sand[4], w: white[3], k: ink[0] };
/** Limpet stamp-clerk: shut, and lifted to peep. */
export const limpet = [
  grid(["......", ".....SS.....", "...SSsmsd...", "..Ssmsmsmd..", ".Ssmsmsmdmd.", "SssmssmsmdmD", ".BbbbbbbbbB."], LI),
  grid([".....SS.....", "...SSsmsd...", "..Ssmsmsmd..", ".Ssmsmsmdmd.", "SssmssmsmdmD", "..wk....wk..", ".BbbbbbbbbB."], LI),
];
const FI = (a: number, b: number, c: number) => ({ a, b, c, k: ink[0], w: white[3] });
export const fish = [
  FI(tang[4], tang[3], tang[5]),
  FI(blue[4], blue[3], blue[6]),
  FI(coral[4], coral[3], coral[6]),
  FI(lamp[2], tang[4], lamp[3])
].map((m) => [
  grid(["...cc....", "b.aaaaa..", "bbaacaka.", "baaacaaaa", "b.bbbbb..", "...b....."], m),
  grid(["...cc....", "..aaaaa..", "bbaacaka.", "bbaacaaaa", "..bbbbb..", "...b....."], m),
]);
export const bigFish = grid([
  "........vvvvv.......",
  "......vvVVVVVv......",
  "t....vvvvvvvvvvv....",
  "tt..vvyvvvyvvvvvv...",
  "tttvvvyvvvyvvvwkvv..",
  ".ttvvvyvvvyvvvkkvvv.",
  "tttvvvyvvvyvvvvvvv..",
  "tt..vvyvvvyvvvcvv...",
  "t....ddddddddddd....",
  "......dd...ddd......",
  ".......d....d.......",
], { v: violet[3], V: violet[4], d: violet[2], y: lamp[2], t: tang[4], w: white[3], k: ink[0], c: coral[3] });
/** Seahorse, the night porter. */
export const seahorse = grid([
  "....aa....",
  "...abba...",
  ".aabbkba..",
  "bbbbbbbba.",
  ".c..cbbba.",
  "....cbbab.",
  "...cbbabba",
  "..cbbabbb.",
  "..cbbabba.",
  "..cbbabb..",
  "...cbbab..",
  "....cbba..",
  ".....cba..",
  ".....cba..",
  ".cba.cba..",
  ".cc.bbb...",
  "..cbbb....",
], { a: lamp[2], b: tang[4], c: tang[3], k: ink[0] });

/** Puffer at any size: s = 0 calm, 1 full. The spines are redrawn, never scaled. */
export function puffer(b: Bmp, x: number, y: number, s: number, t: number, scared = false) {
  const rx = Math.round(lerp(11, 21, s)), ry = Math.round(lerp(8, 20, s)), n = 18, fin = Math.sin(t * 12) > 0 ? 1 : 0, Y = tang;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + 0.17, l = lerp(1, 5, s);
    for (let k = 0; k <= l; k++)
      b.put(Math.round(x + Math.cos(a) * (rx + k)), Math.round(y + Math.sin(a) * (ry + k)), k > l - 1.5 ? lamp[3] : Y[2]);
  }
  b.poly([[x - rx + 1, y - 1], [x - rx - 7, y - 6 + fin], [x - rx - 5, y], [x - rx - 7, y + 6 - fin], [x - rx + 1, y + 2]], Y[3]);
  b.ell(x, y, rx + 1, ry + 1, Y[1]);
  b.ell(x, y, rx, ry, (i, j) => {
    const nx = (i - x) / rx, ny = (j - y) / ry, belly = ny > 0.18 + nx * 0.1;
    if (belly) return ny > 0.75 ? white[1] : ny > 0.5 && nx > 0.2 ? white[2] : white[3];
    const v = 3.6 - ny * 1.9 - nx * 0.7, sp = hash(Math.round(nx * 6), Math.round(ny * 5), 4) > 0.76;
    return Y[clamp(Math.floor(v + (bay(i, j) - 0.5) * 0.5) - (sp ? 2 : 0), 1, 6)];
  });
  for (let i = 0; i < n; i++) {
    if (s < 0.3) break;
    const a = (i / n) * 6.283, q = 0.62;
    const px = Math.round(x + Math.cos(a) * rx * q), py = Math.round(y + Math.sin(a) * ry * q);
    b.put(px, py, py > y + 2 ? white[1] : Y[1]);
    b.put(px, py - 1, lamp[3]);
  }
  b.poly([[x - 1, y + 2], [x - 8, y + 4 + fin * 2], [x - 6, y + 8], [x + 1, y + 6]], Y[2]); b.hl(x - 5, y + 5 + fin, 4, Y[4]);
  const ex = x + Math.round(rx * 0.48), ey = y - Math.round(ry * 0.28), e = scared ? 4 : 3;
  b.ell(ex, ey, e, e, ink[0]);
  b.ell(ex, ey, e - 1, e - 1, white[3]);
  b.rect(ex, ey - 1, 2, 2, ink[0]);
  const mx = x + rx - 2, my = y + Math.round(ry * 0.14);
  b.rect(mx, my, 3, scared ? 4 : 3, coral[3]);
  b.put(mx + 1, my + 1, ink[0]);
  if (scared) b.put(mx + 1, my + 2, ink[0]);
}

export type Arm = { x: number; y: number };
/**
 * The agent: an octopus with eight chats going. Arms are chains of discs from shoulder to handset,
 * so each can hold still while the others type.
 */
export function octopus(b: Bmp, x: number, y: number, t: number, arms: Arm[], look: [number, number], shy: number) {
  const V = shy > 0 ? white : violet,
    hi = V.length - 1,
    seg = (a: Arm, i: number, k: number, ox: number, oy: number, c: number) => {
      const s = i < 4 ? -1 : 1,
        q = i % 4,
        x0 = x + s * (6 + q * 4.4),
        y0 = y + 12 + q * 0.6,
        sag = 20 + q * 5,
        mx = (x0 + a.x) / 2 + s * (10 - q * 2),
        my = Math.max(y0, a.y) + sag * 0.5 + Math.sin(t * 1.3 + i) * 2.5;
      for (let j = 0; j <= 34; j++) {
        const u = j / 34,
          v = 1 - u,
          px = v * v * x0 + 2 * v * u * mx + u * u * a.x + Math.sin(u * 7 + t * 1.6 + i) * u * 1.5,
          py = v * v * y0 + 2 * v * u * my + u * u * a.y,
          r = lerp(5.2, 1.6, u) * k;
        b.ell(px + ox * r, py + oy * r, r, r, c);
        if (c === V[Math.min(3, hi)] && j % 5 === 2 && j < 32) b.put(Math.round(px), Math.round(py + r * 0.7), coral[5]);
      }
    };
  arms.forEach((a, i) => {
    seg(a, i, 1.2, 0, 0, V[0]);
    seg(a, i, 0.95, 0, 0, V[Math.min(2, hi)]);
    seg(a, i, 0.6, -0.25, -0.3, V[Math.min(3, hi)]);
  });
  const breathe = Math.sin(t * 1.5) > 0.2 ? 1 : 0;
  b.ell(x, y + 10, 21, 10, V[0]); b.ball(x, y + 9, 20, 9, V.slice(0, 5));
  b.ell(x, y - 14 - breathe, 25, 24, V[0]); b.ball(x, y - 14 - breathe, 24, 23, V, { hi: Math.min(5, hi), dither: 0.5 });
  for (const [dx, dy, r] of [[-12, -26, 3], [-4, -31, 2], [10, -27, 2.5], [15, -18, 1.6]])
    b.ell(x + dx, y + dy - breathe, r, r * 0.8, V[Math.min(4, hi)]);
  for (const s of [-1, 1]) {
    const ex = x + s * 9, ey = y - 3;
    b.ell(ex, ey, 6, 6, V[0]);
    b.ell(ex, ey, 5, 5, white[3]);
    if (Math.sin(t * 0.9) > 0.975) {
      b.ell(ex, ey, 5, 5, V[Math.min(3, hi)]);
      b.hl(ex - 4, ey + 1, 9, V[0]);
    } else {
      b.rect(ex - 2 + Math.round(look[0] * 2), ey - 1 + Math.round(look[1] * 2), 5, 3, ink[0]);
      b.put(ex - 1 + Math.round(look[0] * 2), ey - 1 + Math.round(look[1] * 2), steel[5]);
    }
  }
  b.hl(x - 3, y + 6, 6, V[0]); b.put(x - 4, y + 5, V[0]); b.put(x + 3, y + 5, V[0]);
  // headset
  for (let a = -1.15; a <= 1.15; a += 0.04) {
    const px = x + Math.sin(a) * 25, py = y - 13 - breathe - Math.cos(a) * 25;
    b.put(Math.round(px), Math.round(py), ink[0]);
    b.put(Math.round(px), Math.round(py) + 1, steel[3]);
  }
  for (const s of [-1, 1]) {
    b.ell(x + s * 24, y - 2 - breathe, 4, 6, ink[0]);
    b.ell(x + s * 24, y - 2 - breathe, 2.6, 4.6, tang[3]);
  }
  b.line(x - 22, y + 4, x - 10, y + 10, ink[0]);
  b.rect(x - 11, y + 9, 3, 3, tang[4]);
}
/** A handset: a little shell-phone with a lit screen. */
export const phone = (lit: number) => make(9, 13, (b) => {
  b.rect(1, 0, 7, 13, ink[0]);
  b.rect(0, 1, 9, 11, ink[0]);
  b.rect(1, 1, 7, 10, lit ? glow[2] : steel[2]);
  b.hl(2, 3, 4, lit ? white[3] : steel[3]);
  b.hl(3, 5, 4, lit ? glow[1] : steel[3]);
  b.hl(2, 7, 3, lit ? white[3] : steel[3]);
  b.put(4, 11, steel[4]);
});

/** Jellyfish, lit from inside; `p` is the pulse, 0..1. */
export function jelly(b: Bmp, x: number, y: number, r: number, t: number, pink = false) {
  const G = pink ? pinkglow : glow,
    p = Math.sin(t * 2) * 0.5 + 0.5,
    w = Math.round(r * (0.86 + p * 0.2)),
    h = Math.round(r * (0.86 - p * 0.14));
  for (let i = -3; i <= 3; i++) {
    for (let k = 0; k < r * 2.4; k++) {
      if (hash(i, k >> 1, 2) < k / (r * 3)) continue;
      b.put(Math.round(x + i * w * 0.27 + Math.sin(k * 0.23 - t * 2 + i) * (1 + k * 0.06)), y + 2 + k, i & 1 ? G[0] : G[1]);
    }
  }
  for (let j = -h; j <= 2; j++) {
    const half = Math.sqrt(Math.max(0, 1 - (j / h) ** 2)) * w;
    for (let i = -Math.round(half); i <= half; i++) {
      const e = 1 - Math.abs(i) / Math.max(1, half), v = j < -h * 0.55 || i < -half * 0.55 ? 2 : e < 0.16 ? 2 : 1;
      b.put(x + i, y + j, ((i + j) & 1) && v === 1 && j > -h * 0.3 ? G[0] : G[v]);
    }
  }
  for (let i = -w; i <= w; i += 3) b.put(x + i, y + 3, G[2]); b.ell(x, y - h * 0.35, r * 0.3, r * 0.22, G[2]);
}
/** Anglerfish. The lamp is real: it lights the picture. Faces left; returns the lamp's place. */
export function angler(b: Bmp, x: number, y: number, t: number, on: boolean, jaw: number) {
  const B = [ink[0], ink[1], blue[1], blue[2], blue[3], blue[4]], f = Math.round(Math.sin(t * 5) * 2), j = Math.round(jaw * 5);
  b.poly([[x + 20, y - 3], [x + 33, y - 12 + f], [x + 30, y], [x + 33, y + 11 - f], [x + 20, y + 5]], B[2]);
  for (const k of [-6, 0, 6]) b.line(x + 21, y + k * 0.3, x + 31, y + k - (k ? f * 0.5 : 0), B[4]);
  b.ell(x, y, 25, 18, B[0]);
  b.ball(x, y, 24, 17, B, { hi: 5 });
  for (let i = 0; i < 22; i++) b.put(Math.round(x + (hash(i, 1) - 0.3) * 30), Math.round(y - 12 + hash(i, 2) * 22), B[1]);
  b.poly([[x - 3, y - 17], [x + 8, y - 26 + f], [x + 14, y - 14]], B[3]);
  b.poly([[x + 2, y + 4], [x + 13, y + 7 + f], [x + 4, y + 13]], B[4]);
  b.poly([[x - 26, y + 1 - j], [x - 4, y + 3], [x - 7, y + 9 + j], [x - 22, y + 11 + j]], ink[0]);
  for (let i = 0; i < 6; i++) {
    b.vl(x - 24 + i * 3, y + 2 - Math.max(0, j - i), 3 - (i & 1), white[3]);
    b.vl(x - 21 + i * 3, y + 8 + j - (i & 1), 3, white[2]);
  }
  b.ell(x - 11, y - 5, 5, 5, ink[0]); b.ell(x - 11, y - 5, 4, 4, lamp[on ? 2 : 0]); b.rect(x - 13, y - 6, 3, 3, ink[0]);
  const lx = x - 33, ly = y - 20 + Math.round(Math.sin(t * 2.1) * 2);
  let px = x - 2, py = y - 17;
  for (let k = 0; k <= 14; k++) {
    const u = k / 14,
      v = 1 - u,
      nx = v * v * (x - 2) + 2 * v * u * (x - 14) + u * u * lx,
      ny = v * v * (y - 17) + 2 * v * u * (y - 40) + u * u * (ly - 3);
    b.line(px, py, nx, ny, B[4]);
    px = nx;
    py = ny;
  }
  b.ell(lx, ly, 4, 4, on ? lamp[1] : steel[1]);
  b.ell(lx, ly, 2.6, 2.6, on ? lamp[3] : steel[2]);
  if (on) b.rect(lx - 1, ly - 1, 2, 2, lamp[4]);
  return [lx, ly];
}

/** A tenant: a small ordinary hermit crab under a rented shell. */
export const tenant = (peek: number) => make(18, 11, (b) => {
  const c = coral;
  b.rect(5, 6, 9, 4, c[3]);
  b.hl(6, 5, 7, c[4]);
  for (const x of [6, 11]) {
    b.vl(x, 3 - peek, 4 + peek, c[3]);
    b.rect(x - 1, 1 - peek + 1, 3, 2, white[3]);
    b.put(x, 2 - peek + 1, ink[0]);
  }
  for (const x of [4, 7, 10, 13]) b.vl(x, 9, 2, c[2]);
  b.rect(1, 6, 4, 3, c[4]);
  b.put(2, 5, c[4]);
  b.rect(14, 6, 3, 3, c[4]);
  b.put(15, 5, c[4]);
  b.outline(true);
});

type Whorl = [number, number, number, number];
/** Spiral shells built from overlapping whorls, each lit and seamed. */
const whorls = (w: number, h: number, list: Whorl[], ramp: number[], after?: (b: Bmp) => void) => make(w, h, (b) => {
  list.forEach(([x, y, rx, ry]) => {
    b.ell(x, y, rx + 1, ry + 1, ramp[0]);
    b.ball(x, y, rx, ry, ramp, { lo: 1, hi: ramp.length - 1 });
    for (let k = -rx; k < rx; k += 5)
      if (rx > 6) b.line(x + k, y - ry * 0.5, x + k * 0.8 + 2, y + ry * 0.6, ramp[clamp(3 - (k > 0 ? 1 : 0), 1, 9)]);

  });
  after?.(b);
  b.outline(true);
});
export const shells = [
  whorls(66, 60, [
    [33, 8, 4, 4],
    [33, 15, 9, 6],
    [33, 25, 16, 8],
    [33, 40, 27, 17]
  ], coral, (b) => { b.ell(38, 46, 13, 10, coral[1]); b.ell(39, 47, 11, 8, ink[0]); }),
  whorls(60, 54, [
    [30, 30, 27, 22],
    [22, 28, 18, 16],
    [18, 27, 12, 11],
    [16, 27, 7, 7],
    [15, 27, 3, 3]
  ], [...tang.slice(0, 6), sand[6]], (b) => { b.ell(46, 38, 9, 12, tang[0]); b.ell(47, 39, 7, 10, ink[0]); }),
  whorls(40, 86, [
    [20, 6, 3, 4],
    [20, 14, 5, 5],
    [20, 24, 8, 6],
    [20, 36, 11, 8],
    [20, 50, 14, 9],
    [20, 68, 18, 14]
  ], teal, (b) => { b.ell(24, 73, 9, 9, teal[0]); b.ell(25, 74, 7, 7, ink[0]); }),
];
/** A tin can and a teapot, also to let. */
export const can = make(38, 50, (b) => {
  b.col(3, 6, 32, 42, steel, 0.28, 0.4);
  for (let y = 10; y < 46; y += 4) b.hl(3, y, 32, steel[2]);
  b.rect(3, 16, 32, 20, (x, y) => (Math.abs(x - 19) + Math.abs(y - 26) < 9 ? lamp[2] : coral[x < 12 ? 4 : x < 26 ? 3 : 2]));
  b.ell(19, 6, 16, 4, steel[4]);
  b.ell(19, 6, 14, 3, ink[0]);
  b.ell(33, 1, 5, 2, steel[5]);
  b.outline(true);
});
export const pot = make(64, 46, (b) => {
  tubesLite(b, 50, 20, 60, 8, 4, blue);
  b.ell(12, 24, 10, 10, blue[1]);
  b.ell(12, 24, 9, 9, blue[4]);
  b.ell(12, 24, 6, 6, 0);
  for (let y = 16; y < 33; y++) for (let x = 6; x < 18; x++) if (Math.hypot(x - 12, y - 24) < 6) b.d[y * b.w + x] = 0;
  b.ball(32, 28, 20, 16, blue, { hi: 6 });
  b.ell(32, 13, 12, 3, blue[1]);
  b.ell(32, 12, 11, 3, blue[5]);
  b.ball(32, 8, 3, 3, coral);
  for (const [x, y] of [
    [24, 28],
    [34, 32],
    [42, 26]
  ]) {
    b.put(x, y, white[3]);
    b.put(x - 1, y, white[2]);
    b.put(x + 1, y, white[2]);
    b.put(x, y - 1, white[2]);
    b.put(x, y + 1, white[2]);
  }
  b.ell(28, 36, 7, 5, ink[0]);
  b.outline(true);
});
function tubesLite(b: Bmp, x0: number, y0: number, x1: number, y1: number, r: number, ramp: number[]) {
  for (let i = 0; i <= 20; i++) {
    const u = i / 20;
    b.ell(lerp(x0, x1, u), lerp(y0, y1, u), lerp(r, r * 0.6, u), lerp(r, r * 0.6, u), ramp[4]);
  }
  b.ell(x1, y1, r * 0.8, 1.6, ink[0]);
}
export { wood, leaf, rock };
