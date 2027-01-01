// The coral city: the exchange where bottles become rows, the agent, the scheduler, and a street of shells to let.
import { Bmp, bay, clamp, hash, lerp, make, noise, smooth } from "../px/bmp.ts";
import { R, WAT } from "../px/palette.ts";
import { FAR, FRONT, MID } from "../px/screen.ts";
import * as A from "../art/reef.ts";
import * as C from "../art/creatures.ts";
import { perCol, perRow, rock } from "../art/rock.ts";
import { bottleUp } from "../art/shore.ts";
import { signboard, cargo } from "./beach.ts";
import { AB, FL, WL } from "./layout.ts";
import type { World } from "./world.ts";
const { ink, sand, lamp, wood, coral, tang, violet, teal, blue, white, leaf, steel, led } = R;

/** Rows of the `messages` table: first row and pitch, shared with the stylesheet. */
export const ROW0 = 31, ROWH = 15, ROWS = 5;

/** City skylines behind the reef and rock spires in the deep. */
export function depths(w: World) {
  const { s, v, L } = w;
  if (v.cy + v.H < WL + 40 || v.cx > L.sail - v.W * 0.55) return;
  const RF = FL - Math.round(v.H * 0.84), deep = v.cy > FL - v.H * 0.4;
  const set = (f: number, fy: number, at: number, hy: number) => s.plane(v, f, at, L.edge, hy).oy = -Math.round(hy + (v.cy - hy) * fy);
  const kinds = [R.coral, R.violet, R.tang, R.teal, R.blue];
  if (!deep) {
    set(0.26, 0.42, FAR, RF);
    for (let i = 0; i < 30; i++) {
      const b = w.keep("ft" + (i % 9), () => A.tower(24 + (i * 7) % 22, 56 + (i * 31) % 84, i + 3, kinds[i % 5])),
        x = L.edge - 30 + i * 34 + hash(i, 5) * 14;
      if (x + s.ox > v.W || x + s.ox < -50) continue;
      s.blit(b, x, FL - 26 - b.h + hash(i, 6) * 12);
    }
    ledge(w, -22, violet[2], violet[2], 5);
    set(0.5, 0.66, MID, RF);
    for (let i = 0; i < 22; i++) {
      const x = L.edge + 20 + i * 66 + hash(i, 7) * 34;
      if (x + s.ox > v.W + 10 || x + s.ox < -90) continue;
      const k = i % 6,
        b = w.keep("mt" + (i % 11), () => (k === 0 || k === 3 ? A.tower(38 + (i * 5) % 16, 96 + (i * 23) % 70, i + 20, kinds[(i + 1) % 5]) : k === 1 ? A.branch(80, 74, i, kinds[i % 3], 5, 4) : k === 2 ? A.fan(64, 58, i, violet) : k === 4 ? A.shelfCoral(56, 52, i, kinds[(i + 2) % 5]) : A.tubeCoral(46, 60, i, kinds[i % 5])));
      s.blit(b, x, FL - 6 - b.h);
    }
    ledge(w, -8, sand[4], sand[2], 6);
  } else {
    const DP = AB - Math.round(v.H * 0.84);
    set(0.3, 0.4, FAR, DP);
    for (let i = 0; i < 16; i++) {
      const b = w.keep("fs" + (i % 5), () => make(90, 170, (c) => rock(c, 0, 0, 90, 170, (x, y) => (y + 8) * 0.24 * (0.8 + noise(y / 12, i) * 0.5) - Math.abs(x - 45 - noise(y / 20, i, 3) * 14 + 7), {
        ramp: blue,
        cell: 15,
        seed: i + 5,
        depth: 90
      }))),
        x = L.shelf * 0.72 + 120 + i * 74;
      if (x + s.ox > v.W || x + s.ox < -100) continue;
      s.blit(b, x, AB - 30 - b.h + (i * 37) % 40);
    }
    set(0.55, 0.66, MID, DP);
    for (let i = 0; i < 16; i++) {
      const b = w.keep("ms" + (i % 4), () => make(120, 120, (c) => rock(c, 0, 0, 120, 120, (x, y) => (y + 4) * 0.42 * (0.8 + noise(y / 10, i, 2) * 0.5) - Math.abs(x - 60 + noise(y / 16, i, 4) * 16 - 8), {
        ramp: violet,
        cell: 14,
        seed: i + 15,
        depth: 70
      }))),
        x = L.shelf * 0.8 + 200 + i * 118;
      if (x + s.ox > v.W || x + s.ox < -130) continue;
      s.blit(b, x, AB - 4 - b.h + (i * 29) % 34);
    }
  }
}

