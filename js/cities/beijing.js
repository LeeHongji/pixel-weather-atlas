'use strict';
/* Beijing — the Temple of Heaven over a hutong in the first snow: the round Hall of Prayer for Good Harvests on
   its white marble terrace, a red wall with yellow glazed coping and a gate, and outside it grey courtyard
   houses, bicycles, a cabbage tricycle, old men airing their birds and a flock of whistling pigeons.

   What it is made of:
   - Qiniandian (1420, rebuilt after the 1889 fire): a round timber hall, 38 m to the top of its gilded finial and
     about 32 m across. Three round roofs of deep-blue glazed tiles step in (eaves ~1 : .83 : .66); the lower two
     are skirts round a drum, the top one a tall cone. Under each eave: rafter ends painted blue and green, bracket
     sets and beams in blue-green-gold. The ground storey is a ring of red columns with lattice doors (12 bays).
     It stands on the Altar of Prayer for Grain: three round tiers of white marble with carved balustrades, a
     dragon-head spout under the posts, and stairways whose pairs of flights flank a carved ramp, the imperial way.
     The terrace is drawn smaller against the hall than it is (its lowest tier is ~90 m across), and the wall low,
     so that the stairs show over it.
   - Imperial walls: red plaster on a stone plinth, a grey-green cornice, yellow glazed tiles on the coping.
   - Hutong: one-storey courtyard houses of grey brick under grey tiled roofs with a raised ridge and curled ends;
     timber fronts into the courtyard (red columns, paper lattice windows, painted eaves); the gate in the
     south-east corner with red lacquered doors, door studs, stone drums and a pair of red lanterns; a persimmon
     tree whose orange fruit stays on the bare branches into winter; a moon gate into a side garden.
   - Life: pigeon flocks circling over the roofs (bamboo whistles on their tails), bicycles against the walls, a
     flatbed tricycle of winter cabbages, old men with bird cages under a bare locust tree, chimney smoke. */
