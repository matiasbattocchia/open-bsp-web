// The path. Vertical scroll is time in this film; these are its keyframes.
import { clamp } from "../px/bmp.ts";
import { WL, FL, AB, type Layout } from "./layout.ts";

export type Key = {
  s: number; name?: string; cx: number; cy: number; x: number; y: number;
  /** horizon as a screen row; sun above (-) or below (+) it; sun across the screen, 0..1 */
  hz: number; sun: number; sx: number; atmo: string; mode: string;
};
const CH = ["cx", "cy", "x", "y", "hz", "sun", "sx"] as const;
export type Now = Record<(typeof CH)[number], number> & { a: string; b: string; k: number; mode: string; vx: number; vy: number };

const POSTS = ["wa", "ig", "tt"];

export function journey(L: Layout) {
  const { W, H, G, G0, wide, b, more, short } = L, K: Key[] = [];
  let last: Key = {
    s: 0,
    name: "hero",
    cx: 0,
    cy: -G0,
    x: wide ? W * 0.69 : W * 0.6,
    y: 0,
    hz: Math.round(H * (wide ? 0.58 : 0.555)),
    sun: wide ? -13 : short ? 3 : -9,
    sx: wide ? 0.77 : 0.72,
    atmo: "sunset",
    mode: "walk"
  };
  K.push(last);
  const go = (d: number, k: Partial<Key>) => { last = { ...last, name: undefined, ...k, s: last.s + d }; K.push(last); };
  const mid = (x: number, w: number) => Math.round(x + w / 2 - W / 2);
  const HZ = Math.round(H * 0.58);
  // the beach
  go(0.3, { cx: W * 0.02, x: last.x + W * 0.06 });
  if (wide) {
    POSTS.forEach((id, i) => {
      const x = L.hut[i],
        w = b[id].x + b[id].w - x,
        c = i ? mid(x, w) : mid(b.channels.x, b[id].x + b[id].w - b.channels.x) + 6;
      go(i ? 0.72 : 1.05, {
        name: id,
        cx: c,
        cy: -G,
        x: b[id].x + 34,
        hz: HZ,
        sun: -8 + i * 7,
        sx: 0.74 - i * 0.05,
        atmo: i ? "dusk" : "sunset"
      });
      go(0.42, { cx: c + 22, x: b[id].x + 74 });
    });
    go(0.55, { name: "more", cx: mid(b.more.x - 20, b.more.w + 60), x: b.more.x + 90, sun: 12 });
    go(0.3, { cx: mid(b.more.x - 20, b.more.w + 60) + 12, x: b.more.x + 116 });
  } else {
    POSTS.forEach((id, i) => {
      go(i ? 0.5 : 0.75, {
        name: i ? undefined : "channels",
        cx: mid(L.hut[i], 120),
        cy: -G,
        x: L.hut[i] + 66,
        hz: Math.round(H * 0.58),
        sun: -8 + i * 7,
        sx: 0.7,
        atmo: i ? "dusk" : "sunset"
      });
      go(0.25, { cx: mid(L.hut[i], 120) + 6, x: L.hut[i] + 84 });
      go(0.45, { name: id, cx: mid(b[id].x, b[id].w) - 1, x: b[id].x + 48 });
      go(0.4, { cx: mid(b[id].x, b[id].w) + 3, x: b[id].x + 66 });
    });
    go(0.5, { name: "more", cx: mid(b.more.x, b.more.w), x: b.more.x + 60, sun: 12 });
    go(0.3, { cx: mid(b.more.x, b.more.w) + 3, x: b.more.x + 76 });
  }
  // over the edge and down the rock
  const rockX = L.edge - (wide ? 34 : 14), cliffC = wide ? Math.min(L.edge - W * 0.66, b.numbers.x - 24) : L.edge - W + 8;
  go(0.45, { cx: cliffC - 6, x: rockX, atmo: "dusk", mode: "climb" });
  go(0.75, {
    name: "numbers",
    cx: cliffC,
    cy: b.numbers.y - (H - b.numbers.h) / 2,
    x: rockX,
    y: b.numbers.y + b.numbers.h * (wide ? 0.55 : 0.8),
    hz: H * 0.3,
    sun: 26
  });
  go(0.35, {
    cy: b.numbers.y - (H - b.numbers.h) / 2 + 24,
    y: b.numbers.y + b.numbers.h * (wide ? 0.55 : 0.8) + (wide ? 46 : 20)
  });
  go(0.4, { cx: cliffC + W * 0.12, cy: WL - H * 0.56, x: rockX + 8, y: WL - 16, hz: H * 0.16, sun: 60, mode: "dive" });
  go(0.5, {
    name: "exchange",
    cx: mid(b.exchange.x, b.exchange.w) - (wide ? 30 : 12),
    cy: b.exchange.y - H * (wide ? 0.3 : 0.2),
    x: L.hoist + (wide ? 3 : 4),
    y: b.exchange.y + (wide ? 74 : b.exchange.h + 44),
    hz: -20,
    sun: 80,
    atmo: "reef",
    mode: "swim"
  });
  go(0.3, { cy: b.exchange.y - H * (wide ? 0.3 : 0.2) + 10, y: b.exchange.y + (wide ? 112 : b.exchange.h + 74) });
  // the reef
  const RF = FL - Math.round(H * 0.84), tc = mid(b.table.x - 10, b.table.w + 20);
  go(0.4, { cx: (mid(b.exchange.x, b.exchange.w) + tc) / 2, cy: RF - H * 0.12, y: FL, mode: "walk" });
  const TF = Math.min(RF, b.table.y - 27);
  go(0.35, { name: "table", cx: tc, cy: wide ? RF : TF, x: b.table.x + (wide ? 40 : 30), y: FL, mode: "walk" });
  go(0.6, { cx: tc + (wide ? 22 : 4), x: b.table.x + b.table.w * 0.7 });
  const oc = wide ? mid(L.octo, b.agents.x + b.agents.w - L.octo) : L.octo - 10 - more;
  go(0.55, { name: "agents", cx: oc, cy: RF, x: L.octo + (wide ? 150 : 90) });
  go(0.35, { cx: oc + 10, x: L.octo + (wide ? 190 : 104) });
  const pc = wide ? mid(L.puff, b.scheduler.x + b.scheduler.w - L.puff) : L.puff - 6 - more;
  go(0.45, { name: "scheduler", cx: pc, x: L.puff + (wide ? 110 : 84) });
  go(0.3, { cx: pc + (wide ? 10 : 4), x: L.puff + (wide ? 150 : 96) });
  if (wide) {
    go(0.6, { name: "rent", cx: L.street - 20, x: L.street + 150 });
    go(0.7, { cx: L.street - 8, x: L.street + 300 });
  }
  else {
    go(0.5, { name: "rent", cx: L.street - more, x: L.street + 60 });
    go(0.4, { cx: L.street + 3 - more, x: L.street + 80 });
    go(0.5, { cx: L.street + 150, x: L.street + 220 });
  }
  // off the shelf into the dark
  go(0.45, { cx: L.shelf - W * 0.45, x: L.shelf + 26, y: FL + 6, mode: "sink" });
  const DP = AB - Math.round(H * 0.84),
    sc = wide ? mid(b.station.x, b.console.x + b.console.w - b.station.x) + 12 : mid(b.station.x, b.station.w);
  go(0.8, {
    name: "station",
    cx: sc - 10,
    cy: DP,
    x: wide ? b.station.x + 66 : b.station.x + 50,
    y: AB,
    atmo: "deep",
    mode: "walk"
  });
  if (wide) go(0.75, { cx: sc, x: b.station.x + 84 });
  else {
    go(0.2, { x: b.station.x + 62 });
    go(0.5, { name: "console", cx: mid(b.console.x, b.console.w), x: b.console.x + 60 });
    go(0.6, { cx: mid(b.console.x, b.console.w) + 2, x: b.console.x + 64 });
  }
  // over the gorge
  const gc = wide ? b.bridge.x - 36 : mid(b.bridge.x, b.bridge.w), [rimL, rimR] = L.gorge;
  go(0.7, { name: "bridge", cx: gc, x: rimL + (wide ? 34 : 24) });
  go(0.5, { cx: gc + (wide ? 10 : 3), x: rimR - (wide ? 50 : 30) });
  // up the coral
  const tcx = wide ? L.tree - W * 0.62 : L.tree - W * 0.5;
  go(0.6, { cx: tcx, x: L.tree - 26, y: AB, mode: "climb" });
  go(0.7, {
    name: "forks",
    cx: tcx + 6,
    cy: b.forks.y - (H - b.forks.h) / (wide ? 2 : 6),
    x: L.tree + (wide ? 4 : 10),
    y: b.forks.y + (wide ? 90 : b.forks.h + 77)
  });
  go(0.4, { cy: b.forks.y - (H - b.forks.h) / (wide ? 2 : 6) - 24, y: b.forks.y + (wide ? 40 : b.forks.h + 56) });
  go(0.6, {
    cy: L.crown - H * 0.3,
    x: L.tree + 30,
    y: L.crown + 30,
    atmo: "night",
    mode: "swim",
    hz: H * 0.3,
    sun: -64,
    sx: wide ? 0.78 : 0.7
  });
  // the harbour on the turtle
  const hy = WL - Math.round(H * (wide ? 0.485 : short ? 0.46 : 0.44));
  go(0.6, {
    name: "harbour",
    cx: L.sail - (wide ? 34 : more),
    cy: hy,
    x: L.sail + (wide ? 296 : 100),
    y: WL - 34,
    hz: Math.round(H * (wide ? 0.385 : short ? 0.36 : 0.35)),
    sun: -66,
    mode: "ride"
  });
  if (!wide) go(0.6, { cx: L.sail + 4 - more, x: L.sail + 108 });
  go(wide ? 0.6 : 0.5, { name: "fly", cx: L.sail + (wide ? -26 : 130), x: L.sail + (wide ? 306 : 204), mode: "fly" });
  // the sky
  go(0.85, {
    name: "stars",
    cx: L.sky,
    cy: L.top,
    x: L.sky + W * (wide ? 0.4 : 0.46),
    y: L.top + Math.round(H * (wide ? 0.8 : 0.76)),
    hz: H * 1.5,
    sun: -70,
    sx: wide ? 0.86 : 0.8
  });
  go(0.5, { cx: L.sky + 12, cy: L.top - 10, x: L.sky + W * (wide ? 0.4 : 0.46) + 22 });
  // his island
  const IC = L.GI - G, HI = Math.round(H * 0.6);
  go(0.9, {
    name: "island",
    cx: wide ? b.step1.x - 13 : b.island.x - 8 - more,
    cy: IC,
    x: b.step1.x + (wide ? 24 : 30),
    y: L.GI,
    hz: HI,
    sun: 46,
    sx: 0.8,
    atmo: "dawn",
    mode: "walk"
  });
  if (wide) {
    go(0.55, { name: "steps", cx: b.step1.x - 11, x: b.step2.x + 50, sun: 14 });
    go(0.55, { cx: b.step1.x - 9, x: b.step3.x + 50, sun: 6 });
    go(0.6, { name: "home", cx: L.home - W * 0.36, x: L.home - 24, sun: 3 });
    go(0.35, { cx: L.home - W * 0.36 + 16, x: L.home + 8 });
  }
  else {
    for (const id of ["step1", "step2", "step3"]) {
      go(id === "step1" ? 0.2 : 0.4, { name: id, cx: mid(b[id].x, b[id].w), x: b[id].x + 40, sun: 16 });
      go(0.25, { cx: mid(b[id].x, b[id].w) + 3, x: b[id].x + 58 });
    }
    go(0.5, { name: "home", cx: L.home - 6 - more, x: L.home + 26, sun: 8 });
    go(0.3, { cx: L.home - more, x: L.home + 40 });
  }
  if (wide) {
    const c = mid(b.free.x, b.pro.x + b.pro.w - b.free.x);
    go(0.75, { name: "plans", cx: c - 12, x: b.free.x + 132, sun: 0 });
    go(0.5, { cx: c + 14, x: b.pro.x - 20 });
  }
  else {
    go(0.7, { name: "plans", cx: mid(b.free.x, b.free.w), x: b.free.x + 74, sun: 4 });
    go(0.35, { cx: mid(b.free.x, b.free.w) + 3 });
    go(0.4, { name: "pro", cx: mid(b.pro.x, b.pro.w), x: b.pro.x + 74, sun: 0 });
    go(0.35, { cx: mid(b.pro.x, b.pro.w) + 3 });
  }
  go(0.75, {
    name: "end",
    cx: mid(b.foot.x, b.foot.w),
    cy: wide ? WL - H * 0.52 : WL - H * (short ? 0.43 : 0.36),
    x: L.end + (wide ? 185 : 59),
    y: L.GI - 9,
    sun: -20,
    sx: wide ? 0.43 : 0.5,
    hz: H * (wide ? 0.42 : short ? 0.35 : 0.28)
  });
  go(0.12, {});
  // slopes for a monotone spline: the camera rests where two stops are close and never overshoots
  const n = K.length, M = CH.map((c) => {
    const d = K.slice(1).map((k, i) => (k[c] - K[i][c]) / (k.s - K[i].s)),
      m = K.map((_, i) => (i === 0 || i === n - 1 ? 0 : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])));
    return m;
  });
  const total = last.s;
  const at = (s: number): Now => {
    s = clamp(s, 0, total); let i = 0; while (i < n - 2 && K[i + 1].s <= s) i++;
    const a = K[i],
      z = K[i + 1],
      h = z.s - a.s,
      u = (s - a.s) / h,
      u2 = u * u,
      u3 = u2 * u,
      r = { a: a.atmo, b: z.atmo, k: u2 * (3 - 2 * u), mode: a.mode, vx: 0, vy: 0 } as Now;
    CH.forEach((c, j) => {
      r[c] = (2 * u3 - 3 * u2 + 1) * a[c] + (u3 - 2 * u2 + u) * h * M[j][i] + (3 * u2 - 2 * u3) * z[c] + (u3 - u2) * h * M[j][i + 1];
    });
    return r;
  };
  // distance walked, so the feet stay where they are put
  const N = 1600, dist = new Float32Array(N + 1); let p = at(0);
  for (let i = 1; i <= N; i++) {
    const q = at((i / N) * total);
    dist[i] = dist[i - 1] + Math.sign(q.x - p.x || 1) * Math.hypot(q.x - p.x, q.y - p.y);
    p = q;
  }
  const walked = (s: number) => {
    const f = clamp(s / total) * N, i = Math.min(N - 1, Math.floor(f));
    return dist[i] + (dist[i + 1] - dist[i]) * (f - i);
  };
  // where the picture is whole: the stretches in which the camera hardly moves, and the top of the flight
  const rests: [number, number][] = [];
  K.forEach((k, i) => {
    const z = K[i + 1]; if (!z) return;
    const slow = Math.abs(z.cx - k.cx) + Math.abs(z.cy - k.cy) <= 30, last = rests.at(-1);
    if (slow && last && last[1] === k.s) last[1] = z.s;
    else if (slow) rests.push([k.s, z.s]);
    else if (k.name === "fly") rests.push([k.s + 0.37, k.s + 0.43]);
  });
  const stop: Record<string, number> = {}; for (const k of K) if (k.name) stop[k.name] = k.s;
  return { total, at, walked, stop, rests, keys: K };
}
export type Journey = ReturnType<typeof journey>;