/** The city's own ground; past the drop-off it breaks away in teeth. */
function ledge(w: World, dy: number, top: number, fill: number, seed: number) {
  const s = w.s, edge = clamp(w.L.shelf - w.v.cx, 0, w.v.W), y = FL + dy, bottom = Math.max(0, w.v.H - s.oy - y);
  if (y + s.oy > w.v.H) return;
  s.rect(-s.ox, y, edge, 2, top); s.rect(-s.ox, y + 2, edge, bottom, fill); if (edge === w.v.W) return;
  for (let x = edge; x < w.v.W; x++) {
    const X = x - s.ox;
    s.rect(X, y, 1, 2, top);
    s.rect(X, y + 2, 1, 8 + noise(X / 9, seed) * 26 + noise(X / 3, seed) * 5, fill);
  }
}

/** Fish swim round the text that hangs in the water, over it or under it. */
function round(w: World, x: number, y: number) {
  const { v } = w;
  for (const id of ["exchange", "harbour", "forks"]) {
    const q = w.box(id), X = q.x - v.cx, top = q.y - v.cy - 16, low = q.y - v.cy + q.h + 10;
    if (y < top || y > low) continue;
    const gap = Math.max(0, X - 14 - x, x - X - q.w - 4), turn = smooth(1 - gap / 44);
    y = lerp(y, y < (top + low) / 2 ? top : low, turn);
  }
  return y;
}
/** Schools of fish and drifting specks; every fish keeps its own lane. */
export function life(w: World) {
  const { s, v, t, L } = w;
  if (v.cy + v.H < WL + 20 || (v.cx > L.sail - v.W * 0.5 && v.moon)) return;
  const deep = clamp((v.cy - 700) / 250);
  s.plane(v, 0.8, MID, 0, 0);
  if (deep < 0.6)
    for (let i = 0; i < 26; i++) {
      const g = i % 4,
        dir = g & 1 ? -1 : 1,
        sp = 12 + g * 5,
        wrap = v.W + 160,
        x = ((((hash(g, 1) * 400 + (i >> 2) * 13 + hash(i, 2) * 10 + dir * t * sp - s.ox * -0 - v.cx * 0.8) % wrap) + wrap) % wrap) - 80,
        y = WL * 0.8 + 90 + g * 74 + hash(i, 3) * 22 + Math.sin(t * 1.4 + i) * 3;
      s.blit(C.fish[g][Math.floor(t * 6 + i) & 1], x - s.ox, round(w, x, y + s.oy) - s.oy, dir < 0);
    }
  s.glass(MID);
  for (let i = 0; i < 46; i++) {
    const x = ((hash(i, 1, 6) * 900 - v.cx * (0.5 + (i % 3) * 0.2) + Math.sin(t * 0.4 + i) * 8) % (v.W + 20) + v.W + 20) % (v.W + 20) - 10,
      y = ((hash(i, 2, 6) * 900 - v.cy * (0.5 + (i % 3) * 0.2) + t * (3 + (i % 4))) % (v.H + 20) + v.H + 20) % (v.H + 20) - 10;
    if (y < v.wl + 8) continue;
    s.put(x, y, i % 5 ? WAT + clamp(Math.floor(((y - v.wl) / 620) * 15) - 2, 0, 15) : deep > 0.5 ? R.glow[2] : teal[6]);
  }
}

