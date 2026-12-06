'use strict';
/* Amsterdam — a reach of the Herengracht: nine canal houses with step, neck, bell, spout and cornice
   gables in brick and paint, white sash windows, hoisting beams and stoops; the Westertoren's blue
   crown behind; elms on both quays, a hump-backed brick bridge crowded with chained bicycles,
   houseboats with roof gardens, a glass-roofed canal boat, cyclists, ducks and a heron. */
(function () {
  const LMK = [
    { id: "westertoren", name: "Westertoren", local: "Westerkerk", stat: "85 m · 1638", text: "The tallest church tower in the city, crowned with the imperial crown of Maximilian." },
    { id: "houses", name: "Grachtenpanden", local: "Canal houses", stat: "17th-century gables", text: "Narrow fronts on deep plots; the beam and hook at the top hoist furniture in through the windows, since the stairs are too steep." },
    { id: "bridge", name: "Brug", local: "Hump-backed bridge", stat: "about 1,500 bridges", text: "Arched so boats can pass beneath; its railings are the neighbourhood’s bike rack." },
    { id: "houseboats", name: "Woonboten", local: "Houseboats", stat: "about 2,500", text: "Some 2,500 houseboats line the canals, many with a garden on the roof." },
    { id: "bikes", name: "Fietsen", local: "Bicycles", stat: "more bikes than people", text: "Amsterdam has more bicycles than people; the cycle path is the red one." },
    { id: "boat", name: "Rondvaartboot", local: "Canal cruise", stat: "glass roof", text: "Long, low tour boats glide under the bridges with barely a hand’s width to spare." },
  ];
  const tagOf = id => LMK.findIndex(l => l.id === id) + 1;
  const tagged = (id, fn) => PX.withTag(tagOf(id), fn);
  const { F, K, ramp, rgb, level, hash, noise, clamp, lerp, tone, plot, plotL, wall, slab, box, revolve, cylinder, cone, sphere, capsule, line, terrain, emitter, withEmit } = PX;
  const { windowAt, gable, paint, lamp, tree, bush, person, path, screenDir, contact, dot } = KIT;

  const WL = -.85, YF = -4.6, C0 = -.4, C1 = 5.6, CM = (C0 + C1) / 2, CH = (C1 - C0) / 2;
  const ISL = (x, y) => (Math.abs(x) / 13.6) ** 4 + (Math.abs(y) / 12.6) ** 4 <= 1 - (noise(x * .7, y * .7) - .5) * .06;
  const inCanal = y => y > C0 && y < C1;
  // the bridge: x span, where its ramps start and end, the hump and the arch under it
  const BX0 = -5.4, BX1 = -2.5, BA = -2.1, BB = 7.3, BC = (BX0 + BX1) / 2;
  const deck = y => (y <= BA || y >= BB ? 0 : 2.0 * Math.sin((y - BA) / (BB - BA) * Math.PI) ** .75);
  const archZ = y => WL + 1.95 * Math.sqrt(Math.max(0, 1 - ((y - CM) / (CH + .02)) ** 2));
  // streets: back sidewalk | back street | tree strip | canal | tree strip | street | red bike path | sidewalk
  const Y_KERB_B = -3.75, Y_PATH0 = 9.05, Y_PATH1 = 10.25;

  const WHITE = [244, 242, 236], STONE = [230, 222, 202], SIDEBRICK = [122, 72, 58], SLATE = [74, 76, 88], PANTILE = [168, 86, 60];
  const KERB = [196, 192, 184], SIDEWALK = [190, 186, 178], KLINK = [166, 112, 92], REDPATH = [184, 88, 76];
  const CANAL = [[42, 66, 68], [54, 82, 80], [70, 100, 94], [94, 124, 112]];
  const ALGAE = [60, 80, 60], QUAY = [128, 74, 58], GLASSC = [42, 48, 62], IRON = [34, 36, 40], BARK = [84, 76, 70];
  const brickT = (a, z) => {
    const row = Math.floor(z / .24), fa = a / .5 + (row & 1) * .5, col = Math.floor(fa);
    if (z / .24 - row < .17) return -.55;
    return (hash(col, row) - .5) * .7 + (noise(a * .8, z * .8) - .5) * .3;
  };
  const texOf = t => (typeof t === 'function' ? t : PX.TEX[t || 'plaster']);
  const TREES_B = [-11.6, -.6, 7.6], TREES_F = [-10.4, 8.4];   // elm x positions on the back and front quays

  /* ---------- ground and canal ---------- */
  function groundPaint(x, y, z, nx, ny, nz, ix, iy) {
    if ((y > C0 - .26 && y <= C0) || (y >= C1 && y < C1 + .26)) return tone(ramp(KERB), 2.9 + hash(ix, iy) * .4, ix, iy);
    const n = (noise(x * .35, y * .35) - .5) * .5;
    if (y < YF - .1) { PX.TK.k = K.GRASS; return tone(ramp([92, 110, 74]), 2.3 + n * 2 + hash(ix, iy) * .5, ix, iy); }
    PX.TK.k = K.ROAD;
    // tree pits: a square of earth round each elm
    for (const tx of (y < CM ? TREES_B : TREES_F)) {
      const ty = y < CM ? -1.3 : 6.6;
      if (Math.abs(x - tx) < .5 && Math.abs(y - ty) < .5) { PX.TK.k = K.GROUND; return tone(ramp([96, 82, 66]), 2.2 + hash(ix, iy) * .8, ix, iy); }
    }
    if (Math.abs(y - Y_KERB_B) < .07 || Math.abs(y - Y_PATH0) < .07 || Math.abs(y - Y_PATH1) < .07) return tone(ramp(KERB), 3.0, ix, iy);
    if (y < Y_KERB_B || y > Y_PATH1) { // sidewalks: square grey tiles
      const fx = x / .5, fy = y / .5;
      if (fx - Math.floor(fx) < .1 || fy - Math.floor(fy) < .1) return tone(ramp(SIDEWALK), 2.1, ix, iy);
      return tone(ramp(SIDEWALK), 2.9 + n + (hash(Math.floor(fx), Math.floor(fy)) - .5) * .5, ix, iy);
    }
    if (y > Y_PATH0) { // the red bicycle path with its dashed middle line
      if (Math.abs(y - (Y_PATH0 + Y_PATH1) / 2) < .05 && (Math.floor(x / .45) & 1)) return tone(ramp([232, 228, 220]), 3, ix, iy);
      return tone(ramp(REDPATH), 2.75 + n + (hash(ix, iy) - .5) * .4, ix, iy);
    }
    // klinkers: brick pavers in running courses; the tree and bike strips a shade darker
    const row = Math.floor(y / .22), fx = x / .44 + (row & 1) * .5, col = Math.floor(fx);
    const dark = (y > C1 && y < 7.5) || (y > -2.3 && y < C0) ? -.3 : 0;
    if (y / .22 - row < .17 || fx - col < .08) return tone(ramp(KLINK), 1.9 + dark, ix, iy);
    return tone(ramp(KLINK), 2.75 + dark + n + (hash(col, row) - .5) * .8, ix, iy);
  }
  function ground() {
    terrain({
      x0: -14, x1: 14, y0: -13, y1: 13, inside: (x, y) => ISL(x, y) && !inCanal(y),
      h: () => 0, skirt: { color: [112, 92, 76], lip: [150, 132, 118], bottom: -2.8, fray: true }, paint: groundPaint,
    });
    terrain({
      x0: -14, x1: 14, y0: C0, y1: C1, inside: (x, y) => ISL(x, y) && inCanal(y), h: () => WL, k: K.WATER,
      skirt: { bottom: -2.8, band: zz => (zz > WL - 1.0 ? [46, 70, 70] : zz > WL - 1.4 ? [66, 72, 64] : [112, 92, 76]) },
      paint(x, y, z, nx, ny, nz, ix, iy) {
        const shore = Math.min(y - C0, C1 - y) / CH;
        const v = .2 + shore * .5 + (noise(x * .5, y * 1.2) - .5) * .35;
        return rgb(...CANAL[clamp(Math.floor(v * 4 + PX.bay(ix, iy) * .7), 0, 3)]);
      },
    });
    // the back quay wall: brick over a green tide line, with iron mooring rings
    wall('y', C0, -13.4, 13.4, WL, WL + .32, ALGAE, { tex: 'stone' });
    wall('y', C0, -13.4, 13.4, WL + .32, 0, QUAY, { tex: brickT });
    for (let x = -12.5; x < 13; x += 2.6) if (x < BX0 - .3 || x > BX1 + .3) sphere(x, C0 + .05, -.3, .07, IRON, 'solid');
  }

  /* ---------- the canal houses ---------- */
  // how far the gable rises over the eave, at u = |distance from the axis| / half-width
  function gableH(type, u, gh) {
    if (type === 'step') return u < .2 ? gh : gh * (1 - (Math.min(3, Math.floor((u - .2) / .2)) + 1) * .2);
    if (type === 'neck') return u < .38 ? gh : gh * (.26 + .74 * clamp((.95 - u) / .57, 0, 1) ** 2.2);
    if (type === 'bell') return gh * Math.max(0, 1 - u * u) ** 1.3;
    if (type === 'spout') return u < .17 ? gh : gh * .8 * (1 - u) / .83;
    return 0;
  }
  // paint on a house front in its own frame (a along x, z up); the whole front leans by H.lean per unit of height
  function fp(H, a0, a1, z0, z1, color, shape, o = {}) {
    const rp = ramp(color), s = PX.step(), L0 = level(0, 1, 0) + (o.dL || 0), k = o.k != null ? o.k : PX.curKind, off = o.off != null ? o.off : .02;
    for (let a = a0; a <= a1 + 1e-6; a += s) for (let z = z0; z <= z1 + 1e-6; z += s) {
      const v = shape ? shape(a, z) : 0;
      if (v === null || v === undefined || v === false) continue;
      plotL(a + H.lean * z, YF + off, z, rp, L0 + (v === true ? 0 : v), F.LEFT, k);
    }
  }
  // a tall sash window: crisp white frame, dark glass that lights up at night, a meeting rail, a sill
  function fwin(H, ac, z0, w, h, o = {}) {
    const hw = w / 2, fs = .13, ft = .1, frame = o.frame || WHITE, glass = o.glass || GLASSC, top = z0 + h;
    const inside = (a, z, ps, pt) => {
      const dx = Math.abs(a - ac);
      if (dx > hw - ps || z < z0 + pt) return false;
      if (o.arch && z > top - hw) return Math.hypot(dx, z - (top - hw)) <= hw - ps;
      return z <= top - pt;
    };
    const rail = z => Math.abs(z - (z0 + h * (o.rail || .55))) < .055 || (o.rail2 && Math.abs(z - (z0 + h * .8)) < .05);
    fp(H, ac - hw, ac + hw, z0, top, frame, (a, z) => (inside(a, z, 0, 0) ? .25 : null), { off: .03 });
    const id = emitter(o.lit || [255, 206, 132], 'window', { p: o.p });
    withEmit(id, () => fp(H, ac - hw, ac + hw, z0, top, glass, (a, z) => {
      if (!inside(a, z, fs, ft) || (!o.bars && rail(z))) return null;
      if (o.bars && Math.abs(((a - ac) / .12) % 1) < .35) return null;
      return (z > top - h * .35 ? .55 : 0) + (a - ac < -hw * .2 ? .3 : 0);
    }, { off: .04, k: K.GLASS }));
    if (o.bars) fp(H, ac - hw, ac + hw, z0, top, IRON, (a, z) => (inside(a, z, fs, ft) && Math.abs(((a - ac) / .12) % 1) < .35 ? 0 : null), { off: .045 });
    if (o.sill !== false) fp(H, ac - hw - .06, ac + hw + .06, z0 - .1, z0, o.sillC || frame, () => .45, { off: .08 });
    if (o.lintel) fp(H, ac - hw - .06, ac + hw + .06, top, top + .24, o.lintel, (a, z) => (z - top < .24 * Math.sqrt(Math.max(0, 1 - ((a - ac) / (hw + .06)) ** 2)) ? .4 : null), { off: .03 });
    if (o.shutter) fp(H, ac - hw + fs, ac + hw - fs, z0 + ft, z0 + h * .5, o.shutter, (a, z) => (Math.abs(a - ac) < .03 ? -.8 : ((z * 9) | 0) % 2 ? -.2 : .25), { off: .05 });
    return id;
  }
  // a raised front door with its fanlight, a stone stoop and steps running down sideways, an iron rail
  function frontDoor(H, a, side, color) {
    const hw = .3, z0 = .9;
    fp(H, a - hw - .09, a + hw + .09, z0, 2.95, H.trim || WHITE, () => .3, { off: .03 });
    fp(H, a - hw, a + hw, z0, 2.38, color, (aa, z) => (Math.abs(aa - a) < .035 ? -.8 : ((z - z0) / .36 | 0) % 2 ? .25 : -.15), { off: .04 });
    const id = emitter([255, 196, 120], 'window', { p: .8 });
    withEmit(id, () => fp(H, a - hw + .06, a + hw - .06, 2.46, 2.86, GLASSC, (aa, z) => (Math.abs(aa - a) < .04 || Math.abs(Math.abs(aa - a) - (z - 2.46) * .6) < .04 ? null : .4), { off: .04, k: K.GLASS }));
    sphere(a + side * .17 + H.lean * 1.6, YF + .07, 1.6, .035, [214, 186, 96], 'solid');   // the brass knob
    // stoop: a landing, then steps going down along the front
    const ST = [196, 190, 180];
    box(a - .42, YF, 0, a + .42, YF + .6, z0, ST, { tex: 'ashlar' });
    for (let k = 0; k < 3; k++) {
      const e0 = a + side * (.42 + k * .24), e1 = e0 + side * .24, zz = z0 * (1 - (k + 1) / 4);
      box(Math.min(e0, e1), YF, 0, Math.max(e0, e1), YF + .6, zz, ST);
    }
    const ir = ramp(IRON)[1], far = a + side * 1.14;
    line([a - side * .42, YF + .6, z0 + .45], [a + side * .42, YF + .6, z0 + .45], ir);
    line([a + side * .42, YF + .6, z0 + .45], [far, YF + .6, .4], ir);
    for (const p of [a - side * .42, a + side * .42, far]) line([p, YF + .6, p === far ? 0 : z0], [p, YF + .6, p === far ? .4 : z0 + .45], ir);
    // a pot of something green on the landing
    sphere(a - side * .3, YF + .3, z0 + .14, .11, [104, 74, 58], 'solid');
    sphere(a - side * .3, YF + .3, z0 + .3, .14, [70, 104, 62], 'leaf');
  }
  // the hoisting beam at the top of the gable, with its rope and hook
  function hoist(H, a, z) {
    const xa = a + H.lean * z, WOOD = [76, 56, 42];
    box(xa - .07, YF, z - .07, xa + .07, YF + .72, z + .07, WOOD);
    line([xa, YF + .66, z - .07], [xa, YF + .66, z - .62], rgb(44, 40, 38));
    plot(xa + .04, YF + .66, z - .66, rgb(30, 30, 32)); plot(xa + .07, YF + .66, z - .62, rgb(30, 30, 32));
  }

  function house(H) {
    const ac = (H.x0 + H.x1) / 2, hw = (H.x1 - H.x0) / 2, w = 2 * hw, type = H.type, gh = H.gh;
    const zE = .9 + 1.75 + (H.floors - 1) * 1.3;
    const ped = u => (type === 'neck' && u < .46 ? .42 * (1 - u / .46) : 0);
    const topAt = a => { const u = Math.abs(a - ac) / hw; return u > 1.001 ? -9 : zE + gableH(type, u, gh) + ped(u); };
    const trim = H.trim || STONE, tex = texOf(H.tex);
    // the body behind the front: plain brick side walls, a steep roof running back from the gable, a chimney
    box(H.x0, H.y0, 0, H.x1, YF - .06, zE - .02, SIDEBRICK, { tex: brickT, noTop: true });
    const rise = type === 'cornice' ? 1.9 : gh * .82;
    PX.withKind(K.ROOF, () => gable(H.x0 + .03, H.y0, H.x1 - .03, YF - .1, zE, rise, 'y', H.roof || SLATE, { over: .08, tex: 'tile' }));
    const chx = H.x1 - .55, chy = H.y0 + 1.3, chz = zE + rise * (1 - (chx - ac) / hw) - .3;
    box(chx - .22, chy - .22, chz, chx + .22, chy + .22, chz + .8, SIDEBRICK, { tex: brickT });
    box(chx - .27, chy - .27, chz + .8, chx + .27, chy + .27, chz + .9, [80, 72, 70]);
    if (H.dormer) { // a dormer on the slope we can see, with its own little gable
      const yd = H.y0 + H.dormer, xd = ac + hw * .55, zr = zE + rise * .45;
      box(ac, yd - .4, zr - .25, xd, yd + .4, zr + .7, [214, 208, 196], { tex: 'wood', noTop: true });
      KIT.windowAt('x', xd, yd, zr, .46, .55, { frame: WHITE, sill: false, p: .5 });
      PX.withKind(K.ROOF, () => gable(ac, yd - .4, xd, yd + .4, zr + .7, .35, 'x', H.roof || SLATE, { over: .08, wall: [214, 208, 196] }));
    }
    if (H.sideWin) KIT.windows('x', H.x1, H.y0 + .5, YF - .4, { cols: 3, rows: H.floors, z0: 1.12, dz: 1.3, w: .5, h: .95, frame: WHITE, glass: GLASSC, p: .6 });
    // the front itself, then its stone coping, claw pieces and pediment
    fp(H, H.x0, H.x1, 0, zE + gh + .5, H.col, (a, z) => (z <= topAt(a) ? tex(a, z) : null), { off: 0 });
    if (type !== 'cornice') fp(H, H.x0, H.x1, zE - .3, zE + gh + .5, trim, (a, z) => {
      const t = topAt(a);
      if (z > t) return null;
      const u = Math.abs(a - ac) / hw;
      if (type === 'neck' && (z > zE + gh - .04 || (u >= .38 && z > zE + gh * .26))) return (u >= .38 && ((z - zE) * 4 + u * 6) % 1 < .18) ? -.6 : .3;
      const m = Math.min(t, topAt(a - .1), topAt(a + .1));
      return z > m - .11 && z > zE - .02 ? .35 : null;
    }, { off: .03 });
    if (type === 'bell') { // a crowning scroll on the bell
      fp(H, ac - .3, ac + .3, zE + gh - .05, zE + gh + .32, trim, (a, z) => (Math.hypot((a - ac) / .3, (z - (zE + gh - .05)) / .37) <= 1 ? .4 : null), { off: .03 });
    }
    if (type === 'cornice') {
      // a heavy white cornice with dentils, and a curved crest with a bull's-eye window
      fp(H, H.x0 - .05, H.x1 + .05, zE - .2, zE + .2, trim, (a, z) => (z < zE - .1 ? ((a * 7 | 0) % 2 ? -.7 : .3) : z > zE + .1 ? .6 : .1), { off: .1 });
      fp(H, ac - hw * .44, ac + hw * .44, zE + .2, zE + 1.0, trim, (a, z) => {
        const u = Math.abs(a - ac) / (hw * .44);
        if (z > zE + .2 + .8 * Math.cos(u * Math.PI / 2) ** .7) return null;
        return Math.hypot((a - ac) / .19, (z - (zE + .52)) / .2) < 1 ? null : .2;
      }, { off: .05 });
      withEmit(emitter([255, 200, 120], 'window', { p: .4 }), () => fp(H, ac - .2, ac + .2, zE + .3, zE + .74, GLASSC, (a, z) => (Math.hypot((a - ac) / .16, (z - (zE + .52)) / .17) < 1 ? .4 : null), { off: .04, k: K.GLASS }));
    }
    // a white string course for the brick fronts that have one, and a plinth
    if (H.bands) for (let f = 1; f < H.floors; f++) fp(H, H.x0, H.x1, .9 + 1.75 + (f - 1) * 1.3 - .06, .9 + 1.75 + (f - 1) * 1.3 + .06, trim, () => .2, { off: .025 });
    fp(H, H.x0, H.x1, 0, .12, [150, 146, 140], () => 0, { off: .03 });
    // windows: basement, bel-etage with the door, the upper floors (each a little shorter), then the gable
    const n = H.cols || (w >= 2.9 ? 3 : 2), colA = c => H.x0 + w * (c + .5) / n, ww = Math.min(.62, w / n - .36);
    const wo = { frame: H.frame || WHITE, lintel: H.lintel, p: .65 };
    for (let c = 0; c < n; c++) {
      if (c === H.door) { frontDoor(H, colA(c), c === 0 ? 1 : -1, H.doorC || [36, 68, 54]); continue; }
      fwin(H, colA(c), .16, ww, .5, { ...wo, bars: true, lintel: null, sill: false, p: .3 });
      if (H.warehouse && c === 1) continue;
      fwin(H, colA(c), 1.12, ww, 1.36, { ...wo, rail2: true });
    }
    for (let f = 1; f < H.floors; f++) {
      const z0 = .9 + 1.75 + (f - 1) * 1.3 + .2, h = 1.0 - (f - 1) * .05;
      for (let c = 0; c < n; c++) {
        if (H.warehouse && c === 1) { loadingDoor(H, colA(c), z0, ww + .12, h); continue; }
        fwin(H, colA(c), z0, ww, h, { ...wo, shutter: H.warehouse ? H.shutC : null, arch: H.warehouse ? true : wo.arch });
      }
    }
    if (H.warehouse) loadingDoor(H, ac, .15, ww + .3, 2.2);
    // the gable floor: a window or two, a small hatch; then the hoisting beam
    const zg = zE + .22;
    if (type === 'step') {
      if (n === 3) for (const s of [-1, 1]) fwin(H, ac + s * hw * .42, zg, ww * .9, .85, wo);
      else fwin(H, ac, zg, ww, .85, wo);
      fwin(H, ac, zE + gh - 1.2, ww * .8, .7, { ...wo, arch: true });
      hoist(H, ac, zE + gh - .3);
    } else if (type === 'neck') {
      fwin(H, ac, zg, ww, .95, wo);
      fwin(H, ac, zE + 1.4, ww * .8, .72, { ...wo, arch: true });
      hoist(H, ac, zE + gh - .3);
    } else if (type === 'bell') {
      fwin(H, ac, zg, ww, .95, wo);
      fp(H, ac - .17, ac + .17, zE + 1.42, zE + 1.76, trim, (a, z) => (Math.hypot((a - ac) / .17, (z - (zE + 1.59)) / .17) < 1 ? .3 : null), { off: .03 });
      withEmit(emitter([255, 200, 120], 'window', { p: .4 }), () => fp(H, ac - .12, ac + .12, zE + 1.47, zE + 1.71, GLASSC, (a, z) => (Math.hypot((a - ac) / .11, (z - (zE + 1.59)) / .11) < 1 ? .4 : null), { off: .04, k: K.GLASS }));
      hoist(H, ac, zE + gh - .55);
    } else if (type === 'spout') {
      loadingDoor(H, ac, zg, ww + .12, .95);
      for (const s of [-1, 1]) fwin(H, ac + s * hw * .55, zg + .15, ww * .7, .6, { ...wo, arch: true, shutter: H.shutC });
      loadingDoor(H, ac, zE + 1.4, ww, .7);
      hoist(H, ac, zE + gh - .25);
    } else if (type === 'cornice') {
      hoist(H, ac, zE + .9);
    }
    // a wall anchor or two on brick fronts
    if (H.tex === brickT) for (let f = 1; f < H.floors; f++) for (const s of [-1, 1]) {
      const zz = .9 + 1.75 + (f - 1) * 1.3;
      fp(H, ac + s * (hw - .12) - .05, ac + s * (hw - .12) + .05, zz - .14, zz + .14, IRON, () => 0, { off: .035 });
    }
  }
  // the warehouse's column of wooden loading doors
  function loadingDoor(H, ac, z0, w, h) {
    const hw = w / 2;
    fp(H, ac - hw - .06, ac + hw + .06, z0 - .06, z0 + h + .06, H.trim || STONE, () => .3, { off: .03 });
    fp(H, ac - hw, ac + hw, z0, z0 + h, H.shutC || [44, 86, 62], (a, z) => {
      if (Math.abs(a - ac) < .035) return -.9;
      const d = Math.abs(Math.abs(a - ac) - (z - z0) * hw / h);
      return d < .05 ? .45 : ((z - z0) / .16 | 0) % 2 ? .1 : -.2;
    }, { off: .04 });
  }

  const HOUSES = [
    { x0: -12.3, x1: -9.7, y0: -9.4, type: 'neck', col: [150, 68, 52], tex: brickT, floors: 4, gh: 2.6, lean: -.018, door: 1, doorC: [30, 30, 34] },
    { x0: -9.7, x1: -6.5, y0: -9.2, type: 'step', col: [104, 60, 48], tex: brickT, floors: 5, gh: 3.0, lean: 0, door: 0, bands: true, lintel: STONE, roof: PANTILE, doorC: [106, 36, 38] },
    { x0: -6.5, x1: -4.0, y0: -10.6, type: 'bell', col: [232, 228, 218], tex: 'plaster', floors: 4, gh: 2.5, lean: .022, door: 1, trim: [250, 248, 242], frame: [250, 250, 246], doorC: [32, 34, 40] },
    { x0: -4.0, x1: -.9, y0: -10.8, type: 'cornice', col: [46, 48, 54], tex: 'plaster', floors: 4, gh: 1.0, lean: -.012, door: 0, trim: [244, 242, 236], doorC: [40, 72, 56], dormer: 2.4 },
    { x0: -.9, x1: 1.9, y0: -11.0, type: 'neck', col: [176, 98, 68], tex: brickT, floors: 5, gh: 2.8, lean: .016, door: 0, roof: PANTILE, doorC: [36, 68, 54] },
    { x0: 1.9, x1: 5.5, y0: -11.0, type: 'spout', col: [96, 60, 46], tex: brickT, floors: 5, gh: 3.1, lean: 0, door: -1, warehouse: true, cols: 3, shutC: [40, 88, 62], trim: [200, 186, 160] },
    { x0: 5.5, x1: 8.1, y0: -10.6, type: 'bell', col: [148, 64, 50], tex: brickT, floors: 4, gh: 2.6, lean: -.026, door: 0, doorC: [30, 30, 34], dormer: 2.0 },
    { x0: 8.1, x1: 10.8, y0: -10.0, type: 'step', col: [168, 84, 60], tex: brickT, floors: 4, gh: 2.7, lean: .01, door: 1, bands: true, lintel: STONE, roof: PANTILE, doorC: [36, 68, 54] },
    { x0: 10.8, x1: 12.85, y0: -8.5, type: 'cornice', col: [224, 216, 196], tex: 'plaster', floors: 4, gh: 1.0, lean: .02, door: 0, cols: 2, trim: [248, 246, 240], frame: [250, 250, 246], doorC: [92, 30, 34], sideWin: true },
  ];

  /* ---------- the Westertoren, rising behind the roofs ---------- */
  function westertoren() {
    const s = 1.9, x0 = -9.2, y0 = -11.5, x1 = x0 + s, y1 = y0 + s, cx = x0 + s / 2, cy = y0 + s / 2;
    const BR = [150, 76, 58], SAND = [224, 210, 178], TIMBER = [92, 112, 140], BLUE = [52, 94, 172], GOLD = [238, 192, 84];
    box(x0, y0, 0, x1, y1, 9.5, BR, { tex: brickT, noTop: true });
    for (let z = 1.6; z < 9.4; z += 1.6) box(x0 - .03, y0 - .03, z, x1 + .03, y1 + .03, z + .14, SAND);
    // the square stone stage: an arched louvre and the clock on each face, urns on the corners
    box(x0 - .12, y0 - .12, 9.5, x1 + .12, y1 + .12, 9.72, SAND);
    box(x0, y0, 9.72, x1, y1, 11.6, SAND, { tex: 'ashlar' });
    for (const [axis, at, a0] of [['y', y1, x0], ['x', x1, y0]]) {
      const ac = a0 + s / 2;
      paint(axis, at, ac - .3, ac + .3, 9.85, 10.6, [48, 46, 58], (a, z) => (z > 10.3 && Math.hypot(a - ac, z - 10.3) > .3 ? null : (((z * 8) | 0) % 2 ? -.4 : .2)), { off: .03 });
      paint(axis, at, ac - .36, ac + .36, 10.7, 11.42, [38, 52, 96], (a, z) => (Math.hypot(a - ac, z - 11.06) < .34 ? (Math.hypot(a - ac, z - 11.06) > .27 ? 1.2 : 0) : null), { off: .03 });
      paint(axis, at, ac - .02, ac + .02, 11.06, 11.3, GOLD, () => .5, { off: .05 });
      paint(axis, at, ac, ac + .17, 11.04, 11.08, GOLD, () => .5, { off: .05 });
    }
    box(x0 - .12, y0 - .12, 11.6, x1 + .12, y1 + .12, 11.82, SAND);
    for (const [px, py] of [[x0, y1], [x1, y1], [x1, y0]]) { cone(px, py, 11.82, 12.5, .13, .02, SAND); sphere(px, py, 12.52, .06, GOLD, 'solid'); }
    // two octagonal lanterns of open arches, the lower in stone, the upper in painted timber
    const arcade = (z0, z1) => (sa, z, ang) => {
      const f = ((ang / (Math.PI / 4)) % 1 + 1) % 1, d = Math.abs(f - .5);
      if (d > .43) return .4;
      if (d < .26 && z > z0 && (z < z1 - .25 || Math.hypot(d * 1.4, z - (z1 - .25)) < .36)) return -1.9;
      return 0;
    };
    revolve(cx, cy, [[11.82, .8], [13.2, .8]], SAND, { tex: arcade(11.95, 13.05) });
    revolve(cx, cy, [[13.2, .92], [13.36, .92], [13.36, .66]], SAND);
    revolve(cx, cy, [[13.36, .62], [14.5, .62]], TIMBER, { tex: arcade(13.45, 14.35) });
    revolve(cx, cy, [[14.5, .7], [14.62, .7], [14.62, .5]], GOLD);
    // the imperial crown in blue and gold, its orb and the vane above
    revolve(cx, cy, [[14.62, .5], [14.8, .6], [15.05, .64], [15.3, .58], [15.5, .44], [15.66, .22], [15.72, 0]], BLUE, { tex: (sa, z) => (noise(sa * 4, z * 6) - .5) * .5 });
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * 6.283, pts = [[14.62, .52], [14.8, .62], [15.05, .66], [15.3, .6], [15.5, .46], [15.66, .24], [15.72, .02]];
      for (let j = 0; j < pts.length - 1; j++) line([cx + Math.cos(a) * pts[j][1], cy + Math.sin(a) * pts[j][1], pts[j][0]], [cx + Math.cos(a) * pts[j + 1][1], cy + Math.sin(a) * pts[j + 1][1], pts[j + 1][0]], ramp(GOLD)[3]);
      sphere(cx + Math.cos(a) * .62, cy + Math.sin(a) * .62, 14.68, .05, [196, 48, 52], 'solid');
    }
    sphere(cx, cy, 15.82, .13, GOLD, 'solid');
    capsule([cx, cy, 15.9], [cx, cy, 16.9], .045, .02, GOLD);
    line([cx, cy, 16.55], [cx + .32, cy - .1, 16.55], ramp(GOLD)[3]);
    line([cx, cy, 16.7], [cx + .26, cy - .08, 16.62], ramp(GOLD)[3]);
  }

  /* ---------- the bridge ---------- */
  function bridge() {
    const SIDE = [150, 80, 62], DECKC = [118, 104, 98], s = PX.step();
    for (let y = BA; y <= BB; y += s) {
      const top = deck(y), over = inCanal(y), under = over ? archZ(y) : 0;
      // the face toward the camera: brick with a white stone ring round the arch and a white coping
      for (let z = over ? Math.min(under, top) : 0; z <= top; z += s) {
        const ring = over && z - under < .2, cope = top - z < .1;
        plotL(BX1, y, z, ramp(ring || cope ? STONE : SIDE), level(1, 0, 0) + (ring || cope ? .45 : brickT(y, z)), F.RIGHT, K.SOLID);
      }
      if (over) for (let x = BX0; x <= BX1; x += s) plotL(x, y, archZ(y), ramp(SIDE), .7, F.ROUND, K.SOLID);
      for (let x = BX0; x <= BX1; x += s) {
        const edge = x < BX0 + .14 || x > BX1 - .14;
        plotL(x, y, top, ramp(edge ? STONE : DECKC), 3.0 + (edge ? .3 : (hash(x * 13 | 0, y * 9 | 0) - .5) * .7), F.UP, K.ROAD);
      }
    }
    // white-painted iron railings with posts and two rails, running over the hump
    const rw = ramp(WHITE), R0 = C0 - 1.1, R1 = C1 + 1.1;
    for (const rx of [BX0 + .07, BX1 - .07]) {
      for (let y = R0; y <= R1 + .01; y += .42) line([rx, y, deck(y)], [rx, y, deck(y) + .6], rw[rx > BC ? 2 : 3]);
      for (let y = R0; y < R1; y += .1) line([rx, y, deck(y) + .62], [rx, y + .1, deck(y + .1) + .62], rw[4]);
      for (const y of [R0, R1]) { box(rx - .06, y - .06, deck(y), rx + .06, y + .06, deck(y) + .66, WHITE); sphere(rx, y, deck(y) + .7, .06, WHITE, 'solid'); }
    }
    // strings of little bulbs along the arch, lit after dark
    const bulbs = emitter([255, 222, 150], 'lamp');
    withEmit(bulbs, () => { for (let y = C0 + .15; y < C1 - .1; y += .3) plot(BX1 + .04, y, archZ(y) + .1, rgb(236, 226, 200), F.RIGHT, K.GLASS); });
    // ornate lamps at the four corners
    for (const y of [R0 - .35, R1 + .35]) for (const x of [BX0 + .1, BX1 - .1]) lamp(x, y, 2.2 + deck(y), { iron: [36, 52, 46], r: 2.6 });
    // bicycles chained along both railings
    let k = 0;
    for (let y = C0 - .6; y < C1 + .7; y += .52 + hash(k, 7) * .25, k++) {
      if (hash(k, 3) < .2) continue;
      const near = hash(k, 5) > .45, x = near ? BX1 - .32 : BX0 + .32;
      bike(x, y, 0, 1, deck, BIKECOLS[(hash(k, 9) * BIKECOLS.length) | 0], { crate: hash(k, 11) > .7, seed: k });
    }
  }

  /* ---------- bicycles ---------- */
  const BIKECOLS = [[30, 30, 34], [30, 30, 34], [34, 40, 66], [112, 34, 38], [196, 190, 176], [64, 108, 96], [30, 30, 34], [150, 152, 158]];
  // a wheel: a silver rim (it is what catches the light at this size) round a dark hub
  const RIM = rgb(178, 180, 186), RIMD = rgb(120, 122, 132), HUB = rgb(40, 40, 46);
  function ring(cx, cy, cz, dx, dy, r, c) {
    for (let k = 0; k < 20; k++) {
      const a = k / 20 * 6.283;
      plot(cx + dx * Math.cos(a) * r, cy + dy * Math.cos(a) * r, cz + Math.sin(a) * r, Math.sin(a) > .3 ? RIM : RIMD, F.ROUND, K.ACTOR);
    }
    plot(cx, cy, cz, HUB, F.ROUND, K.ACTOR);
  }
  // a Dutch bicycle: two wheel rings, a frame of hairlines, saddle and swept-back bars; zf(y) or zf(x) gives the ground
  function bike(x, y, dx, dy, zf, col, o = {}) {
    const r = .3, hb = .5, g = typeof zf === 'function' ? zf : () => zf;
    const along = p => (dx ? p[0] : p[1]);
    const ax = x - dx * hb, ay = y - dy * hb, bx = x + dx * hb, by = y + dy * hb;
    const za = g(along([ax, ay])) + r, zb = g(along([bx, by])) + r, zm = (za + zb) / 2;
    const tyre = rgb(28, 28, 32), fc = ramp(col)[3], fd = ramp(col)[2];
    ring(ax, ay, za, dx, dy, r, tyre); ring(bx, by, zb, dx, dy, r, tyre);
    const seat = [x - dx * .14, y - dy * .14, zm + .38], bb = [x - dx * .04, y - dy * .04, zm - .04], head = [x + dx * .3, y + dy * .3, zm + .36];
    line([ax, ay, za], seat, fd); line(seat, bb, fc); line(bb, [ax, ay, za], fd); line(bb, head, fc); line(head, [bx, by, zb], fc);
    line(head, [head[0] - dx * .14, head[1] - dy * .14, head[2] + .12], rgb(40, 40, 44));
    plot(seat[0], seat[1], seat[2] + .04, rgb(40, 34, 30)); plot(seat[0] - dx * .05, seat[1] - dy * .05, seat[2] + .04, rgb(40, 34, 30));
    if (o.crate) box(bx - .13, by - .13, zb + .24, bx + .13, by + .13, zb + .46, [146, 104, 64]);
  }

  /* ---------- trees ---------- */
  function elm(x, y, sc, seed, season) {
    if (season !== 'winter') {
      tree(x, y, { scale: sc, leaves: season === 'autumn' ? 'gold' : 'summer', seed, h: 3.1, count: 150, spread: 1.5, tall: .72, bark: BARK });
      return;
    }
    // bare in winter: a vase of limbs and a lace of twigs
    const h0 = 2.2 * sc, tw = ramp([132, 122, 114]);
    capsule([x, y, 0], [x + .04, y, h0], .19 * sc, .14 * sc, BARK, 'rough');
    for (let k = 0; k < 5; k++) {
      const a = k / 5 * 6.283 + hash(seed, k) * .9, out = (.9 + hash(k, seed) * .5) * sc, up = (2.1 + hash(seed + 1, k) * .9) * sc;
      const tip = [x + Math.cos(a) * out, y + Math.sin(a) * out, h0 + up];
      capsule([x + .04, y, h0 - .1], tip, .1 * sc, .04 * sc, BARK, 'rough');
      for (let j = 0; j < 6; j++) {
        const b = a + (hash(k * 7 + j, seed) - .5) * 1.8, l = (.45 + hash(j, k + seed) * .6) * sc, t0 = .4 + hash(j + 9, k) * .6;
        const p0 = [lerp(x, tip[0], t0), lerp(y, tip[1], t0), lerp(h0, tip[2], t0)];
        line(p0, [p0[0] + Math.cos(b) * l, p0[1] + Math.sin(b) * l, p0[2] + l * (.5 + hash(j, k) * .7)], tw[1], K.LEAF);
      }
    }
    for (let n = 0; n < 150; n++) {
      const a = hash(n, seed + 5) * 6.283, d = Math.sqrt(hash(n, seed + 6)) * 1.8 * sc;
      const zz = h0 + 1.0 * sc + hash(n, seed + 7) * 2.4 * sc * (1 - (d / (2 * sc)) ** 2 * .6);
      plot(x + Math.cos(a) * d, y + Math.sin(a) * d, zz, tw[hash(n, 3) > .55 ? 1 : 2], F.ROUND, K.LEAF);
    }
  }

  /* ---------- houseboats ---------- */
  function houseboat(x0, x1, y0, y1, o) {
    const HULL = [44, 46, 54], zd = WL + .5, cx0 = x0 + o.bow, cx1 = x1 - .5;
    box(x0, y0, WL - .1, x1, y1, zd, HULL, { top: [126, 102, 82], topTex: (x) => (((x * 5) | 0) % 2 ? -.3 : .1) });
    paint('y', y1, x0, x1, zd - .12, zd - .04, [210, 206, 196], () => .3, { off: .02 });
    box(cx0, y0 + .14, zd, cx1, y1 - .14, zd + 1.0, o.col, { tex: 'wood', noTop: true });
    for (let a = cx0 + .45; a < cx1 - .2; a += .78) windowAt('y', y1 - .14, a, zd + .32, .46, .46, { frame: o.trim, glass: GLASSC, p: .8, sill: false });
    windowAt('x', cx1, (y0 + y1) / 2, zd + .3, .42, .5, { frame: o.trim, p: .8, sill: false });
    box(cx0 - .1, y0 + .04, zd + 1.0, cx1 + .1, y1 - .04, zd + 1.1, [70, 66, 70]);
    // the roof garden: pots and shrubs, a bench, a bicycle
    for (let k = 0; k < o.pots; k++) {
      const px = cx0 + .3 + hash(k, o.seed) * (cx1 - cx0 - .6), py = lerp(y0 + .3, y1 - .3, hash(k, o.seed + 1));
      box(px - .14, py - .14, zd + 1.1, px + .14, py + .14, zd + 1.3, [150, 92, 64]);
      bush(px, py, .32, [70, 108, 64], k + o.seed, hash(k, 4) > .5 ? [214, 76, 70] : [236, 206, 96]);
    }
    if (o.bike) bike(cx1 - .7, y1 - .35, 1, 0, zd + 1.1, BIKECOLS[2], {});
    // the open deck at the bow: a table, plants
    box(x0 + .25, (y0 + y1) / 2 - .2, zd, x0 + .65, (y0 + y1) / 2 + .2, zd + .32, [196, 190, 176]);
    bush(x0 + .25, y1 - .25, .28, [64, 100, 60], o.seed + 3, [220, 90, 120]);
  }

  /* ---------- the front quay: a flower stall and an advertising column ---------- */
  function flowerStall(x0, y0) {
    const x1 = x0 + 2.4, y1 = y0 + 1.1;
    box(x0, y0, 0, x1, y1, .5, [72, 84, 70]);
    // tiers of buckets toward the street
    const TUL = [[214, 40, 48], [240, 196, 60], [236, 120, 150], [240, 236, 226], [226, 102, 52], [150, 64, 150]];
    for (let k = 0; k < 3; k++) {
      const yy = y1 - .18 - k * .32, zz = .5 + k * .2;
      box(x0 + .1, yy - .16, .5, x1 - .1, yy + .16, zz, [90, 70, 58]);
      for (let a = x0 + .22; a < x1 - .15; a += .19) {
        const c = TUL[(hash(a * 10 | 0, k) * TUL.length) | 0];
        cylinder(a, yy, zz, zz + .14, .08, [150, 154, 160]);
        sphere(a, yy, zz + .24, .09, c, 'leaf');
        sphere(a + .05, yy + .02, zz + .3, .06, c, 'leaf');
      }
    }
    for (const x of [x0 + .1, x1 - .1]) capsule([x, y0 + .1, .5], [x, y0 + .1, 2.1], .04, .04, [60, 60, 64]);
    KIT.awning('y', y0 + .1, x0 - .1, x1 + .1, 2.2, [[44, 92, 64], [236, 232, 222]], 1.15, .25);
  }
  function peperbus(x, y) {
    const G = [40, 76, 60];
    cylinder(x, y, 0, .2, .5, G);
    cylinder(x, y, .2, 2.0, .42, [214, 206, 186], {
      tex: (sa, z, ang) => { const p = Math.floor(ang / .9), band = Math.floor(z / .6); return (hash(p, band) - .5) * 1.4 + (((ang / .9) % 1) < .08 ? -1 : 0); },
    });
    const posters = [[200, 64, 56], [236, 196, 70], [70, 110, 170], [236, 232, 222]];
    for (let k = 0; k < 4; k++) {
      const a = .2 + k * .42, c = posters[k];
      for (let z = .45; z < 1.75; z += PX.step()) for (let da = -.12; da <= .12; da += .05) plotL(x + Math.cos(a + da) * .43, y + Math.sin(a + da) * .43, z, ramp(c), level(Math.cos(a), Math.sin(a), 0) + ((z * 5 | 0) % 3 === 0 ? -.5 : 0), F.ROUND, K.SOLID);
    }
    revolve(x, y, [[2.0, .5], [2.12, .5], [2.12, .44], [2.5, .3], [2.7, .08], [2.78, 0]], G);
    sphere(x, y, 2.84, .07, [220, 180, 80], 'solid');
  }

  function build(look) {
    const season = look.season || 'winter';
    ground();
    tagged('westertoren', westertoren);
    tagged('houses', () => { for (const H of HOUSES) house(H); });
    tagged('bridge', bridge);
    PX.curTag = tagOf('houseboats');
    // houseboats moored along both quays
    houseboat(-12.4, -6.9, C0 + .2, C0 + 1.45, { col: [54, 92, 74], trim: [236, 230, 210], bow: .9, pots: 5, seed: 2, bike: true });
    houseboat(-1.4, 3.9, C0 + .2, C0 + 1.45, { col: [176, 150, 108], trim: [246, 244, 236], bow: 1.0, pots: 6, seed: 7 });
    houseboat(5.0, 9.6, C0 + .2, C0 + 1.4, { col: [62, 86, 130], trim: [236, 232, 222], bow: .8, pots: 4, seed: 11, bike: true });
    houseboat(8.8, 12.7, C1 - 1.35, C1 - .2, { col: [160, 70, 56], trim: [240, 236, 226], bow: .8, pots: 5, seed: 17 });
    PX.curTag = 0;
    // elms on both quays
    TREES_B.forEach((x, k) => elm(x, -1.3, 1.0, k + 1, season));
    TREES_F.forEach((x, k) => elm(x, 6.6, 1.05, k + 7, season));
    // Amsterdammertjes: the oxblood posts along the kerbs
    for (let x = -12.5; x < 13; x += .95) {
      if (ISL(x, Y_KERB_B)) { cylinder(x, Y_KERB_B + .12, 0, .5, .065, [104, 40, 36]); sphere(x, Y_KERB_B + .12, .52, .07, [104, 40, 36], 'solid'); }
      if (ISL(x, Y_PATH1 + .1) && Math.abs(x - 4.5) > 1.6) { cylinder(x, Y_PATH1 + .14, 0, .5, .065, [104, 40, 36]); sphere(x, Y_PATH1 + .14, .52, .07, [104, 40, 36], 'solid'); }
    }
    PX.curTag = tagOf('bikes');
    // bicycles everywhere: against the trees and the canal edge, leaning on house fronts, in a rack
    let k = 0;
    for (const [x, y, dx, dy] of [[-12.1, -.85, 1, 0], [-10.4, -.9, 1, 0], [-9.6, -.85, 1, 0], [-.3, -.9, 1, 0], [.6, -.8, 1, 0], [6.2, -.9, 1, 0], [8.3, -.85, 1, 0], [9.2, -.9, 1, 0], [11.6, -.85, 1, 0],
      [-6.0, YF + .32, 1, 0], [6.8, YF + .3, 1, 0], [12.1, YF + .3, 1, 0], [-1.6, YF + .32, 1, 0],
      [-11.8, 6.2, 1, 0], [-8.0, 6.15, 1, 0], [-7.1, 6.2, 1, 0], [.4, 6.15, 1, 0], [2.8, 6.2, 1, 0], [9.4, 6.15, 1, 0], [11.7, 6.2, 1, 0]]) {
      bike(x, y, dx, dy, 0, BIKECOLS[(hash(k, 21) * BIKECOLS.length) | 0], { crate: hash(k, 22) > .75 }); k++;
    }
    for (let j = 0; j < 6; j++) bike(-10.2 + j * .55, 11.3, 0, 1, 0, BIKECOLS[(hash(j, 31) * BIKECOLS.length) | 0], { crate: hash(j, 32) > .7 });
    for (let x = -10.4; x <= -7.2; x += .55) line([x, 10.95, .45], [x, 11.65, .45], ramp([150, 152, 158])[2]);
    PX.curTag = 0;
    // street lamps along both quays
    for (const x of [-7.6, 3.6, 10.0]) lamp(x, -.9, 2.8, { iron: [36, 52, 46], r: 3 });
    for (const x of [-12.0, -.9, 5.2]) lamp(x, 6.15, 2.8, { iron: [36, 52, 46], r: 3 });
    flowerStall(3.3, 10.75);
    peperbus(9.0, 11.2);
    KIT.bench(-1.2, 11.6, 'x', [128, 92, 62]);
    KIT.bench(.6, 11.6, 'x', [128, 92, 62]);
    bush(12.0, 7.0, .5, [70, 104, 64], 3);
    // emitters used by the moving things
    EM.boat = emitter([255, 214, 150], 'always');
    EM.front = emitter([255, 250, 230], 'lamp');
    EM.rear = emitter([255, 60, 50], 'lamp');
  }
  const EM = { boat: 0, front: 0, rear: 0 };

  /* ---------- what moves ---------- */
  // a cyclist: a bike in 3D and a rider sat on it in screen pixels, pedalling
  function cyclist(x, y, z, dx, dy, t, c) {
    const r = .3, hb = .5;
    const tyre = rgb(26, 26, 30), fc = ramp(c.bike)[3];
    ring(x - dx * hb, y - dy * hb, z + r, dx, dy, r, tyre); ring(x + dx * hb, y + dy * hb, z + r, dx, dy, r, tyre);
    const seat = [x - dx * .14, y - dy * .14, z + r + .38], bb = [x - dx * .04, y - dy * .04, z + r - .04], head = [x + dx * .3, y + dy * .3, z + r + .36];
    line([x - dx * hb, y - dy * hb, z + r], seat, fc, K.ACTOR); line(seat, bb, fc, K.ACTOR); line(bb, head, fc, K.ACTOR); line(head, [x + dx * hb, y + dy * hb, z + r], fc, K.ACTOR);
    if (c.crate) box(x + dx * .4 - .13, y + dy * .4 - .13, z + r + .22, x + dx * .4 + .13, y + dy * .4 + .13, z + r + .44, [146, 104, 64], { k: K.ACTOR });
    // lights after dark
    withEmit(EM.front, () => plot(head[0] + dx * .05, head[1] + dy * .05, head[2] - .06, rgb(240, 236, 220), F.ROUND, K.ACTOR));
    withEmit(EM.rear, () => plot(x - dx * .55, y - dy * .55, z + r + .2, rgb(200, 50, 44), F.ROUND, K.ACTOR));
    PX.project(seat[0], seat[1], seat[2]);
    const bx = Math.round(PX.P.sx), by = Math.round(PX.P.sy), d = PX.P.d + .3, dir = screenDir(dx, dy);
    const co = ramp(c.coat), lg = ramp(c.legs), sk = ramp(c.skin), hr = ramp(c.hair);
    const ph = Math.floor(t * 8 + c.ph) & 1;
    dot(bx + (ph ? dir : 0), by + 1, d, lg[2]); dot(bx + (ph ? 0 : dir), by + 2, d, lg[1]);
    dot(bx + dir, by + (ph ? 2 : 1), d, lg[2]);
    for (let rr = 0; rr < 3; rr++) for (let cc = 0; cc < 2; cc++) dot(bx + cc * dir + (rr === 2 ? dir : 0) - (cc ? 0 : 0), by - 1 - rr, d, co[cc ? 2 : 4]);
    dot(bx + 2 * dir, by - 2, d, co[2]);
    dot(bx + dir, by - 4, d, sk[3]); dot(bx + 2 * dir, by - 4, d, sk[2]); dot(bx + dir, by - 5, d, hr[2]); dot(bx, by - 4, d, hr[1]);
    if (c.hat) dot(bx + dir, by - 6, d, ramp(c.hat)[3]);
    const wet = WX.V.rain + WX.V.drizzle > .25 || WX.V.storm > .5;
    if (wet && c.umb) {
      const u = ramp(c.umb);
      for (let q = -3; q <= 3; q++) dot(bx + dir + q, by - 8 + (Math.abs(q) === 3 ? 1 : 0), d, u[q < 0 ? 4 : 3]);
      for (let q = -2; q <= 2; q++) dot(bx + dir + q, by - 9, d, u[q < 0 ? 4 : 3]);
      dot(bx + dir, by - 7, d, rgb(40, 38, 40)); dot(bx + dir, by - 6, d, rgb(40, 38, 40));
    }
    contact(x, y, z, 3, 1);
  }
  let riders = null, walkers = null;
  function bridgeRun(x, from, to) {
    const pts = [], n = 28;
    for (let k = 0; k <= n; k++) { const y = lerp(from, to, k / n); pts.push([x, y, deck(y)]); }
    return pts;
  }
  function initLife() {
    const routes = [
      path([[-13.2, -2.55], [13.2, -2.55]]), path([[13.2, -3.15], [-13.2, -3.15]]),
      path([[-12.6, 9.45], [12.8, 9.45]]), path([[12.8, 9.85], [-12.6, 9.85]]), path([[-12.4, 8.3], [12.6, 8.3]]),
      path([[-13.2, -2.55], [BC - .4, -2.55], ...bridgeRun(BC - .4, BA, BB), [BC - .4, 8.3], [12.6, 8.3]]),
      path([[12.8, 9.85], [BC + .4, 9.85], [BC + .4, BB], ...bridgeRun(BC + .4, BB, BA), [BC + .4, -3.15], [-13.2, -3.15]]),
    ];
    const plan = [[0, 0], [0, .5], [1, .2], [1, .75], [2, .1], [2, .6], [3, .35], [4, .8], [5, 0], [5, .5], [6, .25], [6, .8]];
    riders = plan.map(([ri, off], k) => ({
      p: routes[ri], off: off * routes[ri].total, v: 1.05 + hash(k, 1) * .5, ph: hash(k, 2) * 8,
      look: { ...KIT.palette(k + 40), bike: BIKECOLS[(hash(k, 3) * BIKECOLS.length) | 0], crate: hash(k, 4) > .75, umb: hash(k, 5) > .45 ? KIT.COATS[(k * 5) % KIT.COATS.length] : null, ph: hash(k, 6) * 4 },
    }));
    const back = path([[-12.8, -4.0], [12.8, -4.0]]), front = path([[-11.5, 11.0], [11.2, 11.0]]), quay = path([[-12.4, 6.95], [12.6, 6.95]]);
    const cross = path([[BC, -3.7, 0], ...bridgeRun(BC, BA, BB), [BC, 10.8, 0]]);
    walkers = LIFE.crowd([back, back, front, quay, cross], 11, { pace: .45, lane: .35, seed: 21 });
  }
  function glassBoat(t) {
    const L = 5.8, yc = CM, y0 = yc - .66, y1 = yc + .66, span = 2 * 13.6 + L + 6, xc = ((t * .75) % span) - span / 2;
    const XE = 13.45, cb = (x0, a, b, x1, c, d, col, o) => { const lo = Math.max(x0, -XE), hi = Math.min(x1, XE); if (hi > lo) box(lo, a, b, hi, c, d, col, o); };
    if (xc - L / 2 > XE || xc + L / 2 < -XE) return;
    const HULL = [32, 44, 72], z0 = WL - .05, zd = WL + .34;
    cb(xc - L / 2 + .3, y0, z0, xc + L / 2 - .5, y1, zd, HULL, { k: K.ACTOR });
    cb(xc + L / 2 - .5, y0 + .14, z0, xc + L / 2 - .2, y1 - .14, zd, HULL, { k: K.ACTOR });
    cb(xc + L / 2 - .2, y0 + .32, z0, xc + L / 2, y1 - .32, zd, HULL, { k: K.ACTOR });
    cb(xc - L / 2, y0 + .2, z0, xc - L / 2 + .3, y1 - .2, zd, HULL, { k: K.ACTOR });
    cb(xc - L / 2 + .3, y1 - .02, zd - .1, xc + L / 2 - .5, y1, zd, [236, 232, 222], { k: K.ACTOR, noTop: true });
    // the long glass cabin, lit inside after dark, its roof glazed too
    withEmit(EM.boat, () => cb(xc - L / 2 + .9, y0 + .1, zd, xc + L / 2 - .9, y1 - .1, zd + .58, [118, 140, 150], { k: K.GLASS, topK: K.GLASS }));
    for (let a = xc - L / 2 + .9; a <= xc + L / 2 - .89; a += .5) if (Math.abs(a) < XE) line([a, y1 - .08, zd], [a, y1 - .08, zd + .58], rgb(40, 44, 54), K.ACTOR);
    for (let a = xc - L / 2 + .9; a <= xc + L / 2 - .89; a += .1) if (Math.abs(a) < XE) plot(a, y1 - .08, zd + .58, rgb(40, 44, 54), F.ROUND, K.ACTOR);
    // passengers' heads in the windows, the skipper at the stern
    for (let k = 0; k < 7; k++) {
      const a = xc - L / 2 + 1.15 + k * .52;
      if (Math.abs(a) < XE - .2 && hash(k, 3) > .25) { PX.project(a, y1 - .2, zd + .3); dot(Math.round(PX.P.sx), Math.round(PX.P.sy), PX.P.d + .05, ramp(KIT.HAIR[k % 5])[2]); }
    }
    if (Math.abs(xc - L / 2 + .55) < XE) person(xc - L / 2 + .55, yc, zd, { skin: [226, 182, 146], hair: [60, 46, 36], coat: [236, 232, 222], legs: [34, 36, 44], hat: [30, 40, 70] }, 0, 1, { still: true, noShadow: true });
    if (xc + L / 2 + .1 < XE) { PX.project(xc + L / 2 + .1, yc, WL + .02); const ix = Math.round(PX.P.sx), iy = Math.round(PX.P.sy); for (let q = 1; q < 4; q++) { dot(ix + q, iy + q, PX.P.d - 1, rgb(196, 210, 206), K.WATER); dot(ix + q, iy - q + 1, PX.P.d - 1, rgb(196, 210, 206), K.WATER); } }
  }
  function ducks(t) {
    for (let k = 0; k < 5; k++) {
      const cx = -9 + k * 4.1 + Math.sin(t * .08 + k) * 1.6, cy = k % 2 ? C1 - 1.75 : C0 + 1.8 + Math.cos(t * .11 + k * 2) * .25;
      if (Math.abs(cx - xBoat(t)) < 3.6 && Math.abs(cy - CM) < 1.3) continue;
      PX.project(cx, cy, WL);
      const ix = Math.round(PX.P.sx), iy = Math.round(PX.P.sy) - (Math.floor(t * 2 + k) % 4 === 0 ? 1 : 0), d = PX.P.d + .1;
      const male = k % 2 === 0, body = male ? rgb(150, 140, 128) : rgb(132, 102, 76), dirx = Math.cos(t * .08 + k) > 0 ? 1 : -1;
      dot(ix, iy, d, body); dot(ix - dirx, iy, d, body); dot(ix + dirx, iy - 1, d, male ? rgb(40, 96, 60) : rgb(110, 84, 62));
      dot(ix + 2 * dirx, iy - 1, d, rgb(220, 170, 60));
      dot(ix - 2 * dirx, iy + 1, PX.P.d - .5, rgb(150, 170, 166), K.WATER);
    }
  }
  const xBoat = t => { const span = 2 * 13.6 + 5.8 + 6; return ((t * .75) % span) - span / 2; };
  function heron(t) {
    PX.project(1.0, C1 + .14, 0);
    const ix = Math.round(PX.P.sx), iy = Math.round(PX.P.sy), d = PX.P.d + .1;
    const G1 = rgb(150, 156, 168), G2 = rgb(196, 200, 206), G0 = rgb(98, 104, 118), Y = rgb(214, 168, 64), BK = rgb(30, 30, 36);
    dot(ix, iy, d, Y); dot(ix + 1, iy, d, Y); dot(ix, iy - 1, d, Y); dot(ix + 1, iy - 1, d, Y);
    for (let q = 0; q < 4; q++) { dot(ix - 1 + q, iy - 2, d, q < 2 ? G0 : G1); dot(ix - 1 + q, iy - 3, d, q < 1 ? G0 : G1); }
    dot(ix - 2, iy - 2, d, G0);
    const look = Math.floor(t / 3) % 3 === 0 ? 1 : 0;
    dot(ix + 2, iy - 4, d, G2); dot(ix + 2, iy - 5, d, G2); dot(ix + 2 - look, iy - 6, d, G2); dot(ix + 3 - look, iy - 6, d, G2);
    dot(ix + 2 - look, iy - 7, d, BK); dot(ix + 4 - look, iy - 6, d, Y); dot(ix + 5 - look, iy - 6, d, Y);
    contact(1.0, C1 + .14, 0, 1, 0);
  }
  function life(t) {
    if (!riders) initLife();
    walkers.draw(t);
    for (const r of riders) {
      const q = r.p.at((r.off + t * r.v) % r.p.total);
      if (!ISL(q[0], q[1])) continue;
      tagged('bikes', () => cyclist(q[0], q[1], q[2] || 0, q[3], q[4], t, r.look));
    }
    tagged('boat', () => glassBoat(t));
    ducks(t);
    heron(t);
  }

  CITIES.register({
    landmarks: LMK,
    alt: "阿姆斯特丹",
    blurb: "A gracht lined with leaning canal houses — neck, step, bell and spout gables, hoisting beams, white sash windows — under the Westertoren’s crown; elms, houseboats with roof gardens, a hump-backed bridge full of bicycles, cyclists and a glass-roofed canal boat.",
    id: 'amsterdam', name: 'Amsterdam', native: 'Amsterdam', country: 'Netherlands', lat: 52.3731, lon: 4.8922,
    note: 'Grachten · Gables · Bicycles', birds: 'dark',
    skyTint: [140, 160, 186], hazeColor: [206, 210, 214],
    camera: { S: 8.1, cx: .45, cy: -.45, lift: 30, near: 12, far: -14 },
    layout: { phoneTop: 40, webLeft: 68, webTop: 3 },
    signature: { code: 53, temp: 7, feels: 4, hum: 90, clouds: 100, wind: 6, dir: 230, m: 15 * 60 + 10, rise: 8 * 60 + 35, set: 16 * 60 + 28, note: 'Motregen on the Herengracht', season: 'winter' },
    build, life,
  });
})();
