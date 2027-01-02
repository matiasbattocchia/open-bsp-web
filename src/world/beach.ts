// Sunset beach: three message posts joined by one ropeway.
import { Bmp, bay, clamp, hash, noise } from "../px/bmp.ts";
import { R, SKY, SEA } from "../px/palette.ts";
import { FAR, FRONT, MID, cloud, streak } from "../px/screen.ts";
import * as A from "../art/shore.ts";
import * as H from "../art/huts.ts";
import type { Layout } from "./layout.ts";
import { reflect, type World } from "./world.ts";

const { white, sand, wood, lamp, tang, violet, ink } = R;
const wetSand = (c: number) => c >= SKY && c < SKY + 16;
/** The board under a block of text, baked at the size the text turned out to be. */
/** Where the sign of a post hangs: its logo is an HTML image over the painted plate. */
export const logoSpot = (L: Layout, i: number): [number, number] => [
  L.hut[i] + H.PLATE[i][0] + 2,
  [-162, -198, -182][i] + H.PLATE[i][1] + (i === 2 ? -4 : 2)
];

export function signboard(w: World, id: string, o: A.BoardOpt = {}) {
  const b = w.box(id), pad = 9; if (!w.sees(b.x - 10, b.w + 20)) return;
  w.main().blit(w.keep("board:" + id, () => A.board(b.w + pad * 2 - 6, b.h + pad * 2 - 6, o)), b.x - pad, b.y - pad - (o.rope ?? 0));
}

/** Clouds, islands and boats far behind; they belong to every place with a sky. */
export function backdrop(w: World, dawn: boolean, dark: number) {
  const { s, v } = w, W = v.W; if (v.hz < -20) return;
  const lay = (f: number, up: number) => { s.at = FAR; s.ox = -Math.round(v.cx * f); s.oy = v.hz + up; };
  const spanX = Math.max(W, 300);
  const veil = (b: Bmp, x: number, y: number) => (dark > 0 ? s.fade(b, x, y, 1 - dark) : s.blit(b, x, y));
  if (dark < 1) {
    for (let i = 0; i < 14; i++) {
      const wd = 70 + Math.floor(hash(i, 1, 5) * 130),
        b = w.keep("cloud" + i, () => cloud(wd, 20 + Math.floor(hash(i, 2, 5) * 44), i + (dawn ? 40 : 4))),
        low = hash(i, 3, 5);
      lay(0.035 + (1 - low) * 0.03, 0); const drift = w.still ? 0 : w.t * (0.6 + (1 - low));
      const x = i * spanX * 0.42 + hash(i, 4, 5) * 90 - 30 + drift, y = -26 - (1 - low) * 74 - b.h;
      if (w.wideTitle(i, y)) continue;
      veil(b, x, y);
    }
    lay(0.05, 0);
    for (let i = 0; i < 9; i++)
      veil(w.keep("streak" + i, () => streak(120 + (i * 53) % 110, i, i % 3)), i * 150 - 40, -14 - (i % 3) * 9);
  }
  lay(0.075, 1);
  for (let i = 0; i < 6; i++) {
    if (i === 1 && !dawn && !dark) continue;
    const b = w.keep("isle" + i, () => A.isle(60 + (i * 47) % 90, 9 + (i * 5) % 13, i));
    s.blit(b, 60 + i * 190 + hash(i, 9) * 60, -b.h);
  }
}

