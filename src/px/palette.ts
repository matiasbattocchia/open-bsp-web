// The whole film is an 8-bit indexed picture. Ramps are fixed; sky, sea and water entries are
// re-mixed by the time of day, and some of them rotate so that still pixels look like moving water.

export type RGB = [number, number, number];
export const rgb = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
export const mix = (a: RGB, b: RGB, t: number): RGB => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t
];

// Dark to light, shadows lean violet, lights lean yellow.
const RAMPS = {
  ink: ["#140a28", "#23133f", "#392158"],
  terra: ["#4a200c", "#7a3a1e", "#9a4f2a", "#c26a3d", "#e39264", "#f7bd8c"],
  server: ["#141110", "#1d1917", "#2e2a27", "#4a4440", "#5c5550", "#8a817a"],
  sand: ["#4b2350", "#7a3458", "#aa4d58", "#d2705a", "#ee9860", "#fbbf74", "#ffe19c"],
  wood: ["#2a1230", "#472038", "#6d3340", "#964b43", "#bd6d4b", "#e09a5e", "#f6c885"],
  coral: ["#4c1449", "#80205f", "#b63069", "#e24e71", "#fb7c7d", "#ffb39a", "#ffdcc0"],
  tang: ["#5a1a2e", "#93292d", "#cc4a26", "#f5702b", "#ff9a3d", "#ffc65c", "#ffeb9a"],
  teal: ["#07263a", "#0c4153", "#12636c", "#1c8d84", "#49bd9c", "#97e4b6", "#dcfbdc"],
  blue: ["#130d36", "#1e1955", "#2c2c7e", "#3f49ab", "#5c76d4", "#8facf0", "#c9dcff"],
  violet: ["#25103f", "#40195f", "#642983", "#8f45a7", "#bd6fc9", "#e3a5e2", "#fad9f5"],
  leaf: ["#10232f", "#173f3a", "#2a653f", "#549243", "#94bb4b", "#d6dd6b", "#f7f6a6"],
  rock: ["#1c1333", "#2f1f45", "#4a3155", "#6b4662", "#916068", "#bd8573", "#e6b98c"],
  steel: ["#161a33", "#2a3252", "#475579", "#6d7fa2", "#9db0c8", "#cfdde8", "#f3fafc"],
  white: ["#7f74a8", "#b3a6cf", "#ded2ea", "#fff6f2"],
  // emissive: never darkened by night or depth
  lamp: ["#a35a12", "#e89a1c", "#f8d338", "#fff27e", "#fffce0"],
  led: ["#187a4a", "#4be37a", "#c4ffd2"],
  glow: ["#1b4f9c", "#2f9be0", "#6fe3f2", "#d5fff8"],
  pinkglow: ["#8a2a8f", "#e65ab8", "#ffb0e0"],
  star: ["#6b6bc0", "#aeb8f2", "#ffffff"],
} as const;
export type Ramp = keyof typeof RAMPS;

const EMISSIVE = new Set<Ramp>(["lamp", "led", "glow", "pinkglow", "star"]);
export const base: RGB[] = [[0, 0, 0]];
const emissive: boolean[] = [false];
export const rampStart = new Uint8Array(256);
export const R = {} as Record<Ramp, number[]>;
for (const name of Object.keys(RAMPS) as Ramp[]) {
  const start = base.length;
  R[name] = RAMPS[name].map((h, i) => {
    rampStart[start + i] = start;
    emissive[start + i] = EMISSIVE.has(name);
    return base.push(rgb(h)) - 1;
  });
}
export const STATIC = base.length;
const range = (n: number) => {
  const s = base.length;
  for (let i = 0; i < n; i++) { rampStart[s + i] = s; base.push([255, 0, 255]); }
  return s;
};
/** Backdrop of the air, zenith to horizon. */
export const SKY = range(16);
/** Backdrop of the water, surface to abyss. */
export const WAT = range(16);
/** Rotating entries: far sea, sun or moon path on it, underwater caustics, cable pulses. */
export const SEA = range(16);
export const GLI = range(16);
export const PUL = range(8);
export const CLD = range(7);
export const SUN = range(4);
export const COUNT = base.length;

