// The three message posts on the beach, and the ropeway that joins them.
import { Bmp, bay, clamp, hash, lerp, make, noise, grid } from "../px/bmp.ts";
import { R } from "../px/palette.ts";
const { wood, sand, coral, teal, violet, lamp, steel, tang, white, ink, rock } = R;

export const planks = (b: Bmp, x: number, y: number, w: number, h: number, ramp: number[], size = 5, upright = false, seed = 1) => b.rect(x, y, w, h, (i, j) => {
  const u = upright ? i - x : j - y, v = upright ? j - y : i - x, n = Math.floor(u / size), k = u - n * size, side = (i - x) / w;
  let c = 3.4 - side * 1.5 + (hash(n, 0, seed) - 0.5) * 1.1 + (k === 0 ? 1 : k === size - 1 ? -1.6 : 0);
  if (noise(v / 9, u * 1.3, seed + n) > 0.7) c -= 0.8;
  if ((v + Math.floor(hash(n, 1, seed) * 40)) % 34 === 0) c -= 1.4; return ramp[clamp(Math.floor(c), 0, ramp.length - 1)];
});
const pane = (b: Bmp, x: number, y: number, w: number, h: number) => {
  b.rect(x - 1, y - 1, w + 2, h + 2, wood[1]);
  b.rect(x, y, w, h, (i, j) => lamp[clamp(Math.floor(3 - (j - y) / h * 2 + bay(i, j)), 1, 3)]);
  b.vl(x + (w >> 1), y, h, wood[1]);
  b.hl(x, y + (h >> 1), w, wood[1]);
  b.hl(x - 2, y + h + 1, w + 4, wood[4]);
};
/** Palm thatch: rows of straw with a ragged hem. */
const thatch = (b: Bmp, cx: number, y: number, top: number, bottom: number, h: number, ramp = sand) => {
  for (let j = 0; j < h; j++) {
    const u = j / h, half = lerp(top, bottom, u ** 0.86) / 2;
    for (let i = Math.floor(-half); i < half; i++) {
      const row = j % 7, side = i / half, st = hash(Math.round(i / 1.6 - side * j * 0.4), Math.floor(j / 7), 3);
      if (j > h - 4 && st > (h - j) / 4) continue;
      const c = 4.3 - row * 0.42 - Math.max(0, side) * 1.9 + st * 1.5 - (row === 6 ? 1.2 : 0);
      b.put(cx + i, y + j, ramp[clamp(Math.floor(c), 0, 6)]);
    }
  }
};
const stilts = (b: Bmp, xs: number[], y: number, h: number) => xs.forEach((x) => {
  b.rect(x, y, 4, h, wood[2]);
  b.vl(x, y, h, wood[4]);
  b.vl(x + 3, y, h, wood[0]);
  for (let j = 4; j < h; j += 6) b.hl(x, y + j, 4, wood[1]);
});
const plate = (b: Bmp, x: number, y: number) => {
  b.rect(x - 1, y, 24, 22, wood[1]);
  b.rect(x, y - 1, 22, 24, wood[1]);
  b.rect(x, y, 22, 22, white[3]);
  b.hl(x, y + 21, 22, white[2]);
};
/** Where each post keeps its logo plate (inner 22 x 22), relative to the sprite, and its ground line. */
export const PLATE = [[41, 62], [45, 74], [37, 60]] as const;

