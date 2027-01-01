// Reduced motion: the same journey as a book of plates. Each stop is one still picture with its text on it,
// drawn once when it comes near.
import { logoSpot } from "./world/beach.ts";
import type { Film } from "./world/film.ts";

type Book = { film: Film; scale: number; panels: HTMLElement[]; logos: HTMLElement[]; stage: HTMLElement; stopOf(e: HTMLElement): number };
/** The second of the film at which everybody holds a good pose. */
const POSE = 3.2;

/** Lays the plates out and returns a function that draws one of them again. */
export function plates({ film, scale, panels, logos, stage, stopOf }: Book) {
  const { W } = film.L, H = film.w.v.H, b = film.L.b, stops = Object.entries(film.J.stop).sort((x, y) => x[1] - y[1]);
  const box = (e: HTMLElement) => b[e.dataset.panel!];
  const place = (e: HTMLElement, x: number, y: number) => (e.style.transform = `translate(${(x - film.w.v.cx) * scale}px,${(y - film.w.v.cy) * scale}px)`);
  const look = (at: number) => { film.w.still = true; film.frame(at, POSE); return film.w.v; };
  const whole = (e: HTMLElement) => {
    const { cx, cy } = film.w.v, q = box(e);
    return q.x >= cx && q.x + q.w <= cx + W && q.y >= cy && q.y + q.h <= cy + H;
  };
  const part = (x: number, y: number, w: number, h: number) => {
    const { cx, cy } = film.w.v;
    return x < cx + W && x + w > cx && y < cy + H && y + h > cy;
  };

  document.body.classList.add("plates");
  document.querySelectorAll(".plate").forEach((e) => {
    stage.append(...e.querySelectorAll(".panel:not([inert]), .logo:not([inert])"));
    e.remove();
  });

  const paint = (plate: HTMLElement) => {
    look(film.J.stop[plate.id]);
    const c = plate.querySelector("canvas")!; c.width = W; c.height = H;
    c.getContext("2d")!.putImageData(new ImageData(new Uint8ClampedArray(film.s.out.buffer as ArrayBuffer), W, H), 0, 0);
  };
  const near = new IntersectionObserver((list) => {
    for (const q of list) if (q.isIntersecting) { near.unobserve(q.target); paint(q.target as HTMLElement); }
  }, { rootMargin: "60%" });

  let waiting: HTMLElement[] = [];
  stops.forEach(([name, at], i) => {
    const mine = [...waiting, ...panels.filter((e) => stopOf(e) === at)]; waiting = [];
    if (!mine.length) return;
    // a stop whose text also fits in the next picture does not need one of its own
    const next = stops.slice(i + 1).find(([, s]) => panels.some((e) => stopOf(e) === s));
    if (next) { look(next[1]); if (mine.every(whole)) { waiting = mine; return; } }
    look(at);
    const plate = document.createElement("section"), canvas = document.createElement("canvas");
    plate.className = "plate";
    plate.id = name;
    plate.style.height = H * scale + "px";
    canvas.setAttribute("aria-hidden", "true");
    plate.append(canvas);
    for (const e of mine) { place(e, box(e).x, box(e).y); plate.append(e); }
    // neighbours that show at the edges carry their text too, but only for the eye
    const ghost = (e: HTMLElement, x: number, y: number) => {
      const g = e.cloneNode(true) as HTMLElement;
      g.inert = true;
      g.ariaHidden = "true";
      for (const q of [g, ...g.querySelectorAll("[id]")]) q.removeAttribute("id");
      place(g, x, y);
      plate.append(g);
    };
    for (const e of panels) if (!mine.includes(e) && part(box(e).x, box(e).y, box(e).w, box(e).h)) ghost(e, box(e).x, box(e).y);
    logos.forEach((e, k) => { const [x, y] = logoSpot(film.L, k); if (part(x, y, 18, 18)) ghost(e, x, y); });
    for (const q of film.w.say) {
      const s = document.createElement("span"), t = document.createElement("i");
      s.className = "say " + q.kind;
      t.textContent = q.text;
      s.append(t);
      s.ariaHidden = "true";
      place(s, q.x, q.y);
      plate.append(s);
    }
    stage.append(plate); near.observe(plate);
  });
  return (name: string) => { const e = document.getElementById(name); if (e?.classList.contains("plate")) paint(e); };
}