/** Steps down a ramp without leaving it. */
export const darker = (i: number, n = 1) => Math.max(rampStart[i], i - n);

export type Atmo = {
  sky: string[]; cloud: string[]; sun: string[];
  sea: string[]; glint: string[]; water: string[];
  /** colour of unlit things in air and in water: multiply, then add */
  air: { mul: RGB; add: RGB; fog: string }; wet: { mul: RGB; add: RGB; fog: string };
};
export const ATMO: Record<string, Atmo> = {
  sunset: {
    sky: ["#1c1450", "#2d1a62", "#4a2175", "#73297f", "#a03378", "#cf4668", "#f0684f", "#ff933f", "#ffbd4f", "#ffe07a"],
    cloud: ["#4a2272", "#7a2f82", "#b03f7c", "#e25a6c", "#ff8a5c", "#ffc06a", "#ffeaa6"],
    sun: ["#ff7a33", "#ffa53a", "#fff0a6", "#fffbd6"],
    sea: ["#3a2272", "#4b2a80", "#6a3288", "#93408a", "#c4557f"],
    glint: ["#a83c74", "#e25a62", "#ff8b45", "#ffc65a", "#fff2ae"],
    water: ["#2aa39a", "#1d7f8c", "#17607e", "#15466c", "#152f5a", "#141f48"],
    air: { mul: [1, 1, 1], add: [0, 0, 0], fog: "#b8407a" },
    wet: { mul: [0.56, 0.82, 0.92], add: [2, 26, 40], fog: "#1a6f86" },
  },
  dusk: {
    sky: ["#110d3a", "#1a1250", "#2b1866", "#431f76", "#642a80", "#8c357f", "#b84574", "#dd6166", "#f58a5c", "#ffb868"],
    cloud: ["#2a1a5c", "#472470", "#702f80", "#a03f80", "#d05c78", "#f58d70", "#ffc98a"],
    sun: ["#e8603f", "#ff8f45", "#ffbd5a", "#ffe79a"],
    sea: ["#251b5e", "#33236e", "#4a2b7a", "#6b3782", "#9a4c84"],
    glint: ["#7a3580", "#b84a74", "#e87358", "#ffab5a", "#ffe09a"],
    water: ["#23938f", "#1a7285", "#165777", "#143f66", "#132a54", "#121b42"],
    air: { mul: [0.8, 0.74, 0.95], add: [8, 2, 22], fog: "#6a2d82" },
    wet: { mul: [0.5, 0.8, 0.92], add: [2, 24, 40], fog: "#185f7c" },
  },
  reef: {
    sky: ["#110d3a", "#1a1250", "#2b1866", "#431f76", "#642a80", "#8c357f", "#b84574", "#dd6166", "#f58a5c", "#ffb868"],
    cloud: ["#2a1a5c", "#472470", "#702f80", "#a03f80", "#d05c78", "#f58d70", "#ffc98a"],
    sun: ["#e8603f", "#ff8f45", "#ffbd5a", "#ffe79a"],
    sea: ["#251b5e", "#33236e", "#4a2b7a", "#6b3782", "#9a4c84"],
    glint: ["#7a3580", "#b84a74", "#e87358", "#ffab5a", "#ffe09a"],
    water: ["#34b8a0", "#1c8d8f", "#177286", "#165c78", "#164264", "#162e52"],
    air: { mul: [0.8, 0.74, 0.95], add: [8, 2, 22], fog: "#6a2d82" },
    wet: { mul: [0.68, 0.88, 0.95], add: [2, 20, 34], fog: "#1c7488" },
  },
  deep: {
    sky: ["#070720", "#0a0a2c", "#0e0e3a", "#141448", "#1c1a56", "#272264", "#352a72", "#46337c", "#5a3f86", "#6e4c8c"],
    cloud: ["#141440", "#1e1c56", "#2c2768", "#403578", "#5a4688", "#7a5c98", "#a07aa8"],
    sun: ["#8c93d8", "#c4cdf5", "#e8eeff", "#ffffff"],
    sea: ["#0c0f38", "#121646", "#1a2056", "#263068", "#3a4884"],
    glint: ["#2c3a78", "#5668a8", "#8ea2d8", "#c8d6f8", "#ffffff"],
    water: ["#153a68", "#122c58", "#101f49", "#0e163b", "#0c0f2f", "#090a24"],
    air: { mul: [0.34, 0.36, 0.68], add: [4, 4, 22], fog: "#151548" },
    wet: { mul: [0.2, 0.3, 0.52], add: [4, 8, 30], fog: "#0e1840" },
  },
  night: {
    sky: ["#0d0b34", "#120f42", "#181450", "#1f1a5e", "#2a226c", "#372b78", "#483482", "#5c3f8a", "#744b90", "#8f5a94"],
    cloud: ["#141440", "#1e1c56", "#2c2768", "#403578", "#5a4688", "#7a5c98", "#a07aa8"],
    sun: ["#8c93d8", "#c4cdf5", "#e8eeff", "#ffffff"],
    sea: ["#0e1140", "#141a50", "#1c2460", "#293672", "#40508e"],
    glint: ["#2c3a78", "#5668a8", "#8ea2d8", "#c8d6f8", "#ffffff"],
    water: ["#1c6a86", "#165275", "#133d66", "#112b55", "#0f1d45", "#0c1236"],
    air: { mul: [0.42, 0.44, 0.76], add: [6, 6, 26], fog: "#1c1b58" },
    wet: { mul: [0.34, 0.56, 0.74], add: [4, 16, 40], fog: "#134566" },
  },
  dawn: {
    sky: ["#2a2a78", "#3d3a94", "#5d4ba6", "#8a5fb0", "#bb75b0", "#e58fa4", "#ffab94", "#ffc98c", "#ffe08f", "#fff3ae"],
    cloud: ["#6d58ae", "#9b6cb6", "#cd84b4", "#f3a0a4", "#ffc199", "#ffdfa2", "#fff8cf"],
    sun: ["#ffb04d", "#ffd866", "#fff09a", "#fffdf0"],
    sea: ["#2f5aa2", "#3f74b4", "#5a8fc2", "#86a5cc", "#c0b4d0"],
    glint: ["#c88fb8", "#ffa98f", "#ffcf7d", "#ffeb9c", "#ffffff"],
    water: ["#4ed2b4", "#2fb0aa", "#2290a2", "#1d7192", "#1b557f", "#193f6a"],
    air: { mul: [1, 0.98, 1], add: [6, 4, 14], fog: "#c99ac6" },
    wet: { mul: [0.7, 0.92, 0.97], add: [2, 22, 34], fog: "#2b8fa0" },
  },
};

