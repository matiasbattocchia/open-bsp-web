// The page: measures the text, builds the world around it, and lets the scroll drive both.
import "./counts.ts";
import { plates } from "./plates.ts";
import { visit } from "./visit.ts";
import { logoSpot } from "./world/beach.ts";
import { makeFilm, type Film } from "./world/film.ts";
import type { Sizes } from "./world/layout.ts";

const $ = <T extends HTMLElement>(q: string) => document.querySelector<T>(q)!;
const all = <T extends HTMLElement>(q: string) => [...document.querySelectorAll<T>(q)];
const root = document.documentElement, stage = $("#stage"), says = $("#says"), found = $("#found");
const canvas = $<HTMLCanvasElement>("#film"), pen = canvas.getContext("2d")!;
const panels = all("[data-panel]"),
  logos = all("[data-logo]"),
  ticks = all("[data-ticks]"),
  rope = all<HTMLAnchorElement>(".rope a");
const still = matchMedia("(prefers-reduced-motion: reduce)");
/** How many different things react to a click; the ones found so far are in film.w.found. */
const SECRETS = 27, STATUS = ["pending", "sent", "delivered", "read"];

/** `scale` is the size of an art pixel; W and H are the screen in art pixels; `p` is the place on the journey, in screens. */
const now = { scale: 3, W: 0, H: 0, vh: 0, wide: true, p: 0, clock: 0 };
let film: Film, image: ImageData;

const count = (panel: string, otherwise: number) => Number($(`[data-panel="${panel}"] .count`).textContent!.replace(/\D/g, "")) || otherwise;
const stopOf = (e: HTMLElement) => film.J.stop[(!now.wide && e.dataset.stopTall) || e.dataset.stop!] ?? 0;

function build() {
  const w = innerWidth, vh = innerHeight, wide = w >= 1140;
  const scale = wide ? (w >= 1760 && vh >= 1000 ? 4 : vh < 560 ? 2 : 3) : w < 354 ? 2 : Math.max(3, Math.min(Math.floor(w / 118), Math.floor(vh / 255)));
  Object.assign(now, { scale, vh, W: Math.ceil(w / scale), H: Math.ceil(vh / scale), wide });
  root.style.setProperty("--p", scale + "px");
  const sizes: Sizes = {};
  for (const e of panels) {
    e.style.transform = "";
    sizes[e.dataset.panel!] = { w: Math.ceil(e.offsetWidth / scale), h: Math.ceil(e.offsetHeight / scale) };
  }
  // the picture goes on below the fold, for the moment when a phone hides its address bar
  canvas.style.height = ""; const full = Math.max(now.H, Math.ceil(canvas.offsetHeight / scale));
  canvas.width = now.W; canvas.height = full;
  canvas.style.width = now.W * scale + "px"; canvas.style.height = full * scale + "px";
  image = new ImageData(now.W, full);
  const before = film?.w;
  film = makeFilm(now.W, now.H, now.wide, sizes, {
    stars: count("stars", 761),
    forks: count("forks", 375)
  }, image.data.buffer, full);
  if (before) { film.w.lit = before.lit; film.w.found = before.found; film.w.way = before.way; }
  Object.assign(window, { film, sizes }); // for a look inside from the console
  parked.clear();
  $("#track").style.height = film.J.total * vh + vh + "px";
  now.p = scrollY / vh;
}

// ---- text rides on the world: same camera, same grid ----
const parked = new Set<HTMLElement>();
function put(e: HTMLElement, x: number, y: number, w: number, h: number) {
  const { cx, cy } = film.w.v, X = x - cx, Y = y - cy;
  if (X > now.W + 4 || Y > now.H + 4 || X + w < -4 || Y + h < -4) {
    if (!parked.has(e)) { parked.add(e); e.style.transform = "translate(-300vw,0)"; }
    return;
  }
  parked.delete(e);
  e.style.transform = `translate(${X * now.scale}px,${Y * now.scale}px)`;
}
function ride() {
  for (const e of panels) { const b = film.L.b[e.dataset.panel!]; put(e, b.x, b.y, b.w, b.h); }
  logos.forEach((e, i) => put(e, ...logoSpot(film.L, i), 18, 18));
  const { say } = film.w;
  while (says.children.length < say.length) {
    const s = document.createElement("span");
    s.append(document.createElement("i"));
    says.append(s);
  }
  [...says.children].forEach((c, i) => {
    const e = c as HTMLElement, q = say[i];
    if (!q) { e.style.transform = "translate(-300vw,0)"; return; }
    if (e.textContent !== q.text) e.firstChild!.textContent = q.text;
    if (e.className !== "say " + q.kind) e.className = "say " + q.kind;
    put(e, q.x, q.y, 60, 20);
  });
}