/** The sea floor. Its right end is ragged, so that the stones of the drop-off behind it carry on from its own. */
const floor = (wd: number, drop: number) => make(wd, 76, (b) => {
  const top = perCol((x) => 2 + Math.round(noise(x / 22, 1, 3) * 3)),
    dirt = perCol((x) => top(x) + 6 + noise(x / 13, 2, 3) * 9),
    deep = perCol((x) => (x < wd - drop ? 76 : 58 + noise(x / 9, 4, 3) * 18)),
    end = perRow((y) => wd - 46 + noise(y / 11, 5, 3) * 34 + noise(y / 4, 6, 3) * 7);
  rock(b, 0, 8, wd, 68, (x, q) => (q > deep(x) || (q > 16 && x > end(q)) ? 0 : q - dirt(x)), {
    ramp: R.rock,
    cell: 16,
    seed: 3,
    depth: 30,
    tone: -0.4
  });
  for (let x = 0; x < wd; x++) {
    const h = top(x), d = 9 + noise(x / 17, 3, 3) * 12;
    for (let q = h; q < h + d; q++) {
      const u = (q - h) / d;
      if (u > 0.7 && hash(x, q, 3) > 0.6) continue;
      b.put(x, q, sand[clamp(Math.floor(4.6 - u * 3.4 + Math.sin(x * 0.18 + q * 0.9 + noise(x / 15, q / 6, 3) * 9) * 0.6 + (bay(x, q) - 0.5) * 0.7), 0, sand.length - 1)]);
    }
  }
});

export function reef(w: World) {
  const { L, v } = w; if (v.cy + v.H < FL - 260 || v.cy > AB - 60 || v.cx > L.shelf + 120) return; const s = w.main();
  // the drop-off, down to the abyss, and the floor of the city before it
  const cw = Math.ceil(v.W * 0.8), x0 = L.edge - 60,
    wall = w.keep("shelf", () => make(cw, AB - FL + 40, (b) => {
      const lip = perRow((y) => cw - 24 + noise(y / 30, 8) * 22 + noise(y / 8, 9) * 4 - y * 0.06);
      rock(b, 0, 0, cw, b.h, (x, y) => (y < 14 ? Math.min(lip(y) - x, y - 3) : lip(y) - x), { cell: 20, seed: 11, depth: 50 });
    }));
  s.blit(wall, L.shelf - cw + 14, FL + 2);
  s.blit(w.keep("floor", () => floor(Math.ceil(L.shelf - 6 - x0), cw - 30)), x0, FL - 4);
  props(w); hall(w); agent(w); scheduler(w); street(w);
}

function props(w: World) {
  const { L, t } = w,
    s = w.main(),
    put = (k: string, f: () => Bmp, x: number, dy = 2) => {
      if (!w.sees(x - 10, 120, FL - 200, 260)) return;
      const b = w.keep(k, f);
      s.blit(b, x, FL + dy - b.h);
    };
  const e = L.edge, wd = L.wide, tb = w.box("table");
  put("p1", () => A.branch(70, 76, 3), e - 6, 4);
  put("p2", () => A.brain(40, 24, 2), e + 30, 5);
  if (wd) put("p3", () => A.tubeCoral(40, 54, 6, violet), tb.x + tb.w + 14, 4);
  const ag = L.octo, pf = L.puff, st = L.street;
  put("p4", () => A.fan(56, 54, 4, coral), wd ? ag + 196 : ag + 104, 4);
  put("p5", () => A.brain(34, 22, 9, coral), wd ? ag + 238 : ag + 120, 5);
  put("p6", () => A.shelfCoral(48, 46, 6), wd ? pf + 176 : pf + 100, 4);
  put("p7", () => A.branch(60, 62, 12, R.tang, 4, 4), wd ? pf + 206 : pf + 118, 4);
  put("p8", () => A.tubeCoral(34, 40, 9, tang), L.shelf - 66, 5);
  put("p9", () => A.brain(44, 26, 12, violet), L.shelf - 120, 6);
  put("p10", () => A.fan(44, 42, 7), L.shelf - 40, 6);
  for (const [x, r, i] of [
    [e + 60, coral, 1],
    [ag - 26, leaf, 2],
    [pf - 10, coral, 3],
    [st - 20, R.lamp, 4],
    [L.shelf - 90, coral, 5]
  ] as const)
    if (w.sees(x - 20, 40)) {
      const k = w.since("anemone:" + i);
      A.anemone(s, x, FL + 1, k < 2 ? t * 5 : t, i, (r as number[]).length < 7 ? [
        ...r,
        white[3],
        white[3]
      ] : (r as number[]), 13, k < 1.4 ? 5 : 15);
      w.hot("anemone:" + i, x - 12, FL - 18, 24, 20);
    }
  for (const [x, h, i] of [
    [e + 14, 150, 1],
    [e + 22, 110, 2],
    [wd ? ag + 210 : ag + 112, 130, 3],
    [pf + (wd ? 220 : 128), 170, 4],
    [st + (wd ? 440 : 300), 140, 5],
    [st + (wd ? 452 : 308), 100, 6]
  ])
    if (w.sees(x - 20, 40)) A.kelp(s, x, FL + 2, h, t, i);
}

