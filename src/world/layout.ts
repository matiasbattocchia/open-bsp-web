// Where everything is. One world, two cuts: a wide one for desktops and a tall one for phones.
// Units are art pixels; y = 0 is the beach, WL the waterline, FL the reef floor, AB the abyss floor.
export type Box = { x: number; y: number; w: number; h: number };
export type Sizes = Record<string, { w: number; h: number }>;
export const WL = 300, FL = 786, AB = 1330;

export const FALLBACK = (wide: boolean): Sizes => {
  const z = (w: number, h: number) => ({ w, h });
  return wide
    ? {
      title: z(300, 100),
      sign: z(214, 66),
      channels: z(196, 70),
      wa: z(150, 106),
      ig: z(158, 118),
      tt: z(150, 112),
      more: z(132, 60),
      numbers: z(196, 150),
      exchange: z(210, 74),
      table: z(268, 124),
      agents: z(132, 62),
      scheduler: z(132, 54),
      rent: z(176, 84),
      station: z(170, 64),
      console: z(258, 132),
      bridge: z(140, 44),
      forks: z(176, 120),
      harbour: z(196, 122),
      stars: z(230, 120),
      island: z(210, 60),
      step1: z(112, 62),
      step2: z(112, 62),
      step3: z(112, 62),
      free: z(112, 112),
      pro: z(124, 112),
      foot: z(330, 112)
    }
    : {
      title: z(118, 96),
      sign: z(112, 66),
      channels: z(116, 56),
      wa: z(114, 112),
      ig: z(114, 130),
      tt: z(114, 122),
      more: z(112, 64),
      numbers: z(104, 150),
      exchange: z(116, 72),
      table: z(118, 124),
      agents: z(112, 62),
      scheduler: z(112, 54),
      rent: z(114, 96),
      station: z(114, 64),
      console: z(118, 160),
      bridge: z(114, 44),
      forks: z(114, 118),
      harbour: z(116, 128),
      stars: z(116, 118),
      island: z(116, 62),
      step1: z(100, 60),
      step2: z(100, 60),
      step3: z(100, 60),
      free: z(106, 104),
      pro: z(106, 104),
      foot: z(118, 170)
    };
};

