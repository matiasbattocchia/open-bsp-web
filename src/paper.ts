// A page of text: paints the place above it, and only while it is in sight.
import "./counts.ts";
import { scene } from "./scenes.ts";

const canvas = document.querySelector<HTMLCanvasElement>(".place")!, pen = canvas.getContext("2d")!;
const still = matchMedia("(prefers-reduced-motion: reduce)");
/** The second of the film at which everybody holds a good pose. */
const POSE = 3.2;
let now: ReturnType<typeof scene>, image: ImageData, W = 0, clock = POSE, last = 0, seen = true;

function open() {
  const wide = innerWidth >= 1140, scale = parseInt(getComputedStyle(document.documentElement).getPropertyValue("--p"));
  W = Math.ceil(document.documentElement.clientWidth / scale);
  now = scene(canvas.dataset.scene!, W, wide);
  canvas.width = W; canvas.height = now.rows; canvas.style.width = W * scale + "px";
  image = new ImageData(W, now.rows);
  draw();
}
function draw() { new Uint32Array(image.data.buffer).set(now.draw(clock)); pen.putImageData(image, 0, 0); }
function tick(ms: number) {
  requestAnimationFrame(tick);
  const dt = Math.min(0.05, (ms - last) / 1000); last = ms;
  if (!seen || document.hidden || still.matches) return;
  clock += dt; draw();
}

open();
new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(canvas);
requestAnimationFrame((ms) => { last = ms; tick(ms); });
let size = innerWidth;
addEventListener("resize", () => { if (innerWidth !== size) { size = innerWidth; open(); } });
