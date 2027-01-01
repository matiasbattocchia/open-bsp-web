// Up again: the harbour on the turtle, the sky with one light per star, and his island at dawn.
import { bay, clamp, hash, lerp, make, noise, rng, smooth, span } from "../px/bmp.ts";
import { PUL, R, SKY } from "../px/palette.ts";
import { FAR } from "../px/screen.ts";
import * as I from "../art/isle.ts";
import { glider } from "../art/glider.ts";
import * as D from "../art/deep.ts";
import * as S from "../art/shore.ts";
import * as C from "../art/creatures.ts";
import { letter } from "../art/huts.ts";
import { perCol, rock } from "../art/rock.ts";
import { signboard } from "./beach.ts";
import { WL } from "./layout.ts";
import type { World } from "./world.ts";
const { ink, lamp, white, coral, tang, sand, wood, steel, led, teal, star, violet } = R;

// ---- sky ----
const SF = 0.35;
/** Exactly as many lights as the repository has stars. They hang far away, so harbour and sky share them. */
export function starfield(w: World) {
  const { s, v, L, t } = w; if (!v.moon || v.cy > WL || v.cx + v.W < L.sail - 200) return;
  const field = w.keep("stars", () => {
    const r = rng(761),
      b = w.box("stars"),
      list: number[][] = [],
      x0 = -10,
      wd = v.W + 20,
      y0 = -6,
      ht = v.H + (WL - L.top) * SF * 0.8;
    const bx = b.x - L.sky - 8, by = b.y - L.top - 6;
    let guard = 0;
    while (list.length < w.stars && guard++ < 40000) {
      const x = x0 + r() * wd, y = y0 + Math.pow(r(), 1.12) * ht, milky = Math.abs(y - (v.H * 0.72 - x * 0.42)) < 26;
      if (x > bx && x < bx + b.w + 16 && y > by && y < by + b.h + 12) continue;
      if (!milky && r() < 0.3) continue;
      list.push([Math.round(x), Math.round(y), r(), r()]);
    }
    return list;
  });
  s.at = FAR; const ox = Math.round((L.sky - v.cx) * SF), oy = Math.round((L.top - v.cy) * SF); s.ox = s.oy = 0;
  // a pale river of dust behind them
  const DX = 120,
    dust = w.keep("dust", () => make(v.W + DX * 2, v.H + 200, (b) => {
      for (let y = 0; y < b.h; y++)
        for (let x = 0; x < b.w; x++) {
          const X = x - DX, d = Math.abs(y - (v.H * 0.72 - X * 0.42)) / 44;
          if (d > 1) continue;
          const q = (1 - d) * (noise(X / 26, y / 15, 7) * 1.5 + noise(X / 8, y / 6, 8) * 0.5 - 0.4);
          if (q > 0) b.d[y * b.w + x] = Math.floor(q * 4.4 + bay(x, y));
        }
    }));
  for (let y = Math.max(0, oy); y < Math.min(v.H, v.hz - 60, dust.h + oy); y++)
    for (let x = Math.max(0, ox - DX); x < Math.min(v.W, dust.w + ox - DX); x++) {
      const q = dust.d[(y - oy) * dust.w + x - ox + DX];
      if (q) { const o = y * s.w + x, c = s.d[o]; if (c >= SKY && c < SKY + 16) s.d[o] = Math.min(SKY + 10, c + q); }
    }
  const low = Math.min(v.H, v.hz - 4),
    dot = (x: number, y: number, m: number, k: number) => {
      if (y < 0 || y >= low) return;
      const tw = Math.sin(t * (1 + k * 2) + k * 40),
        c = m > 0.5 ? (k > 0.86 ? lamp[3] : k < 0.1 ? coral[5] : star[2]) : tw > 0.1 ? star[1] : star[0];
      s.put(x, y, c);
      if (m > 0.62 && m <= 0.86) { s.put(x + 1, y, c); s.put(x, y + 1, star[1]); s.put(x + 1, y + 1, star[1]); }
      if (m > 0.86) {
        const r = tw > 0.1 ? 2 : 1;
        for (let i = 1; i <= r; i++)
          for (const [a, b] of [[i, 0], [-i, 0], [0, i], [0, -i]]) s.put(x + a, y + b, i === 1 ? star[1] : star[0]);
      }
    };
  for (const [x, y, m, k] of field) if (k <= w.dark) dot(x + ox, y + oy, m, k);
  for (const [x, y, born] of w.lit) {
    const q = t - born, X = Math.round(x + ox), Y = Math.round(y + oy);
    if (q < 1.6)
      for (let a = 0; a < 12; a++) {
        const r = q * 34;
        if (r < 26) s.put(X + Math.cos(a * 0.5236) * r, Y + Math.sin(a * 0.5236) * r, a & 1 ? lamp[3] : coral[4]);
      }
    // brighter than all the others, and it beats
    const arm = 3 + Math.round(Math.sin(t * 2.4 + born) * 0.8);
    s.hl(X - arm, Y, arm * 2 + 1, lamp[2]);
    s.vl(X, Y - arm, arm * 2 + 1, lamp[2]);
    s.rect(X - 1, Y - 1, 3, 3, lamp[3]);
    s.put(X, Y, lamp[4]);
  }
  // the crab in the stars
  const k = w.since("constellation"),
    cx = L.wide ? 70 : 24,
    cy = L.wide ? 58 : 206,
    P = [[-14, -16], [-8, -4], [0, 0], [8, -4], [14, -16], [-20, 4], [20, 4], [-8, 8], [8, 8], [-6, -13], [6, -13]],
    E = [[0, 1], [1, 2], [2, 3], [3, 4], [1, 5], [3, 6], [1, 7], [7, 8], [8, 3], [1, 9], [3, 10]];
  if (oy > -140) {
    for (const [x, y] of P) {
      const X = cx + x * 1.3 + ox, Y = cy + y * 1.3 + oy;
      s.put(X, Y, star[2]);
      s.put(X + 1, Y, star[1]);
      s.put(X - 1, Y, star[1]);
      s.put(X, Y + 1, star[1]);
      s.put(X, Y - 1, star[1]);
    }
    if (k < 6)
      E.forEach(([a, b], i) => {
        const u = clamp(k * 3 - i * 0.4);
        if (u)
          s.line(cx + P[a][0] * 1.3 + ox, cy + P[a][1] * 1.3 + oy, cx + lerp(P[a][0], P[b][0], u) * 1.3 + ox, cy + lerp(P[a][1], P[b][1], u) * 1.3 + oy, k > 5 && (i & 1) ? star[0] : lamp[2]);
      });
    w.hot("constellation", cx - 30 + ox, cy - 26 + oy, 60, 44);
  }
  const m = (t % 6.5) / 0.9;
  if (m < 1 && w.dark > 0.6)
    for (let i = 0; i < 22; i++)
      s.put(v.W * 0.2 + m * 190 - i * 2, 24 + m * 60 - i * 0.7, i < 3 ? star[2] : i < 10 ? star[1] : star[0]);
  // the moon has a face when asked
  const q = w.since("moon"), [mx, my] = v.sun;
  if (my > -20) {
    w.hot("moon", mx - 18, my - 18, 36, 36);
    if (q < 2.5) {
      s.rect(mx - 6, my - 3, 3, 3, violet[2]);
      s.rect(mx + 4, my - 2, 4, 1, violet[2]);
      s.hl(mx - 4, my + 5, 8, violet[2]);
      s.put(mx - 5, my + 4, violet[2]);
      s.put(mx + 4, my + 4, violet[2]);
    }
  }
}
/** Puts a light where the visitor points, in field coordinates. */
export function lightStar(w: World, sx: number, sy: number) {
  const { v, L } = w;
  w.lit.push([sx - Math.round((L.sky - v.cx) * SF), sy - Math.round((L.top - v.cy) * SF), w.t]);
  w.found.add("star");
}