/** Bottle post: a stilt hut with a crane and a net. */
export const bottlePost = (plated: boolean) => make(120, 150, (b) => {
  stilts(b, [20, 46, 74, 96], 112, 38); b.line(22, 146, 48, 118, wood[1], 2); b.line(76, 118, 98, 146, wood[1], 2);
  planks(b, 24, 58, 72, 52, wood, 6, false, 3); b.vl(24, 58, 52, wood[1]); b.vl(95, 58, 52, wood[0]);
  b.rect(12, 108, 98, 5, wood[3]);
  b.hl(12, 108, 98, wood[5]);
  b.hl(12, 112, 98, wood[0]);
  for (let x = 16; x < 108; x += 9) b.vl(x, 109, 3, wood[1]);
  // rail and bottles on the porch
  b.hl(12, 98, 12, wood[4]); b.vl(12, 98, 10, wood[3]); b.vl(18, 98, 10, wood[2]);
  thatch(b, 60, 16, 26, 108, 46); b.rect(48, 13, 24, 5, sand[3]); b.hl(48, 13, 24, sand[5]);
  // shutters in the green of old bottles
  pane(b, 74, 70, 12, 14);
  for (const x of [69, 87]) {
    b.rect(x, 69, 4, 17, teal[3]);
    b.vl(x, 69, 17, teal[4]);
    for (let j = 71; j < 85; j += 3) b.hl(x, j, 4, teal[2]);
  }
  if (plated) plate(b, PLATE[0][0], PLATE[0][1]);
  b.rect(28, 86, 11, 22, teal[2]);
  b.vl(28, 86, 22, teal[3]);
  b.put(36, 97, lamp[2]);
  b.rect(30, 89, 7, 6, lamp[1]);
  // crane arm over the water
  b.line(96, 64, 117, 40, wood[3], 3); b.line(96, 62, 117, 38, wood[5]);
  b.outline(true);
});
/** Parrot tower: a round light with perches. */
export const parrotTower = (plated: boolean) => make(112, 190, (b) => {
  const cx = 56; b.ball(cx, 188, 46, 16, rock); b.ball(30, 186, 18, 10, rock); b.rect(0, 186, 112, 4, 0);
  for (let y = 44; y < 182; y++) {
    const u = (y - 44) / 138, half = Math.round(lerp(17, 27, u ** 1.4));
    for (let x = -half; x < half; x++) {
      const k = (x + half) / (2 * half),
        v = 1 - Math.abs(k - 0.32) / (k < 0.32 ? 0.62 : 0.86),
        stripe = Math.floor((y + Math.asin(clamp(x / half, -1, 1)) * 13) / 23) & 1,
        ramp = stripe ? coral : white,
        brick = (y % 6 === 0 || (x + ((y / 6) & 1) * 5) % 10 === 0) ? -0.6 : 0;
      b.put(cx + x, y, ramp[clamp(Math.floor((stripe ? 1 : 0) + v * (stripe ? 4.4 : 4) + brick + (bay(x, y) - 0.5) * 0.5), 0, ramp.length - (stripe ? 2 : 1))]);
    }
  }
  b.rect(cx - 25, 40, 50, 5, violet[2]);
  b.hl(cx - 25, 40, 50, violet[4]);
  b.hl(cx - 25, 44, 50, violet[0]);
  for (let x = -24; x < 25; x += 6) b.vl(cx + x, 31, 9, violet[3]);
  b.hl(cx - 25, 31, 50, violet[4]);
  b.rect(cx - 11, 18, 22, 22, lamp[1]);
  b.rect(cx - 8, 18, 14, 22, lamp[2]);
  b.rect(cx - 4, 21, 6, 14, lamp[4]);
  for (const x of [-11, -4, 3, 10]) b.vl(cx + x, 18, 22, violet[1]);
  b.poly([
    [cx - 15, 18],
    [cx + 15, 18],
    [cx + 6, 7],
    [cx - 6, 7]
  ], (x) => violet[clamp(3 - Math.floor((x - cx + 10) / 9), 0, 4)]);
  b.ball(cx, 5, 3, 3, lamp);
  if (plated) plate(b, PLATE[1][0], PLATE[1][1]);
  b.rect(cx - 7, 156, 14, 26, violet[1]);
  b.ell(cx - 0.5, 156, 7, 6, violet[1]);
  b.rect(cx - 5, 158, 10, 24, violet[3]);
  b.vl(cx - 5, 158, 24, violet[4]);
  b.put(cx + 3, 170, lamp[2]);
  pane(b, cx - 4, 118, 8, 12);
  for (const [x, y, w] of [
    [cx + 22, 60, 20],
    [cx - 44, 76, 22],
    [cx + 24, 104, 20]
  ]) { b.rect(x, y, w, 2, wood[4]); b.hl(x, y + 2, w, wood[1]); }
  b.outline(true);
});
/** Paper-plane tower: a lattice with a launching ramp and an awning. */
export const planeTower = (plated: boolean) => make(130, 170, (b) => {
  for (const [x, dir] of [[24, 1], [84, -1]])
    for (let y = 86; y < 170; y++) {
      const xx = x + Math.round(((y - 86) / 84) * -10 * dir);
      b.rect(xx, y, 5, 1, wood[2]);
      b.put(xx, y, wood[4]);
      b.put(xx + 4, y, wood[0]);
    }
  for (let k = 0; k < 3; k++) {
    const y0 = 90 + k * 26, y1 = y0 + 24, a = 26 - k * 3, c = 86 + k * 3;
    b.line(a, y0, c, y1, wood[3], 2);
    b.line(c, y0, a, y1, wood[1], 2);
    b.rect(a, y1, c - a + 2, 3, wood[3]);
    b.hl(a, y1, c - a + 2, wood[5]);
  }
  b.rect(10, 82, 98, 6, wood[3]); b.hl(10, 82, 98, wood[5]); b.hl(10, 87, 98, wood[0]);
  planks(b, 20, 50, 58, 32, wood, 6, true, 8); if (plated) plate(b, PLATE[2][0], PLATE[2][1] - 6 + 0);
  // awning in three stripes
  for (let y = 0; y < 18; y++)
    for (let x = 0; x < 78; x++) {
      const k = Math.floor(x / 9), hem = 13 + Math.round(Math.abs(Math.sin(((x % 9) / 9) * Math.PI)) * 4);
      if (y >= hem) continue;
      const ramp = [ink, teal, white, coral][k % 4], sh = y > hem - 4 ? 0 : 1;
      b.put(10 + x + Math.round((17 - y) * 0.2), 36 + y, ramp === ink ? ink[1 + sh] : ramp === teal ? teal[3 + sh] : ramp === white ? white[1 + sh] : coral[2 + sh]);
    }
  b.rect(12, 33, 78, 4, wood[2]); b.hl(12, 33, 78, wood[4]);
  // ramp
  b.line(86, 80, 127, 60, wood[4], 3); b.line(86, 82, 127, 62, wood[1], 2); b.line(108, 84, 120, 66, wood[2], 2);
  b.vl(17, 6, 28, wood[2]); b.vl(18, 6, 28, wood[4]);
  b.outline(true);
});
/** The windsock breathes, so it is drawn apart. */
export const sock = (b: Bmp, x: number, y: number, t: number) => {
  for (let i = 0; i < 26; i++) {
    const h = 7 - Math.floor(i / 6),
      y0 = y + Math.round(Math.sin(t * 4 - i * 0.3) * (i / 11)) + (i >> 3),
      k = Math.floor(i / 5) % 2;
    for (let j = 0; j < h; j++) b.put(x + i, y0 + j, k ? white[j < 2 ? 3 : 2] : tang[j < 2 ? 4 : 3]);
  }
};
export const tent = (ramp: number[]) => make(54, 44, (b) => {
  b.poly([
    [27, 4],
    [52, 42],
    [2, 42]
  ], (x, y) => {
    const s = (x - 27) / Math.max(1, (y - 3) * 0.66), k = Math.floor((s + 1) * 3);
    return (k & 1 ? white : ramp)[clamp((k & 1 ? 3 : 4) - (s > 0.2 ? 1 : 0) - (s > 0.6 ? 1 : 0), 0, (k & 1 ? 3 : 5))];
  });
  b.poly([[27, 16], [35, 42], [20, 42]], ink[1]);
  b.poly([[27, 16], [30, 42], [23, 42]], lamp[1]);
  b.vl(27, 0, 6, wood[4]);
  b.outline(true);
});

