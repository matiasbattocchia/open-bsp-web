// Bakes the first picture of the film, which the page shows until the painter has started.
//   npm run bake      (Node 23 or later, which reads TypeScript)
import fs from "node:fs";
import zlib from "node:zlib";
import { makeFilm } from "../world/film.ts";
import { FALLBACK } from "../world/layout.ts";
import { SCENES, scene } from "../scenes.ts";

const crcTable = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
const crc = (bytes) => { let c = ~0; for (const b of bytes) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return ~c >>> 0; };
const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type, "latin1"), data]), size = Buffer.alloc(4), sum = Buffer.alloc(4);
  size.writeUInt32BE(data.length); sum.writeUInt32BE(crc(body));
  return Buffer.concat([size, body, sum]);
};
function png(w, h, pixels) {
  const head = Buffer.alloc(13), rows = Buffer.alloc((w * 3 + 1) * h);
  head.writeUInt32BE(w); head.writeUInt32BE(h, 4); head.set([8, 2], 8);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = pixels[y * w + x]; rows.set([c & 255, (c >> 8) & 255, (c >> 16) & 255], y * (w * 3 + 1) + 1 + x * 3); }
  return Buffer.concat([Buffer.from("\x89PNG\r\n\x1a\n", "latin1"), chunk("IHDR", head), chunk("IDAT", zlib.deflateSync(rows, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}

for (const [name, w, h] of [["wide", 480, 300], ["tall", 130, 282], ["short", 130, 222], ["slab", 205, 295]]) {
  const wide = name === "wide", film = makeFilm(w, h, wide, FALLBACK(wide), { stars: 1, forks: 1 });
  film.L.b.sign.y = 9999; // style.css draws the sign, text and all, until the painter takes over
  film.frame(0, 1);
  const file = new URL(`./${name}.png`, import.meta.url);
  fs.writeFileSync(file, png(w, h, film.s.out));
  console.log(name, fs.statSync(file).size, "bytes");
}

// the places above the pages of text
for (const name in SCENES) for (const [cut, w] of [["wide", 480], ["tall", 130]]) {
  const { rows, draw } = scene(name, w, cut === "wide"), file = new URL(`./${name}-${cut}.png`, import.meta.url);
  fs.writeFileSync(file, png(w, rows, draw(3.2)));
  console.log(name, cut, rows, fs.statSync(file).size, "bytes");
}
