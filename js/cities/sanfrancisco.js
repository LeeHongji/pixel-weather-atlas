'use strict';
/* San Francisco — a hill over the bay: one Golden Gate tower in International Orange with its stepped
   Art Deco portals, the main cable sweeping down over the strait with its suspenders, the deck running
   off the island's edge; on the land a street that really climbs, a cable car hauling up it with its
   gripman and riders, a row of Painted Ladies stepping up the slope, a park with a palm and a windswept
   cypress, and Karl the fog rolling in under the tower top. */
(function () {
  const LMK = [
    { id: "bridge", name: "Golden Gate Bridge", local: "Golden Gate", stat: "227 m towers · 1937", text: "Painted International Orange so it shows through the fog; it opened in 1937." },
    { id: "ladies", name: "Painted Ladies", local: "Alamo Square", stat: "Queen Anne, 1890s", text: "Pastel Victorian houses on ‘Postcard Row’, with bay windows and fish-scale gables." },
    { id: "cablecar", name: "Cable car", local: "Muni", stat: "since 1873", text: "Gripped to a cable running under the street — the last manually operated cable car system in the world." },
    { id: "cypress", name: "Monterey cypress", local: "Cupressus macrocarpa", stat: "wind-shaped", text: "Sea winds off the Pacific shear their crowns flat." },
  ];
  const tagOf = id => LMK.findIndex(l => l.id === id) + 1;
  const tagged = (id, fn) => PX.withTag(tagOf(id), fn);
  const { F, K, ramp, rgb, level, hash, noise, clamp, lerp, tone, plot, plotL, slab, box, quad, tri, cylinder, cone, sphere, capsule, line, terrain, emitter, withEmit } = PX;
  const { windowAt, gable, lamp, tree, bush, palm, person, path, screenDir, contact, dot } = KIT;

  const WL = -.6, XS = -6.2, XC = -.6, HC = 4.6;
  const ISL = (x, y) => (Math.abs(x) / 13.6) ** 4 + (Math.abs(y) / 12.6) ** 4 <= 1 - (noise(x * .7, y * .7) - .5) * .06;
  // the hill: a long climb from the right edge to a crest, then a rounded bluff down to the bay
  function hill(x) {
    if (x >= XC) return .3 + (HC - .3) * Math.max(0, (13.6 - x) / (13.6 - XC)) ** 1.15;
    const t = clamp((x - XS) / (XC - XS), 0, 1);
    return .55 + (HC - .55) * (t * t * (3 - 2 * t)) ** .55;
  }
  // house fronts | front yards | sidewalk | the cable car street | sidewalk | the park
  const YF = -1.6, YW = -.7, YS0 = .1, YS1 = 3.3, YP = 4.3, YC = 2.2;
  // the bridge: tower centre, saddle height, deck height and half-width, where the deck leaves the island
  const TX = -9.7, TY = -5.2, TOP = 15.0, DZ = 4.0, DW = 1.5, YE = 11.3;
  const cableZ = y => 4.7 + (TOP + .15 - 4.7) * (y >= TY ? ((16 - y) / (16 - TY)) ** 2 : ((y + 22) / (TY + 22)) ** 2);

  const ORANGE = [192, 54, 44], CONCRETE = [200, 196, 188], ASPHALT = [96, 96, 104], STEEL = [176, 178, 186], GRASS = [108, 146, 80];
  const BAY = [[44, 78, 98], [56, 96, 116], [74, 118, 134], [102, 144, 156]], WHITE = [246, 244, 236], GLASSC = [44, 50, 66];
  const siding = (a, z) => ((z / .2) % 1 < .2 ? -.45 : (hash(a * 3 | 0, z * 5 | 0) - .5) * .25);
  const swayCap = (fn, x, y, z, k) => { PX.capture = []; fn(); KIT.leaves.push({ pix: PX.capture, x, y, z, k }); PX.capture = null; };

  /* ---------- ground and bay ---------- */
  const lawnPath = x => 8.2 + 1.5 * Math.sin(x * .42 + 1.2);
  function landPaint(x, y, z, nx, ny, nz, ix, iy) {
    const sl = level(nx, ny, nz) - 3.4, n = (noise(x * .4, y * .4) - .5) * .5;
    if (x < XS + .4) return tone(ramp([190, 182, 168]), 2.7 + sl + hash(ix, iy) * .5, ix, iy);   // seawall
    if (y < YF - .05) { PX.TK.k = K.GRASS; return tone(ramp([98, 128, 74]), 2.5 + sl + n * 2 + hash(ix, iy) * .5, ix, iy); }
    if (y < YW) { PX.TK.k = K.GRASS; return tone(ramp([92, 126, 70]), 2.6 + sl + (hash(ix, iy) - .5) * .9, ix, iy); }
    PX.TK.k = K.ROAD;
    if (Math.abs(y - YS0) < .07 || Math.abs(y - YS1) < .07) return tone(ramp(CONCRETE), 3.4 + sl, ix, iy);   // kerbs
    if (y < YS0 || (y > YS1 && y < YP)) { // concrete sidewalk slabs
      const fx = x / .75, fy = (y + 4) / .8;
      if (fx - Math.floor(fx) < .07 || fy - Math.floor(fy) < .07) return tone(ramp(CONCRETE), 2.2 + sl, ix, iy);
      return tone(ramp(CONCRETE), 2.9 + sl + n + (hash(Math.floor(fx), Math.floor(fy)) - .5) * .4, ix, iy);
    }
    if (y <= YS1) { // the street: cable slot and rails, a zebra crossing, a manhole
      if (Math.abs(y - YC) < .045) return tone(ramp([40, 40, 46]), 2, ix, iy);
      if (Math.abs(Math.abs(y - YC) - .4) < .05) return tone(ramp(STEEL), 3.4 + sl, ix, iy);
      if (x > 5.7 && x < 6.9 && Math.abs(y - YC) > .52 && ((y / .36) % 1 + 1) % 1 < .5) return tone(ramp(WHITE), 3.1 + sl, ix, iy);
      if (Math.hypot(x - 10.0, y - 1.25) < .28) return tone(ramp([70, 70, 76]), 2.6 + (((x * 9) | 0) % 2 ? .4 : 0), ix, iy);
      return tone(ramp(ASPHALT), 2.75 + sl + n + (hash(ix, iy) - .5) * .5, ix, iy);
    }
    // the park: mown stripes, a winding path
    PX.TK.k = K.GRASS;
    if (Math.abs(y - lawnPath(x)) < .32) { PX.TK.k = K.ROAD; return tone(ramp([214, 200, 168]), 2.9 + sl + (hash(ix, iy) - .5) * .6, ix, iy); }
    const stripe = (Math.floor((x + y * .2) / .9) & 1) ? .25 : -.1;
    return tone(ramp(GRASS), 2.55 + sl + stripe + n + (hash(ix, iy) - .5) * .6, ix, iy);
  }
  function ground() {
    terrain({
      x0: -14, x1: 14, y0: -13, y1: 13, inside: (x, y) => ISL(x, y) && x >= XS, h: hill, paint: landPaint,
      skirt: { color: [124, 100, 80], lip: [96, 124, 70], bottom: -2.8, fray: true },
    });
    terrain({
      x0: -14, x1: XS + .4, y0: -13, y1: 13, inside: (x, y) => ISL(x, y) && x < XS + .3, h: () => WL, k: K.WATER,
      skirt: { bottom: -2.8, band: zz => (zz > WL - 1.1 ? [52, 90, 110] : zz > WL - 1.5 ? [72, 80, 80] : [124, 100, 80]) },
      paint(x, y, z, nx, ny, nz, ix, iy) {
        const v = .3 + (noise(x * .45, y * .6) - .5) * .5 + (x < XS - .8 ? 0 : .25);
        return rgb(...BAY[clamp(Math.floor(v * 4 + PX.bay(ix, iy) * .8), 0, 3)]);
      },
    });
  }

  /* ---------- the Golden Gate tower, cables and deck ---------- */
  function ggBridge() {
    const flute = (a, z) => ((((a + 20) / .24) % 1) < .28 ? -.75 : .1);
    const legs = [TX - DW, TX + DW];
    box(TX - 2.3, TY - 1.1, WL - .1, TX + 2.3, TY + 1.1, WL + .5, [178, 174, 166], { tex: 'stone' });   // the pier
    // each leg in five stages, stepping in at every portal
    const st = [[WL + .5, 6.1, .78, 1.0], [6.1, 8.7, .72, .92], [8.7, 11.3, .66, .84], [11.3, 13.9, .6, .76], [13.9, TOP, .54, .7]];
    for (const lx of legs) for (const [z0, z1, wx, wy] of st) box(lx - wx / 2, TY - wy / 2, z0, lx + wx / 2, TY + wy / 2, z1, ORANGE, { tex: flute });
    // the portal struts: fluted, with stepped Art Deco corners under each
    const inner = (z) => { for (const s of st) if (z <= s[1]) return s[2] / 2; return .29; };
    for (const zt of [6.1, 8.7, 11.3, 13.9]) {
      const iw = inner(zt - .1), xa = legs[0] + iw, xb = legs[1] - iw;
      box(xa, TY - .28, zt - .8, xb, TY + .28, zt, ORANGE, { tex: (a, z) => ((((a + 20) / .38) % 1) < .2 && z > zt - .66 && z < zt - .16 ? -.8 : 0) + (z > zt - .1 ? .45 : z < zt - .7 ? -.5 : 0) });
      for (const [sx, dir] of [[xa, 1], [xb, -1]]) for (let k = 0; k < 2; k++) {
        const e0 = sx + dir * k * .14, e1 = sx + dir * (k + 1) * .14 + dir * .0;
        box(Math.min(sx, e1), TY - .26, zt - .8 - (2 - k) * .16, Math.max(sx, e1), TY + .26, zt - .8, ORANGE);
      }
    }
    // the crown: a stepped cap over the top strut and the cable saddles
    box(legs[0], TY - .3, TOP - .55, legs[1], TY + .3, TOP, ORANGE, { tex: (a) => ((((a + 20) / .3) % 1) < .22 ? -.7 : 0) });
    for (const lx of legs) {
      box(lx - .24, TY - .32, TOP, lx + .24, TY + .32, TOP + .18, ORANGE);
      box(lx - .14, TY - .2, TOP + .18, lx + .14, TY + .2, TOP + .3, ORANGE);
      withEmit(emitter([255, 60, 50], 'always'), () => sphere(lx, TY, TOP + .36, .07, [220, 60, 50], 'solid'));
    }
    // floodlights wash the tower after dark
    KIT.light(TX, TY + 2.2, 4.6, 6.5, [255, 176, 120], 1.1);
    KIT.light(TX, TY + 1.6, 11.2, 5.2, [255, 176, 120], 1.0);
    // below the deck: a strut and the X-bracing
    box(legs[0] + .39, TY - .28, DZ - 1.0, legs[1] - .39, TY + .28, DZ - .55, ORANGE);
    for (const s of [-1, 1]) capsule([TX - s * (DW - .45), TY, WL + .7], [TX + s * (DW - .45), TY, DZ - 1.05], .1, .1, ORANGE, 'solid');
    // the deck: a Warren truss face, the roadway with its lanes, railings and lamps
    const s = PX.step(), y0 = -11.3, y1 = YE, TR = ramp(ORANGE);
    for (let y = y0; y <= y1; y += s) {
      for (let z = DZ - .52; z <= DZ; z += s) {
        const u = ((y + 20) / .5) % 1, v = (z - (DZ - .52)) / .52;
        const member = Math.abs(u - (Math.floor((y + 20) / .5) & 1 ? v : 1 - v)) < .14 || v < .14 || v > .86;
        plotL(TX + DW, y, z, member ? TR : ramp([70, 40, 44]), level(1, 0, 0) + (member ? .2 : -.4), F.RIGHT, K.SOLID);
      }
      for (let x = TX - DW; x <= TX + DW; x += s) {
        const lane = Math.abs(((x - TX) / .5) % 1) < .07 && (Math.floor((y + 20) / .35) & 1) && Math.abs(x - TX) < DW - .2;
        const edge = Math.abs(x - TX) > DW - .14;
        plotL(x, y, DZ, ramp(edge ? ORANGE : lane ? WHITE : [92, 92, 100]), 3.0 + (lane ? .3 : 0) + (hash(x * 13 | 0, y * 13 | 0) - .5) * .4, F.UP, K.ROAD);
      }
    }
    // the cut end of the deck where it leaves the island
    box(TX - DW, YE - .05, DZ - .52, TX + DW, YE, DZ, [90, 46, 46]);
    const rl = TR[3], lampE = emitter([255, 200, 120], 'lamp');
    for (const ex of [TX - DW, TX + DW]) {
      for (let y = y0; y < y1; y += .12) line([ex, y, DZ + .32], [ex, y + .12, DZ + .32], rl);
      for (let y = y0; y <= y1; y += .36) line([ex, y, DZ], [ex, y, DZ + .32], TR[2]);
      for (let y = y0 + .4; y <= y1; y += 1.6) {
        line([ex, y, DZ], [ex, y, DZ + .85], rgb(150, 150, 156));
        withEmit(lampE, () => plot(ex - Math.sign(ex - TX) * .1, y, DZ + .86, rgb(236, 224, 196), F.ROUND, K.GLASS));
      }
    }
    // the two main cables, sweeping down to the deck and off the island; suspenders every few metres
    for (const cx of [TX - DW, TX + DW]) {
      const c3 = TR[cx > TX ? 2 : 3];
      for (let y = y0; y < y1; y += .1) {
        line([cx, y, cableZ(y)], [cx, y + .1, cableZ(y + .1)], c3);
        line([cx, y, cableZ(y) - .07], [cx, y + .1, cableZ(y + .1) - .07], TR[2]);
      }
      for (let y = y0 + .25; y <= y1; y += .92) if (Math.abs(y - TY) > .6) line([cx, y, cableZ(y) - .07], [cx, y, DZ + .32], TR[cx > TX ? 2 : 3]);
    }
  }

  /* ---------- the Painted Ladies ---------- */
  // paint on the row's front plane (a along x, z up)
  function lp(a0, a1, z0, z1, color, shape, o = {}) {
    const rp = ramp(color), s = PX.step(), L0 = level(0, 1, 0) + (o.dL || 0), k = o.k != null ? o.k : PX.curKind, off = o.off != null ? o.off : .02, y = (o.y != null ? o.y : YF) + off;
    for (let a = a0; a <= a1 + 1e-6; a += s) for (let z = z0; z <= z1 + 1e-6; z += s) {
      const v = shape ? shape(a, z) : 0;
      if (v === null || v === undefined || v === false) continue;
      plotL(a, y, z, rp, L0 + (v === true ? 0 : v), F.LEFT, k);
    }
  }
  // any vertical panel from (x0,y0) to (x1,y1); shape gets (distance along, z)
  function vpanel(p0, p1, z0, z1, color, shape, o = {}) {
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1], len = Math.hypot(dx, dy), nx = dy / len, ny = -dx / len;
    const sgn = nx + ny >= 0 ? 1 : -1, NX = nx * sgn, NY = ny * sgn, rp = ramp(color), s = PX.step(), off = o.off || 0;
    const L0 = level(NX, NY, 0) + (o.dL || 0), f = NY > Math.abs(NX) ? F.LEFT : F.RIGHT, k = o.k != null ? o.k : PX.curKind;
    for (let d = 0; d <= len + 1e-6; d += s) for (let z = z0; z <= z1 + 1e-6; z += s) {
      const v = shape ? shape(d, z) : 0;
      if (v === null || v === undefined || v === false) continue;
      plotL(p0[0] + dx * d / len + NX * off, p0[1] + dy * d / len + NY * off, z, rp, L0 + (v === true ? 0 : v), f, k);
    }
  }
  // a window on a panel: frame, glass that glows at night, a sash bar; on the front plane or a bay face
  function pwin(paint, ac, z0, w, h, frame, sash, o = {}) {
    const hw = w / 2, top = z0 + h;
    const inside = (a, z, p) => Math.abs(a - ac) <= hw - p && z >= z0 + p * .8 && (o.arch && z > top - hw ? Math.hypot(a - ac, z - (top - hw)) <= hw - p : z <= top - p * .8);
    paint(ac - hw, ac + hw, z0, top, frame, (a, z) => (inside(a, z, 0) ? .3 : null), .03);
    withEmit(emitter([255, 206, 136], 'window', { p: .6 }), () => paint(ac - hw, ac + hw, z0, top, GLASSC, (a, z) => (inside(a, z, .12) && Math.abs(z - (z0 + h * .58)) > .05 ? (z > top - h * .35 ? .5 : 0) : null), .04, K.GLASS));
    paint(ac - hw, ac + hw, z0, top, sash, (a, z) => (inside(a, z, .12) && Math.abs(z - (z0 + h * .58)) <= .05 ? .2 : null), .045);
    paint(ac - hw - .06, ac + hw + .06, top, top + .2, frame, (a, z) => (o.pediment ? (z - top < .2 * (1 - Math.abs(a - ac) / (hw + .06)) ? .45 : null) : (z - top < .1 ? .45 : null)), .06);
    paint(ac - hw - .05, ac + hw + .05, z0 - .09, z0, frame, () => .45, .07);
  }
  function lady(H) {
    const w = H.x1 - H.x0, ac = (H.x0 + H.x1) / 2, hw = w / 2;
    H.y0 = H.y0 || -6.8;
    const gTop = Math.max(hill(H.x0), hill(H.x1), H.x0 < XC && H.x1 > XC ? HC : -9), gLow = Math.min(hill(H.x0), hill(H.x1));
    const zf = gTop + .12, z1 = zf + .85, z2 = z1 + 1.72, zE = z2 + 1.55, GH = 2.05;
    const TRIM = H.trim || WHITE, SASH = H.accent;
    const front = (a0, a1, z0, z1_, c, shape, off = .02, k) => lp(a0, a1, z0, z1_, c, shape, { off, k });
    // body, roof, chimney
    box(H.x0, H.y0, gLow - .3, H.x1, YF - .05, zE, H.body, { tex: siding, noTop: true });
    PX.withKind(K.ROOF, () => gable(H.x0 + .02, H.y0, H.x1 - .02, YF - .04, zE, GH * .92, 'y', H.roof || [74, 76, 90], { over: .1, tex: 'slate' }));
    box(H.x1 - .6, H.y0 + 1.2, zE + .4, H.x1 - .2, H.y0 + 1.6, zE + 1.5, [150, 92, 76], { tex: 'brick' });
    // the front: a concrete foundation, clapboard to the eave, fish-scale shingles in the gable, white bargeboards
    front(H.x0, H.x1, gLow - .3, zf, [176, 172, 164], (a, z) => (z <= zf ? (hash(a * 4 | 0, z * 4 | 0) - .5) * .4 : null), .0);
    front(H.x0, H.x1, zf, zE, H.body, siding, 0);
    front(H.x0, H.x1, zE, zE + GH, H.scale || H.accent, (a, z) => {
      const u = Math.abs(a - ac) / hw, t = zE + GH * (1 - u);
      if (z > t) return null;
      if (z > t - .16) return null;
      const row = Math.floor((z - zE) / .2), fa = (a / .2 + (row & 1) * .5) % 1;
      return ((z - zE) / .2 % 1) < .25 + Math.abs(fa - .5) * .5 ? -.55 : .2;
    }, 0);
    front(H.x0 - .14, H.x1 + .14, zE - .1, zE + GH + .25, TRIM, (a, z) => {
      const u = Math.abs(a - ac) / (hw + .14), t = zE - .02 + (GH + .1) * (1 - u);
      return z <= t + .05 && z > t - .2 ? .45 : null;
    }, .08);
    capsule([ac, YF + .08, zE + GH + .1], [ac, YF + .08, zE + GH + .55], .045, .02, TRIM);
    // cornice with brackets under the gable, a frieze between floors, corner boards
    front(H.x0 - .05, H.x1 + .05, zE - .32, zE + .02, TRIM, (a, z) => (z < zE - .2 ? (((a * 6) | 0) % 2 ? .4 : -.6) : .4), .09);
    front(H.x0, H.x1, z2 - .08, z2 + .06, TRIM, () => .3, .04);
    for (const a of [H.x0 + .06, H.x1 - .06]) front(a - .06, a + .06, zf, zE, SASH, () => .2, .03);
    if (H.side) KIT.windows('x', H.x1, H.y0 + .8, YF - .8, { cols: 3, rows: 2, z0: z1 + .2, dz: 1.72, w: .46, h: 1.05, frame: TRIM, glass: GLASSC, p: .6 });
    // the attic: a pair of round-topped windows
    for (const s of [-1, 1]) pwin(front2, ac + s * .22, zE + .35, .34, .62, TRIM, SASH, { arch: true });
    // the bay window: front face and the cant toward the camera, two storeys of tall sashes over panels
    const bx0 = H.bay ? H.x1 - 1.32 : H.x0 + .2, bx1 = bx0 + 1.12, bd = .42, bz0 = zf + .1, bz1 = zE - .3;
    const fy = YF + bd;
    const bayFront = (a0, a1, z0, z1_, c, shape, off = .02, k) => lp(a0, a1, z0, z1_, c, shape, { off, k, y: fy });
    bayFront(bx0 + .24, bx1 - .24, bz0, bz1, H.body, siding, 0);
    const cant = (d0, d1, z0, z1_, c, shape, off = .02, k) => {
      const L = Math.hypot(.24, bd), p0 = [bx1 - .24, fy], p1 = [bx1, YF];
      vpanel(p0, p1, z0, z1_, c, (d, z) => (d >= d0 * L / .24 && d <= d1 * L / .24 ? shape(bx1 - .24 + d * .24 / L, z) : null), { off, k });
    };
    cant(0, .24, bz0, bz1, H.body, siding, 0);
    for (const [z0, h] of [[z1 + .18, 1.3], [z2 + .16, 1.15]]) {
      pwin(bayFront2(fy), (bx0 + bx1) / 2, z0, .52, h, TRIM, SASH);
      if (z0 > z2) bayFront(bx0 + .26, bx1 - .26, z0 - .56, z0 - .14, SASH, (a, z) => (Math.abs(a - (bx0 + bx1) / 2) < .2 ? .3 : -.2), .03);
      cant(.04, .2, z0, z0 + h, TRIM, (a, z) => (z < z0 + .08 || z > z0 + h - .08 ? .3 : (Math.abs(z - (z0 + h * .58)) < .05 ? .3 : null)), .03);
      withEmit(emitter([255, 206, 136], 'window', { p: .6 }), () => cant(.07, .17, z0 + .08, z0 + h - .08, GLASSC, (a, z) => (Math.abs(z - (z0 + h * .58)) < .05 ? null : .3), .04, K.GLASS));
    }
    box(bx0 + .1, YF, bz1, bx1 - .1, fy + .04, bz1 + .12, TRIM);
    box(bx0 + .2, YF, bz0 - .02, bx1 - .2, fy, bz0 + .02, TRIM);
    // the door side: a tall window upstairs, the door under a bracketed hood, a flight of steps down to the sidewalk
    const da = H.bay ? H.x0 + .62 : H.x1 - .62;
    pwin(front2, da, z2 + .16, .5, 1.15, TRIM, SASH, { pediment: true });
    front(da - .32, da + .32, z1, z1 + 1.62, TRIM, () => .3, .03);
    front(da - .24, da + .24, z1, z1 + 1.3, H.door || SASH, (a, z) => (Math.abs(a - da) < .03 ? -.8 : ((z - z1) / .32 | 0) % 2 ? .3 : -.1), .04);
    withEmit(emitter([255, 200, 130], 'window', { p: .7 }), () => front(da - .2, da + .2, z1 + 1.36, z1 + 1.56, GLASSC, () => .4, .04, K.GLASS));
    box(da - .42, YF, z1 + 1.66, da + .42, YF + .5, z1 + 1.8, TRIM);
    for (const s of [-1, 1]) line([da + s * .36, YF + .45, z1], [da + s * .36, YF + .45, z1 + 1.66], ramp(TRIM)[3]);
    const g0 = hill(da), n = Math.max(3, Math.round((z1 - g0) / .17)), STEP = [176, 164, 150];
    for (let k = 0; k < n; k++) {
      const ya = YF + (k / n) * (YW - YF + .1), yb = YF + ((k + 1) / n) * (YW - YF + .1), zt = z1 - (k / n) * (z1 - g0);
      box(da - .3, ya, g0 - .2, da + .3, yb, zt, STEP);
    }
    for (const s of [-1, 1]) {
      line([da + s * .32, YF, z1 + .45], [da + s * .32, YW + .1, g0 + .45], ramp(TRIM)[4]);
      for (let k = 0; k <= 4; k++) { const t = k / 4, yy = lerp(YF, YW + .1, t), zz = lerp(z1, g0, t); line([da + s * .32, yy, zz], [da + s * .32, yy, zz + .45], ramp(TRIM)[2]); }
    }
    // the garden-level window under the bay, and a hedge
    pwin(bayFront2(fy), (bx0 + bx1) / 2, zf + .3, .46, .4, TRIM, SASH);
    const hx = H.bay ? H.x1 - .5 : H.x0 + .5;
    hBush(hx, YW - .3, hill(hx), .32, [62, 104, 66], H.seed, H.flowers);
  }
  // adapters so pwin can paint on the front plane or on a bay's front face
  function front2(a0, a1, z0, z1, c, shape, off, k) { lp(a0, a1, z0, z1, c, shape, { off, k }); }
  function bayFront2(y) { return (a0, a1, z0, z1, c, shape, off, k) => lp(a0, a1, z0, z1, c, shape, { off, k, y }); }

  const LADIES = [
    { x0: -1.95, x1: .5, body: [128, 172, 226], accent: [44, 62, 120], scale: [236, 206, 120], bay: 1, seed: 1, flowers: [236, 120, 160] },
    { x0: .5, x1: 2.95, body: [240, 150, 172], accent: [118, 48, 84], scale: [150, 196, 210], bay: 0, seed: 2 },
    { x0: 2.95, x1: 5.4, body: [132, 202, 156], accent: [44, 98, 70], scale: [240, 170, 150], bay: 1, seed: 3, flowers: [240, 210, 90] },
    { x0: 5.4, x1: 7.85, body: [246, 208, 104], accent: [150, 74, 40], scale: [116, 166, 200], bay: 0, seed: 4 },
    { x0: 7.85, x1: 10.3, body: [176, 146, 218], accent: [80, 56, 126], scale: [244, 196, 120], bay: 1, seed: 5, flowers: [236, 100, 90] },
    { x0: 10.3, x1: 12.75, body: [244, 166, 118], accent: [42, 100, 104], scale: [150, 206, 190], bay: 0, seed: 6, side: true },
  ];

  /* ---------- plants rooted on the slope (the kit's trees, palms and bushes always stand at z = 0) ---------- */
  function hTree(x, y, z0, o) {
    const sc = o.scale || 1, set = KIT.LEAF_SETS[o.leaves || 'summer'], seed = o.seed || 0, bark = [88, 70, 58], h = (o.h || 2.4) * sc;
    capsule([x, y, z0], [x + .15 * sc, y, z0 + h], .2 * sc, .12 * sc, bark, 'rough');
    capsule([x + .1 * sc, y, z0 + h * .7], [x - .7 * sc, y - .3 * sc, z0 + h + .7 * sc], .1 * sc, .07 * sc, bark, 'rough');
    capsule([x + .1 * sc, y, z0 + h * .75], [x + .8 * sc, y + .4 * sc, z0 + h + .8 * sc], .1 * sc, .07 * sc, bark, 'rough');
    const spread = 1.35 * sc, cz = z0 + h + .9 * sc;
    for (let n = 0; n < (o.count || 140); n++) {
      const kk = n + seed * 1000, a = hash(kk, 7) * 6.283, tt = hash(kk, 8) * 2 - 1, d = Math.cbrt(hash(kk, 9)) * spread;
      const fl = Math.sqrt(1 - tt * tt), rx = Math.cos(a) * fl * d, ry = Math.sin(a) * fl * d, rz = tt * d * .8;
      const tn = hash(kk, 10) + rz / spread * .35 - (rx + ry) / spread * .12, leaf = tn > .74 ? set[2] : tn > .32 ? set[1] : set[0];
      swayCap(() => sphere(x + rx, y + ry, cz + rz, (.22 + hash(kk, 11) * .2) * sc, leaf, 'leaf'), x + rx, y + ry, cz + rz, kk);
    }
  }
  function hPalm(x, y, z0, o) {
    const h = o.h || 4.2, lean = o.lean || [.6, .2], seed = o.seed || 0, greens = KIT.LEAF_SETS.tropic;
    const pt = t => [x + lean[0] * t * t, y + lean[1] * t * t, z0 + h * t];
    for (let k = 0; k < 24; k++) capsule(pt(k / 24), pt((k + 1) / 24), .17 - k * .002, .16 - k * .002, k % 3 === 0 ? [104, 84, 66] : [138, 112, 86], 'solid');
    const top = pt(1);
    for (let f = 0; f < (o.fronds || 9); f++) {
      const a = f / (o.fronds || 9) * 6.283 + seed, len = 1.8 + hash(f, seed + 3) * .6;
      for (let q = 1; q <= 14; q++) {
        const t = q / 14, rr = len * t, droop = Math.sin(t * Math.PI * .5) * .5 - t * t * 1.5;
        const px = top[0] + Math.cos(a) * rr, py = top[1] + Math.sin(a) * rr, pz = top[2] + .35 + droop;
        swayCap(() => sphere(px, py, pz, .16 - t * .08, greens[q % 3 === 0 ? 2 : t > .5 ? 1 : (hash(f, q) > .5 ? 1 : 0)], 'leaf'), px, py, pz, f * 31 + q);
        if (q % 2 === 0) for (const sd of [-1, 1]) {
          const lx = px - Math.sin(a) * .22 * sd, ly = py + Math.cos(a) * .22 * sd;
          swayCap(() => sphere(lx, ly, pz - .12, .09, greens[1], 'leaf'), lx, ly, pz, f * 31 + q + sd);
        }
      }
    }
    sphere(top[0], top[1], top[2] + .2, .3, [96, 78, 56], 'solid');
  }
  function hBush(x, y, z0, r, color, seed, flowers) {
    for (let n = 0; n < 16; n++) {
      const a = hash(n, seed) * 6.283, d = hash(n, seed + 1) * r * .7, fl = flowers && hash(n, seed + 7) > .6;
      sphere(x + Math.cos(a) * d, y + Math.sin(a) * d, z0 + r * .55 + hash(n, seed + 2) * r * .4, r * (.35 + hash(n, seed + 3) * .25), fl ? flowers : color, 'leaf');
    }
  }

  /* ---------- trees ---------- */
  // a Monterey cypress, bent by the sea wind into flat dark pads
  function montereyCypress(x, y, z0, sc, seed) {
    const BARK = [96, 78, 64], DARK = [40, 66, 52], MID = [58, 90, 64];
    const lean = [-.5 * sc, .25 * sc];
    capsule([x, y, z0], [x + lean[0], y + lean[1], z0 + 2.4 * sc], .16 * sc, .1 * sc, BARK, 'rough');
    const pads = [[0, 0, 2.6, 1.6], [-.9, .3, 2.2, 1.1], [.7, -.2, 2.0, 1.0], [-.3, .4, 3.1, 1.0]];
    pads.forEach(([px, py, pz, r], j) => {
      capsule([x + lean[0] * .6, y + lean[1] * .6, z0 + 1.6 * sc], [x + (px + lean[0]) * sc, y + (py + lean[1]) * sc, z0 + pz * sc], .07 * sc, .05 * sc, BARK, 'rough');
      for (let n = 0; n < 34; n++) {
        const a = hash(n, j + seed * 9) * 6.283, d = Math.sqrt(hash(n, j + 40)) * r * sc;
        const cx = x + (px + lean[0]) * sc + Math.cos(a) * d, cy = y + (py + lean[1]) * sc + Math.sin(a) * d * .8, cz = z0 + pz * sc + (hash(n, j + 50) - .3) * .4 * sc;
        swayCap(() => sphere(cx, cy, cz, (.2 + hash(n, j + 60) * .14) * sc, hash(n, j + 70) > .65 ? MID : DARK, 'leaf'), cx, cy, cz, n + j * 40 + seed);
      }
    });
  }

  /* ---------- street furniture ---------- */
  function stopSign(x, y) {
    const z = hill(x);
    capsule([x, y, z], [x, y, z + 1.55], .035, .035, [150, 150, 156]);
    const R = [196, 40, 44];
    for (let a = -.3; a <= .3; a += .02) for (let zz = -.3; zz <= .3; zz += .02) {
      const ax = Math.abs(a), az = Math.abs(zz);
      if (ax > .3 || az > .3 || ax + az > .42) continue;
      const rim = ax > .25 || az > .25 || ax + az > .36;
      const letters = !rim && az < .07 && Math.abs(((a + .3) / .12) % 1 - .5) < .3 && ((a * 50 | 0) % 3 !== 0);
      plotL(x + a, y + .06, z + 1.55 + zz, ramp(rim || letters ? WHITE : R), level(0, 1, 0) + (rim || letters ? .5 : 0), F.LEFT, K.SOLID);
    }
  }
  function hydrant(x, y) {
    const z = hill(x);
    cylinder(x, y, z, z + .42, .09, [236, 234, 226]);
    revolve(x, y, [[z + .42, .1], [z + .5, .1], [z + .56, .05], [z + .6, 0]], [60, 90, 170]);
    sphere(x + .11, y, z + .28, .05, [236, 234, 226], 'solid');
  }
  const revolve = PX.revolve;
  function parkedCar(x, y, col, seed) {
    const L = 1.9, W = .82, xa = x - L / 2, za = hill(xa), zb = hill(xa + L), sl = (zb - za) / L, zr = xx => za + (xx - xa) * sl;
    const side = (s0, s1, z0, z1, c, shape, yy) => { const rp = ramp(c), st = PX.step(); for (let s = s0; s <= s1; s += st) for (let z = z0; z <= z1; z += st) { const v = shape ? shape(s, z) : 0; if (v === null) continue; plotL(xa + s, yy, zr(xa + s) + z, rp, level(0, 1, 0) + v, F.LEFT, K.SOLID); } };
    const top = (s0, s1, z, y0, y1, c, kk) => { const rp = ramp(c), st = PX.step(); for (let s = s0; s <= s1; s += st) for (let yy = y0; yy <= y1; yy += st) plotL(xa + s, yy, zr(xa + s) + z, rp, 3.3, F.UP, kk || K.SOLID); };
    const end = (z0, z1, c) => { const rp = ramp(c), st = PX.step(); for (let yy = y - W / 2; yy <= y + W / 2; yy += st) for (let z = z0; z <= z1; z += st) plotL(xa + L, yy, zr(xa + L) + z, rp, level(1, 0, 0) + (z > .5 ? -.2 : 0), F.RIGHT, K.SOLID); };
    side(0, L, .12, .5, col, (s, z) => (z < .2 ? -.6 : 0), y + W / 2);
    top(0, .45, .5, y - W / 2, y + W / 2, col);
    top(L - .4, L, .5, y - W / 2, y + W / 2, col);
    side(.45, L - .4, .5, .82, [70, 84, 104], (s, z) => (s < .6 || Math.abs(s - 1.0) < .05 || s > L - .55 ? -.2 : .3), y + W / 2 - .06);
    top(.5, L - .45, .82, y - W / 2 + .06, y + W / 2 - .06, col);
    end(.12, .5, col);
    for (const s of [.4, L - .4]) { PX.project(xa + s, y + W / 2 + .02, zr(xa + s) + .12); for (let q = -1; q <= 1; q++) for (let r = -1; r <= 1; r++) if (q * q + r * r < 2) dot(Math.round(PX.P.sx) + q, Math.round(PX.P.sy) + r, PX.P.d + .1, rgb(30, 30, 34), K.SOLID); }
  }

  function build() {
    ground();
    tagged('bridge', ggBridge);
    tagged('ladies', () => { for (const H of LADIES) lady(H); });
    // trees: windswept cypresses on the bluff and behind the row, a palm and park trees in front
    tagged('cypress', () => montereyCypress(-4.4, -8.6, hill(-4.4), 1.0, 1));
    tagged('cypress', () => montereyCypress(-3.4, -3.6, hill(-3.4), .85, 2));
    tagged('cypress', () => montereyCypress(-4.6, 6.6, hill(-4.6), .9, 3));
    for (const [x, y, s] of [[3.6, -8.4, 1.0], [8.6, -8.6, .9], [11.6, -7.6, .8]]) hTree(x, y, hill(x), { scale: s, leaves: 'olive', seed: x | 0, h: 2.6 });
    hPalm(1.6, 7.2, hill(1.6), { h: 4.4, lean: [.3, .4], seed: 2, fronds: 11 });
    hTree(7.2, 10.2, hill(7.2), { scale: 1.05, leaves: 'summer', seed: 7 });
    hTree(10.6, 6.4, hill(10.6), { scale: .8, leaves: 'summer', seed: 9 });
    hTree(4.4, 11.6, hill(4.4), { scale: .9, leaves: 'summer', seed: 13 });
    tagged('cypress', () => montereyCypress(11.4, 9.2, hill(11.4), .8, 4));
    // a low hedge along the park's kerb, a flower bed round the palm
    for (let x = -1.2; x < 12.6; x += .55) if (Math.abs(x - 6.3) > .9 && ISL(x, YP + .35)) hBush(x, YP + .35, hill(x), .26, [58, 100, 62], x * 7 | 0, hash(x * 9 | 0, 2) > .7 ? [236, 200, 90] : null);
    for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283, x = 1.6 + Math.cos(a) * .85, y = 7.2 + Math.sin(a) * .85; hBush(x, y, hill(x), .18, [70, 116, 64], k, [[226, 80, 96], [240, 200, 80], [246, 240, 230]][k % 3]); }
    // lamps, a stop sign at the crossing, a hydrant, benches, a picnic blanket
    for (const x of [1.8, 7.4, 12.0]) lamp(x, YS1 + .45, 2.8 + hill(x), { iron: [70, 84, 86], arm: [0, -.5], r: 3 });
    for (const x of [4.6, 10.2]) lamp(x, YS0 - .35, 2.8 + hill(x), { iron: [70, 84, 86], arm: [0, .5], r: 3 });
    stopSign(6.95, YS1 + .4);
    hydrant(4.1, YS1 + .35);
    for (const [x, y] of [[3.6, lawnPath(3.6) + .7], [9.0, lawnPath(9.0) - .7]]) { const z = hill(x); box(x - .6, y - .16, z + .32, x + .6, y + .16, z + .4, [120, 90, 64]); box(x - .6, y - .2, z + .4, x + .6, y - .12, z + .75, [120, 90, 64]); }
    for (let a = 4.6; a <= 5.8; a += PX.step()) for (let b = 10.4; b <= 11.2; b += PX.step()) plotL(a, b, hill(a) + .02, ramp(((a * 3 | 0) + (b * 3 | 0)) % 2 ? [220, 70, 66] : WHITE), 3.3, F.UP, K.SOLID);
    parkedCar(2.6, .58, [70, 120, 170], 1);
    parkedCar(8.3, .58, [48, 92, 74], 2);
    parkedCar(11.6, .58, [176, 52, 46], 3);
    EM.car = emitter([255, 236, 190], 'lamp');
    EM.cab = emitter([255, 214, 150], 'always');
  }
  const EM = { car: 0, cab: 0 };

  /* ---------- the cable car ---------- */
  const CL = 4.2, CW = 1.16, CH = 1.8;
  function cableCar(xc, t, moving, dirx) {
    const xa = xc - CL / 2, za = hill(xa + .6), zb = hill(xa + CL - .6), sl = (zb - za) / (CL - 1.2), zr = x => za + (x - xa - .6) * sl;
    const yF = YC + CW / 2, st = PX.step();
    const MAROON = [146, 38, 44], CREAM = [234, 220, 184], GOLDT = [216, 176, 84], BLUE = [52, 70, 118], WOOD = [130, 92, 60];
    const side = (s0, s1, z0, z1, c, shape, off = 0, k = K.ACTOR) => {
      const rp = ramp(c);
      for (let s = s0; s <= s1 + 1e-6; s += st) for (let z = z0; z <= z1 + 1e-6; z += st) {
        const v = shape ? shape(s, z) : 0;
        if (v === null) continue;
        plotL(xa + s, yF + off, zr(xa + s) + z, rp, level(0, 1, 0) + v, F.LEFT, k);
      }
    };
    const end = (sx, z0, z1, c, shape, k = K.ACTOR) => {
      const rp = ramp(c);
      for (let yy = YC - CW / 2; yy <= yF + 1e-6; yy += st) for (let z = z0; z <= z1 + 1e-6; z += st) {
        const v = shape ? shape(yy, z) : 0;
        if (v === null) continue;
        plotL(xa + sx, yy, zr(xa + sx) + z, rp, level(1, 0, 0) + v, F.RIGHT, k);
      }
    };
    const roofTop = (s0, s1, z, y0, y1, c, L = 3.3) => { const rp = ramp(c); for (let s = s0; s <= s1 + 1e-6; s += st) for (let yy = y0; yy <= y1 + 1e-6; yy += st) plotL(xa + s, yy, zr(xa + s) + z, rp, L + (((s * 5) | 0) % 2 ? .15 : 0), F.UP, K.ACTOR); };
    // trucks and wheels
    for (const s of [.7, CL - .7]) { side(s - .4, s + .4, .02, .28, [50, 48, 52], (ss, z) => (Math.hypot(ss - s + (ss > s ? -.2 : .2), z - .14) < .13 ? .3 : -.2), -.1); }
    // the running board and the maroon dash all along, a gold stripe and the car's name
    side(0, CL, .28, .36, WOOD, () => .2, .1);
    side(0, CL, .36, .86, MAROON, (s, z) => (Math.abs(z - .78) < .025 ? null : z > .82 ? .4 : ((s * 3) % 1 < .04 ? -.5 : 0)));
    side(0, CL, .76, .8, GOLDT, () => .4, .01);
    side(1.5, 2.7, .48, .62, GOLDT, (s, z) => (((s * 14) | 0) % 3 === 2 || (z * 30 | 0) % 2 ? null : .3), .01);
    // the closed saloon in the middle: cream panels, a row of windows lit after dark
    side(1.15, CL - 1.15, .86, 1.62, CREAM, (s, z) => (z > 1.5 ? .4 : 0));
    for (let k = 0; k < 4; k++) {
      const wc = 1.42 + k * .45;
      withEmit(EM.cab, () => side(wc - .16, wc + .16, .98, 1.44, GLASSC, (s, z) => (z > 1.3 ? .5 : 0), .02, K.GLASS));
      side(wc - .19, wc + .19, .95, .98, WOOD, () => .2, .02);
    }
    // the open grip sections at both ends: outward-facing benches, white poles, riders
    for (const [s0, s1] of [[.12, 1.12], [CL - 1.12, CL - .12]]) {
      side(s0, s1, .86, 1.02, WOOD, () => .3, -.25);
      for (let s = s0; s <= s1 + .01; s += .5) line([xa + s, yF - .02, zr(xa + s) + .86], [xa + s, yF - .02, zr(xa + s) + 1.62], rgb(226, 224, 214), K.ACTOR);
    }
    // the roof with its overhang and clerestory
    roofTop(-.12, CL + .12, 1.66, YC - CW / 2 - .06, yF + .08, [92, 74, 66]);
    side(-.12, CL + .12, 1.6, 1.66, CREAM, () => .3, .08);
    roofTop(.5, CL - .5, 1.82, YC - .3, YC + .3, [120, 98, 84], 3.4);
    side(.5, CL - .5, 1.66, 1.82, CREAM, (s, z) => ((s * 4) % 1 < .5 ? -.6 : .2), -CW / 2 + .3);
    // the end facing downhill: dash, headlamp, destination board
    end(CL, .36, .86, MAROON, (yy, z) => (Math.abs(yy - YC) < .1 && Math.abs(z - .62) < .1 ? null : 0));
    withEmit(EM.car, () => end(CL + .01, .52, .72, [240, 232, 200], (yy, z) => (Math.abs(yy - YC) < .1 ? .5 : null), K.GLASS));
    end(CL, 1.5, 1.66, [30, 30, 36], (yy, z) => (Math.abs(yy - YC) < .35 ? (((yy * 20) | 0) % 2 ? .6 : 0) : null));
    // gripman at the front, riders on the benches and hanging off the running board
    const ph = Math.floor(t * 4);
    const front = dirx < 0 ? .62 : CL - .62;
    person(xa + front, YC, zr(xa + front) + .36, { skin: [214, 170, 132], hair: [50, 40, 34], coat: [40, 52, 86], legs: [36, 38, 48], hat: [40, 52, 86] }, 0, dirx < 0 ? -1 : 1, { still: true, noShadow: true });
    line([xa + front + dirx * .25, YC + .1, zr(xa + front) + .4], [xa + front + dirx * .3 + (moving ? 0 : -dirx * .1), YC + .1, zr(xa + front) + 1.2], rgb(60, 56, 52), K.ACTOR);
    for (let k = 0; k < 6; k++) {
      const s = (k < 3 ? .3 : CL - 1.0) + (k % 3) * .32;
      if (Math.abs(s - front) < .25) continue;
      person(xa + s, yF + .05, zr(xa + s) + .82, KIT.palette(k + 60), 0, 1, { sit: true, still: true, noShadow: true });
    }
    for (const s of [1.3, CL - 1.4]) person(xa + s, yF + .22, zr(xa + s) + .3, KIT.palette(s * 7 | 0), ph, s > 2 ? 1 : -1, { still: true, noShadow: true });
    contact(xc, YC, zr(xc), 7, 2);
  }

  /* ---------- what moves ---------- */
  let walkers = null, sitters = null;
  const hillPath = (y, x0, x1) => { const pts = []; for (let k = 0; k <= 16; k++) { const x = lerp(x0, x1, k / 16); pts.push([x, y, hill(x)]); } return path(pts); };
  function life(t) {
    if (!walkers) {
      const park = []; for (let k = 0; k <= 16; k++) { const x = lerp(-1.5, 12.2, k / 16); park.push([x, lawnPath(x), hill(x)]); }
      walkers = LIFE.crowd([hillPath(-.3, -1.6, 12.8), hillPath(-.3, -1.6, 12.8), hillPath(3.8, -1.4, 12.6), path(park)], 10, { pace: .4, lane: .3, seed: 31 });
      sitters = [[4.9, 10.7], [5.4, 10.9], [6.2, 9.9], [2.6, 10.6]].map(([x, y], k) => ({ x, y, pal: KIT.palette(k + 80) }));
    }
    walkers.draw(t);
    for (const s of sitters) person(s.x, s.y, hill(s.x), s.pal, 0, s.x > 5.5 ? -1 : 1, { sit: true, still: true });
    // the cable car: haul up, wait at the top, coast back down, wait at the bottom
    const xLo = 11.2, xHi = .6, up = (xLo - xHi) / .55, dn = (xLo - xHi) / .75, cyc = up + 4 + dn + 4, ct = t % cyc;
    let xc, moving = true, dirx;
    if (ct < up) { xc = lerp(xLo, xHi, ct / up); dirx = -1; }
    else if (ct < up + 4) { xc = xHi; moving = false; dirx = -1; }
    else if (ct < up + 4 + dn) { xc = lerp(xHi, xLo, (ct - up - 4) / dn); dirx = 1; }
    else { xc = xLo; moving = false; dirx = 1; }
    tagged('cablecar', () => cableCar(xc, t, moving, dirx));
    // cars crossing the bridge, a sloop in the bay
    PX.curTag = tagOf('bridge');
    for (let k = 0; k < 5; k++) {
      const lane = (k % 4) - 1.5, dir = lane < 0 ? 1 : -1, span = YE + 11.3, y = ((hash(k, 3) * span + t * 2.2 * dir) % span + span) % span - 11.3;
      const x = TX + lane * .62, c = [[200, 200, 206], [60, 64, 80], [176, 52, 46], [230, 226, 210], [70, 110, 150]][k];
      box(x - .14, y - .3, DZ, x + .14, y + .3, DZ + .2, c, { k: K.ACTOR });
      box(x - .12, y - .14, DZ + .2, x + .12, y + .12, DZ + .32, c, { k: K.ACTOR });
    }
    PX.curTag = 0;
    const sy = ((t * .35) % 30) - 13, sx = -7.4;
    if (ISL(sx, sy - .8) && ISL(sx, sy + .8)) {
      box(sx - .22, sy - .7, WL - .05, sx + .22, sy + .6, WL + .2, [236, 234, 228], { k: K.ACTOR });
      line([sx, sy, WL + .2], [sx, sy, WL + 2.3], rgb(200, 196, 186), K.ACTOR);
      PX.withKind(K.SAIL, () => PX.tri([sx + .02, sy - .05, WL + .35], [sx + .02, sy - .05, WL + 2.25], [sx + .02, sy - .95, WL + .4], [240, 238, 230]));
      PX.withKind(K.SAIL, () => PX.tri([sx + .02, sy + .05, WL + .5], [sx + .02, sy + .05, WL + 2.0], [sx + .02, sy + .7, WL + .45], [226, 224, 214]));
    }
  }

  /* ---------- Karl: a bank of fog over the bay that laps up the hill, the tower top clear above it ---------- */
  const fogTop = (x, y, t) => {
    const base = x < XS + .5 ? 7.6 : 7.6 - (x - XS - .5) * .52;
    return base + (noise(y * .22 + t * .09, x * .2 - t * .05) - .5) * 2.4;
  };
  function overlay(t, out) {
    const V = WX.V, fogAmt = clamp(V.fog * 1.1 + V.cloud * V.drizzle * .3, 0, 1);
    if (fogAmt < .04) return;
    const n = V.night, fc = [lerp(214, 70, n), lerp(216, 76, n), lerp(220, 104, n)];
    const cam = PX.cam, zb = PX.zb, wxA = PX.wx, wyA = PX.wy, wzA = PX.wz, W = PX.W, H = PX.H, E = PX.EMPTY, ts = Math.floor(t * 8) / 8;
    for (let iy = 0; iy < H; iy++) for (let ix = 0; ix < W; ix++) {
      const i = iy * W + ix;
      let k;
      if (zb[i] === E) {
        // beyond the island: the bank itself, rolling in over the strait from the back and left
        const u = (ix - cam.OX) / cam.S, v = ((iy - cam.OY) / cam.S + 2.6 * PX.KZ) * 2, p = { x: (u + v) * PX.R2, y: (v - u) * PX.R2 };
        if (p.x > XS - 1 || p.y > 10 || ISL(p.x, p.y)) continue;
        const far = Math.max(0, Math.hypot(Math.max(0, Math.abs(p.x) - 11), Math.max(0, Math.abs(p.y) - 11)));
        const dens = noise(p.y * .25 + ts * .09, p.x * .25 - ts * .04) * .7 + noise(ix * .06 - ts * .5, iy * .12) * .3;
        k = fogAmt * clamp(dens * 1.5 - .25, 0, 1) * clamp(1 - far / 4, 0, 1) * .8;
        k = Math.floor(k * 6 + PX.bay(ix, iy) * .9) / 6;
        if (k <= 0) continue;
        out[i] = ((Math.round(k * 235) & 255) << 24 | (fc[2] << 16) | (fc[1] << 8) | fc[0]) >>> 0;
        continue;
      }
      const top = fogTop(wxA[i], wyA[i], ts), z = wzA[i];
      if (z > top + 1.2 || z < WL - .15) continue;
      k = fogAmt * clamp((top + 1.2 - z) / 2.6, 0, 1) * (.72 + noise(ix * .05 + ts * .3, iy * .09) * .3);
      k = Math.floor(k * 7 + PX.bay(ix, iy) * .8) / 7;
      if (k <= 0) continue;
      const c = out[i];
      out[i] = rgb(lerp(c & 255, fc[0], k), lerp(c >> 8 & 255, fc[1], k), lerp(c >> 16 & 255, fc[2], k));
    }
  }

  CITIES.register({
    landmarks: LMK,
    alt: "旧金山",
    blurb: "A Golden Gate tower in International Orange with its cables sweeping over the strait, and on the hill a cable car climbing past the Painted Ladies. In its signature fog only the tower top stays clear.",
    id: 'sanfrancisco', name: 'San Francisco', title: 'SAN\nFRANCISCO', native: 'San Francisco', country: 'United States',
    lat: 37.7749, lon: -122.4194, note: 'Golden Gate · Cable Car · Painted Ladies', birds: 'white',
    skyTint: [150, 180, 206], hazeColor: [214, 214, 218],
    camera: { S: 8.1, cx: 0, cy: 0, lift: 10, near: -2, far: -40 },
    layout: { phoneTop: 44, webLeft: 68, webTop: 3 },
    signature: { code: 45, temp: 13, feels: 12, hum: 92, clouds: 85, wind: 5, dir: 270, m: 9 * 60 + 5, rise: 7 * 60 + 12, set: 16 * 60 + 51, note: 'Karl rolls in', season: 'winter' },
    build, life, overlay,
  });
})();
