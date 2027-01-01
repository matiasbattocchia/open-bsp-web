// Beach furniture: sand, palms, boards, boats and what the tide leaves.
import { Bmp, B4, bay, clamp, fbm, grid, hash, lerp, make, noise } from "../px/bmp.ts";
import { R, SKY } from "../px/palette.ts";

const { sand, wood, leaf, coral, white, violet, lamp, steel, tang, rock } = R;

/** Beach strip: y = 0 is the walking line, `up` rows above it are wet sand that mirrors the sky. */
export const UP = 30;
export const bakeSand = (w: number, down: number, seed = 1) => make(w, UP + down, (b) => {
  for (let x = 0; x < w; x++) {
    const shore = 5 + noise(x / 60, 0, seed) * 5, dry = UP + 7 + noise(x / 44, 1, seed) * 11 + noise(x / 13, 2, seed) * 3;
    const low = b.h - 2 - noise(x / 17, 6, seed) * 9; for (let y = Math.floor(shore); y < low; y++) {
      let c: number;
      if (y < dry) { // wet: the low sky upside down, broken by sand
        const q = (y - shore) / (dry - shore), sk = SKY + clamp(Math.floor(14 - q * 7.5 + bay(x, y)), 0, 15);
        const grit = noise(x / 16, y / 2.2, seed + 3);
        c = grit > 0.60 + 0.2 * (1 - q) ? sand[clamp(Math.floor(3.4 - q * 1.6 + bay(x, y) * 0.8), 0, 6)] : sk;
        if (y > dry - 2) c = sand[2];
      } else {
        const q = (y - dry) / (b.h - dry),
          rip = Math.sin((y + noise(x / 24, y / 9, seed + 5) * 16 + x * 0.06) * 0.95),
          v = 4.7 - q * 3.6 + rip * 0.5 + (fbm(x / 40, y / 12, seed + 6) - 0.5) * 1.6;
        c = sand[clamp(Math.floor(v + (bay(x, y) - 0.5) * 0.8), 0, 6)];
        if (y < dry + 1.2) c = sand[5];
        if (hash(x, y, 8) > 0.996) c = sand[6];
        if (hash(x, y, 9) > 0.9965) c = sand[1];
      }
      b.d[y * w + x] = c;
    }
  }
});

/** A palm frond: a drooping rib with leaflets hanging from it. */
export function frond(b: Bmp, x: number, y: number, ang: number, len: number, droop: number, tone = 0) {
  let a = ang, px = x, py = y;
  for (let i = 0; i < len; i++) {
    a += droop / len;
    px += Math.cos(a);
    py += Math.sin(a);
    const u = i / len, L = Math.round(Math.sin(Math.min(1, u * 1.25 + 0.12) * Math.PI) * len * 0.3 + 2);
    for (const side of [1, -1]) {
      if (i & 1) continue; const la = a + side * (0.95 - u * 0.4) + (side < 0 ? 0.12 : 0.25);
      for (let k = 1; k < L; k++) {
        const c = clamp((side < 0 ? 4 : 2) - (k < 2 ? 1 : 0) + (k > L - 3 ? 1 : 0) + tone, 0, 6);
        b.put(Math.round(px + Math.cos(la) * k), Math.round(py + Math.sin(la) * k + k * k * 0.02), leaf[c]);
      }
    }
    b.put(Math.round(px), Math.round(py), leaf[clamp(5 + tone, 0, 6)]);
  }
}
/** A crown in one of the five positions of its sway; the painter asks for the same few again and again. */
const crowns = new Map<string, Bmp>();
function crown(size: number, sway: number, n: number, tone: number) {
  const key = [size, sway, n, tone].join(); let b = crowns.get(key); if (b) return b;
  b = make(size * 3, size * 3, (c) => {
    for (const pass of [0, 1])
      for (let i = pass; i < n; i += 2) {
        const q = i / (n - 1), a = -Math.PI * (1.04 - q * 1.08) + (sway / 40) * (1 + q);
        frond(c, size * 1.5, size * 1.5, a, size * (0.82 + 0.3 * hash(i, 3)), (a < -Math.PI / 2 ? -1 : 1) * (1.5 + 0.4 * hash(i, 4)), tone + pass - 1);
      }
  });
  crowns.set(key, b); return b;
}
export function palm(b: Bmp, x: number, y: number, h: number, lean: number, t: number, tone = 0, n = 9, size = 40) {
  let tx = x, ty = y;
  for (let i = 0; i < h; i++) {
    const u = i / h;
    tx = x + lean * u * u;
    ty = y - i;
    const w = Math.round(lerp(7, 4, u)) + (i % 5 === 0 ? 1 : 0);
    for (let k = 0; k < w; k++)
      b.put(Math.round(tx - w / 2 + k), ty, wood[clamp((k < 2 ? 4 : k > w - 3 ? 1 : 3) - (i % 5 === 1 ? 2 : 0) + tone, 0, 6)]);
  }
  const head = crown(size, Math.round(Math.sin(t * 0.9 + x) * 2), n, tone), half = Math.floor(size * 1.5);
  b.blit(head, Math.round(tx) - half, ty - half);
  for (const [dx, dy] of [[-4, 3], [2, 4], [-1, 6]]) b.ball(tx + dx, ty + dy, 3, 3, wood.slice(0, 5));
  return [tx, ty];
}

