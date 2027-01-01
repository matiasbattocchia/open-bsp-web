// What Hermes does in each place. Scroll moves his feet; time and the visitor move the rest of him.
import { clamp, smooth } from "../px/bmp.ts";
import { type Pose } from "../hermes.ts";
import { bottleUp } from "../art/shore.ts";
import { R } from "../px/palette.ts";
import type { World } from "./world.ts";

const sin = Math.sin, TAU = 6.283;
export function act(w: World, p: Pose): Pose {
  const { t, crab: c, at } = w,
    s = w.p,
    speed = Math.abs(c.vx) + Math.abs(c.vy),
    moving = speed > 0.04,
    k = c.step * TAU,
    near = (id: string, a = 0.25, b = 0.75) => at[id] !== undefined && s > at[id] - a && s < at[id] + b;
  if (t % 5.3 < 0.12 || (t % 5.3 > 0.28 && t % 5.3 < 0.36)) p.lid = 2;
  // he watches the pointer when it is near, and otherwise the way ahead
  const mx = w.mouse[0] + w.v.cx - c.x, my = w.mouse[1] + w.v.cy - c.y + 36, watching = Math.hypot(mx, my) < 170;
  p.look = watching ? [clamp(mx / 24, -1, 1), clamp(my / 24, -1, 1)] : [moving ? Math.sign(c.vx) : 0, 0];
  const wave = () => { p.r = 12 + sin(t * 9) * 22; p.fr = sin(t * 9) > 0 ? 30 : 0; p.l = 110; },
    typing = () => {
      p.laptop = 1;
      p.r = -97 + (Math.floor(t * 9) & 1 ? 12 : -9);
      p.l = -97 + (Math.floor(t * 9) & 1 ? -9 : 12);
      p.look = [0, 1];
    };

  if (c.mode === "climb") {
    const q = sin(k * 0.55);
    p.legs = "climb";
    p.step = c.step * 0.55;
    p.r = 22 + q * 26;
    p.l = 22 - q * 26;
    p.lift = 2;
    p.fr = q > 0 ? 30 : 0;
    p.fl = q < 0 ? 30 : 0;
    if (!watching) p.look = [0, c.vy > 0.04 ? 1 : c.vy < -0.04 ? -1 : 0];
    p.lag = Math.round(q);
  } else if (c.mode === "dive") {
    const q = c.y < 300 - 6;
    p.legs = "swim";
    p.step = t * 1.6;
    p.r = p.l = q ? 15 : 60 + sin(t * 5) * 20;
    p.fr = p.fl = 30;
    p.mouth = "open";
    p.stalk = 3;
    p.look = [0, 1];
  } else if (c.mode === "swim") {
    p.legs = "swim";
    p.step = t * 0.9 + c.step * 0.4;
    p.r = 78 + sin(p.step * TAU) * 24;
    p.l = 78 + sin(p.step * TAU) * 24;
    p.lift = 2 + sin(t * 2) * 2;
  } else if (c.mode === "fly") {
    p.r = 14 + sin(t * 2) * 6;
    p.l = 60;
    p.fr = p.fl = 30;
    p.lag = -clamp(Math.round(c.vx), -2, 2);
    p.mouth = "open";
    if (!watching) p.look = [0.4, -1];
  } else if (c.mode === "sink") {
    p.legs = "swim";
    p.step = t * 0.5;
    p.r = 30 + sin(t * 1.7) * 10;
    p.l = 30 - sin(t * 1.7) * 10;
    p.fr = p.fl = 30;
    p.stalk = 2;
    p.look = [0, 1];
    p.lift = sin(t * 1.3) * 3;
  } else if (moving) {
    p.legs = "walk";
    p.step = c.step;
    p.r = 24 + sin(k) * 15;
    p.l = 100 - sin(k) * 15;
    p.lag = -clamp(Math.round(c.vx * 2), -1, 1);
  } else {
    if (near("hero", 1, 0.3)) { if (t % 9 < 2.6) { wave(); p.mouth = t % 9 < 1.4 ? "open" : "smile"; } }
    else if (near("agents")) { p.look = [-1, -1]; if (t % 6 < 2) wave(); }
    else if (near("scheduler")) {
      const q = (t % 7) / 7;
      p.look = [-1, -1];
      if (q > 0.6 && q < 0.86) {
        p.r = p.l = 150;
        p.stalk = -5;
        p.lid = 1;
        p.mouth = "flat";
      } else if (q >= 0.86) { p.r = p.l = 20; p.fr = p.fl = 30; p.mouth = "open"; }
    }
    else if (near("rent", 0.3, 1.2)) {
      p.lid = p.lid || 1;
      p.r = 8 + (sin(t * 8) > 0 ? 22 : -8);
      p.fr = 0;
      p.mouth = "smile";
      if (!watching) p.look = [sin(t * 8) > 0 ? 1 : -1, 0];
    }
    else if (near("station", 0.2, 0.95)) typing();
    else if (near("console", 0.2, 0.7)) typing();
    else if (near("bridge", 0.3, 0.7)) { p.r = p.l = 84 + sin(t * 2.6) * 9; p.fr = p.fl = 30; p.look = [sin(t * 0.7), 1]; }
    else if (near("harbour", 0.4, 0.7)) { p.look = [-1, 0]; if (t % 5 < 2.4) wave(); }
    else if (near("home", 0.3, 0.4)) {
      p.r = p.l = 16;
      p.fr = p.fl = sin(t * 7) > 0 ? 30 : 0;
      p.mouth = "open";
      p.look = [1, -1];
    }
    else if (near("plans", 0.4, 0.6) || near("pro", 0.4, 0.6)) p.look = [sin(t * 0.8) > 0 ? 1 : -1, 0];
    else if (near("table", 0.3, 0.7)) p.look = [sin(t * 0.7), -1];
  }
  // a bottle in the claw from the first post to the hoist
  if (at.wa !== undefined && s > at.wa + 0.42 && s < at.more + 0.42 && c.mode === "walk") {
    p.r = 15;
    p.fr = 0;
    p.carry = bottleUp;
  }
  // the hammock at the end of the pier, and sleep
  if (s > at.end - 0.12) {
    p.legs = "tuck";
    p.lift = 0;
    p.r = p.l = 105;
    const q = w.idle;
    if (q > 5) { p.lid = 2; p.stalk = -9; p.mouth = "flat"; p.r = p.l = 135; w.doze = true; } else if (q < 3.4) wave();
  }
  else if (w.idle > 16 && c.mode === "walk" && p.laptop === 0) {
    p.lid = 2;
    p.stalk = -8;
    p.r = p.l = 135;
    p.mouth = "flat";
    w.doze = true;
  }
  // poked: he jumps; three times in a row and he goes in
  const q = w.since("hermes"), times = w.times("hermes");
  if (times && times % 4 === 0 && q < 3.2) {
    p.shut = smooth(q / 0.3) * (1 - smooth((q - 2.6) / 0.5));
    p.legs = "tuck";
    p.r = p.l = 0;
    p.look = [q > 1.2 && q < 1.9 ? -1 : 1, 0];
    p.lift = 0;
    p.stalk = 0;
    p.laptop = 0;
    p.carry = null;
    w.doze = false;
  }
  else if (q < 0.9) {
    p.lift = sin(clamp(q / 0.45) * Math.PI) * 14;
    p.stalk = 3;
    p.mouth = "open";
    p.lid = 0;
    p.r = p.l = 18;
    p.fr = p.fl = 30;
    p.look = [0, -1];
    p.laptop = 0;
    if (p.lift > 2) p.legs = "swim";
    w.doze = false;
  }
  return p;
}
/** Zs, bubbles and the splash: what surrounds him. */
export function around(w: World, WL: number) {
  const { t, crab: c } = w, s = w.main(), x = Math.round(c.x), y = Math.round(c.y);
  if (w.doze)
    for (let i = 0; i < 3; i++) {
      const q = (t * 0.4 + i / 3) % 1,
        X = x + 14 + q * 16 + Math.round(sin(q * 7) * 2),
        Y = y - 30 - q * 28,
        n = q < 0.4 ? 3 : 5,
        C = R.white[3];
      s.hl(X, Y, n, C);
      s.hl(X, Y + n - 1, n, C);
      for (let j = 1; j < n - 1; j++) s.put(X + n - 1 - j, Y + j, C);
    }
  if (y > WL + 14)
    for (let i = 0; i < 5; i++) {
      const q = (t * 0.5 + i * 0.21) % 1;
      if ((Math.floor(t * 0.5 + i * 0.21) + i) % 2) continue;
      const X = x + 6 + sin(q * 9 + i) * 3 + i * 2, Y = y - 34 - q * 46;
      s.put(X, Y, R.teal[6]);
      if (i & 1) { s.put(X + 1, Y, R.teal[5]); s.put(X, Y + 1, R.teal[5]); s.put(X + 1, Y + 1, R.teal[6]); }
    }
  if (c.mode === "dive") {
    const d = 1 - Math.abs(y - 14 - WL) / 40;
    if (d > 0)
      for (let i = 0; i < 26; i++) {
        const a = -Math.PI * (0.12 + 0.76 * (i / 25)), r = (6 + ((i * 7) % 13)) * (0.6 + d * 0.9);
        s.put(x + Math.cos(a) * r * 1.5, WL + sin(a) * r + (sin(t * 11 + i) > 0 ? 1 : 0), i % 3 ? R.white[3] : R.teal[5]);
      }
  }

}