export function beachBack(w: World) {
  const { s, v, L } = w; if (v.cx > L.edge + 100) return;
  s.plane(v, 0.3, FAR, 0, -L.G0); const drift = w.still ? 0 : (w.t * 1.4) % 700;
  const sail = w.keep("sail", () => A.sailer([violet[3], violet[4], violet[5], R.coral[5]], lamp[2]));
  s.oy = v.hz + 14;
  s.blit(sail, (L.wide ? 205 : 14) + drift, -45);
  s.blit(sail, 540 - drift * 0.4, -39, true);
  s.glass(FAR);
  for (let i = 0; i < 5; i++) {
    const scare = w.since("buoy"),
      q = ((t0(w) * (5 + i) + i * 137) % (v.W + 80)) - 40,
      x = i & 1 ? v.W - q : q,
      y = v.hz - 46 + i * 7 + Math.sin(w.t * 0.6 + i * 2) * 5 - (scare < 3 ? Math.sin(scare) * 16 : 0);
    s.blit(A.gull[[0, 1, 2, 1][Math.floor(w.t * (scare < 3 ? 12 : 5) + i) & 3]], x, y);
  }
  // the bell buoy
  s.plane(v, 0.62, MID, 0, -L.G0); s.oy = v.hz + 34;
  const k = w.since("buoy"),
    sw = k < 5 ? Math.sin(k * 7) * Math.exp(-k * 0.6) : Math.sin(w.t * 1.3) * 0.35,
    x = L.wide ? 130 : 112;
  s.blit(w.keep("buoy" + Math.round(sw), () => A.buoy(Math.round(sw))), x, -34); w.hot("buoy", x, -38, 24, 42);
  if (k < 2.4)
    for (let r = 0; r < 3; r++) {
      const q = (k - r * 0.3) * 14;
      if (q > 1)
        for (let a = 0; a < 40; a++) {
          const X = x + 12 + Math.cos((a / 40) * 6.283) * q, Y = 1 + Math.sin((a / 40) * 6.283) * q * 0.22;
          if (hash(a, r) > k / 2.6) s.put(X, Y, lamp[3]);
        }
    }
  for (let i = 0; i < 26; i++)
    s.put(x + 2 + ((i * 7) % 20) + Math.round(Math.sin(w.t * 2 + i)), 1 + (i % 6) * 2, i & 1 ? SEA + 11 : R.coral[2]);
}

const t0 = (w: World) => (w.still ? 9 : w.t + 9);
const shoreAt = (x: number) => 5 + noise(x / 60, 0, 1) * 5 - A.UP;
function surf(w: World, x1: number) {
  const { s, v } = w, t = w.t; w.main();
  for (let X = Math.max(-20, v.cx - 1); X < Math.min(x1, v.cx + v.W + 1); X++) {
    const run = (Math.sin(t * 0.7 + X / 150) * 0.5 + 0.5) * 9 + Math.sin(t * 1.1 + X / 37) * 1.6 + noise(X / 9, t * 0.3, 2) * 2.5,
      y0 = shoreAt(X),
      y1 = y0 + run;
    for (let y = Math.floor(y0) - 3; y < y1; y++)
      s.put(X, y, noise(X / 9, y * 0.8 + t * 0.4, 12) > 0.62 ? white[2] : SKY + clamp(Math.floor(11 + (y - y0) / 4 + bay(X, y)), 0, 15));
    s.put(X, y1, white[3]);
    if (noise(X / 6, t * 0.5, 4) > 0.4) s.put(X, y1 - 1, white[3]);
    if (noise(X / 5, t * 0.4, 14) > 0.55) s.put(X, y1 - 3, white[2]);
    s.put(X, y1 + 1, violet[3]);
    if (noise(X / 14, t * 0.25, 6) > 0.5) s.put(X, y0 - 5, white[2]);
  }
}