export type BoardOpt = { posts?: number[]; drop?: number; plank?: number; rope?: number; tone?: number };
/** A painted board made to take type: dark planks, worn edge, nails. Drawn around (x, y, w, h) of text. */
export const board = (w: number, h: number, o: BoardOpt = {}) => {
  const drop = o.drop ?? 0, up = o.rope ?? 0, pl = o.plank ?? 14, n = Math.max(1, Math.round(h / pl));
  return make(w + 6, h + 6 + drop + up, (b) => {
    for (const p of o.posts ?? []) {
      const x = Math.round(p * w);
      b.rect(x, up, 7, h + drop, wood[2]);
      b.rect(x + 1, up, 2, h + drop, wood[4]);
      b.rect(x + 5, up, 2, h + drop, wood[0]);
      for (let y = up; y < up + h + drop; y += 7) b.put(x + 3, y, wood[1]);
    }
    for (let i = 0; i < n; i++) {
      const y0 = up + 3 + Math.round((i * h) / n),
        y1 = up + 3 + Math.round(((i + 1) * h) / n),
        l = Math.floor(hash(i, 1, w) * 3),
        r = Math.floor(hash(i, 2, w) * 3);
      for (let y = y0; y < y1; y++) for (let x = l; x < w + 6 - r; x++) {
        const g = noise(x / 15, y * 0.9 + i * 9, 5), edge = y === y0 && i === 0 ? 3 : y === y1 - 1 ? 0 : -1;
        let c = edge >= 0 ? wood[edge] : g > 0.8 && (x < 9 || x > w - 4 || y - y0 < 3 || y1 - y < 4) ? wood[0] : wood[1];
        if (x === l || x === w + 5 - r) c = wood[edge === 3 ? 4 : 2];
        if (y === y0 && (i === 0 || x < l + 5 || x > w - r) && hash(x >> 2, i, 7) > 0.5) c = wood[4];
        b.put(x, y, c);
      }
      for (const nx of [l + 3, w + 2 - r]) b.put(nx, (y0 + y1) >> 1, wood[4]);
    }
    if (up)
      for (const p of [0.12, 0.88])
        for (let y = 0; y < up + 4; y++) b.put(Math.round(p * w) + 3 + (y & 1), y, sand[y % 3 ? 4 : 2]);
  });
};

export const bottleUp = grid([
  "..ww..",
  "..ww..",
  ".gssg.",
  ".g..g.",
  "gg..gg",
  "gsppsg",
  "gsppsg",
  "gppppg",
  "gpqppg",
  "gppqpg",
  "gppppg",
  "g.pp.g",
  "gggggg",
], { w: wood[4], g: R.teal[3], s: R.teal[6], p: white[3], q: coral[3] });
export const bottleSide = grid([
  "..gggggggg...", ".gspppppsgg..", ".gppqppqpssww", ".gpppppppggww", "..gggggggg...",
], { w: wood[4], g: R.teal[3], s: R.teal[6], p: white[3], q: coral[3] });
export const starfish = grid([
  "....a....",
  "...aba...",
  "...abc...",
  "aaabbbccc",
  ".abbbbbc.",
  "..abbbc..",
  ".abb.bbc.",
  ".bc...cc."
], { a: tang[4], b: tang[3], c: tang[2] });
export const conch = grid([
  "...aa......",
  "..abba.....",
  ".abbcba....",
  "abcbbcbaaa.",
  "abbcbbbbcba",
  ".cbbbddbbbc",
  "..ccddddbc.",
  "....cccc..."
], { a: coral[6], b: coral[5], c: coral[3], d: coral[2] });
export const castle = make(34, 24, (b) => {
  const s = (x: number, y: number, w: number, h: number) => {
    b.col(x, y, w, h, sand.slice(1, 6), 0.3, 0.6);
    for (let i = 0; i < w; i += 2) b.put(x + i, y - 1, sand[4]);
  };
  s(0, 13, 10, 11);
  s(24, 14, 10, 10);
  s(8, 16, 18, 8);
  s(12, 7, 10, 17);
  b.rect(15, 18, 4, 6, sand[0]);
  b.rect(3, 17, 2, 3, sand[0]);
  b.rect(28, 18, 2, 3, sand[0]);
  b.vl(17, 0, 7, wood[2]);
});
export const tuft = (seed: number) => make(26, 16, (b) => {
  for (let i = 0; i < 13; i++) {
    const x0 = 6 + i, l = 6 + hash(i, 1, seed) * 9, lean = (i - 6) * 0.9 + (hash(i, 2, seed) - 0.5) * 4;
    for (let k = 0; k < l; k++) {
      const u = k / l;
      b.put(Math.round(x0 + lean * u * u), 15 - k, leaf[clamp(1 + Math.floor(u * 4 + hash(i, 3, seed) * 1.4), 0, 6)]);
    }
  }
});