const P = {
  r: tang[3],
  R: tang[4],
  y: lamp[2],
  v: violet[3],
  V: violet[4],
  t: teal[4],
  k: ink[0],
  w: white[3],
  b: ink[1],
  g: steel[1]
};
/** Parrot: perched (2) and on the wing (4). Faces right. */
export const parrotSit = [
  grid([
    "....rrr...",
    "...rRwrr..",
    "...rRkwkk.",
    "...rrrrk..",
    "..rRrrr...",
    ".rRvrrr...",
    ".rvVrrr...",
    ".vVvrr....",
    ".vvtrr....",
    "..vtr.....",
    "..tt.k....",
    ".tt.......",
    ".tt.......",
    ".t........"
  ], P),
  grid([
    ".....rrr..",
    "....rRwrr.",
    "....rRkwkk",
    "....rrrrk.",
    "..rrRrrr..",
    ".rRvrrr...",
    ".rvVrrr...",
    ".vVvrr....",
    ".vvtrr....",
    "..vtr.....",
    "..tt.k....",
    ".tt.......",
    ".t........",
    ".........."
  ], P),
];
export const parrotFly = [
  grid([
    "....vV........",
    "....vVV.......",
    ".....vVV......",
    ".....vvV.rrr..",
    "tt....rRrRwr..",
    "tttrrrRrrrkkk.",
    "..trrrrrrr.k..",
    ".....rrrr.....",
    "......kk......"
  ], P),
  grid([
    "..............",
    "..............",
    "...vvvv.......",
    "....vVVVVrrr..",
    "tt....rvVRwr..",
    "tttrrrRrrrkkk.",
    "..trrrrrrr.k..",
    ".....rrrr.....",
    "......kk......"
  ], P),
  grid([
    "..............",
    "..............",
    "..............",
    ".........rrr..",
    "tt....rRrRwr..",
    "tttrrvVVrrkkk.",
    "..trvVVrrr.k..",
    "...vVVrrr.....",
    "..vvV.kk......"
  ], P),
  grid([
    "..............",
    "..............",
    "...vv.........",
    "...vVVVV.rrr..",
    "tt...vvVVRwr..",
    "tttrrrRrrrkkk.",
    "..trrrrrrr.k..",
    ".....rrrr.....",
    "......kk......"
  ], P),
];
export const letter = grid([
  "wwwwwwwww",
  "wgwwwwwgw",
  "wwgwwwgww",
  "wwwgrgwww",
  "wwwwwwwww",
  "sssssssss"
], { w: white[3], g: white[1], r: coral[3], s: white[1] });
/** Paper plane at four pitches. Faces right. */
export const plane = [
  grid([
    "w...........",
    "wwww........",
    ".wwwwwww....",
    "..swwwwwwwww",
    "...sswwww...",
    "....ss......"
  ], { w: white[3], s: white[1] }),
  grid([
    "............",
    "wwwwwww.....",
    ".wwwwwwwwwww",
    "..ssswwww...",
    "....ss......",
    "............"
  ], { w: white[3], s: white[1] }),
  grid([
    ".........ww.",
    "......wwwww.",
    "..wwwwwwww..",
    "wwwwwwwww...",
    "...sswww....",
    "....ssw.....",
    ".....s......"
  ], { w: white[3], s: white[1] }),
  grid([
    "ww..........",
    ".wwww.......",
    "..wwwwww....",
    "...swwwwww..",
    "...sswwwww..",
    "....ss..www.",
    ".........ww."
  ], { w: white[3], s: white[1] }),
];
export const crate = make(16, 12, (b) => {
  planks(b, 1, 2, 14, 9, wood, 3, false, 2);
  b.vl(1, 2, 9, wood[5]);
  b.vl(14, 2, 9, wood[1]);
  b.hl(0, 1, 16, wood[5]);
  b.hl(1, 10, 14, wood[0]);
});
export const mast = make(14, 210, (b) => {
  b.rect(5, 6, 4, 204, wood[2]);
  b.vl(5, 6, 204, wood[4]);
  b.vl(8, 6, 204, wood[0]);
  for (let y = 14; y < 200; y += 11) b.hl(5, y, 4, wood[1]);
  b.rect(0, 8, 14, 3, wood[3]);
  b.hl(0, 8, 14, wood[5]);
  b.ball(6.5, 4, 3, 3, steel);
});

