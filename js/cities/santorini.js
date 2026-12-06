'use strict';
/* Santorini (Oia) — the caldera rim: whitewashed cave houses stacked down volcanic terraces, barrel
   vaults and blue doors, the blue-domed church and its bell wall, a windmill turning on the rim, a
   donkey on the zigzag stair, and a sloop on the caldera below. */
(function () {
  const LMK = [
    { id: "windmill", name: "Windmill", local: "Ανεμόμυλος", stat: "Oia rim", text: "Cycladic mills with sail-cloth arms ground grain in the strong summer meltemi wind. Click to give it a gust." },
    { id: "church", name: "Blue-domed church", local: "Εκκλησία", stat: "limewash & blue", text: "Limewashed white with a painted blue dome; the bell wall hangs its bells in open arches." },
    { id: "houses", name: "Cave houses", local: "Υπόσκαφα · yposkafa", stat: "dug into pumice", text: "Rooms carved into the soft volcanic rock stay cool in summer and warm in winter." },
    { id: "caldera", name: "Caldera", local: "Καλντέρα", stat: "Minoan eruption, c. 1600 BC", text: "The cliff is the wall of a volcano that collapsed into the sea; its red, black and pale bands are layers of lava and ash." },
    { id: "stair", name: "Steps to Ammoudi", local: "Αμμούδι", stat: "about 300 steps", text: "A zigzag stair from the rim down to the little fishing port below." },
    { id: "donkey", name: "Donkey", local: "Γαϊδουράκι", stat: "on the steps", text: "Donkeys and mules still carry loads up the steps from the harbour." },
  ];
  const tagOf = id => LMK.findIndex(l => l.id === id) + 1;
  const tagged = (id, fn) => PX.withTag(tagOf(id), fn);
  const { F, K, ramp, rgb, level, hash, noise, clamp, lerp, ease, tone, plot, plotL, wall, slab, box, quad, tri, revolve, cylinder, cone, sphere, capsule, line, terrain, emitter, withEmit } = PX;
  const { windowAt, door, paint, lamp, bush, cypress, path } = KIT;

  const WL = -.7, FRONT = 7.6, CLIFF = 7.4, CTOP = 5.0, BAND = 2.6, RISE = 1.1, TOPK = 4;
  const ISL = (x, y) => (Math.abs(x) / 13.4) ** 4 + (Math.abs(y) / 13.4) ** 4 <= 1 - (noise(x * .6, y * .6) - .5) * .07;
  // d runs from the back of the island (small) to the front (large); the rim curves a little like the caldera
  const dOf = (x, y) => x + y + 2.2 * Math.sin((x - y) * .15);
  const tOf = (x, y) => x - y;
  const LV = k => (k < 0 ? CTOP - RISE : CTOP + k * RISE);
  const STAIR_T = 3.2;
  const inCove = t => t > -10.5 && t < -1.5;
  // the zigzag stair down the cliff: t as a function of how far up the cliff we are
  const zig = c => STAIR_T + 2.6 * (Math.abs(((c / 1.9) % 2 + 2) % 2 - 1) * 2 - 1);
  const onZig = (x, y) => { const c = FRONT - dOf(x, y); return c > .2 && c < CLIFF && Math.abs(tOf(x, y) - zig(c)) < .55; };
  const onStair = (x, y) => Math.abs(tOf(x, y) - STAIR_T) < .75;
  function cliffH(x, y, c) {
    const t = tOf(x, y), ledge = inCove(t) ? 1.4 : .25;
    if (c < ledge) return .15;
    const u = clamp((c - ledge) / (CLIFF - ledge), 0, 1);
    let h = .15 + (CTOP - .15) * Math.pow(u, 1.15) + (noise(x * .8, y * .8) - .5) * .7 * Math.sin(u * Math.PI);
    if (onZig(x, y)) h = Math.floor(h / .22) * .22;
    return h;
  }
  const edgeOf = (x, y) => ((Math.abs(x) / 13.4) ** 4 + (Math.abs(y) / 13.4) ** 4) ** .25;
  function H(x, y) {
    const h = H0(x, y), d = dOf(x, y);
    if (h <= CTOP || d > FRONT) return h;
    // the high ground rolls off toward the island's sides instead of ending in a floating plate
    return CTOP + (h - CTOP) * (1 - ease(clamp((edgeOf(x, y) - .66) / .3, 0, 1)) * .9) - ease(clamp((edgeOf(x, y) - .8) / .2, 0, 1)) * 1.6;
  }
  function H0(x, y) {
    const d = dOf(x, y);
    if (d > FRONT + .9) return WL;
    if (d > FRONT) return lerp(.15, WL, ease((d - FRONT) / .9)); // a pebble foreshore
    const c = FRONT - d;
    if (c < CLIFF) return cliffH(x, y, c);
    const v = (c - CLIFF) / BAND, k = Math.min(TOPK, Math.floor(v)), f = v - Math.floor(v);
    if (k >= TOPK) return LV(TOPK);
    if (onStair(x, y)) return f < .4 ? LV(k - 1) + Math.floor(f / .4 * 5) / 5 * RISE : LV(k);
    if (f < .14 && k > 0) return lerp(LV(k - 1), LV(k), ease(f / .14));
    return LV(k);
  }
  // a point on terrace k (inset 0 = its front edge, 1 = its back) at position t along the rim
  function at(k, t, inset = .6) {
    const target = FRONT - CLIFF - BAND * (k + inset);
    let d = target;
    for (let n = 0; n < 4; n++) { const x = (d + t) / 2, y = (d - t) / 2; d = target - (dOf(x, y) - (x + y)); }
    return [(d + t) / 2, (d - t) / 2];
  }
  // a point on the cliff/shore at distance c in from the waterline
  function atC(c, t) {
    const target = FRONT - c;
    let d = target;
    for (let n = 0; n < 4; n++) { const x = (d + t) / 2, y = (d - t) / 2; d = target - (dOf(x, y) - (x + y)); }
    return [(d + t) / 2, (d - t) / 2];
  }

  const WHITE = [244, 241, 234], BLUE = [38, 94, 178], DEEP = [26, 70, 150], SEA = [[18, 58, 112], [26, 82, 140], [40, 108, 164], [70, 140, 186]];
  const PASTEL = [[232, 186, 128], [236, 170, 146], [226, 214, 170], [214, 160, 150]];
  const ROCK = [[168, 82, 58], [196, 146, 102], [96, 86, 88], [62, 54, 58], [178, 112, 80]];

  function ground() {
    terrain({
      x0: -14, x1: 14, y0: -14, y1: 14, inside: (x, y) => ISL(x, y) && dOf(x, y) <= FRONT + .9, h: H,
      skirt: { bottom: -3, fray: true, band: (zz, z, x, y) => (zz > 3.3 ? [200, 172, 140] : zz > 2 ? [160, 76, 56] : zz > 1 ? [112, 92, 88] : [66, 58, 62]) },
      paint(x, y, z, nx, ny, nz, ix, iy) {
        const d = dOf(x, y), t = tOf(x, y), c = FRONT - d;
        PX.curTag = c < CLIFF && !(inCove(t) && c < 1.4) && c > .25 ? (onZig(x, y) ? tagOf('stair') : tagOf('caldera')) : 0;
        if (z < .1) return tone(ramp([120, 108, 100]), 2.3 + (hash(ix, iy) - .5) * 1.2, ix, iy); // shore pebbles
        if (c < CLIFF && !(inCove(t) && c < 1.4) && c > .25) {
          if (onZig(x, y)) return tone(ramp([236, 230, 218]), 3 + (((z / .22) | 0) % 2 ? -.7 : .1), ix, iy);
          // the caldera wall: dark lava low down, rust and brown in the middle, pale pumice at the top
          const sz = z + (noise(x * .35 + y * .35, z * .6) - .5) * 1.4;
          const c0 = sz < 1.2 ? [66, 58, 62] : sz < 2.0 ? [112, 92, 88] : sz < 3.3 ? [160, 76, 56] : sz < 4.1 ? [124, 70, 58] : [208, 180, 146];
          if (nz > .62 && hash(ix >> 1, iy >> 1) > .9) return tone(ramp([108, 120, 76]), 2.4, ix, iy); // scrub
          return tone(ramp(c0), level(nx, ny, nz) + .25 + (noise(x * 2.2, z * 5) - .5) * 1.1, ix, iy);
        }
        if (nz < .6) return tone(ramp([200, 172, 140]), level(nx, ny, nz) + (hash(ix, iy) - .5) * .5, ix, iy); // terrace risers of pumice stone
        const u = (c - CLIFF) / BAND, k = Math.floor(u), f = u - k;
        // pools on two terraces
        if ((k === 1 && Math.abs(t + 7.4) < 1.1 && f > .4 && f < .82) || (k === 3 && Math.abs(t - 8.6) < 1.2 && f > .4 && f < .82)) {
          PX.TK.k = K.WATER;
          return tone(ramp([66, 186, 200]), 2.7 + noise(x * 2, y * 2) * .5, ix, iy);
        }
        if (onStair(x, y) || (c < 1.4)) return tone(ramp([238, 234, 226]), 3.2 + (((z * 5) | 0) % 2 ? -.5 : 0), ix, iy);
        PX.TK.k = K.ROAD;
        if (hash(Math.floor((t + 50) / 3.2), k + 7) > .74) { // terracotta courtyard
          const fx = (t + 50) / .5, fy = d / .5;
          return tone(ramp([212, 126, 88]), 2.8 + ((fx % 1 < .1 || fy % 1 < .1) ? -.9 : 0), ix, iy);
        }
        // whitewashed lane, flagstones outlined in grey
        const fx = (t + 50) / 1.1 + (Math.floor(d / .8) & 1) * .5, fy = d / .8;
        const joint = (fx % 1) < .07 || (fy % 1) < .09;
        return tone(ramp([240, 237, 230]), joint ? 2.5 : 3.3, ix, iy, .4);
      },
    });
    PX.curTag = 0;
    // the caldera sea, with a cut-away face at the island edge
    terrain({
      x0: -14, x1: 14, y0: -14, y1: 14, inside: (x, y) => ISL(x, y) && dOf(x, y) > FRONT + .9, h: () => WL, k: K.WATER,
      skirt: { bottom: -3, band: zz => (zz > WL - 1.3 ? [24, 70, 128] : zz > WL - 1.6 ? [40, 46, 60] : ROCK[3]) },
      paint(x, y, z, nx, ny, nz, ix, iy) {
        const v = .2 + clamp((dOf(x, y) - FRONT - .9) / 4, 0, 1) * .25 + (noise(x * .45, y * 1.1) - .5) * .45 + (dOf(x, y) < FRONT + 1.5 ? .5 : 0);
        return rgb(...SEA[clamp(Math.floor(v * 4 + PX.bay(ix, iy) * .7), 0, 3)]);
      },
    });
  }

  // a barrel vault along x on top of a house
  function vault(x0, x1, y0, y1, z, c) {
    const r = (y1 - y0) / 2, yc = (y0 + y1) / 2, rp = ramp(c), s = PX.step();
    for (let a = 0; a <= Math.PI + 1e-6; a += s / r) {
      const ny = Math.cos(a), nz = Math.sin(a), y = yc + ny * r, zz = z + nz * r * .8;
      for (let x = x0; x <= x1; x += s) plotL(x, y, zz, rp, level(0, ny, nz) + (hash(x * 7 | 0, a * 9 | 0) > .93 ? -.5 : 0), nz > .6 ? F.UP : F.LEFT, K.SOLID);
    }
    for (let a = 0; a <= Math.PI + 1e-6; a += s / r) for (let q = 0; q <= r; q += s) plotL(x1, yc + Math.cos(a) * q, z + Math.sin(a) * q * .8, rp, level(1, 0, 0) + .2, F.RIGHT, K.SOLID);
  }
  function cubeHouse(x, y, w, dpt, z0, z1, seed, o = {}) {
    const c = o.color || (hash(seed, 5) > .78 ? PASTEL[(hash(seed, 6) * 4) | 0] : WHITE);
    const x0 = x - w / 2, x1 = x + w / 2, y0 = y - dpt / 2, y1 = y + dpt / 2;
    box(x0, y0, z0, x1, y1, z1, c, { tex: (a, z) => (hash(a * 9 | 0, z * 9 | 0) > .97 ? -.45 : 0), top: [242, 239, 232] });
    // rounded parapet lip
    box(x0, y1 - .12, z1, x1, y1, z1 + .16, c); box(x1 - .12, y0, z1, x1, y1, z1 + .16, c);
    if (o.vault !== false && hash(seed, 7) > .55) vault(x0 + .1, x1 - .1, y0 + .1, y1 - .1, z1, c);
    // a blue door and small blue-shuttered windows on whichever walls show
    const dc = hash(seed, 8) > .3 ? BLUE : hash(seed, 9) > .5 ? [62, 140, 120] : [168, 60, 56];
    const groundZ = o.door != null ? o.door : z0;
    paint('y', y1, x - .32, x + .32, groundZ, groundZ + 1.25, dc, (a, z) => (z > groundZ + 1.0 && Math.hypot(a - x, z - (groundZ + 1.0)) > .32 ? null : (Math.abs(a - x) < .03 ? -.8 : 0)), { off: .03 });
    if (w > 1.6) windowAt('y', y1, x0 + .42, groundZ + .65, .34, .5, { frame: c, glass: [40, 54, 78], shutters: dc, sill: false, p: .85 });
    if (hash(seed, 10) > .35) windowAt('x', x1, y, groundZ + .65, .36, .52, { frame: c, glass: [40, 54, 78], shutters: dc, sill: false, p: .85, arch: hash(seed, 11) > .5 ? 'round' : undefined });
    if (z1 - z0 > 2.6) windowAt('x', x1, y - .35, z1 - 1.0, .32, .45, { frame: c, glass: [40, 54, 78], sill: false, p: .5 });
    if (hash(seed, 12) > .6) { box(x0 + .25, y0 + .3, z1, x0 + .55, y0 + .6, z1 + .55, c); box(x0 + .2, y0 + .25, z1 + .55, x0 + .6, y0 + .65, z1 + .62, c); }
    // bougainvillea spilling down a corner
    if (hash(seed, 13) > .62) for (let n = 0; n < 14; n++) sphere(x1 + .05, y1 - .1 - hash(n, seed) * .6, z1 - hash(n + 3, seed) * 1.4, .14 + hash(n, 2) * .08, hash(n, seed + 1) > .25 ? [200, 40, 128] : [70, 120, 64], 'leaf');
    if (o.lit !== false) {
      // a small wall lantern by the door: after dark the whole cliff twinkles
      const id = emitter([255, 206, 130], 'lamp');
      withEmit(id, () => KIT.withKindDo(K.GLASS, () => sphere(x + .5, y1 + .06, groundZ + 1.4, .07, [240, 226, 190], 'solid')));
      KIT.light(x + .5, y1 + .4, groundZ + 1.45, 1.9, [255, 196, 120], .75);
    }
  }

  function church(k, t) {
    const [cx, cy] = at(k, t, .55), z = LV(k);
    box(cx - 1.3, cy - 1.3, LV(k - 1), cx + 1.3, cy + 1.3, z + 2.3, WHITE, { tex: 'plaster' });
    paint('y', cy + 1.3, cx - .42, cx + .42, z, z + 1.5, [70, 52, 42], (a, zz) => (zz > z + 1.1 && Math.hypot(a - cx, zz - (z + 1.1)) > .42 ? null : 0), { off: .03 });
    paint('y', cy + 1.3, cx - .6, cx + .6, z + 1.7, z + 2.0, [222, 210, 180], () => 0, { off: .03 });
    cylinder(cx, cy, z + 2.3, z + 2.85, 1.0, WHITE);
    for (let a = 0; a < 6.283; a += .785) windowAt('y', cy + Math.sin(a) * .01, cx, z + 2.4, .01, .01, { emit: false, frame: false, sill: false });
    revolve(cx, cy, [[z + 2.85, 1.12], [z + 3.2, 1.08], [z + 3.55, .92], [z + 3.85, .62], [z + 4.0, .28], [z + 4.05, 0]], BLUE, { tex: (a, zz) => (Math.abs(((a * 1.1) % 1 + 1) % 1 - .5) < .06 ? -.6 : 0) });
    cylinder(cx, cy, z + 4.02, z + 4.35, .16, WHITE);
    capsule([cx, cy, z + 4.35], [cx, cy, z + 4.95], .04, .04, [236, 226, 196], 'solid');
    capsule([cx, cy - .2, z + 4.75], [cx, cy + .2, z + 4.75], .035, .035, [236, 226, 196], 'solid');
    // the bell wall beside it: two arched openings below, one above, bells hanging in them
    const bx = cx + 2.0, by = cy - .2, bz = LV(k);
    box(bx - .35, by - 1.1, LV(k - 1), bx + .35, by + 1.1, bz + 3.1, WHITE, { tex: 'plaster' });
    tri([bx + .35, by - 1.1, bz + 3.1], [bx + .35, by + 1.1, bz + 3.1], [bx + .35, by, bz + 3.9], WHITE, { L: level(1, 0, 0) });
    quad([bx - .35, by - 1.1, bz + 3.1], [.7, 0, 0], [0, 1.1, .8], WHITE); quad([bx - .35, by + 1.1, bz + 3.1], [.7, 0, 0], [0, -1.1, .8], WHITE);
    const holes = [[by - .5, bz + 1.55], [by + .5, bz + 1.55], [by, bz + 2.75]];
    for (const [hy, hz] of holes) {
      paint('x', bx + .35, hy - .3, hy + .3, hz - .55, hz + .3, [52, 56, 74], (a, zz) => (zz > hz && Math.hypot(a - hy, zz - hz) > .3 ? null : .4), { off: .02 });
      sphere(bx + .36, hy, hz - .12, .17, [176, 132, 64], 'solid');
    }
    capsule([bx + .1, by, bz + 3.9], [bx + .1, by, bz + 4.45], .04, .04, [236, 226, 196], 'solid');
    capsule([bx + .1, by - .18, bz + 4.28], [bx + .1, by + .18, bz + 4.28], .035, .035, [236, 226, 196], 'solid');
    return { cx, cy, z };
  }

  let mill = null, millT = null, millPhase = 0, gust = 0;
  function windmill(k, t) {
    const [x, y] = at(k, t, .45), z = LV(k);
    revolve(x, y, [[z, 1.15], [z + 3.6, .98]], WHITE, { tex: 'plaster' });
    door('x', x + 1.1, y, .5, 1.15, [96, 66, 46], { arch: true, frame: WHITE });
    windowAt('x', x + 1.02, y + .2, z + 2.3, .3, .42, { frame: WHITE, glass: [40, 50, 70], sill: false });
    cone(x, y, z + 3.6, z + 4.85, 1.12, .12, [150, 112, 74], { tex: 'wood' });
    mill = { x: x + 1.15, y, z: z + 3.9 };
  }

  let houses = [];
  function build() {
    ground();
    houses = [];
    // rows of cave houses, one row per terrace; leave room for the stair, church and windmill
    for (let k = 0; k <= TOPK; k++) {
      let t = -15 + hash(k, 1) * 1.4;
      while (t < 15) {
        const w = 1.5 + hash(k, t * 3 | 0) * 1.3;
        const skip = Math.abs(t - STAIR_T) < w / 2 + .9 || (k === 1 && Math.abs(t + 3.2) < 4.4) || (k === TOPK && t > 4) || (k === 1 && Math.abs(t + 7.4) < 2.3) || (k === 3 && Math.abs(t - 8.6) < 2.4) || (k === TOPK && Math.abs(t + 1) < 2.2);
        const [x, y] = at(k, t, .6);
        if (!skip && edgeOf(x, y) < .72 && edgeOf(x + 1, y + 1) < .78 && hash(k * 13, t * 7 | 0) > .22) {
          const top = LV(k) + 1.6 + hash(k, t * 5 | 0) * 1.1 + (k === TOPK ? .6 : 0);
          houses.push([x, y, w, 1.8, k === 0 ? LV(0) - 1.3 : LV(k - 1), top, k * 100 + (t * 10 | 0), LV(k)]);
        }
        t += w + .8 + hash(k, t * 11 | 0) * 1.9;
      }
    }
    // draw back to front so overhangs settle cleanly
    houses.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1]));
    tagged('houses', () => { for (const h of houses) cubeHouse(h[0], h[1], h[2], h[3], h[4], h[5], h[6], { door: h[7] }); });
    tagged('church', () => church(1, -3.2));
    // a second chapel with a small blue dome further along the rim
    tagged('church', () => { const [x, y] = at(3, 4.8, .55); box(x - .9, y - .9, LV(2), x + .9, y + .9, LV(3) + 1.7, WHITE); revolve(x, y, [[LV(3) + 1.7, .78], [LV(3) + 2.1, .7], [LV(3) + 2.45, .42], [LV(3) + 2.6, 0]], BLUE); capsule([x, y, LV(3) + 2.6], [x, y, LV(3) + 3.0], .03, .03, [236, 226, 196], 'solid'); });
    tagged('windmill', () => windmill(TOPK, 7.6));
    // cypresses and a fig on the rim
    cypress(...at(TOPK, -1.2, .5), 3.4, .5, [56, 84, 58], 3);
    cypress(...at(TOPK, -.2, .3), 2.6, .42, [56, 84, 58], 9);
    bush(...at(0, -11, .5), .7, [74, 112, 64], 5, [206, 44, 132]);
    // a taverna on the cove ledge, its blue tables at the water
    { const [x, y] = atC(1.05, -7.6); cubeHouse(x, y, 1.6, 1.2, .15, 1.8, 901, { door: .15, vault: false }); }
    for (const tt of [-5.6, -4.4, -3.2]) { const [x, y] = atC(.7, tt); box(x - .25, y - .25, .6, x + .25, y + .25, .7, BLUE); capsule([x, y, .15], [x, y, .6], .05, .05, BLUE, 'solid'); }
    // lanterns along the rim lane
    for (const t of [-9, -3.8, 5]) { const [x, y] = at(TOPK, t, .12); lamp(x, y, 2.2, { iron: [44, 44, 50], r: 2.6 }); }
    // fishing boats pulled up in the cove below
    for (const [t, c] of [[-6, [36, 92, 176]], [-4.3, [200, 70, 56]]]) {
      const [x, y] = atC(-.55, t);
      for (let s = -1.1; s <= 1.1; s += .1) sphere(x + s * .7, y - s * .7, WL + .15 + Math.abs(s) ** 3 * .25, .3 * (1 - (s / 1.25) ** 2) + .06, hash(s * 10 | 0, 1) > .5 ? WHITE : c, 'solid');
    }
  }

  /* ---------- what moves ---------- */
  let walkers = null;
  function life(t) {
    if (!walkers) {
      const lane = [], stair = [];
      for (let q = -12; q <= 12; q += .8) { const [x, y] = at(TOPK, q, .2); lane.push([x, y, H(x, y)]); }
      for (let c = .5; c < CLIFF; c += .22) { const [x, y] = atC(c, zig(c)); stair.push([x, y, H(x, y)]); }
      for (let k = 0; k <= TOPK; k++) for (const f of [.2, .5, .8]) { const [x, y] = at(k, STAIR_T, f); stair.push([x, y, H(x, y)]); }
      const low = [];
      for (let q = -10; q <= -2.4; q += .6) { const [x, y] = atC(.7, q); low.push([x, y, .15]); }
      walkers = { crowd: LIFE.crowd([path(lane), path(lane), path(low)], 11, { pace: .45, lane: .5, seed: 21 }), stair: path(stair) };
    }
    walkers.crowd.draw(t);
    // a donkey plods up and down the stair with its driver
    const q = walkers.stair.pingpong(t * .55);
    tagged('donkey', () => donkey(q[0], q[1], q[2], t, KIT.screenDir(q[3], q[4])));
    const q2 = walkers.stair.pingpong(t * .55 - .9);
    KIT.person(q2[0], q2[1], q2[2], KIT.palette(77, { coat: [236, 232, 220], hat: [220, 196, 140] }), Math.floor(t * 6), KIT.screenDir(q2[3], q2[4]));
    // windmill sails turn with the wind
    if (mill) {
      const dtm = millT == null ? 0 : Math.min(.2, Math.max(0, t - millT));
      millT = t; gust *= Math.exp(-dtm * .45); millPhase += dtm * (.35 + WX.V.wind * .12 + gust * 3);
      const spin = millPhase, R = 2.3, wood = ramp([130, 100, 70]), canvas = [244, 238, 224];
      for (let n = 0; n < 6; n++) {
        const a = spin + n * Math.PI / 3, ca = Math.cos(a), sa = Math.sin(a);
        line([mill.x, mill.y, mill.z], [mill.x, mill.y + ca * R, mill.z + sa * R], wood[1], K.ACTOR);
        const a2 = a + .32;
        tri([mill.x, mill.y + ca * .45, mill.z + sa * .45], [mill.x, mill.y + ca * R, mill.z + sa * R], [mill.x, mill.y + Math.cos(a2) * R * .9, mill.z + Math.sin(a2) * R * .9], canvas, { k: K.SAIL, L: 2.8 });
      }
      sphere(mill.x + .05, mill.y, mill.z, .16, [110, 84, 60], 'solid');
    }
    // a sloop crosses the caldera
    const span = 40, s = ((t * .7) % span) - 20;
    const [bx, by] = atC(-2.6, s);
    if (ISL(bx + .8, by + .8) && ISL(bx - .8, by - .8)) {
      for (let u = -1.2; u <= 1.2; u += .12) sphere(bx + u * .72, by - u * .72, WL + .18 + (u > .7 ? (u - .7) * .3 : 0), .28 * (1 - (u / 1.35) ** 2) + .05, [246, 244, 238], 'solid');
      line([bx, by, WL + .3], [bx, by, WL + 3.4], rgb(200, 196, 190), K.ACTOR);
      tri([bx + .1, by - .1, WL + .55], [bx + .1, by - .1, WL + 3.3], [bx - 1.05, by + 1.05, WL + .6], [250, 248, 242], { k: K.SAIL, L: 2.9 });
      tri([bx + .1, by - .1, WL + 3.2], [bx + .1, by - .1, WL + .7], [bx + .95, by - .95, WL + .55], [236, 232, 224], { k: K.SAIL, L: 1.9 });
    }
  }
  function donkey(x, y, z, t, dir) {
    PX.project(x, y, z);
    const bx = Math.round(PX.P.sx), by = Math.round(PX.P.sy), d = PX.P.d + .04, c = ramp([128, 110, 96]), step = Math.floor(t * 6) & 1;
    for (let c2 = -2; c2 <= 2; c2++) for (let r = 2; r <= 3; r++) KIT.dot(bx + c2, by - r, d, c[r === 3 ? 3 : 2]);
    KIT.dot(bx - 2 + step, by - 1, d, c[1]); KIT.dot(bx + 2 - step, by - 1, d, c[1]); KIT.dot(bx - 1, by - 1 + step, d, c[1]); KIT.dot(bx + 1, by - 1, d, c[1]);
    KIT.dot(bx + 3 * dir, by - 4, d, c[3]); KIT.dot(bx + 3 * dir, by - 3, d, c[2]); KIT.dot(bx + 4 * dir, by - 3, d, c[1]);
    KIT.dot(bx + 3 * dir, by - 5, d, c[1]); KIT.dot(bx + 2 * dir, by - 5, d, c[1]);
    KIT.dot(bx, by - 4, d, rgb(176, 52, 46)); KIT.dot(bx - dir, by - 4, d, rgb(220, 180, 70)); // a saddle blanket
    KIT.contact(x, y, z, 3, 1);
  }

  CITIES.register({
    landmarks: LMK,
    alt: "圣托里尼",
    blurb: "Oia on the caldera rim: whitewashed cave houses stacked on pumice terraces above a cliff of red and black lava, the blue-domed church and its bell wall, a windmill turning in the wind, and a donkey on the zigzag stair down to the cove.",
    id: 'santorini', name: 'Santorini', native: 'Σαντορίνη', country: 'Greece', lat: 36.4618, lon: 25.3753,
    note: 'Oia · Blue Domes · Windmill', birds: 'white',
    skyTint: [70, 150, 210], hazeColor: [236, 214, 196],
    camera: { S: 8.6, cx: .5, cy: .5, lift: 18, near: 13, far: -12 },
    layout: { phoneTop: 45, webLeft: 63, webTop: 4 },
    signature: { code: 0, temp: 16, feels: 15, hum: 66, clouds: 8, wind: 5, dir: 330, m: 16 * 60 + 52, rise: 7 * 60 + 13, set: 17 * 60 + 9, note: 'Sunset from the Oia rim', season: 'autumn' },
    build, life,
    react(id) { if (id === 'windmill') gust = 1; },
  });
})();