/** The exchange: a hull turned over for a roof, five shelves, one row each. */
function hall(w: World) {
  const { L, t } = w, b = w.box("table"); if (!w.sees(b.x - 60, b.w + 120)) return; const s = w.main();
  const frame = w.keep("hall", () => make(b.w + 60, b.h + 120, (c) => {
    const X = 30, Y = 48; // table's corner inside this sprite
    for (const x of [
      X - 12,
      X + b.w + 4
    ]) {
      c.col(x, Y - 6, 9, b.h + 78, wood.slice(0, 6), 0.3, 0.3);
      for (let y = Y + 10; y < Y + b.h + 70; y += 13) c.hl(x, y, 9, wood[0]);
    }
    c.rect(X - 4, Y - 5, b.w + 8, b.h + 10, ink[0]);
    for (let y = 0; y < b.h + 6; y++)
      for (let x = 0; x < b.w + 6; x++) if (hash(x, y, 3) > 0.985) c.put(X - 3 + x, Y - 3 + y, ink[1]);
    for (let i = 0; i <= ROWS; i++) {
      const y = Y + ROW0 + i * ROWH - 1;
      c.hl(X - 3, y, b.w + 6, wood[3]);
      c.hl(X - 3, y + 1, b.w + 6, wood[1]);
    }
    c.rect(X - 5, Y + b.h + 4, b.w + 10, 5, wood[3]);
    c.hl(X - 5, Y + b.h + 4, b.w + 10, wood[5]);
    c.hl(X - 5, Y + b.h + 8, b.w + 10, wood[0]);
    // the hull
    const cx = X + b.w / 2, half = b.w / 2 + 26;
    for (let y = 0; y < 44; y++) {
      const u = y / 43, hw = half * Math.pow(Math.sin(u * Math.PI * 0.5), 0.55);
      for (let x = -hw; x < hw; x++) {
        const pl = Math.floor(y / 8), k = y % 8, side = x / half;
        c.put(Math.round(cx + x), y + 1, wood[clamp(Math.floor(4.2 - side * 1.3 - u * 1.1 + (k === 0 ? 1.1 : k === 7 ? -2 : 0) - (noise(x / 13, y, pl) > 0.68 ? 0.9 : 0)), 0, 6)]);
      }
    }
    c.rect(cx - half + 3, 43, half * 2 - 6, 3, wood[4]);
    c.hl(cx - half + 3, 45, half * 2 - 6, wood[0]);
    c.rect(cx - half * 0.34, 0, half * 0.68, 2, wood[4]);
    c.rect(cx - half * 0.36, 2, half * 0.72, 2, wood[1]);
    for (let i = 0; i < 26; i++)
      c.ball(cx - half * 0.8 + hash(i, 1) * half * 1.6, 9 + hash(i, 2) * 28, 2, 1.6, [teal, violet, R.white][i % 3].slice(0, 4));
    c.outline(true);
  })); s.blit(frame, b.x - 30, b.y - 48);
  // lamps under the eaves
  for (const x of [
    b.x - 18,
    b.x + b.w + 18
  ]) {
    s.vl(x, b.y - 4, 5, ink[0]);
    s.rect(x - 2, b.y + 1, 5, 6, lamp[2]);
    s.hl(x - 3, b.y, 7, ink[0]);
    s.rect(x - 1, b.y + 2, 2, 3, lamp[4]);
  }
  // chute from the hoist
  s.line(L.hoist - 12, b.y - 32, b.x - 6, b.y + 20, wood[2], 4); s.line(L.hoist - 12, b.y - 34, b.x - 6, b.y + 18, wood[5]);
  // what each row holds
  const kinds = [0, 1, 2, 0, 0], beat = 2.2, n = Math.floor(t / beat);
  for (let i = 0; i < ROWS; i++) {
    const y = b.y + ROW0 + i * ROWH + 13;
    if (kinds[i] === 0) s.blit(bottleUp, b.x + 2, y - 13); else cargo(s, kinds[i], b.x + 6, y - 2);
    if (n % ROWS === i && t % beat < 0.5)
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * 6.283, r = 6 + (t % beat) * 16;
        s.put(b.x + 5 + Math.cos(a) * r, y - 7 + Math.sin(a) * r * 0.7, lamp[3]);
      }
  }
  // shrimp porters: out with a parcel, home without
  for (let i = 0; i < 3; i++) {
    const cyc = beat * 3,
      u = ((t + i * beat) % cyc) / cyc,
      row = Math.floor((t + i * beat) / cyc) * 3 + i,
      r = ((row * 1) % ROWS + ROWS) % ROWS,
      go = u < 0.5,
      q = smooth(go ? u * 2 : 2 - u * 2),
      sx = b.x - 26,
      sy = b.y - 6,
      ex = b.x + 4,
      ey = b.y + ROW0 + r * ROWH + 6;
    const x = lerp(sx, ex, q) - Math.sin(q * 3.14) * 22, y = lerp(sy, ey, q);
    s.blit(C.shrimp[Math.floor(t * 9 + i) & 1], x - 10, y - 4, !go);
    if (go) cargo(s, kinds[r], x + 8, y - 2);
  }
  // limpet clerks, one a row, beside a lamp that says how far the message got
  for (let i = 0; i < ROWS; i++) {
    const on = (n + i * 2) % 4, x = b.x + b.w + 17, y = b.y + ROW0 + i * ROWH + 4, k = w.since("limpet:" + i);
    s.blit(C.limpet[(t + i * 0.37) % beat < 0.5 || k < 1 ? 1 : 0], x, y);
    w.hot("limpet:" + i, x - 2, y - 2, 16, 12);
    s.rect(x + 14, y + 2, 3, 3, k < 1 ? white[3] : [steel[2], lamp[1], led[1], R.glow[2]][on]);
  }
  // a stool for reading, and a few porters off duty
  const off = w.since("shrimp");
  for (let i = 0; i < 2; i++) {
    const x = b.x + b.w * (0.3 + i * 0.42) + Math.sin(t * 0.5 + i * 2) * 26,
      hop = off < 0.6 ? Math.sin((off / 0.6) * 3.14) * 12 : 0;
    s.blit(C.shrimp[Math.floor(t * 7 + i) & 1], x, FL - 9 - hop, Math.cos(t * 0.5 + i * 2) < 0);
    w.hot("shrimp", x, FL - 12, 20, 12);
  }

}

