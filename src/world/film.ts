// One frame of the film: where the camera is, who stands where, and in what order it is painted.
import { clamp, lerp, smooth, span } from "../px/bmp.ts";
import { cycle, setAtmosphere } from "../px/palette.ts";
import { MAIN, Screen, drawSea, drawSky, drawSun, drawSurface, drawWater, type View } from "../px/screen.ts";
import { drawHermes, rest, FX, FY } from "../hermes.ts";
import { layout, AB, WL, type Sizes } from "./layout.ts";
import { journey } from "./journey.ts";
import { World, reflect } from "./world.ts";
import { act, around } from "./act.ts";
import * as Beach from "./beach.ts";
import { cliff, hoist } from "./cliff.ts";
import * as Reef from "./reef.ts";
import * as Deep from "./station.ts";
import { dip } from "./bridge.ts";
import * as Shore from "./shore.ts";
import { SKY } from "../px/palette.ts";

export function makeFilm(W: number, H: number, wide: boolean, sizes: Sizes, counts: { stars: number; forks: number }, buffer?: ArrayBufferLike, full = H) {
  const L = layout(W, H, wide, sizes), J = journey(L), s = new Screen(W, full, buffer);
  const v: View = { W, H: full, cx: 0, cy: 0, t: 0, hz: 0, wl: 0, sun: [0, 0], moon: false, stars: 0, wide };
  const w = new World(s, v, L, counts.stars, counts.forks); w.at = J.stop;
  let before = 0;
  /** Paints journey position p at second t. */
  const frame = (p: number, t: number) => {
    const n = J.at(p);
    v.cx = Math.round(n.cx);
    v.cy = Math.round(n.cy);
    v.t = w.t = t;
    w.p = p;
    w.hots.length = 0;
    w.say.length = 0;
    v.hz = Math.round(n.hz);
    v.wl = WL - v.cy;
    v.moon = n.a === "night" || n.b === "night" || n.a === "deep";
    v.sun = [Math.round(n.sx * W), v.hz + Math.round(n.sun)];
    w.dark = v.moon ? (n.b === "dawn" ? 1 - smooth(n.k) : 1) : 0; setAtmosphere(n.a, n.b, smooth(n.k)); cycle(t);
    const moved = Math.abs(n.x - w.crab.x) + Math.abs(n.y - w.crab.y) > 0.03;
    w.idle = moved ? 0 : Math.min(60, w.idle + Math.min(0.1, Math.max(0, t - before)));
    before = t;
    w.doze = false;
    w.crab.vx = n.x - w.crab.x;
    w.crab.vy = n.y - w.crab.y;
    w.crab.x = n.x;
    w.crab.y = n.y + (n.y > AB - 1 ? dip(L, n.x) : 0);
    w.crab.mode = n.mode;
    w.crab.step = J.walked(p) / 12;
    const sunR = wide ? 44 : 27, air = v.wl > -6, night = v.moon;
    if (air) {
      drawSky(s, v, H * 0.72);
      Shore.starfield(w);
      drawSun(s, v, night ? 17 : sunR);
      Beach.backdrop(w, n.b === "dawn", w.dark);
      drawSea(s, v, v.wl + 6, night ? lerp(sunR, 20, w.dark) : sunR);
      Beach.beachBack(w);
    }
    if (v.wl < H) drawWater(s, v, 620, clamp(1 - span(v.cy, 500, 1000)));
    Reef.depths(w); Reef.life(w);
    cliff(w); Beach.beach(w); hoist(w); Reef.reef(w); Deep.station(w); Shore.harbour(w); Shore.island(w);
    const pose = act(w, rest()), him = drawHermes(pose, t), c = w.crab; w.main();
    if (c.y === 0 && c.x < L.edge)
      reflect(w, him, Math.round(c.x) - FX, Math.round(c.y) - 22, 58, (k) => k >= SKY && k < SKY + 16);
    Shore.flight(w, J.at);
    w.main();
    s.blit(him, Math.round(c.x) - FX, Math.round(c.y) - FY);
    w.hot("hermes", c.x - 18, c.y - 42, 36, 42);
    around(w, WL);
    Beach.beachFront(w);
    Reef.reefFront(w);
    Deep.stationFront(w);
    drawSurface(s, v);
    Beach.beachGlow(w);
    Reef.reefGlow(w);
    Deep.stationGlow(w);
    Shore.harbourGlow(w);
    Shore.islandGlow(w);
    if (n.mode === "fly") { w.main(); s.light(c.x + 54, c.y + 8, 26, 0.9); s.light(c.x + 4, c.y - 12, 80, 1, MAIN); }
    if (c.y > WL) { w.main(); s.light(c.x, c.y - 22, 38, 0.9); }
    s.resolve(v);
  };
  return { w, L, J, s, frame };
}
export type Film = ReturnType<typeof makeFilm>;