export type Layout = ReturnType<typeof layout>;
export function layout(W: number, H: number, wide: boolean, z: Sizes) {
  const G = Math.round(H * (wide ? 0.8 : 0.8)), G0 = wide ? G : Math.round(H * 0.715), b: Record<string, Box> = {};
  const put = (id: string, x: number, y: number) => {
    b[id] = { x: Math.round(x), y: Math.round(y), w: z[id].w, h: z[id].h };
    return b[id];
  };
  // a screen wider than the cut was drawn for moves its places apart; a short one pulls its boards down
  const more = wide ? 0 : Math.max(0, Math.round((W - 130) / 2)), short = !wide && H < 254, F = Math.round(H * 0.84);
  const m = wide ? 22 : 6, over = short ? 48 : 54; // boards clear his eyes
  // hero
  put("title", m, -G0 + (wide ? Math.max(25, H * 0.1) : short ? 22 : 25));
  put("sign", m + (wide ? 2 : 3), wide ? H - G - z.sign.h - 12 : H - G0 - z.sign.h - 10);
  // beach: post, board, post, board, post, board
  let x = W + (wide ? 30 : 16);
  const rope = -(Math.max(z.wa.h, z.ig.h, z.tt.h) + over + 22);
  if (wide) x += 60; put("channels", wide ? x - 66 : x, wide ? -G + Math.max(28, H * 0.11) : -G + 27);
  const hut = [0, 0, 0], ids = ["wa", "ig", "tt"], hw = [120, 112, 130];
  for (let i = 0; i < 3; i++) {
    hut[i] = x;
    x += hw[i] + (wide ? (i ? 12 : 30) : 26 + more);
    put(ids[i], x, -over - z[ids[i]].h);
    x += z[ids[i]].w + (wide ? 64 : 26 + more);
  }
  if (wide) x += 64;
  const tents = x; put("more", x + (wide ? 30 : 4), -over - 6 - z.more.h); x += Math.max(z.more.w + 40, 150);
  const edge = x + (wide ? 60 : 24); // the cliff
  // cliff: a slab polished into the rock
  const crust = H - G0 + 12; put("numbers", edge - z.numbers.w - (wide ? 86 : 22), crust + 44);
  // reef
  const down = edge + (wide ? 60 : 8);
  put("exchange", wide ? edge + 62 : edge + 26, wide ? WL + 92 : WL + 60);
  const hall = wide ? edge + 70 : edge + 14; put("table", hall + 12, FL - (wide ? 62 : short ? 52 : 66) - z.table.h);
  // each place is a full screen from the next: no board may show half a sentence of its neighbour
  const octo = hall + 12 + z.table.w + (wide ? Math.round((W - 260) / 2) + 10 : 28 + more);
  put("agents", wide ? octo + 128 : octo - 10 - more + Math.round((W - z.agents.w) / 2), FL - (wide ? 128 : Math.min(202, F - 26)));
  const puff = octo + (wide ? 128 + z.agents.w + 8 + Math.round((W - 192) / 2) : 150 + more);
  put("scheduler", wide ? puff + 60 : puff + 2, FL - (wide ? 150 : Math.min(202, F - 26)));
  const street = puff + (wide ? Math.max(230, Math.round((W - 192) / 2) + 90) : 146 + more);
  put("rent", street + (wide ? 130 : 8), FL - Math.min((wide ? 130 : 140) + z.rent.h, F - (wide ? 24 : 26)));
  const shelf = street + (wide ? 480 : 330 + more); // the drop-off
  const hub = shelf + (wide ? 90 : 30);
  put("station", wide ? hub + 10 : hub + 4, AB - (wide ? 214 : F - 32));
  put("console", wide ? hub + 190 : hub + 138 + more, AB - (wide ? 74 : short ? 54 : 70) - z.console.h);
  if (wide) b.station.y = b.console.y - 4;
  // a bridge of its own, well out of sight of the station
  const after = b.console.x + z.console.w,
    rim = after + (wide ? 224 + Math.max(0, (W - 480) * 0.4) : 30 + more + z.bridge.w / 2 - 44);
  put("bridge", after + (wide ? 62 : 30 + more), AB - (wide ? 156 : Math.min(184, F - 26)));
  const gorge = [Math.round(rim), Math.round(rim + (wide ? 168 : 88))];
  const tree = after + (wide ? 16 + W : 100 + more * 2 + z.bridge.w), crown = WL + (wide ? 150 : 170);
  put("forks", wide ? tree - 40 - z.forks.w - 60 : tree - 47, wide ? (AB + crown) / 2 - 60 : AB - 400);
  // surface and sky
  const sail = tree + (wide ? 110 : 20 + more); put("harbour", wide ? sail - 12 : sail + 7, WL + (wide ? 34 : short ? 22 : 46));
  const sky = sail + (wide ? 210 : 60), top = WL - (wide ? 640 : 620);
  put("stars", sky + (W - z.stars.w) / 2, top + H * (wide ? 0.3 : 0.2));
  // island
  const GI = WL - 26, isle = wide ? sky + W + 170 : sail + 470 + more * 2; let sx = isle + (wide ? 150 : 40);
  if (wide) sx = isle + 70;
  put("island", wide ? sx + 8 : sx - Math.min(8, Math.round((W - 100) / 2) - 7), GI - G + (wide ? H * 0.1 : 24));
  const steps: number[] = [];
  for (const id of [
    "step1",
    "step2",
    "step3"
  ]) { put(id, sx, GI - over - 30 - z[id].h); steps.push(sx + z[id].w / 2); sx += z[id].w + (wide ? 44 : 40 + more); }
  const home = sx + (wide ? Math.round(W * 0.36) - 20 : 10 + more), pier = home + (wide ? 190 : 150 + more);
  put("free", wide ? Math.max(pier + 70, home + Math.round(W * 0.64) + 24) : pier + 6, GI - over - (short ? 4 : 14) - z.free.h);
  put("pro", b.free.x + z.free.w + (wide ? 96 : 60 + more), GI - over - (short ? 4 : 14) - z.pro.h);
  const end = b.pro.x + z.pro.w + (wide ? 70 : 40 + more);
  put("foot", wide ? end + 60 : end + 6, WL + (wide ? (H < 240 ? 22 : 34) : short ? 14 : 30));
  // the ropeway: masts beside the posts, then a pulley at the cliff
  const masts = [
    hut[0] + (wide ? 134 : 132),
    b.wa.x + b.wa.w + 14,
    b.ig.x - 6,
    b.ig.x + b.ig.w + 14,
    b.tt.x + b.tt.w + 14,
    edge - 16
  ],
    pulley = edge - 16,
    palms = wide ? [b.channels.x - (W < 450 ? 24 : 42), b.channels.x - (W < 450 ? 44 : 62), tents + 20] : [156, tents - 12];
  const hoist = edge + (wide ? 30 : 12);
  return {
    crust,
    hoist,
    gorge,
    masts,
    pulley,
    palms,
    W,
    H,
    G,
    G0,
    wide,
    b,
    rope,
    more,
    short,
    hut,
    /** The posts hold the boards for their logos, which are images of the page. */
    plated: true,
    tents,
    edge,
    down,
    hall,
    octo,
    puff,
    street,
    shelf,
    hub,
    tree,
    crown,
    sail,
    sky,
    top,
    GI,
    isle,
    steps,
    home,
    pier,
    end
  };
}