type Dyn = { col: RGB[]; am: RGB; aa: RGB; af: RGB; wm: RGB; wa: RGB; wf: RGB };
const stops = (list: string[], n: number): RGB[] => {
  const c = list.map(rgb);
  return Array.from({ length: n }, (_, i) => {
    const p = (i / (n - 1)) * (c.length - 1), k = Math.min(c.length - 2, Math.floor(p));
    return mix(c[k], c[k + 1], p - k);
  });
};
const compiled = new Map<string, Dyn>();
function compile(name: string): Dyn {
  const hit = compiled.get(name); if (hit) return hit;
  const a = ATMO[name], col: RGB[] = [];
  const set = (at: number, list: RGB[]) => list.forEach((c, i) => (col[at + i] = c));
  set(SKY, stops(a.sky, 16)); set(WAT, stops(a.water, 16));
  const s = a.sea.map(rgb), g = a.glint.map(rgb);
  // One bright crest and one soft one per turn of the wheel: the crests travel, the troughs rest.
  set(SEA, [0, 0, 1, 1, 2, 1, 1, 0, 0, 1, 2, 3, 4, 3, 1, 0].map((i) => s[i]));
  set(GLI, [0, 1, 2, 3, 4, 4, 3, 2, 1, 1, 2, 3, 4, 3, 2, 1].map((i) => g[i]));
  set(PUL, ["#1c2a5c", "#1c2a5c", "#23407c", "#2f77b8", "#6fe3f2", "#eafffb", "#6fe3f2", "#2f77b8"].map(rgb));
  set(CLD, stops(a.cloud, 7)); set(SUN, stops(a.sun, 4));
  const out = { col, am: a.air.mul, aa: a.air.add, af: rgb(a.air.fog), wm: a.wet.mul, wa: a.wet.add, wf: rgb(a.wet.fog) };
  compiled.set(name, out); return out;
}

