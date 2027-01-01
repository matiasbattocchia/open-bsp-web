// The abyss: a cable station where seven ways in are seven sockets, then the coral up.
import { bay, clamp, make, noise, smooth, span } from "../px/bmp.ts";
import { R } from "../px/palette.ts";
import { FRONT, MID } from "../px/screen.ts";
import * as D from "../art/deep.ts";
import * as C from "../art/creatures.ts";
import { perCol, rock } from "../art/rock.ts";
import { signboard } from "./beach.ts";
import { bridge, bridgeFront, bridgeGlow, chasm, under } from "./bridge.ts";
import { AB, FL } from "./layout.ts";
import type { World } from "./world.ts";
const { ink, lamp, steel, coral, blue, violet, led, white } = R;

export function station(w: World) {
  const { L, v, t } = w;
  if (v.cy + v.H < FL + 100 || v.cx + v.W < L.shelf - 260) return;
  const s = w.main(), b = w.box("console"), x0 = L.shelf - 120;
  const len = Math.ceil(L.tree + v.W * 0.6 - x0);
  if (w.sees(x0, len, AB - 8, 80))
    s.blit(w.keep("abyss", () => make(len, 76, (c) => {
      const top = perCol((x) => 3 + noise(x / 26, 1, 9) * 3);
      rock(c, 0, 0, len, 76, (x, y) => Math.min(y - top(x), -chasm(L, x0 + x, y)), {
        ramp: R.rock,
        cell: 18,
        seed: 9,
        depth: 34,
        tone: -0.2,
        squash: 0.6
      });
      for (let x = 0; x < len; x++)
        for (let y = Math.floor(top(x)); y < top(x) + 5 + noise(x / 12, 2) * 5; y++)
          if (chasm(L, x0 + x, y) < 0)
            c.put(x, y, blue[clamp(Math.floor(4.4 - (y - top(x)) * 0.35 + (bay(x, y) - 0.5) * 0.8), 1, 5)]);
    })), x0, AB - 4);
  if (!w.sees(L.shelf - 60, L.gorge[1] + 90 - L.shelf)) { coralUp(w); if (!L.wide) signboard(w, "forks", { rope: 60 }); return; }
  // a smoker at the foot of the drop-off
  if (w.sees(L.shelf - 6, 60)) {
    const x = L.shelf + 14;
    s.blit(w.keep("vent", () => make(26, 38, (c) => rock(c, 0, 0, 26, 38, (X, y) => 4 + y * 0.16 + noise(y / 5, 1) * 3 - Math.abs(X - 13), {
      ramp: violet,
      cell: 8,
      seed: 1,
      depth: 40
    }))), x - 13, AB - 34);
    for (let k = 0; k < 14; k++) {
      const q = (t * 0.35 + k / 14) % 1;
      s.ell(x + Math.sin(k + q * 5 + t) * (2 + q * 9), AB - 34 - q * 74, 1 + q * 3, 1 + q * 3, q > 0.6 ? blue[1] : violet[1]);
    }
  }
  // dome and cabinets behind the screen
  const dx = L.wide ? b.x - 176 : b.x - 128; if (w.sees(dx - 10, 170)) s.blit(D.dome, dx, AB - 120);
  if (L.wide)
    for (let i = 0; i < 3; i++)
      s.blit(w.keep("cab" + i, () => D.cabinet(26, 62 - i * 9, i + 2)), b.x + b.w + 30 + i * 28, AB - 60 + i * 9);
  // cables: seven sockets under the glass, one of them awake
  const n = 7, gap = (b.w - 20) / (n - 1), sy = b.y + b.h + 16;
  const lanes = [0, 1, 2, 3, 4, 5, 6].map((i) => {
    const sx = b.x + 10 + i * gap, side = i < 3 ? -1 : 1, out = side < 0 ? L.shelf - 60 : L.tree - 6, ly = AB - 3 + ((i * 3) % 9);
    return {
      sx,
      pts: [
        ...D.hang(sx, sy + 8, sx + side * (24 + i * 2), ly, 6, 10),
        [sx + side * 60, ly + 2],
        ...(side > 0 ? under(L, ly, i - 3) : []),
        [out, ly + (i % 3)]
      ] as number[][]
    };
  });
  const awake = w.way;
  lanes.forEach((q, i) => { if (i !== awake) D.cable(s, q.pts, false, i & 1); });
  D.cable(s, lanes[awake].pts, true);
  if (w.sees(b.x - 20, b.w + 40)) {
    s.blit(w.keep("monitor", () => D.monitor(b.w, b.h)), b.x - 18, b.y - 24);
    lanes.forEach((q, i) => {
      const x = Math.round(q.sx), on = i === awake, j = on && t - w.wayAt < 0.4 ? Math.round((0.4 - (t - w.wayAt)) * 16) : 0;
      s.rect(x - 4, sy - 5, 9, 7, ink[0]);
      s.rect(x - 3, sy - 4, 7, 5, on ? lamp[2] : steel[1]);
      s.rect(x - 2, sy - 1 + j, 5, 8, on ? coral[4] : steel[3]);
      s.vl(x - 2, sy - 1 + j, 8, on ? coral[6] : steel[5]);
      s.rect(x - 1, sy + 7 + j, 3, 3, ink[0]);
      s.rect(x - 1, sy - 9, 3, 2, on ? led[2] : led[0]);
    });
  }
  bridge(w);
  for (const x of lamps(w)) if (w.sees(x - 10, 30)) s.blit(D.lampPost, x - 9, AB - 71);
  // whoever lives down here
  const a = fisher(w), k = w.since("angler"), on = w.times("angler") % 2 === 0;
  s.at = MID;
  C.angler(s, a[0], a[1], t, on, k < 1 ? 1 - k : 0.35 + Math.sin(t * 1.2) * 0.2);
  s.at = 0;
  w.hot("angler", a[0] - 38, a[1] - 26, 70, 48);
  coralUp(w); if (!L.wide) signboard(w, "forks", { rope: 60 });
}
const lamps = (w: World) => {
  const { hub, gorge: [a, b], wide } = w.L;
  return wide ? [hub - 20, a - 18, b + 20] : [hub - 12, a - 13, b + 14];
};
const fisher = (w: World): [number, number] => {
  const b = w.box("station"), q = w.t * 0.13;
  return w.L.wide ? [
    b.x + 60 + Math.sin(q) * 130,
    AB - 236 + Math.sin(q * 2.3) * 9
  ] : [b.x + 60 + Math.sin(q) * 60, b.y - 30 + Math.sin(q * 2.3) * 5];
};