/** Where the rope hangs between two masts. */
const ropeY = (w: World, x: number) => {
  const m = w.L.masts,
    i = Math.max(0, m.findIndex((q) => q > x) - 1),
    a = m[i],
    b = m[i + 1] ?? a + 1,
    u = clamp((x - a) / (b - a));
  return w.L.rope + Math.sin(u * Math.PI) * Math.min(16, (b - a) / 13);
};
export function cargo(s: Bmp, kind: number, x: number, y: number) {
  if (kind === 0)
    s.blit(A.bottleUp, x - 3, y - 13);
  else if (kind === 1) s.blit(H.letter, x - 5, y - 6); else s.blit(H.plane[1], x - 6, y - 6);
}
function ropeway(w: World) {
  const { L, v } = w, s = w.main(), m = L.masts;
  for (let X = Math.max(m[0], v.cx); X < Math.min(L.pulley, v.cx + v.W); X++) {
    s.put(X, ropeY(w, X), ink[2]);
    s.put(X, ropeY(w, X) - 1, sand[3]);
  }
  const n = Math.ceil((L.pulley - m[0]) / 74);
  for (let i = 0; i < n; i++) {
    const X = m[0] + ((i * 74 + w.t * 22) % (n * 74)), k = i % 3;
    if (!w.sees(X - 10, 20)) continue;
    const y = Math.round(ropeY(w, X)), sway = Math.round(Math.sin(w.t * 2.2 + i) * 0.8);
    s.vl(X, y, 8, ink[1]);
    s.put(X - 1, y - 1, lamp[1]);
    s.put(X + 1, y - 1, lamp[1]);
    if (X > L.hut[k] + 60) cargo(s, k, X + sway, y + 13);
    s.blit(H.crate, X - 8 + sway, y + 8);
    s.put(X - 5, y + 7, ink[1]);
    s.put(X + 5, y + 7, ink[1]);
  }
}

export function beach(w: World) {
  const { v, L, t } = w; if (v.cx > L.edge + 60) return; const s = w.main();
  const sandB = w.keep("sand", () => A.bakeSand(L.edge + 40, L.crust)), cut = L.edge - 2;
  s.blit(sandB, -20, -A.UP, false, 0, 0, cut + 20);
  surf(w, cut - 4);
  // the posts stand in the shallows
  const sprites = [H.bottlePost, H.parrotTower, H.planeTower].map((post, i) => w.keep("post" + i, () => post(L.plated)));
  sprites.forEach((b, i) => { if (w.sees(L.hut[i] - 20, 180)) reflect(w, b, L.hut[i], -12, 40, wetSand); });
  for (const m of L.masts)
    if (w.sees(m - 10, 30)) {
      const b = w.keep("mast", () => H.mast);
      s.blit(b, m - 7, L.rope - 9, false, 0, 0, 14, -L.rope + 2);
    }
  ropeway(w);
  sprites.forEach((b, i) => { if (w.sees(L.hut[i] - 20, 180)) s.blit(b, L.hut[i], -12 - b.h + (i === 1 ? 4 : 0)); });
  posts(w);
  // things the tide left
  const put = (b: Bmp, x: number, y: number, flip = false) => { if (w.sees(x - 4, b.w + 8)) s.blit(b, x, y, flip); };
  const wig = w.since("castle");
  const kx = L.wide ? 392 : L.b.wa.x + 40;
  put(A.castle, kx, 8);
  if (w.sees(kx, 60)) {
    const x = kx + 17, y = 8;
    for (let i = 0; i < 9; i++) s.vl(x + i, y + Math.round(Math.sin(t * 5 - i * 0.7) * (i / 5)), 5, wig < 3 ? R.led[1] : tang[3]);
    w.hot("castle", x - 17, y - 4, 34, 28);
  }
  if (L.wide) { put(A.starfish, 300, 34); put(A.conch, 262, 14); }
  for (let i = 0; i < L.edge / 60; i++) {
    const x = W0(i) + v.W, y = 16 + hash(i, 3, 3) * 22;
    if (x > L.edge - 30) break;
    const k = Math.floor(hash(i, 4, 3) * 5);
    if (k === 0)
      put(A.starfish, x, y + 8);
    else if (k === 1)
      put(A.conch, x, y);
    else if (k < 4) put(w.keep("tuft" + (i % 4), () => A.tuft(i % 4)), x, y - 8); else put(A.bottleSide, x, y);
  }
  for (const x of L.palms)
    if (w.sees(x - 90, 170)) {
      const since = w.since("palm"),
        shake = since < 1 ? Math.sin(since * 30) * 0.5 : 0,
        [px, py] = A.palm(s, x, 12, L.wide ? 158 : 96, x < 500 ? -30 : 26, t + shake * 3, 0, 11, L.wide ? 58 : 40);
      w.hot("palm", px - 18, py - 12, 36, 30);
      if (since < 2.2 && Math.abs(x - v.cx - v.W * 0.6) < v.W) {
        const k = Math.min(1, since / 0.7), roll = Math.max(0, since - 0.7);
        s.ball(px + 4 + roll * 16, py + 6 + (8 - py - 6) * k * k - Math.abs(Math.sin(roll * 7)) * 7 * Math.exp(-roll * 2), 4, 4, wood.slice(0, 5));
      }
    }
  boards(w); bottleAshore(w); prints(w);
}
const W0 = (i: number) => i * 60 + hash(i, 2, 3) * 40;

