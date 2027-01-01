// Hermes, the hermit crab whose shell is a small server. The parts are the reels' pixel grids; limbs that turn
// are redrawn on the grid for each step of 15 degrees, and the legs are planted by the distance walked.
import { Bmp, grid, make, turn, clamp } from "./px/bmp.ts";
import { R } from "./px/palette.ts";

const [o, , d, b, h] = R.terra, S = R.server, W = R.white, M = { o, b, h, d, w: W[3], p: S[0], r: R.coral[3] };
export type Mouth = "smile" | "open" | "flat";
export type Pose = {
  /** claw angles (0 up, 90 out, 180 down) and how open each pincer is */
  r: number; l: number; fr: number; fl: number;
  look: [number, number]; mouth: Mouth;
  /** 0 open, 1 half (smug), 2 closed; `wink` closes one */
  lid: number; wink: boolean;
  /** stalk length change, body lift, how far the shell lags */
  stalk: number; lift: number; lag: number;
  legs: "stand" | "walk" | "climb" | "swim" | "tuck"; step: number;
  laptop: number; carry: Bmp | null; shut: number;
};
export const rest = (): Pose => ({
  r: 10,
  l: 115,
  fr: 0,
  fl: 0,
  look: [0, 0],
  mouth: "smile",
  lid: 0,
  wink: false,
  stalk: 0,
  lift: 0,
  lag: 0,
  legs: "stand",
  step: 0,
  laptop: 0,
  carry: null,
  shut: 0
});

const shell = make(26, 18, (s) => {
  s.rect(1, 0, 24, 18, S[0]);
  s.rect(0, 1, 26, 16, S[0]);
  s.rect(1, 1, 24, 16, S[2]);
  s.rect(1, 1, 24, 2, S[3]);
  s.rect(2, 1, 22, 1, S[4]);
  s.rect(1, 15, 24, 2, S[1]);
  for (const y of [3, 7, 11]) { s.rect(2, y, 22, 3, S[0]); for (let j = 0; j < 7; j++) s.put(3 + 2 * j, y + 1, S[2]); }
});
const body = make(22, 13, (s) => {
  const inset = [4, 2, 1, 0, 0, 0, 0, 0, 0, 0, 1, 2, 4];
  inset.forEach((i, y) => s.hl(i, y, 22 - 2 * i, o));
  for (let y = 1; y < 12; y++) {
    const i = Math.max(inset[y - 1], inset[y], inset[y + 1]) + 1;
    s.hl(i, y, 22 - 2 * i, b);
    if (y >= 2 && y <= 4) s.hl(i, y, 7 - y, h);
    if (y >= 8) s.hl(18 - i, y, 4, d);
  }
  s.hl(6, 2, 2, R.terra[5]);
});
const eye = grid([".ooooo.", "owwwwwo", "owwwwwo", "owwwwwo", "owwwwwo", "owwwwwo", ".ooooo."], M);
const mouths: Record<Mouth, Bmp> = {
  smile: grid(["o.....o", ".ooooo."], M),
  open: grid([".ooooo.", "orrrrro", ".ooooo."], M),
  flat: grid([".......", ".ooooo."], M)
};
const laptop = make(22, 9, (s) => {
  s.rect(1, 0, 20, 8, S[0]);
  s.rect(2, 1, 18, 6, R.steel[4]);
  s.rect(2, 1, 18, 1, R.steel[5]);
  s.rect(10, 3, 2, 2, b);
  s.hl(0, 8, 22, R.steel[3]);
});

// The claw without its outline: turning only the flesh and outlining afterwards keeps the silhouette clean.
const palm = [
  "..........", ".hhb......", ".hbb......", ".bbb......", ".bbb......", ".bbb......", ".hbbbbbbb.", ".hbbbbbbb.",
  ".bbbbbbbb.", ".bbbbbbbd.", "..bbbbbd..", "....bb....", "....bb....", "....bb....", "....bd....", "....bd....",
];
const finger = [[7, 1, "b"], [8, 1, "b"], [7, 2, "b"], [8, 2, "b"], [8, 3, "b"], [8, 4, "b"], [8, 5, "b"]] as const;
const claws = new Map<string, Bmp>();
const CS = 44;
function claw(angle: number, open: number) {
  const a = Math.round(angle / 15) * 15, f = Math.round(clamp(open, 0, 36) / 18), k = a + "|" + f, hit = claws.get(k);
  if (hit) return hit;
  const flesh = make(16, 16, (s) => {
    s.blit(grid(palm, M), 0, 0);
    // The free finger swings out from its hinge: redrawn, not turned.
    for (const [x, y] of finger)
      s.put(x + (f === 0 ? 0 : f === 1 ? Math.round((6 - y) * 0.3) : Math.round((6 - y) * 0.65)), y + (f === 2 ? 1 : 0), b);
    s.put(f === 2 ? 11 : f === 1 ? 9 : 7, f === 2 ? 2 : 1, h);
  });
  const t = turn(flesh, a, 5, 15, CS);
  t.d.forEach((c, i) => { if (c && c !== b && c !== h && c !== d) t.d[i] = b; });
  t.outline(false, o); claws.set(k, t); return t;
}
const leg = (s: Bmp, x: number, y: number, dir: number, f: number, up: number, reach: number, far: boolean) => {
  const c = far ? R.terra[1] : d, fx = x + dir * (3 + reach * 2) + f, fy = 36 - up;
  const kx = Math.round(x + (fx - x) * 0.62) + dir * (up > 1 ? 1 : 0), ky = Math.min(y + 2, fy - 2) - (up > 1 ? 1 : 0);
  s.line(x + 1, y + 1, kx + 1, ky + 1, c, 2);
  s.line(kx + 1, ky + 1, fx + 1, fy, c, 2);
  s.rect(fx, fy, 2, 2, o);
  s.put(kx, ky, far ? d : b);
};
const standing = (s: Bmp, x: number, dir: number, y: number) => {
  s.rect(x, y, 2, 2, d);
  s.rect(x + dir, 34, 2, 2, d);
  s.rect(x + dir * 2, 36, 2, 2, o);
};