// ---- the harbour ----
/** The customer's boat, on its way to the quay. */
const boatX = (w: World) => {
  const { sail, wide } = w.L, quay = sail + (wide ? 171 : 65), near = smooth(span(w.p, w.at.harbour - 0.45, w.at.harbour + 0.05));
  return Math.round(lerp(sail - (wide ? 190 : 130), quay - (wide ? 104 : 92), near));
};
export function harbour(w: World) {
  const { L, t } = w;
  if (!w.sees(L.sail - 160, 640, WL - 130, 260)) return;
  const s = w.main(),
    wd = L.wide,
    x = L.sail + (wd ? 278 : 172),
    bob = Math.round(Math.sin(t * 0.9) * 1.6),
    y = WL + 6 + bob,
    k = w.since("turtle");
  I.turtle(s, x, y, k < 2 ? t * 3 : t, k < 1.2 ? -Math.round(Math.sin((k / 1.2) * 3.14) * 9) : Math.round(Math.sin(t * 0.7) * 1.5), k < 0.3 || Math.sin(t * 0.8) > 0.985);
  w.hot("turtle", x + 118, y - 24, 56, 40);
  if (k < 2)
    for (let i = 0; i < 10; i++)
      s.ell(x + 172 + hash(i, 1) * 10, y - 4 - k * 26 * hash(i, 2), 1 + hash(i, 3), 1 + hash(i, 3), teal[6]);
  const hx = x - 107, hy = y - 32 - I.QUAY; s.blit(I.harbour, hx, hy);
  // his flag, in his colours
  s.vl(hx + 14, hy + 20, 50, wood[4]);
  s.vl(hx + 15, hy + 20, 50, wood[1]);
  for (let i = 0; i < 22; i++) {
    const d = Math.round(Math.sin(t * 3.4 - i * 0.35) * (i / 9));
    s.vl(hx + 16 + i, hy + 21 + d, 13, tang[i % 9 < 2 ? 4 : 3]);
    if (i > 5 && i < 16) s.vl(hx + 16 + i, hy + 25 + d, 5, i === 9 || i === 12 ? ink[0] : white[3]);
  }
  // the customer's boat comes alongside
  const bx = boatX(w), by = WL + 12 - 78 + Math.round(Math.sin(t * 1.1 + 1) * 1.6);
  s.blit(I.boat, bx, by);
  s.blit(I.skipper[Math.floor(t * 2) & 1], bx + 74, by + 18);
  const fl = w.since("flag");
  for (let i = 0; i < 24; i++) {
    const d = Math.round(Math.sin(t * (fl < 2 ? 9 : 3.1) - i * 0.33 + 2) * (i / 8));
    for (let j = 0; j < 15; j++) {
      const p = Math.hypot(i - 11, j - 7), a = Math.atan2(j - 7, i - 11);
      s.put(bx + 65 - i, by + 3 + j + d, p < 2 ? lamp[2] : p < 5.4 && Math.cos(a * 5) > -0.25 ? white[3] : i % 11 < 2 ? teal[4] : teal[3]);
    }
  }
  w.hot("flag", bx + 40, by, 28, 22);
  // the plank goes down, and copies of each message cross it both ways
  const down = smooth(span(w.p, w.at.harbour - 0.02, w.at.harbour + 0.18)); if (down > 0) {
    const px = bx + 92,
      py = by + 42,
      ex = hx + 6,
      ey = hy + I.QUAY,
      a0 = -1.35,
      a1 = Math.atan2(ey - py, ex - px),
      a = lerp(a0, a1, down),
      l = Math.hypot(ex - px, ey - py);
    const qx = px + Math.cos(a) * l, qy = py + Math.sin(a) * l;
    s.line(px, py + 2, qx, qy + 2, wood[1], 2);
    s.line(px, py, qx, qy, wood[5], 2);
    if (down > 0.98)
      for (let i = 0; i < 4; i++) {
        const u = (t * 0.3 + i / 4) % 1,
          d = i & 1,
          q = d ? 1 - u : u,
          far = lerp(px - 20, ex + 34, q),
          yy = far < px ? py : far > ex ? ey : lerp(py, ey, (far - px) / (ex - px));
        if (i < 2)
          s.blit(S.bottleSide, far - 6, yy - 6 - Math.abs(Math.sin(u * 18)) * 2);
        else s.blit(letter, far - 4, yy - 7 - Math.abs(Math.sin(u * 18)) * 2);
      }
  }
}
export function harbourGlow(w: World) {
  const { L, v } = w;
  if (!v.moon || !w.sees(L.sail - 100, 560, WL - 130, 200)) return;
  const s = w.main(), x = L.sail + (L.wide ? 278 : 172) - 107, y = WL - 96;
  for (const [dx, dy, r] of [[43, 50, 34], [69, 44, 34], [99, 54, 34], [166, 6, 58]]) s.light(x + dx, y + dy, r, 0.9);
  s.light(boatX(w) + 36, WL - 36, 32, 0.7);
}