/** A note in the first bottle: click and it opens. */
function bottleAshore(w: World) {
  const { L } = w, s = w.main(), x = L.wide ? 284 : 34, k = w.since("bottle"), roll = Math.round(Math.sin(w.t * 0.9) * 1.4);
  if (!w.sees(x, 20)) return;
  s.blit(A.bottleSide, x + roll, -5);
  s.hl(x + roll + 1, 0, 10, violet[2]);
  w.hot("bottle", x - 3, -10, 20, 14);
  if (k < 5) bubble(w, x + 6, -14, "Hola!");
}
/** Speech in the world's own lettering is HTML; this is only its paper. */
export function bubble(w: World, x: number, y: number, text: string) { w.say.push({ x, y, text, kind: "talk" }); }

function prints(w: World) {
  const { L, v } = w, s = w.main(), x1 = Math.min(w.crab.x - 14, L.edge - 40);
  for (let X = Math.max(L.wide ? 336 : 84, Math.floor(v.cx / 7) * 7); X < x1; X += 7) {
    const age = (w.crab.x - X) / 260;
    if (hash(X, 1) < age) continue;
    s.hl(X, 1, 2, sand[2]);
    s.hl(X + 3, 3, 2, sand[2]);
    s.put(X + 1, 5, sand[3]);
  }
}

