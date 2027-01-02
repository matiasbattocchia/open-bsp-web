// The places that open the pages of text: a strip of the film, without its boards, that sinks into the page at its foot.
import { makeFilm } from "./world/film.ts";
import { FALLBACK } from "./world/layout.ts";

/** Where on the journey, and which rows of that picture: the first one and how many. */
type Strip = [stop: string, top: number, rows: number];
export const SCENES: Record<string, { wide: Strip; tall: Strip }> = {
  home: { wide: ["home", 108, 154], tall: ["home", 86, 154] }, // pricing: the server house at dawn, and the hornero on it
  reef: { wide: ["agents", 122, 140], tall: ["agents", 110, 140] }, // privacy: where the messages are kept
  harbour: { wide: ["harbour", 14, 140], tall: ["fly", 0, 128] }, // terms: a port, at night
  tide: { wide: ["wa", 90, 156], tall: ["wa", 104, 140] }, // refunds: the hut where the sea brings bottles back
  bridge: { wide: ["bridge", 112, 140], tall: ["bridge", 116, 140] }, // acceptable use: a crossing with handrails
};
const HIGH = { wide: 300, tall: 282 }, SINK = 18;
/** #140a28, the page, as a little-endian pixel. */
const PAGE = 0xff280a14;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

export function scene(name: string, W: number, wide: boolean) {
  const cut = wide ? "wide" : "tall", [stop, top, rows] = SCENES[name][cut], H = HIGH[cut];
  const film = makeFilm(W, H, wide, FALLBACK(wide), { stars: 761, forks: 375 });
  for (const b of Object.values(film.L.b)) b.x = -99999;
  film.L.plated = false;
  const out = new Uint32Array(W * rows);
  const draw = (t: number) => {
    film.frame(film.J.stop[stop], t);
    out.set(film.s.out.subarray(top * W, (top + rows) * W));
    for (let y = rows - SINK; y < rows; y++) for (let x = 0; x < W; x++)
      if ((BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 < (y - rows + SINK + 1) / SINK) out[y * W + x] = PAGE;
    return out;
  };
  return { rows, draw, film };
}