// ---- the flight between them ----
/** The plane under his feet, and the dotted line that every paper plane leaves behind. */
export function flight(w: World, past: (s: number) => { x: number; y: number; mode: string }) {
  const { at, p, t, crab: c } = w;
  if (p < at.fly || p > at.island) return;
  const s = w.main(), open = smooth(span(p, at.fly, at.fly + 0.14)) * (1 - smooth(span(p, at.island - 0.12, at.island - 0.01)));
  if (open < 0.05) return;
  const a = past(p - 0.02), b = past(p + 0.02), pitch = clamp(((a.y - b.y) / Math.max(2, Math.abs(b.x - a.x))) * 12, -14, 14);
  for (let i = 2; i < 34; i++) {
    const q = past(p - i * 0.022);
    if (q.mode === "fly") s.rect(q.x - 58, q.y + 2, 2, 2, i < 16 ? white[3] : star[1]);
  }
  glider(s, Math.round(c.x) + 4, Math.round(c.y) + 1, open, pitch, t);
}

// ---- his island ----
export function island(w: World) {
  const { L, v, t } = w, G = L.GI, x0 = L.isle - 110, x1 = L.pier + 26;
  if (!w.sees(x0 - 40, L.end + v.W + 200 - x0, G - 230, 420)) return;
  const s = w.main(),
    b = L.b,
    wd = L.wide,
    p = w.p,
    on = (id: string, d = 0.1) => smooth(span(p, (w.at[id] ?? 0) - d - 0.2, (w.at[id] ?? 0) + 0.1));
  const kf = wd ? ["steps", "steps", "steps"] : ["step1", "step2", "step3"],
    a1 = wd ? smooth(span(p, w.at.steps - 0.45, w.at.steps - 0.1)) : on(kf[0]),
    a2 = wd ? smooth(span(p, w.at.steps - 0.1, w.at.steps + 0.25)) : on(kf[1]),
    a3 = wd ? smooth(span(p, w.at.steps + 0.3, w.at.steps + 0.55)) : on(kf[2]),
    live = a3 > 0.95;
  // land
  const len = x1 - x0; s.blit(w.keep("island", () => make(len, 210, (c) => {
    const top = perCol((x) => {
      const l = smooth(x / 90), r = smooth((len - x) / 60);
      return 4 + (1 - Math.min(l, r)) * 46 + noise(x / 26, 3) * 2;
    }),
      deep = perCol((x) => 40 + Math.sin(clamp(x / len) * Math.PI) ** 0.5 * 150 + noise(x / 18, 5) * 14);
    rock(c, 0, 0, len, 210, (x, y) => Math.min(y - top(x) - 8, deep(x) - y), { cell: 18, seed: 41, depth: 60 });
    for (let x = 0; x < len; x++) {
      const h = top(x), d = 17 + noise(x / 15, 6) * 12;
      for (let y = Math.floor(h); y < h + d; y++) {
        const u = (y - h) / d;
        if (u > 0.75 && hash(x, y) > 0.5) continue;
        c.put(x, y, sand[clamp(Math.floor(5.7 - u * 3.6 + Math.sin(x * 0.12 + y * 0.8 + noise(x / 18, y / 6) * 8) * 0.5 + (bay(x, y) - 0.5) * 0.8), 0, 6)]);
      }
    }
  })), x0, G - 5);
  for (let i = 0; i < 12; i++) {
    const x = L.isle - 20 + i * 47 + hash(i, 2, 9) * 24;
    if (x > L.pier - 10) break;
    if (w.sees(x, 30)) s.blit(w.keep("tuft" + (i % 4), () => S.tuft(i % 4)), x, G - 11 + (i % 3) * 3);
  }
  for (const x of [L.isle - 26, L.home + (wd ? 142 : 124)])
    if (w.sees(x - 80, 160)) S.palm(s, x, G + 3, wd ? 132 : 92, x < L.home ? -26 : 22, t, 0, 11, wd ? 52 : 38);
  // the line that joins the three
  const X = [b.step1, b.step2, b.step3].map((q) => q.x + q.w / 2), hx = L.home, run = (q: boolean) => q;
  D.cable(s, D.hang(X[0], G - 1, X[1] - 20, G - 1, 5, 8), run(a2 > 0.6));
  D.cable(s, D.hang(X[1] + 20, G - 1, X[2] - 14, G - 6, 5, 8), run(a3 > 0.8));
  D.cable(s, D.hang(X[2] + 20, G - 6, hx + 14, G - 4, 4, 8), run(live));
  // 1: a cutting of the coral, and it forks
  const cut = w.keep("cut", () => { const t0 = D.forkTree(16, 60, 74); return t0.limbs; });
  if (w.sees(X[0] - 40, 80)) {
    s.rect(X[0] - 11, G - 13, 22, 14, wood[2]);
    s.hl(X[0] - 12, G - 14, 24, wood[5]);
    s.vl(X[0] - 11, G - 13, 13, wood[4]);
    for (let y = 0; y < 14 + a1 * 24; y++)
      s.rect(X[0] - 2 + Math.round(Math.sin(y / 9) * 1.4), G - 14 - y, 4 - (y > 24 ? 1 : 0), 1, coral[y % 5 ? 3 : 4]);
    cut.forEach((l, i) => {
      const g = clamp(a1 * 1.7 - i * 0.08), q = D.limbAt({ ...l, cache: l.cache }, g);
      if (q) s.blit(q.b, X[0] + q.dx + Math.sin(l.y), G - 14 + q.dy - 12 - (i % 4) * 7);
    });
  }
  // 2: a cistern that fills
  if (w.sees(X[1] - 40, 80)) {
    const q = Math.round(a2 * 12) / 12;
    s.blit(w.keep("tank" + q, () => I.tank(q)), X[1] - 27, G - 61);
    w.hot("tank", X[1] - 27, G - 61, 54, 62);
    if (w.since("tank") < 2)
      for (let i = 0; i < 16; i++) {
        const q2 = w.since("tank"), a = -1.57 + (hash(i, 1) - 0.5) * 1.6;
        s.put(X[1] + Math.cos(a) * q2 * 40, G - 58 + Math.sin(a) * q2 * 50 + q2 * q2 * 50, i & 1 ? teal[5] : led[1]);
      }
  }
  // 3: the plug
  if (w.sees(X[2] - 40, 80)) {
    s.rect(X[2] - 14, G - 6, 34, 7, wood[2]);
    s.hl(X[2] - 14, G - 7, 34, wood[5]);
    s.blit(w.keep("plug" + live, () => I.plug(live)), X[2] - 16, G - 22);
    if (live)
      for (let i = 0; i < 8; i++) {
        const q = (t * 1.3 + i / 8) % 1, a = i * 0.785;
        s.put(X[2] + Math.cos(a) * (8 + q * 14), G - 14 + Math.sin(a) * (6 + q * 10), PUL + (i & 7));
      }
  }
  // home
  if (w.sees(hx - 10, 130)) {
    s.blit(I.house, hx, G - 119);
    for (let r = 0; r < 3; r++)
      for (let j = 0; j < 3; j++)
        s.rect(hx + 88 + j * 0, G - 119 + 43 + r * 13, 3, 3, live ? (Math.sin(t * (4 + r) + r) > -0.3 ? led[1] : led[0]) : steel[1]);
    const kn = w.since("door");
    w.hot("door", hx + 38, G - 45, 22, 44);
    if (kn < 2.2) { s.rect(hx + 41, G - 35, 16, 32, lamp[2]); s.blit(C.tenant(1), hx + 40, G - 14); }
    // on the roof: the hornero sings once the project is live, and the butterflies come
    const c = t % 6, song = live && c > 1.2 && c < 3.9;
    s.blit(I.hornero[song ? 2 + (Math.floor(t * 9) & 1) : Math.sin(t * 1.7) > 0.3 ? 1 : 0], hx + 28, G - 115);
    if (live) {
      for (let i = 0; i < 3; i++) {
        const q = (c - 1.4 - i * 0.7) / 1.9;
        if (q > 0 && q < 1) s.blit(I.note, hx + 21 - q * 15 + Math.sin(q * 7 + i) * 3, G - 119 - q * 26);
      }
      for (let i = 0; i < 2; i++) {
        const a = t * (0.7 + i * 0.25) + i * 2.4, wings = w.keep("butterfly" + i, () => I.butterfly(i ? white[3] : lamp[2]));
        s.blit(wings[Math.sin(t * 15 + i) > 0 ? 0 : 1], hx + 82 + Math.sin(a) * 20, G - 113 + Math.sin(a * 2.3 + i) * 6);
      }
    }
    s.vl(hx + 112, G - 100, 100, wood[4]);
    s.vl(hx + 113, G - 100, 100, wood[1]);
    if (live)
      for (let i = 0; i < 26; i++) {
        const d = Math.round(Math.sin(t * 3.4 - i * 0.33) * (i / 9));
        s.vl(hx + 114 + i, G - 99 + d, 15, tang[i % 9 < 2 ? 4 : 3]);
        if (i > 7 && i < 19) s.vl(hx + 114 + i, G - 94 + d, 6, i === 11 || i === 15 ? ink[0] : white[3]);
      }
  }
  // the pier: a bucket and a barrel
  const pl = L.end + (wd ? 250 : 96) - L.pier; s.blit(w.keep("pier", () => I.pierDeck(pl)), L.pier, G);
  const bx = b.free.x - (wd ? 46 : 0) + (wd ? 0 : b.free.w - 30),
    rx = b.pro.x - (wd ? 86 : 0) + (wd ? 0 : b.pro.w - 66),
    kb = w.since("bucket"),
    kr = w.since("barrel");
  if (w.sees(bx - 20, 80)) {
    const q = kb < 0.8 ? Math.round(Math.sin(kb * 20) * 2 * (1 - kb)) : 0;
    s.blit(S.bottleUp, bx + 9 + q, G - 38 + Math.round(Math.sin(t * 1.6)));
    s.blit(I.bucket, bx + q, G - 33);
    w.hot("bucket", bx, G - 40, 34, 42);
    if (kb < 1.6)
      for (let i = 0; i < 18; i++) {
        const vx = (hash(i, 1) - 0.5) * 60, vy = -46 - hash(i, 2) * 30;
        const yy = G - 26 + vy * kb + 90 * kb * kb;
        if (yy < G + 26) s.rect(bx + 16 + vx * kb, yy, 1 + (i & 1), 2, teal[5]);
      }
  }
  if (w.sees(rx - 20, 110)) {
    for (let i = 0; i < 5; i++)
      s.blit(i & 1 ? letter : S.bottleUp, rx + 14 + i * 9, G - 88 + Math.round(Math.sin(t * 1.3 + i * 1.4) * 1.6) + (i & 1 ? 5 : 0));
    s.blit(I.barrel, rx, G - 82);
    w.hot("barrel", rx, G - 84, 74, 86);
    const drip = kr < 3 ? 1 : (t * 0.6) % 1 < 0.5 ? 1 : 0;
    if (drip) for (let j = 0; j < (kr < 3 ? 16 : 1); j++) s.rect(rx + 36, G - 14 + ((t * 30 + j * 1) % 14), 1, 2, teal[5]);
  }
  if (w.sees(L.pier + 10, 20)) hourglass(w, L.pier + 3, G);
  // where the pier ends
  const hm = L.end + (wd ? 150 : 24); if (w.sees(hm - 10, 90)) { s.blit(I.hammock, hm, G - 34); }
  for (const id of ["step1", "step2", "step3"]) signboard(w, id, { posts: [0.12, 0.82], drop: 78 });
  signboard(w, "free", { posts: [0.12, 0.8], drop: 60 });
  signboard(w, "pro", { posts: [0.12, 0.8], drop: 60 });
  if (w.sees(b.foot.x - 10, b.foot.w + 20, b.foot.y - 40, b.foot.h + 60))
    signboard(w, "foot", { rope: b.foot.y - G - 8, plank: 16 });

}
function hourglass(w: World, x: number, y: number) {
  const s = w.s, k = w.since("hourglass"), q = k < 15 ? k / 15 : 1, sp = k < 0.4 ? Math.round(k * 8) & 1 : 0;
  s.rect(x, y - 26, 16, 3, wood[4]);
  s.rect(x, y - 3, 16, 3, wood[4]);
  s.hl(x, y - 1, 16, wood[1]);
  if (sp) { s.ell(x + 8, y - 13, 11, 5, teal[5]); return w.hot("hourglass", x, y - 28, 16, 28); }
  for (let j = 0; j < 20; j++) {
    const h = Math.max(1, Math.round(Math.abs(j - 9.5) * 0.62));
    s.rect(x + 8 - h - 1, y - 23 + j, h * 2 + 2, 1, teal[5]);
    const top = j < 10, full = top ? j > 1 + q * 8 : j > 19 - q * 8;
    s.rect(x + 8 - h, y - 23 + j, h * 2, 1, full ? sand[5] : teal[1]);
  }
  if (q < 1) s.vl(x + 8, y - 13, 9, sand[6]);
  w.hot("hourglass", x, y - 28, 16, 28);
}
export function islandGlow(w: World) {
  const { L } = w;
  if (!w.sees(L.home, 200, L.GI - 100, 100)) return;
  w.main();
  w.s.light(L.home + 82, L.GI - 24, 34, 0.5);

}