function agent(w: World) {
  const { L, t } = w, x = L.octo + (L.wide ? 58 : 56), y = FL - (L.wide ? 62 : 62);
  if (!w.sees(x - 90, 190)) return;
  const s = w.main(), k = w.since("octopus");
  s.blit(w.keep("stool", () => A.brain(52, 30, 21, teal)), x - 26, FL - 26);
  const at = [[-50, -34], [-60, -2], [-48, 26], [-24, 40], [50, -36], [60, -4], [47, 26], [25, 41]],
    arms = at.map(([dx, dy], i) => {
      const typing = (Math.floor(t * 0.7 + i * 0.6) % 3) > 0;
      return {
        x: Math.round(x + dx * (L.wide ? 1 : 0.9)),
        y: Math.round(y + dy + (typing && Math.floor(t * 9 + i) % 2 ? 1 : 0))
      };
    });
  C.octopus(s, x, y, t, arms, [clamp((w.crab.x - x) / 60, -1, 1), clamp((w.crab.y - 30 - y) / 40, -1, 1)], k < 0.5 ? 1 : 0);
  w.hot("octopus", x - 25, y - 40, 50, 54);
  arms.forEach((a, i) => {
    const q = (t * 0.45 + i * 0.41) % 1.6;
    s.blit(w.keep("ph" + (q < 1 ? 1 : 0), () => C.phone(q < 1 ? 1 : 0)), a.x - 4, a.y - 11);
    if (q < 1) {
      const by = a.y - 18 - q * 9, wd = 12, sd = i < 4 ? -3 : -8;
      s.rect(a.x + sd, by - 1, wd, 9, ink[0]);
      s.rect(a.x + sd - 1, by, wd + 2, 7, ink[0]);
      s.rect(a.x + sd, by, wd, 7, i % 3 ? white[3] : led[2]);
      s.put(a.x + 1, by + 8, ink[0]);
      const dots = Math.floor(t * 5 + i) % 4;
      if (q < 0.5)
        for (let d = 0; d < Math.min(3, dots); d++) s.rect(a.x + sd + 2 + d * 3, by + 3, 2, 2, violet[2]);
      else { s.hl(a.x + sd + 2, by + 2, 8, violet[2]); s.hl(a.x + sd + 2, by + 4, 5, violet[2]); }
    }
  });
  if (k < 3)
    for (let i = 0; i < 120; i++) {
      const a = hash(i, 1) * 6.283, r = (12 + hash(i, 2) * 44) * Math.min(1, k * 1.6), z = 1 + hash(i, 3) * 3 * (1 - k / 3);
      s.ell(x + Math.cos(a) * r, y + 18 - k * 10 + Math.sin(a) * r * 0.6, z, z, ink[i & 1]);
    }
  signboard(w, "agents", { posts: L.wide ? [0.2, 0.75] : [], drop: L.wide ? 60 : 0, rope: L.wide ? 0 : 70 });
}