function posts(w: World) {
  const { L, t } = w, s = w.main(), [a, b, c] = L.hut;
  if (w.sees(a - 40, 260)) { // the net dips, a bottle comes up
    const u = (t * 0.22) % 1,
      dip = Math.sin(Math.min(1, u * 2) * Math.PI),
      x = a + 118,
      y0 = -12 - 150 + 38,
      len = Math.round(12 + dip * 74),
      up = u > 0.26 && u < 0.5;
    s.vl(x, y0, len, sand[4]);
    s.vl(x + 1, y0, len, ink[1]);
    for (let i = -7; i <= 7; i++)
      for (let j = 0; j < 9 - Math.abs(i) * 0.6; j++)
        if (((i + j) & 1) === 0 || j === 0) s.put(x + i, y0 + len + j, j === 0 ? wood[4] : sand[5]);
    if (up) s.blit(A.bottleUp, x - 3, y0 + len - 5);
    for (let i = 0; i < 4; i++) {
      const bx = a + 112 + i * 17 + Math.round(Math.sin(t * 0.8 + i * 2) * 3),
        by = -26 - (i % 2) * 5 + Math.round(Math.sin(t * 1.7 + i) * 1.2);
      if (i === 0 && up) continue;
      s.blit(i & 1 ? A.bottleSide : A.bottleUp, bx, by - (i & 1 ? 4 : 9), false, 0, 0, 13, i & 1 ? 4 : 9);
      s.hl(bx - 1, by, 9, white[2]);
    }
    s.rect(a + 7, -74, 5, 7, lamp[2]); s.hl(a + 6, -75, 7, ink[1]); s.put(a + 9, -71, lamp[4]);
  }
  if (w.sees(b - 90, 330)) { // parrots come and go
    const y = -12 - 186, per = [[b + 66, y + 47, 0], [b + 12, y + 63, 1], [b + 88, y + 91, 2], [b + 38, y + 18, 3]] as const;
    per.forEach(([x, py, i]) => {
      const k = w.since("parrot:" + i), away = k < 3.4, sit = H.parrotSit[(Math.sin(t * 2 + i * 2) > 0.4 ? 1 : 0)];
      if (!away) {
        s.blit(sit, x, py, i % 2 === 0);
        w.hot("parrot:" + i, x - 3, py - 3, 17, 18);
      } else {
        const q = k / 3.4, fx = x + Math.sin(q * 6.283) * 80, fy = py - Math.sin(q * Math.PI) * 34;
        s.blit(H.parrotFly[Math.floor(t * 12) & 3], fx, fy, Math.cos(q * 6.283) < 0);
        if (k < 1.6) bubble(w, x + 6, py - 8, ["Hi!", "New comment!", "Is it in stock?", "Hi! Hi!"][i]);
      }
    });
    for (let i = 0; i < 2; i++) {
      const q = ((t * 0.1 + i * 0.5) % 1), x = b - 80 + q * 330, yy = y + 26 + Math.sin(q * 9 + i) * 10 + i * 34;
      s.blit(H.parrotFly[Math.floor(t * 11 + i * 2) & 3], x, yy);
      s.blit(H.letter, x + 4, yy + 9);
    }
    const on = w.times("lighthouse") % 2 === 0;
    w.hot("lighthouse", b + 40, y + 6, 32, 34);
    if (!on) s.rect(b + 46, y + 22, 20, 20, violet[1]);
  }
  if (w.sees(c - 60, 330)) { // planes leave the ramp
    H.sock(s, c + 20, -12 - 163, t);
    for (let i = 0; i < 4; i++) {
      const q = (t * 0.14 + i * 0.25) % 1,
        x = c + 112 + q * 190,
        y = -128 - Math.sin(q * 4.4) * 44 + q * 10,
        d = Math.cos(q * 4.4);
      s.blit(H.plane[d > 0.45 ? 2 : d > -0.2 ? 1 : d > -0.7 ? 0 : 3], x, y);
      for (let j = 1; j < 5; j++) if ((Math.floor(t * 8) + j) % 2) s.put(x - j * 5, y + 5 + j * d * 1.6, white[2]);
    }
  }
  if (w.sees(L.tents - 10, 180)) {
    s.blit(w.keep("tentA", () => H.tent(R.blue)), L.tents - 14, -48);
    s.blit(w.keep("tentB", () => H.tent(R.violet)), L.tents + (L.wide ? 176 : 90), -46);
  }
}
function boards(w: World) {
  for (const id of ["wa", "ig", "tt", "more"]) signboard(w, id, { posts: [0.14, 0.8], drop: 42 });
  if (w.L.wide)
    signboard(w, "sign", { posts: [0.08, 0.86], drop: 16 });
  else signboard(w, "sign", { posts: [0.1, 0.82], drop: 12 });
}

/** Close to the lens: dark shapes that pass faster than the beach. */
export function beachFront(w: World) {
  const { v, L, t } = w, s = w.s; if (v.cx > L.edge) return; s.plane(v, 1.35, FRONT, 0, -L.G0);
  const y = Math.round(L.H - L.G0) + 4;
  for (let i = 0; i < 12; i++) {
    const x = (L.wide ? 470 : 118) + i * (L.wide ? 330 : 190) + hash(i, 7) * 60;
    if (x > L.edge * 1.3) break;
    if (x + s.ox < -80 || x + s.ox > v.W + 80) continue;
    const b = w.keep("blade" + (i % 4), () => A.blades(L.wide ? 90 : 56, L.wide ? 52 : 34, i));
    s.blit(b, x + Math.round(Math.sin(t * 0.7 + i)), y - b.h + 4);
  }

}
export function beachGlow(w: World) {
  const { L, t } = w; if (w.v.cx > L.edge) return; w.main(); const s = w.s, [a, b, c] = L.hut, f = Math.sin(t * 9) * 1.5;
  s.light(a + 80, -84, 40 + f, 0.8);
  s.light(a + 9, -70, 26, 0.7);
  if (w.times("lighthouse") % 2 === 0) s.light(b + 56, -168, 62 + f, 1.1);
  s.light(c + 100, -96, 20, 0.4);
  s.light(L.tents + 12, -14, 24, 0.8);
  s.light(L.tents + (L.wide ? 204 : 118), -12, 24, 0.8);
}