/** Tall dune grass for the front of the picture: read as a silhouette. */
export const blades = (w: number, h: number, seed: number) => make(w, h, (b) => {
  for (let i = 0; i < 26; i++) {
    const x0 = w * (0.2 + 0.6 * hash(i, 1, seed)),
      l = h * (0.4 + 0.58 * hash(i, 2, seed)),
      lean = (x0 - w / 2) * 0.7 + (hash(i, 3, seed) - 0.5) * 26;
    for (let k = 0; k < l; k++) {
      const u = k / l, wd = Math.round(3 * (1 - u) + 0.6);
      b.rect(x0 + lean * u * u, h - 1 - k * (1 - u * 0.12), wd, 1, leaf[u > 0.7 ? 4 : 2]);
    }
  }
});

/** A small sailing boat, hull on y = h - 1. */
export const sailer = (sail: number[], flag: number) => make(40, 46, (b) => {
  b.poly([[3, 36], [38, 36], [32, 45], [9, 45]], (x, y) => wood[y < 38 ? 5 : y > 42 ? 1 : x < 14 ? 4 : 3]);
  b.rect(3, 36, 35, 1, wood[6]);
  b.vl(20, 2, 35, wood[2]);
  b.vl(21, 2, 35, wood[4]);
  b.poly([[19, 5], [19, 34], [4, 34]], (x, y) => sail[clamp(Math.floor((x - 4) / 5 + bay(x, y) * 0.7), 0, sail.length - 1)]);
  b.poly([
    [23, 9],
    [23, 33],
    [35, 33]
  ], (x, y) => sail[clamp(Math.floor(3 - (x - 23) / 5 + bay(x, y) * 0.7), 0, sail.length - 1)]);
  b.rect(15, 1, 5, 3, flag);
  b.put(14, 2, flag);
});
/** Bell buoy on two swing frames either side of upright. */
export const buoy = (tilt: number) => make(24, 38, (b) => {
  const s = (y: number) => Math.round(((34 - y) / 34) * tilt * 5);
  for (let y = 6; y < 26; y++) {
    b.put(7 + s(y) + ((y - 6) >> 3), y, steel[2]);
    b.put(16 + s(y) - ((y - 6) >> 5), y, steel[1]);
    if (y % 7 === 0) b.hl(7 + s(y), y, 10, steel[2]);
  }
  b.rect(9 + s(3), 1, 6, 5, lamp[2]); b.hl(9 + s(3), 0, 6, steel[2]); b.hl(8 + s(6), 6, 8, steel[3]);
  b.poly([[10 + s(12) - tilt, 11], [14 + s(12) - tilt, 11], [16 + s(17) - tilt * 2, 18], [8 + s(17) - tilt * 2, 18]], lamp[1]);
  b.put(12 + s(18) - tilt * 3, 19, lamp[0]);
  b.poly([
    [2, 26 + tilt],
    [22, 26 - tilt],
    [20, 34],
    [4, 34]
  ], (x, y) => (y > 31 ? coral[2] : x < 7 ? coral[5] : x < 15 ? coral[3] : coral[2]));
  b.rect(4, 30, 17, 2, white[2]);
});
/** Far islands as flat silhouettes with a lit crest. */
export const isle = (w: number, h: number, seed: number) => make(w, h, (b) => {
  for (let x = 0; x < w; x++) {
    const u = x / w,
      top = h - Math.sin(Math.PI * u) ** 0.8 * h * (0.45 + 0.55 * noise(u * 5, 0, seed)) - noise(x / 4, 1, seed) * 2;
    for (let y = Math.max(0, Math.floor(top)); y < h; y++)
      b.put(x, y, y < top + 2 ? violet[3] : violet[clamp(Math.floor(2.6 - (y - top) / h + bay(x, y) * 0.6), 1, 3)]);
  }
});
export const gull = [
  grid(["w.......w", ".ww...ww.", "...wbw...", "....b...."], { w: white[3], b: white[1] }),
  grid([".........", "wwww.wwww", "....b....", "....b...."], { w: white[3], b: white[1] }),
  grid([".........", "...www...", ".ww.b.ww.", "w...b...w"], { w: white[3], b: white[1] }),
];
export { B4, rock };