function scheduler(w: World) {
  const { L, t } = w, x = L.puff + (L.wide ? 30 : 30);
  if (!w.sees(x - 60, 220)) return;
  const s = w.main(),
    k = w.since("puffer"),
    cyc = (t % 7) / 7,
    base = cyc < 0.82 ? Math.pow(cyc / 0.82, 2) : Math.max(0, 1 - (cyc - 0.82) * 9),
    size = k < 2.5 ? Math.max(base, 1 - smooth(Math.max(0, k - 1.2) / 1.3)) : base;
  // a clock on a coral post; when the hand comes round he lets the message go
  const cx = x + 4, cy = FL - 44;
  s.blit(w.keep("post", () => A.tubeCoral(24, 34, 31, violet)), cx - 12, FL + 3 - 34);
  s.ell(cx, cy, 17, 17, ink[0]);
  s.ell(cx, cy, 16, 16, tang[3]);
  s.ell(cx, cy, 13, 13, white[3]);
  s.ell(cx + 1, cy + 1, 12, 12, white[2]);
  s.ell(cx, cy, 11, 11, white[3]);
  for (let i = 0; i < 12; i++)
    s.rect(cx + Math.round(Math.cos((i / 12) * 6.283) * 10), cy + Math.round(Math.sin((i / 12) * 6.283) * 10), 1, 1, i % 3 ? violet[3] : ink[0]);
  const a = (cyc / 0.82) * 6.283 - 1.571;
  s.line(cx, cy, cx + Math.cos(a) * 9, cy + Math.sin(a) * 9, coral[3], 1);
  s.line(cx, cy, cx + Math.cos(a / 12 - 1.4) * 5, cy + Math.sin(a / 12 - 1.4) * 5, ink[0], 2);
  s.rect(cx - 1, cy - 1, 2, 2, ink[0]);
  const y = FL - 98 - size * 8 + Math.sin(t * 1.5) * 2;
  C.puffer(s, x + 6, y, size, t, k < 2.4);
  w.hot("puffer", x - 18, y - 20, 48, 40);
  if (cyc > 0.82) {
    const q = (cyc - 0.82) / 0.18;
    s.blit(bottleUp, x + 32 + q * 26, y - 6 - q * q * 150);
    for (let i = 0; i < 9; i++) s.put(x + 30 + hash(i, 1) * 12 + q * 14, y - q * 60 * hash(i, 2) + 4, teal[6]);
  } else s.blit(bottleUp, x + 32, y - 6);
  if (k < 2.4)
    for (let i = 0; i < 12; i++) {
      const r = 24 + k * 30 + hash(i, 4) * 10;
      s.ell(x + 6 + Math.cos(i * 0.52) * r, y + Math.sin(i * 0.52) * r - k * 14, 1.6, 1.6, teal[6]);
    }
  signboard(w, "scheduler", { posts: L.wide ? [0.2, 0.75] : [], drop: L.wide ? 88 : 0, rope: L.wide ? 0 : 70 });
}