/** The coral. A limb is a bud when it enters the picture and has forked by the time it is halfway down. */
function coralUp(w: World) {
  const { L, v, t } = w, s = w.main(), H = AB - L.crown; if (!w.sees(L.tree - 180, 360, L.crown - 90, H + 120)) return;
  const tree = w.keep("tree", () => D.forkTree(w.forks, H, L.wide ? 190 : 116)), X = L.tree;
  const at = tree.limbs.map((l) => {
    const y = AB + l.y, q = (y - v.cy) / v.H;
    return { l, y, g: smooth(span(q, 0.02, 0.52)) };
  }).filter((o) => o.y > v.cy - 40 && o.y < v.cy + v.H + 110);
  for (const o of at)
    if (((o.l.y | 0) & 1) === 0) { const b = D.limbAt(o.l, o.g); if (b) s.blit(b.b, X + o.l.x + b.dx, o.y + b.dy); }
  s.blit(w.keep("trunk", () => D.trunk(H, tree.sway)), X - 40, AB - H - 14);
  for (const o of at) if ((o.l.y | 0) & 1) { const b = D.limbAt(o.l, o.g); if (b) s.blit(b.b, X + o.l.x + b.dx, o.y + b.dy); }
  // one light on every tip, one tip for every fork
  const [mx, my] = w.mouse;
  for (const o of at) {
    if (o.g < 0.96) continue;
    for (let i = 0; i < o.l.tips.length; i++) {
      const [tx, ty] = o.l.tips[i],
        x = Math.round(X + o.l.x + tx),
        y = Math.round(o.y + ty),
        near = Math.abs(x + s.ox - mx) < 22 && Math.abs(y + s.oy - my) < 22,
        tw = Math.sin(t * 2 + i * 1.7 + o.y) > 0.72;
      s.put(x, y, near || tw ? lamp[4] : lamp[3]);
      s.put(x, y - 1, near ? white[3] : lamp[2]);
      if (near || tw) { s.put(x - 1, y, lamp[1]); s.put(x + 1, y, lamp[1]); s.put(x, y - 2, lamp[1]); s.put(x, y + 1, lamp[1]); }
    }
  }
  for (let i = 0; i < 5; i++) {
    const x = X + (i & 1 ? -1 : 1) * (L.wide ? 90 + i * 24 : 34 + i * 6),
      y = AB - 120 - i * 150 - ((t * 7 + i * 40) % 90),
      k = w.since("jelly:" + i);
    if (!w.sees(x - 20, 40, y - 20, 60)) continue;
    C.jelly(s, x, y - (k < 1 ? Math.sin(k * 3.14) * 16 : 0), 8 + (i % 3) * 2, k < 1.5 ? t * 4 : t + i, i % 2 === 0);
    w.hot("jelly:" + i, x - 11, y - 12, 22, 32);
  }
}