// ---- small things that change with place and time ----
const seen = { beat: -1, knot: -1, found: -1, hero: true };
function details() {
  const beat = Math.floor(now.clock / 1.5);
  if (beat !== seen.beat) {
    seen.beat = beat;
    for (const e of ticks) e.textContent = e.dataset.s = STATUS[(beat + Number(e.dataset.ticks)) % 4];
  }
  const hero = now.p < 0.55;
  if (hero !== seen.hero) root.classList.toggle("on-hero", (seen.hero = hero));
  let knot = 0;
  rope.forEach((a, i) => { if (now.p >= film.J.stop[a.hash.slice(1)] - 0.3) knot = i; });
  if (knot !== seen.knot) {
    rope[seen.knot]?.removeAttribute("aria-current");
    rope[knot].setAttribute("aria-current", "true");
    seen.knot = knot;
  }
  const n = film.w.found.size;
  if (n !== seen.found) {
    seen.found = n;
    found.textContent = n ? `You’ve found ${n} of the ${SECRETS} things that react to a click.` : `Psst: ${SECRETS} things in this page react when you click them.`;
  }
}

let last = 0;
function draw() { film.frame(now.p, now.clock); pen.putImageData(image, 0, 0); ride(); details(); }
function tick(ms: number) {
  requestAnimationFrame(tick);
  if (document.hidden) return;
  const dt = Math.min(0.05, (ms - last) / 1000), to = scrollY / now.vh, gap = to - now.p;
  last = ms; now.clock += dt;
  now.p = Math.abs(gap) < 0.0004 ? to : now.p + gap * (1 - Math.exp(-dt * 7.5));
  draw();
}

/** Paints the places ahead while the browser is idle, so that their first bake never lands on a scroll. */
function warm() {
  const mine = film, ahead = Array.from({ length: Math.ceil(film.J.total / 0.3) }, (_, i) => i * 0.3);
  const idle = window.requestIdleCallback ?? ((g: () => void) => setTimeout(g, 30));
  const next = () => {
    if (mine !== film || !ahead.length) return;
    film.frame(ahead.shift()!, now.clock);
    idle(next, { timeout: 400 });
  };
  setTimeout(() => idle(next), 900);
}

let repaint: ((stop: string) => void) | undefined;
function open() {
  build();
  if (!still.matches) return warm();
  root.classList.remove("on-hero"); found.textContent = "";
  for (const e of ticks) e.textContent = e.dataset.s = "delivered";
  repaint = plates({ film, scale: now.scale, panels, logos, stage, stopOf });
}

const faces = ['800 40px "Archivo Variable"', '500 30px "Pixelify Sans Variable"', '500 14px "Sometype Mono Variable"'];
await Promise.race([Promise.all(faces.map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 700))]);
open();
visit({ now, still, canvas, stage, parked, stopOf, film: () => film, repaint: (stop) => repaint?.(stop) });
if (!still.matches) { draw(); requestAnimationFrame((ms) => { last = ms; tick(ms); }); }
root.classList.add("ready");

// a phone's address bar changes the height by itself; only a real change of size rebuilds the world
let size = [innerWidth, innerHeight];
addEventListener("resize", () => {
  if (innerWidth === size[0] && Math.abs(innerHeight - size[1]) < 130) return;
  size = [innerWidth, innerHeight]; open();
});
still.addEventListener("change", () => location.reload());