export const SIZE = 96, FX = 48, FY = 72; // canvas, and where his feet are in it
const X = 24, Y = 34; // rig origin: 48 x 40 units, feet on 38
const buf = new Bmp(SIZE, SIZE); buf.live = true;
/** Draws him into a private canvas; the caller blits it (and its reflection). */
export function drawHermes(p: Pose, t: number): Bmp {
  buf.d.fill(0); buf.ox = X; buf.oy = Y;
  const walk = p.legs === "walk",
    bob = walk ? (Math.floor(p.step * 4) & 1 ? -3 : -2) : p.legs === "stand" ? (Math.sin(t * 3.6) > 0.55 ? 1 : 0) : 0;
  const up = -Math.round(p.lift) + bob, sh = clamp(p.shut), low = Math.round(sh * 13);
  const drawShell = () => {
    buf.blit(shell, 11 + Math.round(p.lag), 5 + up + low);
    [3, 7, 11].forEach((y, i) => {
      const on = Math.sin(t * (5 + i * 1.7) + i * 2) > -0.55;
      buf.rect(30 + Math.round(p.lag), 6 + y + up + low, 2, 1, on ? R.led[1] : R.led[0]);
      buf.put(33 + Math.round(p.lag), 6 + y + up + low, on || i === 1 ? R.lamp[1] : R.led[1]);
    });
  };
  if (sh < 0.5) drawShell();
  // legs: two sets of three, half a step apart
  if (p.legs !== "tuck" && sh < 0.6) for (let i = 0; i < 6; i++) {
    const left = i < 3,
      n = i % 3,
      dir = left ? -1 : 1,
      set = (n + (left ? 0 : 1)) % 2,
      x = left ? 14 + n * 3 : 32 - n * 3,
      ph = (((p.step + set * 0.5) % 1) + 1) % 1;
    if (p.legs === "stand") { standing(buf, x, dir, 32 + Math.min(0, up)); continue; }
    let f = 0, u = 0, reach = 0;
    if (walk) {
      reach = 1.5 - n * 0.75;
      const st = ph < 0.5;
      f = st ? Math.round(3 - ph * 12) : Math.round(-3 + (ph - 0.5) * 12);
      u = st ? 0 : ph < 0.62 || ph > 0.9 ? 1 : 3;
    }
    if (p.legs === "climb") { reach = 3 - n * 1.2; u = (set ? 1 : 0) === (Math.floor(p.step * 2) & 1) ? 5 - n * 2 : 1; }
    if (p.legs === "swim") {
      reach = 2 - n * 0.8;
      f = Math.round(Math.sin(p.step * 6.283 + n * 0.9) * 2) * dir;
      u = Math.round(1.5 + Math.cos(p.step * 6.283 + n * 0.9) * 2);
    }
    leg(buf, x, 32 + Math.min(1, up + 1), dir, f, u, reach, n === 1);
  }
  const by = up + low,
    st = Math.round(p.stalk),
    eyeAt = (i: number) => [i ? 26 : 15, -3 + up - st + (sh > 0.5 ? low - 6 : low >> 1)];
  for (let i = 0; i < 2; i++) {
    const [ex, ey] = eyeAt(i), x = ex + 2;
    for (let y = ey + 5; y < 23 + by; y++) {
      const k = y - ey - 5;
      buf.hl(x, y, 4, o);
      buf.hl(x + 1, y, 2, k < 14 ? b : d);
      if (k > 0 && k < 3) buf.put(x + 2, y, h);
    }
  }
  if (sh < 0.75) { buf.blit(body, 13, 21 + by); buf.blit(mouths[p.mouth], 21, 27 + by); }
  if (sh >= 0.5) drawShell();
  for (let i = 0; i < 2; i++) {
    const [ex, ey] = eyeAt(i); buf.blit(eye, ex, ey);
    const lid = p.wink && i ? 2 : p.lid, lx = clamp(Math.round(p.look[0]), -1, 1), ly = clamp(Math.round(p.look[1]), -1, 1);
    buf.rect(ex + 2 + lx, ey + 2 + ly, 3, 3, S[0]); buf.put(ex + 2 + lx, ey + 2 + ly, R.steel[3]);
    if (lid) {
      buf.rect(ex + 1, ey + 1, 5, lid === 2 ? 4 : 2, b);
      buf.hl(ex + 1, ey + (lid === 2 ? 5 : 3), 5, o);
      if (lid === 2) buf.hl(ex + 1, ey + 1, 3, h);
    }
  }
  const place = (angle: number, open: number, right: boolean) => {
    const c = claw(angle, open), cx = right ? 34 : 14, cy = Math.min(37, 27 + by);
    buf.blit(c, cx - (right ? CS / 2 : CS / 2 - 1), cy - CS / 2, !right);
    return [
      cx + (right ? 1 : -1) * Math.round(Math.sin((angle * Math.PI) / 180) * 13),
      cy - Math.round(Math.cos((angle * Math.PI) / 180) * 14)
    ];
  };
  place(p.l, p.fl, false); const tip = place(p.r, p.fr, true);
  if (p.carry) buf.blit(p.carry, tip[0] - (p.carry.w >> 1) + 1, tip[1] - p.carry.h + 3);
  if (p.laptop > 0.5) buf.blit(laptop, 13, 28 + up);
  buf.ox = buf.oy = 0; return buf;
}