export function stationFront(w: World) {
  const { L, v } = w;
  if (v.cy < AB - v.H || v.cx > L.tree) return;
  bridgeFront(w);
  const s = w.s;
  s.plane(v, 1.3, FRONT, L.shelf, 0);
  s.oy = -v.cy;
  // none of them may pass before the gorge while the camera rests there
  const open = L.shelf + (w.box("bridge").x - L.shelf) * 1.3;
  for (let i = 0; i < 5; i++) {
    const x = L.shelf + 180 + i * (L.wide ? 420 : 240);
    if (x > open - 60 && x < open + (L.wide ? 420 : 140)) continue;
    if (x + s.ox < -90 || x + s.ox > v.W) continue;
    s.blit(w.keep("fg" + (i % 3), () => make(90, 40, (c) => rock(c, 0, 0, 90, 40, (X, y) => y - 26 + Math.sin((X / 90) * 3.14) * (22 - i * 3), {
      cell: 15,
      seed: i + 30
    }))), x, AB + 24);
  }

}
export function stationGlow(w: World) {
  const { L, v, t } = w;
  if (v.cy + v.H < L.crown - 60 || v.cx + v.W < L.shelf - 100) return;
  const s = w.main(), b = w.box("console");
  if (v.cy > FL) {
    bridgeGlow(w);
    for (const x of lamps(w)) s.light(x, AB - 62, 88, 1.25);
    s.light(b.x + b.w / 2, b.y + b.h + 10, 130, 0.7);
    const dx = L.wide ? b.x - 100 : b.x - 54;
    s.light(dx, AB - 58, 78, 1);
    for (const e of [-49, 39]) s.light(dx + e, AB - 48, 30, 0.8);
    if (w.times("angler") % 2 === 0) { const a = fisher(w); s.light(a[0] - 33, a[1] - 20, 58 + Math.sin(t * 6) * 2, 1.2); }
  }
  const y = v.cy + v.H * 0.42;
  if (w.sees(L.tree - 60, 120, L.crown, AB - L.crown)) {
    s.light(L.tree, y, L.wide ? 150 : 90, 1);
    s.light(L.tree, y + v.H * 0.36, L.wide ? 120 : 80, 0.9);
  }
}