(function () {
  const LMK = [
    { id: 'qiniandian', name: 'Hall of Prayer for Good Harvests', local: '祈年殿', stat: '38 m · 1420', text: 'Its blue glazed tiles are the colour of heaven; inside, 28 wooden pillars stand for the 4 seasons, the 12 months and the 12 double-hours of the day.' },
    { id: 'altar', name: 'Altar of Prayer for Grain', local: '祈谷坛', stat: 'three tiers of marble', text: 'The carved stone slab between the flights of stairs is the imperial way, kept for the emperor alone.' },
    { id: 'wall', name: 'Red walls, yellow tiles', local: '红墙黄瓦', stat: 'imperial colours', text: 'Red walls under yellow glazed tiles mark imperial ground; yellow was the emperor’s colour.' },
    { id: 'siheyuan', name: 'Siheyuan', local: '四合院', stat: 'courtyard houses', text: 'Four houses round a courtyard, the main one facing south; the gate opens in the south-east corner.' },
    { id: 'persimmon', name: 'Persimmon tree', local: '柿子树', stat: 'fruit into winter', text: 'Shi, persimmon, sounds like shi, affairs: the fruit wishes that all things go as you hope.' },
    { id: 'hutong', name: 'Hutong', local: '胡同', stat: 'lanes since the Yuan', text: 'The lanes between courtyard houses; many have kept their names since the Yuan, Ming and Qing dynasties.' },
    { id: 'pigeons', name: 'Pigeon whistles', local: '鸽哨', stat: 'flocks over the roofs', text: 'Bamboo whistles tied to the tail feathers make a circling flock hum over the old city.' },
  ];
  const tagOf = id => LMK.findIndex(l => l.id === id) + 1;
  const tagged = (id, fn) => PX.withTag(tagOf(id), fn);

  const { F, K, ramp, rgb, level, hash, noise, fbm, clamp, lerp, tone, plotL, slab, box, quad, revolve, cylinder, sphere, capsule, line, terrain, emitter, withEmit, project, P, step } = PX;
  const { light, person, path, screenDir, contact, dot } = KIT;
  const VX = PX.R2 * PX.KZ, TAU = Math.PI * 2;
  const fr = v => ((v % 1) + 1) % 1;

  /* ---------- materials ---------- */
  const BLUE = [62, 102, 190], BLUE_D = [40, 66, 138], RED = [186, 52, 42], RED_D = [140, 36, 34], GOLD = [240, 194, 88];
  const GREEN = [54, 144, 114], CAI = [62, 106, 186], MARBLE = [236, 232, 222], MARBLE_D = [206, 202, 194], YELLOW = [232, 176, 54];
  const BRICK = [176, 174, 170], BRICK_D = [146, 146, 146], TILE = [138, 142, 154], TILE_D = [104, 108, 120], PILLAR = [168, 44, 38];
  const PAPER = [240, 226, 194], PAVE = [176, 172, 164], LANE = [170, 164, 156], STONE = [216, 210, 198], DARK = [44, 38, 40];

  /* ---------- the plan ---------- */
  // the precinct is the back quadrant, closed by a red wall whose two arms meet at (XW, XW) toward the camera
  const HX = -6.2, HY = -6.2;                                    // the hall's axis
  const TIERS = [[6.4, 0, .6], [5.75, .6, 1.2], [5.1, 1.2, 1.8]];  // terrace: radius, bottom, top
  const ZT = 1.8, XW = 2.8, WH = 1.22;                           // terrace top; the wall faces; the wall under its coping
  const GX = .2;                                                 // the gate in the south arm, off the stair axis so the stairs show
  const ISL = (x, y) => (Math.abs(x) / 13.2) ** 4 + (Math.abs(y) / 13.2) ** 4 <= 1 - (noise(x * .7 + 2, y * .7) - .5) * .05;
  // courtyard houses: north at -y; the gate in the south-east corner opens south (+y) or east (+x)
  const BLOCKS = [
    { x0: -11.9, y0: 4.0, x1: -6.9, y1: 9.7, gate: 'S', seed: 1, coop: true },
    { x0: -6.5, y0: 4.0, x1: -1.5, y1: 9.7, gate: 'S', seed: 2, tree: 'jujube' },
    { x0: 4.0, y0: -11.9, x1: 9.7, y1: -6.9, gate: 'E', seed: 3, tree: 'jujube', solar: true },
    { x0: 4.0, y0: -6.5, x1: 9.7, y1: -1.5, gate: 'E', seed: 4, moon: true },
    { x0: 5.2, y0: 5.2, x1: 10.3, y1: 10.3, gate: 'S', seed: 5, tree: 'persimmon' },
  ];
  const inBlock = (x, y) => BLOCKS.find(b => x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1);

  /* ---------- painters ---------- */
  // Q is the scratch a painter fills: ramp, level offset, kind, emitter, dither
  const Q = { rp: null, L: 0, k: 0, e: 0, d: .7 };
  const set = (rp, L, k = K.SOLID, e = 0, d = .7) => { Q.rp = rp; Q.L = L; Q.k = k; Q.e = e; Q.d = d; return true; };
  // a surface of revolution painted sample by sample: fn(a, z, r, j, t) fills Q and returns true to plot
  function lathe(cx, cy, prof, fn, noCull) {
    const s = step();
    for (let j = 0; j < prof.length - 1; j++) {
      const z0 = prof[j][0], r0 = prof[j][1], z1 = prof[j + 1][0], r1 = prof[j + 1][1];
      const dz = z1 - z0, dr = r1 - r0, sl = Math.hypot(dz, dr) || 1e-3, nr = dz / sl, nz = -dr / sl;
      const nt = Math.max(1, Math.ceil(sl / s));
      for (let q = 0; q <= nt; q++) {
        const t = q / nt, z = z0 + dz * t, r = r0 + dr * t, da = r > 1e-3 ? s / r : 7;
        for (let a = -Math.PI; a < Math.PI; a += da) {
          const ca = Math.cos(a), sa = Math.sin(a), nx = ca * nr, ny = sa * nr;
          if (!noCull && (nx + ny) * VX + nz * .5 < -.08) continue;
          if (!fn(a, z, r, j, t)) continue;
          PX.curEmit = Q.e;
          plotL(cx + ca * r, cy + sa * r, z, Q.rp, level(nx, ny, nz) + Q.L, nz > .6 ? F.UP : F.ROUND, Q.k, Q.d);
        }
      }
    }
    PX.curEmit = 0;
  }
  // a flat ring r0..r1 at height z, painted per sample
  function ring(cx, cy, r0, r1, z, fn) {
    const s = step();
    for (let r = Math.max(r0, s * .5); r <= r1 + 1e-6; r += s) {
      const da = s / r;
      for (let a = -Math.PI; a < Math.PI; a += da) {
        if (!fn(a, r)) continue;
        PX.curEmit = Q.e;
        plotL(cx + Math.cos(a) * r, cy + Math.sin(a) * r, z, Q.rp, 3.4 + Q.L, F.UP, Q.k, Q.d);
      }
    }
    PX.curEmit = 0;
  }
  // a vertical face painted per sample: axis 'y' = plane y = at facing +y, 'x' = plane x = at facing +x
  function face(axis, at, a0, a1, z0, z1, fn) {
    const s = step(), base = axis === 'y' ? level(0, 1, 0) : level(1, 0, 0), f = axis === 'y' ? F.LEFT : F.RIGHT;
    for (let a = a0; a <= a1 + 1e-6; a += s) for (let z = z0; z <= z1 + 1e-6; z += s) {
      if (!fn(a, z)) continue;
      PX.curEmit = Q.e;
      if (axis === 'y') plotL(a, at, z, Q.rp, base + Q.L, f, Q.k, Q.d); else plotL(at, a, z, Q.rp, base + Q.L, f, Q.k, Q.d);
    }
    PX.curEmit = 0;
  }
  // a tiled roof plane p0 + u*U + v*V (U along the eave, V up the slope): tube tiles shed snow, the channels hold it
  function tiles(p0, U, V, color, o = {}) {
    const n = PX.normalOf(p0, [p0[0] + U[0], p0[1] + U[1], p0[2] + U[2]], [p0[0] + V[0], p0[1] + V[1], p0[2] + V[2]]);
    const rp = ramp(color), lu = Math.hypot(...U), lv = Math.hypot(...V), s = step() * .9, du = s / lu, dv = s / lv;
    const L0 = level(n[0], n[1], n[2]), fc = n[2] > .6 ? F.UP : n[1] > Math.abs(n[0]) ? F.LEFT : n[0] > .3 ? F.RIGHT : F.ROUND;
    const pitch = o.pitch || .33, ph0 = o.ph || 0;
    for (let u = 0; u <= 1 + 1e-6; u += du) for (let v = 0; v <= 1 + 1e-6; v += dv) {
      if (o.clip && !o.clip(u, v)) continue;
      const a = u * lu, b = v * lv, ph = fr(a / pitch + ph0), tube = ph < .36, seam = !tube && ph < .5;
      let L = L0 + (tube ? .45 : seam ? -.75 : -.05);
      const k = tube || seam ? K.SNOWLESS : K.ROOF;
      if (b < .09) L = L0 + (tube ? .7 : -.6);
      plotL(p0[0] + U[0] * u + V[0] * v, p0[1] + U[1] * u + V[1] * v, p0[2] + U[2] * u + V[2] * v, rp, L, fc, k, .25);
    }
  }

  /* ---------- the ground ---------- */
  function ground(season) {
    const rPave = ramp(PAVE), rStone = ramp(STONE), rLane = ramp(LANE), rCourt = ramp([190, 184, 174]), rPlaza = ramp([178, 170, 160]);
    const lawn = season === 'winter' ? [168, 154, 108] : season === 'autumn' ? [156, 154, 90] : [100, 140, 78];
    const rLawn = ramp(lawn), rLawn2 = ramp(lawn.map(v => v * .86));
    terrain({
      x0: -14, x1: 14, y0: -14, y1: 14, inside: ISL, h: () => 0,
      skirt: { color: [122, 98, 80], lip: [160, 154, 146], bottom: -2.7, fray: true },
      paint(x, y, z, nx, ny, nz, ix, iy) {
        if (x < XW - .4 && y < XW - .4) {                     // the precinct
          const dh = Math.hypot(x - HX, y - HY);
          if (Math.abs(x - HX) < 1.15 && y > HY) {              // the axis walk south
            const rr = Math.floor(y / .5);
            if (fr(y / .5) < .1 || Math.abs(Math.abs(x - HX) - .45) < .04) return tone(rStone, 2.3, ix, iy, .3);
            return tone(rStone, 3.0 + (hash(rr, Math.abs(x - HX) < .45 ? 0 : 1) - .5) * .4, ix, iy, .3);
          }
          if (Math.abs(y - HY) < .6 && x > HX) {                // and east
            if (fr(x / .5) < .1) return tone(rStone, 2.3, ix, iy, .3);
            return tone(rStone, 3.0 + (hash(Math.floor(x / .5), 9) - .5) * .4, ix, iy, .3);
          }
          if (dh > 7.3 && (x < HX - 2.5 || y < HY - 2.5)) {      // lawns under the old cypresses
            PX.TK.k = K.GRASS;
            const m = fbm(x * .5, y * .5);
            return tone(m > .5 ? rLawn : rLawn2, 2.4 + (m - .5) * 1.2 + (hash(ix, iy) - .5) * .6, ix, iy);
          }
          PX.TK.k = K.ROAD;
          // big grey bricks laid on the diagonal, as in the temple courts
          const u = (x + y) / .62, v = (x - y) / .62;
          if (fr(u) < .08 || fr(v) < .08) return tone(rPave, 2.15, ix, iy, .4);
          return tone(rPave, 2.85 + (hash(Math.floor(u), Math.floor(v)) - .5) * .5, ix, iy, .5);
        }
        const b = inBlock(x, y);
        if (b) {                                              // courtyard bricks with a cross path of stone
          const cxm = (b.x0 + b.x1) / 2, cym = (b.y0 + b.y1) / 2;
          if (Math.abs(x - cxm) < .3 || Math.abs(y - cym) < .3) return tone(rStone, 2.9 + (hash(Math.floor(x / .4), Math.floor(y / .4)) - .5) * .4, ix, iy, .3);
          if (fr(x / .38) < .1 || fr(y / .38) < .1) return tone(rCourt, 2.2, ix, iy, .4);
          return tone(rCourt, 2.9 + (hash(Math.floor(x / .38), Math.floor(y / .38)) - .5) * .5, ix, iy, .5);
        }
        PX.TK.k = K.ROAD;
        if (x > XW && y > XW && x < 5.2 && y < 5.2) {           // the little square by the wall corner: herringbone brick
          const u = Math.floor(x / .3), v = Math.floor(y / .3), hb = ((u + v) & 1) ? fr(x / .6) : fr(y / .6);
          if (hb < .1) return tone(rPlaza, 2.2, ix, iy, .4);
          return tone(rPlaza, 2.9 + (hash(u, v) - .5) * .5, ix, iy, .5);
        }
        // the lanes: worn grey paving with patches
        const pt = noise(x * .45, y * .45);
        return tone(rLane, 2.75 + (pt - .5) * .8 + (hash(Math.floor(x * 2), Math.floor(y * 2)) - .5) * .3, ix, iy, .5);
      },
    });
  }

  /* ---------- the Altar of Prayer for Grain ---------- */
  const SOUTH = (a, r) => Math.sin(a) > 0 && Math.abs(r * Math.cos(a)) < 1.14;   // the south stair opening
  const EAST = (a, r) => Math.cos(a) > 0 && Math.abs(r * Math.sin(a)) < .6;      // the east stair opening
  function terrace() {
    const rM = ramp(MARBLE), rMd = ramp(MARBLE_D);
    TIERS.forEach(([R, z0, z1], i) => {
      // the tier wall: a moulded plinth, coursed blocks in a cool shade, a bright projecting lip with its shadow line
      lathe(HX, HY, [[z0, R + .05], [z0 + .08, R + .05], [z0 + .08, R], [z1 - .1, R], [z1 - .1, R + .08], [z1, R + .08]], (a, z) => {
        const h = z - z0;
        if (h < .08) return set(rMd, -.1, K.SOLID, 0, .2);
        if (z > z1 - .1) return set(rM, .45, K.SOLID, 0, .15);
        if (z > z1 - .17) return set(rMd, -.9, K.SOLID, 0, .2);
        return set(rMd, fr(h / .2) < .18 ? -.55 : .05, K.SOLID, 0, .2);
      });
      // the walkway on top: concentric courses of slabs
      const inner = i < 2 ? TIERS[i + 1][0] : 0;
      ring(HX, HY, inner, R + .08, z1, (a, r) => {
        const cr = (R + .08 - r) / .42;
        return set(rM, fr(cr) < .12 ? -.25 : (hash(Math.floor(cr), Math.floor(a * r / .8)) - .5) * .15, K.SOLID, 0, .2);
      });
      balustrade(R + .02, z1);
    });
    stairsSouth(); stairsEast();
  }
  // posts with carved heads, panels with a vase opening, the rail; a dragon-head spout under each post
  function balustrade(R, z) {
    const rM = ramp(MARBLE), rMd = ramp(MARBLE_D), H = .3, n = Math.round(TAU * R / .5);
    lathe(HX, HY, [[z, R - .05], [z + H, R - .05]], (a, zz, r) => {
      if (SOUTH(a, r) || EAST(a, r)) return false;
      const ph = fr((a + Math.PI) * n / TAU), h = zz - z;
      if (h > H - .07) return set(rM, .7, K.SOLID, 0, .1);                                   // the rail
      if (h < .05) return set(rMd, -.7, K.SOLID, 0, .1);
      if (h > .1 && h < H - .1 && Math.abs(ph - .5) < .22 && Math.abs(ph - .5) > .07) return set(rMd, -1.4, K.SOLID, 0, .1); // the vase openings
      return set(rM, .2, K.SOLID, 0, .1);
    });
    for (let k = 0; k < n; k++) {
      const a = k / n * TAU - Math.PI, ca = Math.cos(a), sa = Math.sin(a);
      if ((ca + sa) < -.5 || SOUTH(a, R) || EAST(a, R)) continue;
      const px = HX + ca * (R - .05), py = HY + sa * (R - .05);
      box(px - .045, py - .045, z, px + .045, py + .045, z + H + .08, MARBLE);
      sphere(px, py, z + H + .13, .06, MARBLE, 'solid');
      capsule([HX + ca * (R + .06), HY + sa * (R + .06), z - .12], [HX + ca * (R + .32), HY + sa * (R + .32), z - .16], .05, .035, MARBLE_D, 'solid');
    }
  }
  // a balustrade running down a flight: axis 'x' = in the plane x = at (seen on its +x side), from a0 (top, z1) to a1 (z0)
  function slopeRail(axis, at, a0, a1, z1, z0) {
    const rM = ramp(MARBLE), rMd = ramp(MARBLE_D), H = .3;
    face(axis, at, a0, a1, z0, z1 + H + .02, (a, z) => {
      const zb = z1 - (a - a0) / (a1 - a0) * (z1 - z0), h = z - zb;
      if (h < 0 || h > H) return false;
      const ph = fr((a - a0) / .36);
      if (h > H - .07) return set(rM, .7, K.SOLID, 0, .1);
      if (h < .05) return set(rMd, -.7, K.SOLID, 0, .1);
      if (h > .1 && h < H - .1 && ph > .25 && ph < .75) return set(rMd, -1.4, K.SOLID, 0, .1);
      return set(rM, .2, K.SOLID, 0, .1);
    });
  }
  // the south stairs: on every tier two flights flank the carved ramp, the imperial way
  function stairsSouth() {
    let y = HY + Math.sqrt(TIERS[2][0] ** 2 - 1.14 ** 2) - .02;
    for (let i = 2; i >= 0; i--) {
      const [R, z0, z1] = TIERS[i], run = .72, n = 3, sh = (z1 - z0) / n;
      const ys = Math.max(y, HY + Math.sqrt(R ** 2 - 1.14 ** 2) - .02);
      for (const [xa, xb] of [[HX - 1.0, HX - .36], [HX + .36, HX + 1.0]]) {
        for (let s = 0; s < n; s++) box(xa, ys + run * s / n, z0, xb, ys + run * (s + 1) / n, z1 - sh * s, MARBLE, { tex: (a, zz) => (fr((zz - z0) / sh) > .8 ? .4 : -.7) });
      }
      // the carved ramp: clouds and a dragon in low relief
      quad([HX - .34, ys, z1], [.68, 0, 0], [0, run, -(z1 - z0)], MARBLE, { tex: (u, v) => (noise(u * 9 + i * 3, v * 7) - .5) * 1.6 + (u < .05 || u > .63 ? -.8 : 0) });
      // the sloping side bands and their rails
      for (const xs of [HX - 1.14, HX + 1.0]) {
        quad([xs, ys, z1 + .02], [.14, 0, 0], [0, run, -(z1 - z0)], MARBLE_D, { dL: -.3 });
        slopeRail('x', xs + .07, ys, ys + run, z1 + .02, z0 + .02);
        for (let s = 0; s <= 2; s++) { const yy = ys + run * s / 2, zz = z1 - (z1 - z0) * s / 2; box(xs + .02, yy - .04, zz, xs + .12, yy + .04, zz + .4, MARBLE); }
      }
      y = ys + run;
    }
    // the walk continues as a raised slab of white stone
    box(HX - 1.14, y, -.02, HX + 1.14, XW - .6, .05, STONE, { topTex: (x, yy) => (fr(yy / .5) < .08 ? -.45 : 0) });
  }
  function stairsEast() {
    let x = HX + Math.sqrt(TIERS[2][0] ** 2 - .6 ** 2) - .02;
    for (let i = 2; i >= 0; i--) {
      const [R, z0, z1] = TIERS[i], run = .72, n = 3, sh = (z1 - z0) / n;
      const xs = Math.max(x, HX + Math.sqrt(R ** 2 - .6 ** 2) - .02);
      for (let s = 0; s < n; s++) box(xs + run * s / n, HY - .48, z0, xs + run * (s + 1) / n, HY + .48, z1 - sh * s, MARBLE, { tex: (a, zz) => (fr((zz - z0) / sh) > .8 ? .4 : -.7) });
      quad([xs, HY + .48, z1 + .02], [0, .12, 0], [run, 0, -(z1 - z0)], MARBLE_D);
      slopeRail('y', HY + .54, xs, xs + run, z1 + .02, z0 + .02);
      slopeRail('y', HY - .52, xs, xs + run, z1 + .02, z0 + .02);
      x = xs + run;
    }
    box(x, HY - .6, -.02, XW - .6, HY + .6, .05, STONE, { topTex: (xx) => (fr(xx / .5) < .08 ? -.45 : 0) });
  }

  /* ---------- the Hall of Prayer for Good Harvests ---------- */
  const E = {};
  // a round roof: concave, flat at the eave and steep at the top, the eave lifting a little; tile courses run
  // down the slope and merge as it narrows; snow lies in the channels and the tube tiles stay blue
  function roofRing(Re, ze, Rt, zt) {
    const N = 28, prof = [], sweep = .1;
    for (let k = 0; k <= N; k++) {
      const u = k / N;
      prof.push([ze + (zt - ze) * (.4 * u + .6 * u * u) + sweep * Math.max(0, 1 - u / .14) ** 2, lerp(Re, Rt, u)]);
    }
    const len = Math.hypot(Re - Rt, zt - ze) * 1.06, rB = ramp(BLUE), nT = Math.round(TAU * Re / .36 / 4) * 4;
    lathe(HX, HY, prof, (a, z, r, j, t) => {
      const u = (j + t) / N, d = u * len, n = r < Re * .45 ? nT / 4 : r < Re * .7 ? nT / 2 : nT;
      const ph = fr((a + Math.PI) * n / TAU), tube = ph < .38, seam = !tube && ph < .5;
      if (d < .11) return set(rB, tube ? .75 : -.45, tube ? K.SNOWLESS : K.ROOF, 0, .2);
      return set(rB, (tube ? .42 : seam ? -.8 : -.05) + (fr(d / .26) < .12 ? -.25 : 0), tube || seam ? K.SNOWLESS : K.ROOF, 0, .25);
    });
  }
  // under the eave edge: the drip tiles, then two rows of painted rafter ends, and a dark soffit behind them
  function fascia(Re, ze, Rin) {
    const rB = ramp(BLUE_D), rG = ramp(GREEN), rC = ramp(CAI), rW = ramp([244, 240, 228]), rGo = ramp(GOLD), rD = ramp([40, 52, 70]);
    const nT = Math.round(TAU * Re / .36 / 4) * 4, nR = Math.round(TAU * Re / .2);
    lathe(HX, HY, [[ze - .3, Re - .06], [ze + .03, Re]], (a, z) => {
      const h = ze + .03 - z, ph = fr((a + Math.PI) * nR / TAU);
      if (h < .09) return set(rB, fr((a + Math.PI) * nT / TAU) < .38 ? .6 : -.4, K.SOLID, 0, .2);
      if (h < .19) return ph < .6 ? set(ph > .22 && ph < .38 ? rGo : rG, .1, K.SOLID, E.eave, .2) : set(rD, -.6, K.SOLID, 0, .2);
      return ph < .6 ? set(ph > .2 && ph < .4 ? rW : rC, 0, K.SOLID, E.eave, .2) : set(rD, -.8, K.SOLID, 0, .2);
    });
    lathe(HX, HY, [[ze - .3, Re - .06], [ze - .42, Rin]], (a) => set(rD, -.4 + (fr((a + Math.PI) * nR / TAU) < .5 ? .3 : 0), K.SOLID, 0, .2), true);
  }
  // a drum between roofs: lattice windows between red posts, a painted beam, bracket sets under the next eave
  function drum(R, z0, z1, bays) {
    const rR = ramp(RED), rRd = ramp(RED_D), rGo = ramp(GOLD), rG = ramp(GREEN), rC = ramp(CAI);
    lathe(HX, HY, [[z0, R], [z1, R]], (a, z) => {
      const h = z - z0, H = z1 - z0, A = a + Math.PI, ph = fr(A * bays / TAU);
      if (h < .1) return set(rG, -.2, K.SOLID, 0, .3);
      if (h > H - .22) { const b = fr(A * bays * 4 / TAU); return b < .5 ? set(Math.floor(A * bays * 4 / TAU) & 1 ? rG : rC, .1, K.SOLID, 0, .2) : set(rGo, -.1, K.SOLID, 0, .2); }
      if (h > H - .4) { const g = Math.abs(fr(A * bays * 2 / TAU) - .5) < .07; return set(g ? rGo : (Math.floor(A * bays * 2 / TAU) & 1) ? rC : rG, g ? .4 : 0, K.SOLID, 0, .2); }
      if (h > H - .48) return set(rGo, 0, K.SOLID, 0, .2);
      if (ph < .1 || ph > .9) return set(rR, .15, K.SOLID, 0, .2);
      // lattice: gold bars on red, lit from inside after dark
      const u = A * R, lat = fr((u + h) / .12) < .3 || fr((u - h) / .12) < .3;
      return set(lat ? rGo : rRd, lat ? -.05 : -.45, K.SOLID, lat ? E.lattice : 0, .2);
    });
  }
  function hallBody(B0) {
    const R = 3.05, rR = ramp(RED), rRd = ramp(RED_D), rGo = ramp(GOLD), rG = ramp(GREEN), rC = ramp(CAI), rP = ramp([210, 130, 80]);
    lathe(HX, HY, [[B0, R], [B0 + 1.92, R]], (a, z) => {
      const h = z - B0, A = a + Math.PI, ph = fr((a - Math.PI / 2) * 12 / TAU + .5), leaf = fr(ph * 4);
      if (h > 1.74) { const b = fr(A * 120 / TAU); return b < .5 ? set((Math.floor(A * 120 / TAU) >> 1) & 1 ? rG : rC, .1, K.SOLID, 0, .2) : set(rGo, -.2, K.SOLID, 0, .2); }
      if (h > 1.56) { const g = Math.abs(fr(ph * 2) - .5) < .06; return set(g ? rGo : Math.floor(ph * 2) ? rC : rG, g ? .5 : 0, K.SOLID, 0, .2); }
      if (h > 1.46) return set(rRd, -.1, K.SOLID, 0, .2);
      if (leaf < .1 || leaf > .92 || h < .07) return set(rRd, -.25, K.SOLID, 0, .2);
      if (h < .44) { const inR = h > .13 && h < .36 && leaf > .22 && leaf < .8, edge = inR && (h < .16 || h > .33 || leaf < .25 || leaf > .77); return set(edge ? rGo : rR, inR ? 0 : -.1, K.SOLID, 0, .2); } // the lower panel
      if (h < .48 || (h > 1.22 && h < 1.26)) return set(rRd, -.1, K.SOLID, 0, .2);
      // the lattice: gold diagonals over warm paper; it glows when the hall is lit
      const u = A * R, lat = fr((u + h) / .13) < .3 || fr((u - h) / .13) < .3;
      return set(lat ? rGo : rP, lat ? -.05 : -.55, K.SOLID, E.door, .2);
    });
    for (let k = 0; k < 12; k++) {
      const a = Math.PI / 2 + (k + .5) / 12 * TAU, ca = Math.cos(a), sa = Math.sin(a);
      if (ca + sa < -.7) continue;
      cylinder(HX + ca * (R + .1), HY + sa * (R + .1), B0, B0 + 1.48, .12, PILLAR);
    }
  }
  function hall() {
    const B0 = ZT + .16, rM = ramp(MARBLE);
    E.door = emitter([255, 196, 120], 'lamp'); E.lattice = emitter([255, 206, 130], 'lamp'); E.eave = emitter([150, 214, 204], 'lamp');
    // the hall's own plinth
    lathe(HX, HY, [[ZT, 3.7], [B0, 3.7]], () => set(rM, -.1, K.SOLID, 0, .3));
    ring(HX, HY, 3.0, 3.7, B0, (a) => set(rM, fr(a * 40 / TAU) < .06 ? -.35 : 0, K.SOLID, 0, .3));
    hallBody(B0);
    const E1 = B0 + 2.25, E2 = B0 + 4.95, E3 = B0 + 6.95;
    fascia(4.1, E1, 3.1); roofRing(4.1, E1, 2.55, B0 + 3.45);
    drum(2.5, B0 + 3.35, B0 + 4.75, 24);
    fascia(3.4, E2, 2.55); roofRing(3.4, E2, 2.0, B0 + 5.95);
    drum(1.95, B0 + 5.85, B0 + 6.75, 16);
    plaque(B0 + 5.98);
    fascia(2.7, E3, 2.0); roofRing(2.7, E3, .34, B0 + 8.95);
    finial(B0 + 8.95);
    // floodlights after dark
    light(HX + 3.4, HY + 3.4, B0 + .3, 5.6, [255, 196, 130], 1);
  }
  function plaque(z) {
    const y = HY + 2.12, x0 = HX - .3, x1 = HX + .3, rBl = ramp([34, 54, 120]), rGo = ramp(GOLD);
    box(x0, y - .12, z, x1, y, z + .86, [34, 54, 120]);
    face('y', y + .01, x0, x1, z, z + .86, (a, zz) => {
      const u = a - x0, v = zz - z;
      if (u < .06 || u > .54 || v < .06 || v > .8) return set(rGo, .25, K.SOLID, 0, .2);
      const g = Math.floor((v - .12) / .22), gv = fr((v - .12) / .22);
      if (g >= 0 && g < 3 && gv < .72 && Math.abs(u - .3) < .13 && hash(Math.floor(u / .065), g * 5 + Math.floor(gv * 4)) > .42) return set(rGo, .45, K.SOLID, 0, .2);
      return set(rBl, 0, K.SOLID, 0, .2);
    });
  }
  function finial(z) {
    revolve(HX, HY, [[z - .06, .4], [z + .08, .38], [z + .2, .24], [z + .3, .15]], [200, 154, 72]);
    revolve(HX, HY, [[z + .3, .15], [z + .38, .25], [z + .46, .16]], GOLD);
    sphere(HX, HY, z + .82, .37, GOLD, 'solid');
    revolve(HX, HY, [[z + 1.14, .12], [z + 1.26, .06], [z + 1.4, 0]], GOLD);
  }

  /* ---------- old cypresses ---------- */
  // drawn still (not swaying) so the snow can stay on them
  function cypress(x, y, sc, seed) {
    const BARK = [112, 94, 82], D = [40, 72, 62], M = [60, 96, 74], L = [92, 124, 88];
    capsule([x, y, 0], [x + .2 * sc, y - .1 * sc, 1.6 * sc], .26 * sc, .17 * sc, BARK, 'rough');
    capsule([x + .1 * sc, y, 1.0 * sc], [x - .5 * sc, y + .2 * sc, 2.0 * sc], .1 * sc, .07 * sc, BARK, 'rough');
    for (let k = 0; k < 70; k++) {
      const t = hash(k, seed), a = hash(k, seed + 1) * TAU, rr = (1 - t * .75) * 1.15 * sc * Math.sqrt(hash(k, seed + 2));
      const cx = x + Math.cos(a) * rr + .1 * sc, cy = y + Math.sin(a) * rr, cz = (1.5 + t * 3.0) * sc;
      sphere(cx, cy, cz, (.34 + hash(k, seed + 3) * .2) * sc, hash(k, seed + 4) + t * .3 > .9 ? L : hash(k, seed + 5) > .45 ? M : D, 'rough');
    }
  }

  /* ---------- the red wall and its gate ---------- */
  function redWall() {
    const rR = ramp([188, 58, 46]), rS = ramp([188, 178, 162]), rC = ramp([88, 108, 96]), rCl = ramp([206, 202, 192]);
    const paintWall = (a, z) => {
      if (z < .36) return set(rS, PX.TEX.ashlar(a, z) * .6 + (z > .3 ? .3 : 0), K.SOLID, 0, .4);
      if (z > WH + .08) return set(rC, z > WH + .14 ? .35 : -.2, K.SOLID, 0, .3);
      if (z > WH) return set(rCl, 0, K.SOLID, 0, .3);
      return set(rR, (noise(a * .8, z * 2) - .5) * .3 + (z < .48 ? -.15 : 0) + (hash(a * 9 | 0, z * 9 | 0) > .97 ? -.35 : 0), K.SOLID, 0, .5);
    };
    const T = WH + .2;
    face('y', XW, -13.4, XW, 0, T, paintWall);
    face('x', XW, -13.4, XW, 0, T, paintWall);
    slab(-13.4, XW - .45, XW, XW, T, [88, 108, 96]);
    slab(XW - .45, -13.4, XW, XW, T, [88, 108, 96]);
    // the yellow glazed coping: two slopes and a ridge
    tiles([-13.4, XW + .15, T - .04], [XW + .15 + 13.4, 0, 0], [0, -.37, .24], YELLOW, { pitch: .3 });
    tiles([-13.4, XW - .6, T - .04], [XW + .15 + 13.4, 0, 0], [0, .37, .24], YELLOW, { pitch: .3 });
    tiles([XW + .15, -13.4, T - .04], [0, XW + .15 + 13.4, 0], [-.37, 0, .24], YELLOW, { pitch: .3 });
    tiles([XW - .6, -13.4, T - .04], [0, XW + .15 + 13.4, 0], [.37, 0, .24], YELLOW, { pitch: .3 });
    box(-13.4, XW - .3, T + .18, XW - .15, XW - .15, T + .3, [214, 150, 40]);
    box(XW - .3, -13.4, T + .18, XW - .15, XW - .15, T + .3, [214, 150, 40]);
    gate(GX);
  }
  // a gate in the south arm: a marble plinth, a round-arched opening with studded red doors, a yellow hipped roof
  function gate(c) {
    const a0 = c - 1.3, a1 = c + 1.3, at = XW + .2, back = XW - .65, H = 2.2;
    const rR = ramp([188, 58, 46]), rM = ramp(MARBLE), rD = ramp([176, 38, 32]), rGo = ramp(GOLD), rK = ramp([40, 30, 30]), rGl = ramp([92, 152, 112]), rY = ramp(YELLOW);
    box(a0, back, 0, a1, at, H, [188, 58, 46], { noTop: true });
    slab(a0, back, a1, at, H, [88, 108, 96]);
    face('y', at, a0, a1, 0, H, (a, z) => {
      const u = a - c, ar = Math.abs(u);
      const inArch = ar < .5 && (z < 1.05 || Math.hypot(u, z - 1.05) < .5);
      if (inArch) {
        if (ar < .44 && (z < 1.05 || Math.hypot(u, z - 1.05) < .44)) {   // the doors, studded in rows
          const sx = fr(ar / .11), sz = fr((z - .1) / .13);
          if (ar < .02) return set(rK, -.6, K.SOLID, 0, .2);
          if (sx > .3 && sx < .7 && sz > .3 && sz < .7 && z > .12 && z < 1.25 && ar > .08) return set(rGo, .45, K.SOLID, 0, .2);
          return set(rD, -.1, K.SOLID, 0, .2);
        }
        return set(rM, .2, K.SOLID, 0, .2);                                     // the white arch ring
      }
      if (z < .36) return set(rM, (z > .29 ? .3 : 0) + (fr(a / .5) < .06 ? -.45 : 0), K.SOLID, 0, .3);
      if (z > H - .18) return set(rGl, fr(a / .2) < .5 ? .25 : -.3, K.SOLID, 0, .2); // a glazed green frieze under the eave
      if (z > 1.66 && z < 1.94 && ar < .66) return set(ar > .6 || z < 1.7 || z > 1.9 ? rY : rGl, .1, K.SOLID, 0, .2); // a glazed panel
      return set(rR, (noise(a, z * 2) - .5) * .3, K.SOLID, 0, .5);
    });
    face('x', a1, back, at, 0, H, (a, z) => set(z < .36 ? rM : z > H - .18 ? rGl : rR, 0, K.SOLID, 0, .4));
    hipTiles(a0 - .3, back - .3, a1 + .3, at + .3, H, .9, YELLOW);
    for (const [x, y] of [[a0 - .3, at + .3], [a1 + .3, at + .3], [a1 + .3, back - .3]]) capsule([x, y, H + .02], [x + (x > c ? .14 : -.14), y + (y > XW ? .14 : -.14), H + .24], .05, .03, YELLOW, 'solid');
    void rY;
  }
  // four tiled slopes up to a short ridge, with ridge-end ornaments
  function hipTiles(X0, Y0, X1, Y1, z0, rise, color) {
    const hx = (X1 - X0) / 2, hy = (Y1 - Y0) / 2, m = Math.min(hx, hy), cx = (X0 + X1) / 2, cy = (Y0 + Y1) / 2;
    const ra = [cx - (hx - m), cy - (hy - m), z0 + rise], rb = [cx + (hx - m), cy + (hy - m), z0 + rise];
    const W = X1 - X0, D = Y1 - Y0;
    tiles([X0, Y1, z0], [W, 0, 0], [0, -hy, rise], color, { clip: (u, v) => u * W >= v * m - 1e-3 && (1 - u) * W >= v * m - 1e-3 });
    tiles([X1, Y0, z0], [0, D, 0], [-hx, 0, rise], color, { clip: (u, v) => u * D >= v * m - 1e-3 && (1 - u) * D >= v * m - 1e-3 });
    tiles([X0, Y0, z0], [W, 0, 0], [0, hy, rise], color, { clip: (u, v) => u * W >= v * m - 1e-3 && (1 - u) * W >= v * m - 1e-3 });
    tiles([X0, Y0, z0], [0, D, 0], [hx, 0, rise], color, { clip: (u, v) => u * D >= v * m - 1e-3 && (1 - u) * D >= v * m - 1e-3 });
    const rc = ramp(color.map(v => v * .86));
    line([X0, Y1, z0], ra, rc[4]); line([X1, Y1, z0], rb, rc[4]); line([X1, Y0, z0], rb, rc[4]);
    box(Math.min(ra[0], rb[0]) - .06, Math.min(ra[1], rb[1]) - .06, z0 + rise - .04, Math.max(ra[0], rb[0]) + .06, Math.max(ra[1], rb[1]) + .06, z0 + rise + .12, color.map(v => v * .9));
    for (const p of [ra, rb]) box(p[0] - .07, p[1] - .07, z0 + rise, p[0] + .07, p[1] + .07, z0 + rise + .3, color.map(v => v * .8));
  }

  /* ---------- courtyard houses ---------- */
  // grey brick: a darker plinth, laid courses, a cornice of projecting bricks under the eave
  function brickFace(axis, at, a0, a1, z0, z1, o = {}) {
    const rB = ramp(BRICK), rBd = ramp(BRICK_D), rW = ramp(PAPER), rWd = ramp(DARK);
    face(axis, at, a0, a1, z0, z1, (a, z) => {
      const h = z - z0;
      const wc = o.win ? o.win.find(w => Math.abs(a - w) < .3) : null;
      if (wc != null && h > .62 && h < .98) { // a small high window
        if (Math.abs(a - wc) > .25 || h < .66 || h > .94) return set(rWd, 0, K.SOLID, 0, .2);
        return set(rW, (fr((a - wc) / .1) < .25 || fr(h / .1) < .25) ? -1.2 : .1, K.GLASS, o.we || 0, .2);
      }
      if (z1 - z < .12) return set(rB, .5 - (fr(z / .06) < .5 ? .45 : 0), K.SOLID, 0, .2);
      const row = Math.floor(z / .11), u = a / .3 + (row & 1) * .5;
      return set(h < .42 ? rBd : rB, fr(z / .11) < .18 || fr(u) < .08 ? -.45 : (hash(Math.floor(u), row) - .5) * .3, K.SOLID, 0, .35);
    });
  }
  // a timber front into the courtyard: red posts, a brick sill wall, paper lattice windows, a door with a winter curtain
  function timberFace(axis, at, a0, a1, z1, o = {}) {
    const n = Math.max(1, Math.round((a1 - a0) / 1.0)), bw = (a1 - a0) / n, door = Math.floor(n / 2);
    const rP = ramp(PILLAR), rB = ramp(BRICK_D), rW = ramp(PAPER), rL = ramp([120, 42, 36]), rG = ramp(GREEN), rC = ramp(CAI), rS = ramp([190, 184, 174]);
    const rCur = ramp(o.curtain || [52, 72, 122]), rDoor = ramp([132, 56, 42]), rSum = ramp([200, 172, 112]);
    const we = emitter([255, 200, 128], 'window', { p: .88 });
    face(axis, at, a0, a1, 0, z1, (a, z) => {
      const u = (a - a0) / bw, c = Math.floor(u), f = fr(u) * bw;
      if (z < .2) return set(rS, z > .15 ? .4 : 0, K.SOLID, 0, .3);
      if (f < .08 || f > bw - .08) return set(rP, f < .05 || f > bw - .05 ? .15 : -.35, K.SOLID, 0, .2);
      if (z > z1 - .18) return Math.abs(f - bw / 2) < .1 ? set(rW, .6, K.SOLID, 0, .2) : set((c & 1) ? rG : rC, 0, K.SOLID, 0, .2); // painted beam
      if (c === door && n > 1) {
        if (z > z1 - .34) return set(rL, fr(f / .1) < .3 ? .3 : -.3, K.SOLID, 0, .2);
        if (Math.abs(f - bw / 2) < .28) return set(o.summer ? rSum : rCur, (Math.abs(f - bw / 2) > .24 || fr(z / .18) < .1) ? .4 : 0, K.SOLID, 0, .2);
        return set(rDoor, -.2, K.SOLID, 0, .2);
      }
      if (z < .52) { const row = Math.floor(z / .11); return set(rB, fr(z / .11) < .16 || fr(a / .3 + (row & 1) * .5) < .08 ? -.45 : 0, K.SOLID, 0, .3); }
      if (z < .57 || z > z1 - .24 || Math.abs(f - bw / 2) < .04) return set(rL, 0, K.SOLID, 0, .2);
      // step-by-step lattice over paper
      const lx = fr((f - .08) / .15), lz = fr((z - .57) / .13);
      if (lx < .22 || lz < .22) return set(rL, .1, K.SOLID, 0, .2);
      return set(rW, .15, K.GLASS, we, .2);
    });
  }
  // a grey tiled gable roof with a raised ridge and curled ends, the gable end in brick with its barge board
  function hutRoof(x0, y0, x1, y1, z0, rise, axis, o = {}) {
    const ov = .22, col = o.tile || TILE, rG = ramp(GREEN), rK = ramp([44, 50, 60]);
    const eave = (a, z, ze) => (fr(a / .17) < .55 ? set(rG, ze - z < .06 ? .55 : 0, K.SOLID, 0, .2) : set(rK, -.4, K.SOLID, 0, .2));
    if (axis === 'x') {
      const ym = (y0 + y1) / 2, hw = ym - y0, k = rise / hw, X0 = x0 - .1, X1 = x1 + .1, ze = z0 - ov * k;
      tiles([X0, y1 + ov, ze], [X1 - X0, 0, 0], [0, -(hw + ov), rise + ov * k], col);
      tiles([X0, y0 - ov, ze], [X1 - X0, 0, 0], [0, hw + ov, rise + ov * k], col);
      if (o.end !== false) face('x', x1, y0, y1, z0, z0 + rise, (a, z) => {
        const top = z0 + rise * (1 - Math.abs(a - ym) / hw);
        if (z > top + .02) return false;
        return set(ramp(BRICK), z > top - .15 ? .45 : (fr(z / .11) < .18 ? -.45 : (hash(a * 3 | 0, z * 9 | 0) - .5) * .3), K.SOLID, 0, .3);
      });
      face('y', y1 + ov, X0, X1, ze - .13, ze, (a, z) => eave(a, z, ze));
      box(X0 - .04, ym - .1, z0 + rise - .05, X1 + .04, ym + .1, z0 + rise + .13, TILE_D, { left: [150, 154, 164] });
      for (const ex of [X0 - .04, X1 + .04]) capsule([ex, ym, z0 + rise + .08], [ex + (ex > X0 ? .14 : -.14), ym, z0 + rise + .32], .06, .04, TILE_D, 'solid');
    } else {
      const xm = (x0 + x1) / 2, hw = xm - x0, k = rise / hw, Y0 = y0 - .1, Y1 = y1 + .1, ze = z0 - ov * k;
      tiles([x1 + ov, Y0, ze], [0, Y1 - Y0, 0], [-(hw + ov), 0, rise + ov * k], col);
      tiles([x0 - ov, Y0, ze], [0, Y1 - Y0, 0], [hw + ov, 0, rise + ov * k], col);
      if (o.end !== false) face('y', y1, x0, x1, z0, z0 + rise, (a, z) => {
        const top = z0 + rise * (1 - Math.abs(a - xm) / hw);
        if (z > top + .02) return false;
        return set(ramp(BRICK), z > top - .15 ? .45 : (fr(z / .11) < .18 ? -.45 : (hash(a * 3 | 0, z * 9 | 0) - .5) * .3), K.SOLID, 0, .3);
      });
      face('x', x1 + ov, Y0, Y1, ze - .13, ze, (a, z) => eave(a, z, ze));
      box(xm - .1, Y0 - .04, z0 + rise - .05, xm + .1, Y1 + .04, z0 + rise + .13, TILE_D, { right: [120, 124, 134] });
      for (const ey of [Y0 - .04, Y1 + .04]) capsule([xm, ey, z0 + rise + .08], [xm, ey + (ey > Y0 ? .14 : -.14), z0 + rise + .32], .06, .04, TILE_D, 'solid');
    }
  }
  // one house: walls (timber or brick on the two faces we see), a roof
  function house(x0, y0, x1, y1, h, rise, axis, fy, fx, o = {}) {
    const we = emitter([255, 196, 120], 'window', { p: .82 });
    const wins = (a0, a1) => (a1 - a0 > 2.6 ? [lerp(a0, a1, .3), lerp(a0, a1, .7)] : [(a0 + a1) / 2]);
    if (fy === 'timber') timberFace('y', y1, x0, x1, h, o); else if (fy) brickFace('y', y1, x0, x1, 0, h, { win: fy === 'win' ? wins(x0, x1) : null, we });
    if (fx === 'timber') timberFace('x', x1, y0, y1, h, o); else if (fx) brickFace('x', x1, y0, y1, 0, h, { win: fx === 'win' ? wins(y0, y1) : null, we });
    hutRoof(x0, y0, x1, y1, h, rise, axis, o);
  }
  // the gate: a narrow house of its own, its red doors set in under the eave
  function gateHouse(b, axis) {
    const rD = ramp([200, 46, 38]), rGo = ramp(GOLD), rK = ramp([36, 30, 32]), rF = ramp([64, 42, 38]), rC = ramp([214, 52, 44]), rB = ramp(BRICK), rSt = ramp([186, 180, 170]);
    const [x0, y0, x1, y1] = axis === 'y' ? [b.x1 - 1.4, b.y1 - 1.7, b.x1 - .08, b.y1 - .05] : [b.x1 - 1.7, b.y1 - 2.9, b.x1 - .05, b.y1 - 1.6];
    const h = 1.32, at = axis === 'y' ? y1 : x1, ac = axis === 'y' ? (x0 + x1) / 2 : (y0 + y1) / 2, other = axis === 'y' ? 'x' : 'y';
    brickFace(other, other === 'x' ? x1 : y1, other === 'x' ? y0 : x0, other === 'x' ? y1 : x1, 0, h);
    face(axis, at, ac - .66, ac + .66, 0, h, (a, z) => {
      const u = a - ac, au = Math.abs(u);
      if (au < .36 && z > .2 && z < 1.08) {
        if (au < .02) return set(rK, -.5, K.SOLID, 0, .2);
        // couplets on the leaves, a pair of knockers, studs in rows on the upper half
        if (au > .25 && au < .33 && z > .32 && z < .98) return set(rC, .3 + (hash(Math.floor(z / .1), u > 0 ? 1 : 2) > .55 ? -1.6 : 0), K.SOLID, 0, .2);
        if (au > .06 && au < .11 && Math.abs(z - .64) < .05) return set(rGo, .5, K.SOLID, 0, .2);
        if (fr(au / .09) > .3 && fr(au / .09) < .7 && fr((z - .22) / .12) < .4 && z > .78 && au < .23) return set(rGo, .35, K.SOLID, 0, .2);
        return set(rD, 0, K.SOLID, 0, .2);
      }
      if (au < .44 && z > .2 && z < 1.16) return set(rF, 0, K.SOLID, 0, .2);
      if (au < .44 && z >= 1.16) return set(au > .1 && au < .2 && z < 1.26 ? rGo : rF, .2, K.SOLID, 0, .2); // the door pins
      if (z < .2) return set(rSt, .3, K.SOLID, 0, .3);
      const row = Math.floor(z / .11);
      return set(rB, fr(z / .11) < .18 || fr(a / .3 + (row & 1) * .5) < .08 ? -.45 : (au > .52 && z > .98 ? .45 : 0), K.SOLID, 0, .3);
    });
    // the step and the two stone drums
    const P3 = (a, d, z) => (axis === 'y' ? [a, at + d, z] : [at + d, a, z]);
    box(...(axis === 'y' ? [ac - .5, at, 0, ac + .5, at + .28, .15] : [at, ac - .5, 0, at + .28, ac + .5, .15]), [186, 180, 170]);
    for (const s of [-1, 1]) { const p = P3(ac + s * .47, .14, .34); box(p[0] - .11, p[1] - .11, 0, p[0] + .11, p[1] + .11, .2, [180, 176, 168]); sphere(p[0], p[1], p[2], .14, [196, 192, 184], 'solid'); }
    hutRoof(x0, y0, x1, y1, h, .78, axis === 'y' ? 'x' : 'y', { end: true });
    // a pair of red lanterns under the eave
    const le = emitter([255, 96, 64], 'lamp');
    for (const s of [-1, 1]) {
      const p = P3(ac + s * .5, .36, h - .48);
      line(P3(ac + s * .5, .36, h - .02), [p[0], p[1], p[2] + .24], rgb(40, 34, 34));
      withEmit(le, () => { sphere(p[0], p[1], p[2] + .08, .15, [220, 46, 38], 'solid'); sphere(p[0], p[1], p[2] - .06, .14, [220, 46, 38], 'solid'); });
      sphere(p[0], p[1], p[2] + .23, .05, GOLD, 'solid');
      line([p[0], p[1], p[2] - .18], [p[0], p[1], p[2] - .32], ramp(GOLD)[3]);
    }
    light(...P3(ac, .6, .9), 2.0, [255, 120, 80], .9);
  }
  function siheyuan(b, season) {
    const { x0, y0, x1, y1 } = b, gS = b.gate === 'S';
    // north: the main house with its ear rooms
    house(x0 + .95, y0 + .2, x1 - .95, y0 + 1.7, 1.28, .78, 'x', 'timber', 'brick');
    house(x0 + .12, y0 + .35, x0 + .95, y0 + 1.55, 1.02, .55, 'x', 'win', null, { end: false });
    house(x1 - .95, y0 + .35, x1 - .12, y0 + 1.55, 1.02, .55, 'x', 'win', 'brick');
    // the side wings: the west one faces us across the courtyard, the east one shows its back
    const wy0 = y0 + 1.95, sy0 = y1 - 1.55, wy1 = gS || b.moon ? sy0 - .15 : y1 - 3.05;
    house(x0 + .12, wy0, x0 + 1.35, sy0 - .15, 1.12, .62, 'y', 'brick', 'timber', { curtain: [116, 48, 40] });
    house(x1 - 1.35, wy0, x1 - .12, wy1, 1.12, .62, 'y', 'brick', 'win');
    // south: the row that turns its back to the lane, and the gate in the south-east corner
    if (b.moon) { moonGarden(b); gateHouse(b, 'x'); }
    else if (gS) { house(x0 + .12, sy0, x1 - 1.45, y1 - .12, 1.1, .62, 'x', 'win', null, { end: false }); gateHouse(b, 'y'); }
    else { house(x0 + .12, sy0, x1 - .12, y1 - .12, 1.1, .62, 'x', 'win', 'win'); gateHouse(b, 'x'); }
    // a pair of red lanterns under the main house's eave
    const le = emitter([255, 110, 70], 'lamp');
    for (const lx of [x0 + 1.5, x1 - 1.5]) {
      line([lx, y0 + 1.95, 1.24], [lx, y0 + 1.95, 1.0], rgb(40, 34, 34));
      withEmit(le, () => { sphere(lx, y0 + 1.95, .9, .12, [220, 46, 38], 'solid'); sphere(lx, y0 + 1.95, .8, .11, [220, 46, 38], 'solid'); });
    }
    light((x0 + x1) / 2, y0 + 2.4, 1.0, 2.2, [255, 150, 90], .8);
    // walls closing the corners
    box(x0 + 1.35, y0 + 1.7, 0, x0 + 1.6, y0 + 1.95, .95, BRICK);
    box(x1 - 1.6, y0 + 1.7, 0, x1 - 1.35, y0 + 1.95, .95, BRICK);
    // chimneys
    for (const [cx, cy, ch] of [[x0 + 1.5, y0 + .7, 2.15], [x1 - 1.8, y0 + .7, 2.15]]) { box(cx - .11, cy - .11, ch - .5, cx + .11, cy + .11, ch, BRICK, { tex: 'brick' }); CHIMNEYS.push([cx, cy, ch + .05]); }
    if (b.coop) coop(x0 + 2.4, y0 + .95, 2.1);
    if (b.solar) solar(x0 + 2.4, y0 + 1.2, 2.05);
    // the courtyard: a tree, a fish bowl, a stack of cabbages for the winter
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    if (b.tree === 'persimmon') tagged('persimmon', () => persimmon(cx - .5, cy - .4, season, 1.0));
    else if (b.tree === 'jujube') bareTree(cx + .4, cy - .5, season, .75, b.seed * 7);
    revolve(cx + .75, cy + .55, [[0, .2], [.08, .27], [.32, .31], [.36, .28]], [96, 72, 60], { tex: (a) => (fr(a * 2) < .15 ? .4 : 0) });
    PX.withKind(K.WATER, () => PX.disc(cx + .75, cy + .55, .34, .25, [70, 96, 120]));
    if (season === 'winter') cabbages(x0 + 1.6, wy0 + .25, b.seed);
  }
  function cabbages(x, y, seed) {
    for (let k = 0; k < 6; k++) {
      const a = [x + .18, y + k * .2, .1];
      capsule(a, [a[0], a[1] + .14, .1], .1, .09, hash(k, seed) > .5 ? [204, 222, 166] : [156, 192, 124], 'solid');
      if (k < 4) capsule([a[0], a[1] + .1, .26], [a[0], a[1] + .24, .26], .09, .08, [220, 232, 180], 'solid');
    }
  }
  function coop(x, y, z) {   // a pigeon loft on the roof: the flock's home
    box(x - .42, y - .32, z - .45, x + .42, y + .32, z + .28, [150, 112, 76], { tex: 'wood' });
    face('y', y + .33, x - .36, x + .36, z - .28, z + .18, (a, zz) => set(ramp([60, 56, 52]), fr(a / .1) < .3 || fr(zz / .1) < .3 ? .45 : -.6, K.SOLID, 0, .2));
    hutRoof(x - .42, y - .32, x + .42, y + .32, z + .28, .2, 'x', { tile: [130, 96, 72], end: false });
  }
  function solar(x, y, z) {  // a solar water heater, as on many hutong roofs
    for (let k = 0; k < 6; k++) capsule([x + k * .16, y + .3, z], [x + k * .16, y - .3, z + .45], .05, .05, [60, 72, 96], 'solid');
    capsule([x - .05, y - .38, z + .5], [x + .9, y - .38, z + .5], .12, .12, [214, 214, 218], 'solid');
  }
  // the garden strip of the moon-gate house: a white wall with a round gate onto the lane, a rock and bamboo behind
  function moonGarden(b) {
    const y = b.y1 - .05, x0 = b.x0 + .12, x1 = b.x1 - 1.75, cx = (x0 + x1) / 2, R = .6, zc = .72;
    const rW = ramp([232, 228, 218]), rB = ramp(BRICK), rBd = ramp(BRICK_D);
    face('y', y, x0, x1, 0, 1.2, (a, z) => {
      const d = Math.hypot(a - cx, z - zc);
      if (d < R) return false;
      if (d < R + .1) return set(rB, .5, K.SOLID, 0, .2);
      if (z < .28) return set(rBd, fr(z / .11) < .2 ? -.45 : 0, K.SOLID, 0, .3);
      return set(rW, (noise(a * 2, z * 2) - .5) * .2, K.SOLID, 0, .25);
    });
    tiles([x0 - .1, y + .2, 1.14], [x1 - x0 + .2, 0, 0], [0, -.3, .2], TILE, { pitch: .22 });
    tiles([x0 - .1, y - .4, 1.14], [x1 - x0 + .2, 0, 0], [0, .3, .2], TILE, { pitch: .22 });
    box(x0 - .1, y - .14, 1.32, x1 + .1, y - .06, 1.4, TILE_D);
    // behind it: a scholar's rock and a clump of bamboo, seen through the round gate
    sphere(cx - .15, y - .75, .32, .3, [156, 156, 146], 'rough'); sphere(cx + .05, y - .85, .58, .22, [156, 156, 146], 'rough');
    for (let k = 0; k < 9; k++) { const bx = cx + 1.0 + (hash(k, 3) - .5) * .7, by = y - .9 + (hash(k, 4) - .5) * .4; line([bx, by, 0], [bx + .05, by, 1.5 + hash(k, 5) * .5], ramp([90, 130, 70])[2 + (k & 1)]); }
    for (let k = 0; k < 16; k++) sphere(cx + 1.0 + (hash(k, 6) - .5), y - .9 + (hash(k, 7) - .5) * .5, 1.25 + hash(k, 8) * .6, .16, [72, 124, 72], 'leaf');
  }

  /* ---------- trees ---------- */
  // branches as a little recursive tree; leaves in summer, bare with the fruit left on in winter
  function branches(x, y, z, len, ang, tilt, depth, seed, out, bark, r) {
    const ex = x + Math.cos(ang) * Math.sin(tilt) * len, ey = y + Math.sin(ang) * Math.sin(tilt) * len, ez = z + Math.cos(tilt) * len;
    capsule([x, y, z], [ex, ey, ez], r, r * .7, bark, 'rough');
    out.push([ex, ey, ez, depth]);
    if (depth === 0) return;
    const n = depth > 2 ? 2 : 3;
    for (let k = 0; k < n; k++) {
      const h = hash(seed * 7 + k, depth);
      branches(ex, ey, ez, len * (.62 + h * .2), ang + (k - (n - 1) / 2) * 1.4 + (h - .5), Math.min(1.25, tilt + .28 + hash(seed, k) * .25), depth - 1, seed * 3 + k + 1, out, bark, r * .66);
    }
  }
  function persimmon(x, y, season, sc) {
    const tips = [], bark = [88, 72, 64];
    capsule([x, y, 0], [x + .1, y, 1.25 * sc], .17 * sc, .14 * sc, bark, 'rough');
    for (let k = 0; k < 4; k++) branches(x + .1, y, 1.25 * sc, .85 * sc, k * 1.57 + .5, .55, 3, k + 11, tips, bark, .09 * sc);
    const leaves = season === 'summer' || season === 'spring' ? [[56, 96, 52], [86, 130, 64], [120, 160, 80]] : season === 'autumn' ? [[170, 70, 40], [214, 110, 44], [236, 160, 60]] : null;
    let n = 0;
    for (const [tx, ty, tz, d] of tips) {
      if (d > 0) continue;
      if (leaves) for (let k = 0; k < 4; k++) { const kk = n * 5 + k; leafBlob(tx + (hash(kk, 1) - .5) * .5, ty + (hash(kk, 2) - .5) * .5, tz + (hash(kk, 3) - .3) * .4, .2 + hash(kk, 4) * .1, leaves[(hash(kk, 5) * 3) | 0], kk); }
      // the fruit hang on into winter, bright against the snow
      if (season !== 'spring' && hash(n, 9) < (season === 'summer' ? .3 : .8)) PX.withKind(K.SNOWLESS, () => sphere(tx + (hash(n, 3) - .5) * .2, ty + (hash(n, 4) - .5) * .2, tz - .12, .09, season === 'summer' ? [140, 170, 80] : [244, 124, 30], 'solid'));
      n++;
    }
  }
  function bareTree(x, y, season, sc, seed) {
    const tips = [], bark = [98, 86, 78];
    capsule([x, y, 0], [x - .1, y + .05, 1.6 * sc], .2 * sc, .15 * sc, bark, 'rough');
    for (let k = 0; k < 3; k++) branches(x - .1, y + .05, 1.6 * sc, 1.0 * sc, k * 2.1 + seed, .45, 3, k + seed, tips, bark, .1 * sc);
    if (season === 'winter') return;
    const leafSet = season === 'autumn' ? [[176, 140, 50], [214, 180, 70], [240, 214, 110]] : [[52, 92, 52], [84, 126, 62], [130, 164, 84]];
    let n = 0;
    for (const [tx, ty, tz, d] of tips) { if (d > 1) continue; for (let k = 0; k < 3; k++) { const kk = n * 3 + k + seed * 100; leafBlob(tx + (hash(kk, 1) - .5) * .6 * sc, ty + (hash(kk, 2) - .5) * .6 * sc, tz + (hash(kk, 3) - .3) * .4 * sc, (.24 + hash(kk, 4) * .12) * sc, leafSet[(hash(kk, 5) * 3) | 0], kk); } n++; }
  }
  function leafBlob(x, y, z, r, c, k) { PX.capture = []; sphere(x, y, z, r, c, 'leaf'); KIT.leaves.push({ pix: PX.capture, x, y, z, k }); PX.capture = null; }

  /* ---------- street things ---------- */
  function palaceLamp(x, y, h = 2.4) {
    const iron = [72, 42, 38];
    box(x - .12, y - .12, 0, x + .12, y + .12, .18, [96, 96, 98]);
    capsule([x, y, .18], [x, y, h], .06, .05, iron, 'solid');
    withEmit(emitter([255, 206, 140], 'lamp'), () => PX.withKind(K.GLASS, () => box(x - .14, y - .14, h, x + .14, y + .14, h + .34, [242, 228, 192])));
    box(x - .17, y - .17, h - .04, x + .17, y + .17, h + .02, iron);
    for (const [dx, dy] of [[-.15, .15], [.15, .15], [.15, -.15]]) line([x + dx, y + dy, h], [x + dx, y + dy, h + .34], ramp(iron)[2]);
    revolve(x, y, [[h + .34, .22], [h + .46, .12], [h + .54, .02]], [92, 48, 40]);
    sphere(x, y, h + .58, .05, GOLD, 'solid');
    light(x, y, h, 3.0, [255, 200, 130], 1);
  }
  // a telegraph pole and sagging wires: hutongs are strung with them
  function pole(x, y, h = 3.3) {
    capsule([x, y, 0], [x, y, h], .07, .055, [156, 152, 146], 'solid');
    capsule([x - .3, y + .3, h - .25], [x + .3, y - .3, h - .25], .03, .03, [90, 86, 80], 'solid');
    return [x, y, h - .25];
  }
  function wire(a, b, sag, c) {
    let prev = a;
    for (let k = 1; k <= 12; k++) {
      const t = k / 12, p = [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t) - sag * 4 * t * (1 - t)];
      line(prev, p, c); prev = p;
    }
  }
  function bicycle(x, y, axis, col, lean = 0) {   // a parked bicycle, wheels in the plane of the frame
    const R = .3, c = rgb(36, 36, 40), fc = ramp(col)[3];
    const P3 = (u, z) => (axis === 'x' ? [x + u, y + lean * z, z] : [x + lean * z, y + u, z]);
    for (const wc of [-.42, .42]) { let prev = null; for (let k = 0; k <= 12; k++) { const a = k / 12 * TAU, p = P3(wc + Math.cos(a) * R, R + Math.sin(a) * R); if (prev) line(prev, p, c); prev = p; } }
    line(P3(-.42, R), P3(-.05, .62), fc); line(P3(-.05, .62), P3(.32, .66), fc); line(P3(.32, .66), P3(.42, R), fc);
    line(P3(-.42, R), P3(.0, R), fc); line(P3(.0, R), P3(-.05, .62), fc); line(P3(.0, R), P3(.32, .66), fc);
    line(P3(.32, .66), P3(.3, .82), c); line(P3(.24, .84), P3(.4, .82), c);
    line(P3(-.1, .66), P3(-.02, .66), rgb(40, 34, 30));
  }
  function briquettes(x, y) {   // the honeycomb coal of a hutong winter, stacked by a gate
    for (let k = 0; k < 6; k++) for (let h = 0; h < 3 - (k % 2); h++) {
      const cx = x + (k % 3) * .2, cy = y + Math.floor(k / 3) * .2;
      cylinder(cx, cy, h * .12, h * .12 + .11, .09, [52, 50, 54]);
    }
  }
  function vendor(x, y) {   // a straw post of candied haws, the winter street snack
    capsule([x, y, 0], [x, y, 1.4], .04, .04, [150, 120, 80], 'solid');
    sphere(x, y, 1.5, .24, [214, 190, 130], 'rough');
    for (let k = 0; k < 14; k++) { const a = k * 2.4, zz = 1.35 + (k % 4) * .08; PX.withKind(K.SNOWLESS, () => sphere(x + Math.cos(a) * .27, y + Math.sin(a) * .27, zz + .1, .05, [220, 36, 40], 'solid')); }
  }

  /* ---------- build ---------- */
  const CHIMNEYS = [];
  function build(look) {
    const season = look.season || 'winter';
    CHIMNEYS.length = 0; FLOOD = null;
    ground(season);
    tagged('altar', terrace);
    tagged('qiniandian', hall);
    for (const [x, y, s, sd] of [[-11.6, .8, .9, 1], [.8, -11.6, .9, 2], [-12.2, -3.0, .75, 3], [-3.0, -12.2, .75, 4], [-9.4, 1.5, .7, 5], [1.5, -9.4, .7, 6]]) cypress(x, y, s, sd);
    tagged('wall', redWall);
    for (const [x, y] of [[HX - 1.9, 1.6], [HX + 1.9, 1.6], [1.6, HY - 1.6], [1.6, HY + 1.6]]) palaceLamp(x, y, 2.2);
    for (const b of BLOCKS) tagged('siheyuan', () => siheyuan(b, season));
    // the square by the wall corner: an old locust tree, lamps, bicycles and the haws seller
    PX.curTag = tagOf('hutong');
    bareTree(4.2, 3.5, season, 1.05, 9);
    // scholar trees along the outer lanes, a stack of coal briquettes, a row of shared bikes
    for (const [x, y, sd] of [[-9.7, 11.3, 3], [-4.7, 11.4, 5], [11.3, -9.0, 7], [11.4, -5.6, 11]]) bareTree(x, y, season, .72, sd);
    briquettes(-1.0, 9.95); briquettes(9.95, -7.9);
    for (let k = 0; k < 5; k++) bicycle(11.9, -3.2 + k * .5, 'y', k % 2 ? [236, 200, 40] : [236, 130, 40], -.1);
    palaceLamp(3.2, 5.0); palaceLamp(-6.7, 10.4); palaceLamp(10.4, -6.7); palaceLamp(-.9, 3.4);
    for (let k = 0; k < 4; k++) bicycle(-1.32, 4.6 + k * .55, 'y', [[40, 60, 100], [150, 40, 40], [40, 40, 44], [60, 110, 80]][k], .12);
    for (let k = 0; k < 3; k++) bicycle(3.02, -4.6 + k * .55, 'y', [[232, 198, 42], [232, 198, 42], [70, 70, 76]][k], .12);
    vendor(2.2, 6.3);
    // telegraph poles and wires along the lanes
    const wc = rgb(40, 38, 42);
    const L1 = [pole(-10.2, 10.4), pole(-4.2, 10.5), pole(2.2, 10.7)], L2 = [pole(10.7, 2.2), pole(10.5, -4.2), pole(10.4, -10.2)];
    for (const Ls of [L1, L2]) for (let k = 0; k < Ls.length - 1; k++) { wire(Ls[k], Ls[k + 1], .3, wc); wire([Ls[k][0] + .2, Ls[k][1] - .2, Ls[k][2]], [Ls[k + 1][0] + .2, Ls[k + 1][1] - .2, Ls[k + 1][2]], .36, wc); }
    wire(L1[2], [3.4, 4.6, 2.6], .3, wc); wire(L2[0], [4.6, 3.4, 2.6], .3, wc);
    wire(L1[0], [-9.4, 9.75, 1.2], .12, wc); wire(L1[1], [-2.6, 9.75, 1.2], .12, wc); wire(L2[1], [9.75, -2.6, 1.2], .12, wc);
    PX.curTag = 0;
  }

  /* ---------- floodlights: after dark the hall and its terrace are lit from below ---------- */
  let FLOOD = null;
  function overlay(t, out) {
    const V = WX.V;
    if (V.lamps < .05) return;
    if (!FLOOD) {
      const a = tagOf('qiniandian'), b = tagOf('altar'), f = [];
      for (let i = 0; i < PX.N; i++) if (RENDER.bTag[i] === a || RENDER.bTag[i] === b) f.push(i);
      FLOOD = Int32Array.from(f);
    }
    const zb = PX.zb, bZ = RENDER.bZ, bP = RENDER.bPix, kind = PX.kind, emit = PX.emit, wz = PX.wz;
    for (let n = 0; n < FLOOD.length; n++) {
      const i = FLOOD[n];
      if (zb[i] !== bZ[i]) continue;
      const e = emit[i];
      if (e && RENDER.lampEmit[e] > .3) continue;
      const c = bP[i], r = c & 255, g = c >> 8 & 255, b = c >> 16 & 255, o = out[i];
      const roof = kind[i] === K.ROOF || kind[i] === K.SNOWLESS, h = clamp((wz[i] - ZT) / 10, 0, 1);
      const k = V.lamps * (roof ? .5 : .62) * (1 - h * .45);
      const tr = roof ? r * .92 + 6 : r * 1.02 + 22, tg = roof ? g * .9 + 6 : g * .9 + 12, tb = roof ? b * 1.0 + 10 : b * .72;
      out[i] = rgb(lerp(o & 255, tr, k), lerp(o >> 8 & 255, tg, k), lerp(o >> 16 & 255, tb, k));
    }
  }

  /* ---------- what moves ---------- */
  let walkers = null, tourists = null, flockLift = -99, lastT = 0;
  const BIRD_W = [[238, 238, 234], [204, 204, 208], [150, 150, 160], [238, 238, 234], [118, 114, 124]];
  function pigeons(t) {
    // one flock wheeling over the roofs; clicked, it lifts and circles the hall
    const lifted = t - flockLift < 9, sp = lifted ? .55 : .32;
    const cx = lifted ? HX + 1.5 : -.5, cy = lifted ? HY + 1.5 : -.5, R = lifted ? 6.0 : 8.6, z0 = lifted ? 14.2 : 12.6;
    PX.curTag = tagOf('pigeons');
    for (let k = 0; k < 24; k++) {
      const a = t * sp + k * .085 + Math.sin(k * 1.7) * .12, rr = R + Math.sin(k * 2.3) * .9 + Math.sin(t * .7 + k) * .25;
      const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr * .8, z = z0 + Math.sin(k * 1.3 + t * .9) * .5 + Math.sin(a * 2) * .8;
      project(x, y, z);
      const ix = Math.round(P.sx), iy = Math.round(P.sy), d = P.d + .2, flap = (Math.floor(t * 9) + k) & 1, c = rgb(...BIRD_W[k % 5]);
      dot(ix, iy, d, c);
      if (flap) { dot(ix - 1, iy - 1, d, c); dot(ix + 1, iy - 1, d, c); } else { dot(ix - 1, iy, d, c); dot(ix + 1, iy, d, c); }
    }
    PX.curTag = 0;
  }
  function cage(ix, iy, d, covered, t) {   // a bird cage: hook, dome, bars, a bird that hops
    const bar = rgb(156, 116, 62), dk = rgb(60, 44, 30);
    dot(ix, iy - 5, d, dk);
    if (covered) { for (let r = 0; r < 4; r++) for (let c = -1; c <= 1; c++) dot(ix + c, iy - 4 + r, d, rgb(44 + c * 8, 64, 128 - r * 8)); return; }
    dot(ix - 1, iy - 4, d, bar); dot(ix, iy - 4, d, bar); dot(ix + 1, iy - 4, d, bar);
    for (let r = 0; r < 3; r++) { dot(ix - 1, iy - 3 + r, d, bar); dot(ix + 1, iy - 3 + r, d, bar); }
    dot(ix - 1, iy, d, dk); dot(ix, iy, d, dk); dot(ix + 1, iy, d, dk);
    dot(ix, iy - 1 - ((Math.floor(t * 2.3) & 1)), d + .01, rgb(240, 204, 60));
  }
  function wheel(x, y, z, R, axis, c) { let prev = null; for (let k = 0; k <= 10; k++) { const a = k / 10 * TAU, p = axis === 'x' ? [x + Math.cos(a) * R, y, z + R + Math.sin(a) * R] : [x, y + Math.cos(a) * R, z + R + Math.sin(a) * R]; if (prev) line(prev, p, c, K.ACTOR); prev = p; } }
  function cyclist(x, y, axis, dir, pal, f8) {
    const c = rgb(36, 36, 40), fc = ramp(pal.coat)[2], P3 = (u, z) => (axis === 'x' ? [x + u * dir, y, z] : [x, y + u * dir, z]);
    wheel(...P3(-.42, 0), .28, axis, c); wheel(...P3(.42, 0), .28, axis, c);
    line(P3(-.42, .28), P3(-.05, .6), fc, K.ACTOR); line(P3(-.05, .6), P3(.32, .62), fc, K.ACTOR); line(P3(.32, .62), P3(.42, .28), fc, K.ACTOR);
    person(...P3(-.02, .42), pal, f8, screenDir(axis === 'x' ? dir : 0, axis === 'y' ? dir : 0), { sit: true, noShadow: true });
    contact(x, y, 0, 3, 1);
  }
  function tricycle(x, y, dir, t) {   // a flatbed tricycle heaped with cabbages; the rider pedals in front
    const c = rgb(36, 36, 40), X = u => x + u * dir;
    wheel(X(.75), y, 0, .26, 'x', c); wheel(X(-.5), y - .42, 0, .26, 'x', c); wheel(X(-.5), y + .42, 0, .26, 'x', c);
    box(Math.min(X(-1.0), X(.1)), y - .5, .42, Math.max(X(-1.0), X(.1)), y + .5, .5, [60, 104, 150], { k: K.ACTOR });
    for (let k = 0; k < 9; k++) capsule([X(-.85 + (k % 3) * .3), y - .3 + Math.floor(k / 3) * .3, .62], [X(-.75 + (k % 3) * .3), y - .3 + Math.floor(k / 3) * .3, .64], .12, .1, k % 2 ? [204, 222, 166] : [160, 198, 124], 'solid');
    person(X(.42), y, .38, { skin: [214, 170, 130], hair: [50, 44, 40], coat: [40, 56, 90], legs: [40, 40, 50], hat: [30, 30, 34] }, Math.floor(t * 6), dir, { sit: true, noShadow: true });
    line([X(.6), y, .9], [X(.75), y, .3], c, K.ACTOR);
    contact(x, y, 0, 5, 1);
  }
  const lanePath = (pts) => path(pts.map(p => [p[0], p[1], p[2] || 0]));
  function smoke(t) {
    if (!(WX.V.temp < 12 || WX.V.snow > .1)) return;
    for (const [cx, cy, cz] of CHIMNEYS) for (let k = 0; k < 5; k++) {
      const age = fr(t * .22 + k / 5 + cx * .13), x = cx + age * 1.6 * WX.V.windX + Math.sin(t + k) * .1, z = cz + age * 2.2;
      project(x, cy - age * .4, z);
      const g = Math.round(232 - age * 40), c = rgb(g, g, g + 6), ix = Math.round(P.sx), iy = Math.round(P.sy);
      if (hash(k, Math.floor(t * 8)) < .75 - age * .5) { dot(ix, iy, P.d + .1, c, K.SNOWLESS); if (age > .3) dot(ix + 1, iy, P.d + .1, c, K.SNOWLESS); }
    }
  }
  const OLD = { skin: [214, 176, 140], hair: [200, 198, 192], coat: [44, 52, 78], legs: [40, 40, 48], hat: [40, 40, 44] };
  function life(t) {
    lastT = t;
    if (!walkers) {
      const laneF = lanePath([[-11.4, 10.6], [4.2, 10.6], [4.6, 11.4]]), laneE = lanePath([[10.6, -11.4], [10.6, 4.2], [11.4, 4.6]]);
      const square = lanePath([[3.2, 3.6], [3.4, 6.6], [-.6, 10.2]]), cross = lanePath([[3.6, 3.2], [6.6, 3.4], [10.2, -.6]]);
      walkers = LIFE.crowd([laneF, laneF, laneE, laneE, square, cross], 11, { pace: .4, lane: .6, seed: 21, pal: k => (k % 3 === 0 ? { coat: [[40, 48, 72], [120, 40, 40], [60, 60, 64]][k % 3], hat: [50, 46, 46] } : {}) });
      const loop = []; for (let k = 0; k <= 40; k++) { const a = -2.0 + k / 40 * 4.8; loop.push([HX + Math.cos(a) * 4.5, HY + Math.sin(a) * 4.5, ZT]); }
      const walk2 = []; for (let k = 0; k <= 30; k++) { const a = -1.2 + k / 30 * 3.6; walk2.push([HX + Math.cos(a) * 5.45, HY + Math.sin(a) * 5.45, 1.2]); }
      tourists = LIFE.crowd([path(loop), path(walk2), lanePath([[GX, 2.2], [GX, -.4], [HX + 1.6, -.4]])], 7, { pace: .3, lane: .3, seed: 44, pal: k => (k % 2 ? { coat: [[210, 60, 60], [240, 200, 70], [80, 140, 200]][k % 3] } : {}) });
    }
    const rainy = WX.V.rain + WX.V.drizzle > .25 || WX.V.storm > .5;
    PX.curTag = tagOf('hutong');
    walkers.draw(t);
    // old men under the locust tree airing their birds; one walks his covered cage along the lane
    person(4.7, 4.3, 0, OLD, 0, -1, { still: true, rain: rainy });
    person(3.6, 4.6, 0, { ...OLD, coat: [72, 68, 64], hat: null }, 0, 1, { sit: true, still: true });
    for (const [x, y, z] of [[3.6, 3.0, 1.95], [4.7, 3.7, 2.1]]) { project(x, y, z); cage(Math.round(P.sx), Math.round(P.sy) + 5, P.d + .3, false, t + x); }
    const wq = lanePath([[-10.8, 10.1], [3.0, 10.1]]).pingpong(2 + t * .28), wd = screenDir(wq[3], wq[4]);
    person(wq[0], wq[1], 0, { ...OLD, coat: [98, 86, 72] }, Math.floor(t * 4), wd, { rain: rainy });
    project(wq[0], wq[1], .5); cage(Math.round(P.sx) + wd * 2, Math.round(P.sy) + 3, P.d + .1, true, t);
    // the haws seller
    person(2.5, 6.6, 0, { skin: [204, 160, 120], hair: [40, 36, 34], coat: [150, 46, 40], legs: [40, 40, 50], hat: [204, 200, 190] }, 0, 1, { still: true, rain: rainy });
    // bicycles and the cabbage tricycle
    const cq = lanePath([[11.6, -11.0], [11.6, 3.4]]).pingpong(t * .9 + 4);
    cyclist(cq[0], cq[1], 'y', cq[4] >= 0 ? 1 : -1, { skin: [220, 180, 140], hair: [30, 28, 30], coat: [60, 110, 170], legs: [40, 40, 48] }, Math.floor(t * 8));
    const cq2 = lanePath([[-10.0, 11.4], [3.6, 11.4]]).pingpong(t * .8 + 9);
    cyclist(cq2[0], cq2[1], 'x', cq2[3] >= 0 ? 1 : -1, { skin: [230, 190, 150], hair: [60, 40, 30], coat: [200, 70, 70], legs: [50, 50, 60] }, Math.floor(t * 8));
    const tq = lanePath([[-9.4, 10.9], [4.0, 10.9]]).pingpong(t * .45 + 3);
    tricycle(tq[0], tq[1], tq[3] >= 0 ? 1 : -1, t);
    PX.curTag = tagOf('altar');
    tourists.draw(t);
    PX.curTag = 0;
    pigeons(t);
    smoke(t);
  }

  CITIES.register({
    landmarks: LMK,
    alt: '',
    blurb: 'The Temple of Heaven over a hutong: the round Hall of Prayer for Good Harvests under three blue roofs on its white marble terrace, a red wall with yellow tiles, and outside it grey courtyard houses with a persimmon tree, bicycles, a cabbage tricycle and old men airing their birds. A flock of whistling pigeons wheels overhead; in its signature mood the first snow settles on the blue tiles.',
    id: 'beijing', name: 'Beijing', native: '北京', country: 'China', lat: 39.8822, lon: 116.4066,
    note: 'Temple of Heaven · Hutong · Pigeons',
    birds: 'dark', skyTint: [170, 186, 206], hazeColor: [210, 206, 196], haze: .08,
    camera: { S: 10, cx: 0, cy: 0, lift: 34, near: 14, far: -14 },
    layout: { phoneTop: 31, webLeft: 66, webTop: 3 },
    signature: { code: 73, temp: -3, feels: -8, hum: 70, clouds: 90, wind: 2, dir: 340, m: 10 * 60 + 30, rise: 7 * 60 + 25, set: 16 * 60 + 50, note: '初雪 · First snow at the Temple of Heaven', season: 'winter', cover: .9 },
    build, life, overlay,
    react(id) {
      if (id === 'qiniandian' || id === 'pigeons') {
        flockLift = lastT;
        project(HX, HY, ZT + 10.4);
        INTERACT.scatter(Math.round(P.sx), Math.round(P.sy));
      }
    },
  });
})();
