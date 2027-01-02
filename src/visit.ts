// The visitor: pointer, keyboard, links inside the page and the console's sockets.
import { WAYS } from "./ways.ts";
import type { Film } from "./world/film.ts";
import { lightStar } from "./world/shore.ts";

type Page = {
  now: { scale: number; vh: number; p: number }; still: MediaQueryList; canvas: HTMLCanvasElement; stage: HTMLElement; parked: Set<HTMLElement>;
  film(): Film; stopOf(e: HTMLElement): number; repaint(stop: string): void;
};

export function visit({ now, still, canvas, stage, parked, film, stopOf, repaint }: Page) {
  // ---- things that answer to a poke ----
  const point = (e: MouseEvent) => [Math.floor(e.clientX / now.scale), Math.floor(e.clientY / now.scale)] as const;
  const inSky = () => Math.abs(now.p - film().J.stop.stars) < 0.75;
  canvas.addEventListener("pointermove", (e) => {
    const [x, y] = point(e), { w } = film();
    w.mouse = [x, y]; canvas.style.cursor = w.hit(x, y) ? "pointer" : inSky() ? "crosshair" : "";
  }, { passive: true });
  canvas.addEventListener("pointerleave", () => (film().w.mouse = [-999, -999]));
  canvas.addEventListener("click", (e) => {
    const [x, y] = point(e), { w } = film(), id = w.hit(x, y);
    if (id) w.poke(id); else if (inSky()) lightStar(w, x, y);
  });
  let lit = 0;
  document.querySelector("#light")!.addEventListener("click", () => {
    const { w, L } = film(), b = L.b.stars, turn = lit++ * 2.4;
    if (still.matches)
      w.v.cx = Math.round(film().J.at(film().J.stop.stars).cx), w.v.cy = Math.round(film().J.at(film().J.stop.stars).cy);
    lightStar(w, b.x - w.v.cx + b.w / 2 + Math.cos(turn) * b.w * 0.62, b.y - w.v.cy + b.h / 2 + Math.sin(turn) * b.h * 0.74);
    repaint("stars");
  });

  // ---- moving along the journey ----
  const goTo = (at: number, smooth: boolean) => scrollTo({ top: at * now.vh, behavior: smooth ? "smooth" : "auto" });
  // Between two places nothing is composed, so a pause there walks on, always the way the visitor was going.
  let from = scrollY, way = 1, timer: ReturnType<typeof setTimeout> | undefined;
  const hasEnd = "onscrollend" in window;
  const settle = () => {
    if (still.matches) return;
    const at = scrollY / now.vh, near = 1.5 / now.vh, { rests, total } = film().J;
    if (at >= total || rests.some(([a, b]) => at >= a - near && at <= b + near)) return;
    const to = way > 0 ? rests.find(([a]) => a > at)?.[0] : rests.findLast(([, b]) => b < at)?.[1];
    if (to !== undefined) goTo(to, true);
  };
  addEventListener("scroll", () => {
    if (scrollY !== from) way = Math.sign(scrollY - from);
    from = scrollY; clearTimeout(timer);
    if (!hasEnd) timer = setTimeout(settle, 220);
  }, { passive: true });
  addEventListener("scrollend", () => { clearTimeout(timer); timer = setTimeout(settle, 120); });
  settle();
  document.addEventListener("click", (e) => {
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]'), at = a && film().J.stop[a.hash.slice(1)];
    if (at == null) return;
    if (still.matches) { // a stop may share the plate of the next one
      const plate = stage.querySelector(`.plate > [data-stop="${a!.hash.slice(1)}"]:not([inert])`)?.parentElement;
      if (plate) { e.preventDefault(); plate.scrollIntoView(); }
      return;
    }
    e.preventDefault(); goTo(at, Math.abs(at - now.p) < 4);
  });
  // a panel out of sight comes into view when the keyboard reaches it
  stage.addEventListener("focusin", (e) => {
    const panel = (e.target as HTMLElement).closest<HTMLElement>("[data-panel]");
    if (panel && !still.matches && parked.has(panel)) goTo(stopOf(panel), false);
  });

  // ---- the seven sockets ----
  const tabs = [...document.querySelectorAll<HTMLButtonElement>('[role="tab"]')], screen = document.querySelector("#way")!;
  const pick = (i: number, focus = false) => {
    tabs.forEach((b, k) => { b.ariaSelected = String(k === i); b.tabIndex = k === i ? 0 : -1; });
    screen.innerHTML = WAYS[i]; screen.setAttribute("aria-labelledby", tabs[i].id);
    if (focus) tabs[i].focus();
    const { w } = film(); w.way = i; w.wayAt = w.t; repaint("station"); repaint("console");
  };
  const KEYS: Record<string, (i: number) => number> = {
    ArrowRight: (i) => i + 1,
    ArrowLeft: (i) => i + 6,
    Home: () => 0,
    End: () => 6
  };
  tabs.forEach((b, i) => {
    b.addEventListener("click", () => pick(i));
    b.addEventListener("keydown", (e) => { const to = KEYS[e.key]; if (to) { e.preventDefault(); pick(to(i) % 7, true); } });
  });
  pick(0);
}