/** Every shell on the street is to let, except one that is walking past. */
function street(w: World) {
  const { L, t } = w,
    s = w.main(),
    wd = L.wide,
    X = L.street,
    list: [Bmp, number, string][] = wd ? [
      [C.shells[0], 10, "For rent"],
      [C.can, 92, "To let"],
      [C.shells[1], 300, "For rent"],
      [C.pot, 368, "1 room"],
      [C.shells[2], 100000, ""]
    ] : [[C.shells[0], 6, "For rent"], [C.can, 76, "To let"], [C.shells[1], 138, "For rent"], [C.pot, 214, "1 room"]];
  signboard(w, "rent", { posts: [0.15, 0.8], drop: 80 });
  list.forEach(([b, dx, text], i) => {
    const x = X + dx, y = FL + 4 - b.h;
    if (!w.sees(x - 10, b.w + 40)) return;
    s.blit(b, x, y);
    const k = w.since("tenant:" + i), peek = Math.sin(t * 1.1 + i * 1.7) > 0.1 || k < 2 ? 1 : 0;
    s.blit(C.tenant(peek), x + b.w * 0.5 - (i === 1 ? 9 : 4), FL - 8);
    w.hot("tenant:" + i, x, y, b.w, b.h);
    if (text) {
      const px = x + b.w * 0.5 + (i & 1 ? (wd ? 4 : -14) : -30), py = y - (i & 1 ? 20 : 27), no = k < 3;
      s.vl(px + 3, py, 32, wood[3]);
      s.vl(px + 4, py, 32, wood[1]);
      s.rect(px - 6, py - 2, 46, 15, wood[0]);
      s.rect(px - 5, py - 1, 44, 13, no ? R.led[0] : lamp[2]);
      s.hl(px - 5, py - 1, 44, no ? led[1] : lamp[3]);
      w.say.push({ x: px + 17, y: py + 6, text: no ? "Taken" : text, kind: no ? "no" : "" });
    }
  });
  const q = w.since("clam"), cx = X + (wd ? 176 : 120), op = q < 3 ? 1 : Math.max(0, Math.sin(t * 0.8) * 2 - 1.2);
  s.blit(w.keep("clam" + Math.round(op * 3), () => A.clam(Math.round(op * 3) / 3)), cx, FL - 19);
  w.hot("clam", cx, FL - 22, 26, 24);
  if (q < 3) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.283 + t, r = 9 + Math.sin(t * 6 + i) * 2;
      s.put(cx + 13 + Math.cos(a) * r, FL - 9 + Math.sin(a) * r * 0.8, lamp[3]);
    }
  }
  if (w.sees(X + 200, 60)) {
    const y = FL - 60 + Math.sin(t) * 5, x = X + (wd ? 226 : 190);
    s.blit(C.seahorse, x, y);
    s.vl(x + 10, y + 7, 9, ink[0]);
    s.rect(x + 9, y + 15, 4, 5, lamp[2]);
  }
}
export function reefFront(w: World) {
  const { L, v } = w;
  if (v.cy + v.H < FL - 60 || v.cy > FL + 60) return;
  const s = w.s;
  s.plane(v, 1.3, FRONT, L.edge, FL - Math.round(v.H * 0.84));
  s.oy = -v.cy;
  for (let i = 0; i < 9; i++) {
    const x = L.edge + 330 + i * (L.wide ? 330 : 260) + hash(i, 3) * 80;
    if (x > L.edge + (L.shelf - L.edge) * 1.12) break;
    if (x + s.ox < -30 || x + s.ox > v.W + 30) continue;
    const b = w.keep("rf" + (i % 3), () => (i % 3 === 1 ? A.fan(90, 62, i + 40) : A.branch(100, 66, i + 50, coral, 5, 4)));
    s.blit(b, x, FL + Math.round(v.H * 0.16) + 14 - b.h);
  }

}
export function reefGlow(w: World) {
  const { L, v, t } = w;
  if (v.cy + v.H < FL - 260 || v.cy > AB) return;
  const s = w.main(), b = w.box("table"), f = Math.sin(t * 7);
  for (const x of [b.x - 18, b.x + b.w + 18]) s.light(x, b.y + 4, 46 + f, 1);
  s.light(L.octo + 58, FL - 60, 62, 0.45);
  s.light(L.puff + 36, FL - 90, 48, 0.4);
  for (let i = 0; i < 4; i++) s.light(L.street + (L.wide ? [50, 116, 350, 420] : [36, 92, 166, 240])[i], FL - 50, 40, 0.5);
}