/** 4 planes (main, mid, far, front) x 16 light levels, in air and again in water. */
export const LUT = new Uint32Array(128 * 256);
const FOG = [0, 0.34, 0.66, 0], LAMP: RGB = [255, 178, 118], SHALLOW: RGB = [52, 128, 142];
const pack = (c: RGB) => (255 << 24) | (Math.min(255, c[2]) << 16) | (Math.min(255, c[1]) << 8) | Math.min(255, c[0]);
let cur: Dyn; let key = "";
const paint = (i: number, dyn: boolean) => {
  const b = dyn ? cur.col[i] : base[i];
  for (let wet = 0; wet < 2; wet++) {
    const m = wet ? cur.wm : cur.am, a = wet ? cur.wa : cur.aa, f = wet ? cur.wf : cur.af;
    const lo: RGB = dyn || emissive[i] ? b : [b[0] * m[0] + a[0], b[1] * m[1] + a[1], b[2] * m[2] + a[2]];
    for (let p = 0; p < 4; p++) for (let l = 0; l < 16; l++) {
      const t = l / 15;
      let c: RGB = dyn ? mix(b, wet ? SHALLOW : LAMP, t * (wet ? 0.5 : 0.42)) : emissive[i] ? b : mix(lo, [
        b[0] * 1.06 + 8,
        b[1] * 1.02 + 3,
        b[2] * 0.9
      ], t);
      if (!dyn && FOG[p]) c = mix(c, f, emissive[i] ? FOG[p] * 0.4 : FOG[p]);
      if (p === 3 && !dyn) c = [c[0] * 0.3 + 14, c[1] * 0.2 + 6, c[2] * 0.38 + 26];
      LUT[((wet * 64 + p * 16 + l) << 8) | i] = pack(c);
    }
  }
};
export function setAtmosphere(a: string, b: string, t: number) {
  const k = `${a}|${b}|${Math.round(t * 48)}`; if (k === key) return; key = k; t = Math.round(t * 48) / 48;
  const x = compile(a), y = compile(b);
  cur = {
    col: [],
    am: mix(x.am, y.am, t),
    aa: mix(x.aa, y.aa, t),
    af: mix(x.af, y.af, t),
    wm: mix(x.wm, y.wm, t),
    wa: mix(x.wa, y.wa, t),
    wf: mix(x.wf, y.wf, t)
  };
  for (let i = STATIC; i < COUNT; i++) { cur.col[i] = mix(x.col[i], y.col[i], t); }
  for (let i = 0; i < STATIC; i++) paint(i, false);
  for (let i = STATIC; i < COUNT; i++) paint(i, true);
  turned = -1;
}
let turned = -1;
/** Turns the colour wheels. The picture does not change; its palette does. */
export function cycle(time: number) {
  const k = Math.floor(time * 9); if (k === turned) return; turned = k;
  const spin = (at: number, n: number, by: number) => {
    const src = Array.from({ length: n }, (_, i) => cur.col[at + i]);
    for (let i = 0; i < n; i++) { cur.col[at + i] = src[(((i - by) % n) + n) % n]; }
    for (let i = 0; i < n; i++) paint(at + i, true);
    for (let i = 0; i < n; i++) cur.col[at + i] = src[i];
  };
  spin(SEA, 16, k * 0.5 | 0); spin(GLI, 16, k); spin(PUL, 8, k * 1.5 | 0);
}
