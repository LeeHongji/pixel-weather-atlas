'use strict';
/* Venice — a reach of canal: Gothic palazzo with its white loggia and merlons, pastel houses with
   funnel chimneys and a rooftop altana, the brick campanile with its green spire, striped mooring
   poles, a stepped stone bridge, a gondola gliding through, and the canal mirroring all of it. */
(function () {
  const LMK = [
    { id: "campanile", name: "Campanile di San Marco", local: "St Mark's bell tower", stat: "98.6 m · rebuilt 1912", text: "It fell in 1902 and was rebuilt ‘com’era, dov’era’ — as it was, where it was." },
    { id: "palazzo", name: "Palazzo gotico", local: "Venetian Gothic palace", stat: "15th-century style", text: "Ogee arches, a loggia on the piano nobile and white merlons along the roof, after the Ca’ d’Oro." },
    { id: "houses", name: "Fumaioli & altana", local: "Funnel chimneys · rooftop terrace", stat: "Venetian rooftops", text: "The funnel chimneys caught sparks before they reached the roofs; the wooden altana is for drying laundry in the sun." },
    { id: "bridge", name: "Ponte", local: "Stone footbridge", stat: "about 400 bridges", text: "Brick steps edged in white Istrian stone, arched high enough for a gondola to pass beneath." },
    { id: "gondola", name: "Gondola", local: "Gondola", stat: "≈11 m · 280 pieces", text: "Built from eight kinds of wood; the hull is asymmetric so a single oar on one side keeps it straight." },
    { id: "paline", name: "Paline", local: "Mooring poles", stat: "in house colours", text: "Striped in a household’s colours, they mark the private moorings in front of the water doors." },
    { id: "pozzo", name: "Vera da pozzo", local: "Wellhead", stat: "campo cistern", text: "Rain filtered through sand under the campo into a cistern; for centuries this was the drinking water." },
  ];
  const tagOf = id => LMK.findIndex(l => l.id === id) + 1;
  const tagged = (id, fn) => PX.withTag(tagOf(id), fn);
  const { F, K, ramp, rgb, level, hash, noise, clamp, lerp, tone, plot, plotL, wall, slab, box, quad, tri, revolve, cylinder, cone, sphere, capsule, line, terrain, emitter, withEmit, withKind } = PX;
  const { windowAt, windows, door, balcony, gable, hip, pyramidRoof, parapet, paint, lamp, tree, bush, person, palette, path, screenDir, contact } = KIT;

  const WL = -.55, Y0 = -2.7, Y1 = 3.0;               // water level, canal banks
  const ISL = (x, y) => (Math.abs(x) / 13.6) ** 4 + (Math.abs(y) / 12.6) ** 4 <= 1 - (noise(x * .7, y * .7) - .5) * .06;
  const inCanal = y => y > Y0 && y < Y1;
  const BX0 = -4.3, BX1 = -2.3, BA = -3.75, BB = 4.0;  // the bridge: x span, and where its ramps land on each bank
  const deck = y => {                                  // stepped deck height over the canal
    if (y <= BA || y >= BB) return 0;
    const u = (y - BA) / (BB - BA), h = 1.95 * Math.sin(u * Math.PI) ** .75;
    return Math.floor(h / .2) * .2 + .02;
  };
  const archZ = y => WL + 2.05 * Math.sqrt(Math.max(0, 1 - ((y - (Y0 + Y1) / 2) / ((Y1 - Y0) / 2 + .05)) ** 2));

  const ISTRIA = [236, 232, 220], TRACHYTE = [150, 148, 150], BRICK = [170, 92, 66], ALGAE = [70, 92, 74];
  const CANAL = [[38, 86, 92], [52, 110, 108], [70, 132, 122], [96, 156, 140]];
  const PALINE_RED = [[196, 52, 48], [240, 236, 226]], PALINE_BLUE = [[44, 72, 140], [240, 236, 226]];

  function ground() {
    // the two banks and the campo
    terrain({
      x0: -14, x1: 14, y0: -13, y1: 13, inside: (x, y) => ISL(x, y) && !inCanal(y),
      h: () => 0, skirt: { color: [120, 98, 80], lip: [150, 140, 128], bottom: -2.6, fray: true },
      paint(x, y, z, nx, ny, nz, ix, iy) {
        // a walled garden in the front-left corner
        if (x < -6.2 && y > 6.6) {
          PX.TK.k = K.GRASS;
          const g = noise(x * .9, y * .9) * 1.2 + (hash(ix, iy) - .5) * .6;
          if (Math.abs(x + 9) < .45 || Math.abs(y - 9.4) < .4) return tone(ramp([196, 182, 156]), 2.6 + hash(ix, iy) * .6, ix, iy);
          return tone(ramp([92, 124, 70]), 2 + g, ix, iy);
        }
        // white Istrian stone along both canal edges and in long lines across the campo
        const edge = Math.abs(y - Y0) < .3 || Math.abs(y - Y1) < .3;
        const campoLine = y > 5.4 && (Math.abs(((x + y * .0) % 4 + 4) % 4 - 2) < .12 || Math.abs(((y - 5.4) % 4 + 4) % 4 - 2) < .12);
        if (edge || campoLine) return tone(ramp(ISTRIA), 2.7 + hash(ix, iy) * .5, ix, iy);
        // masegni: grey trachyte slabs laid in running courses
        PX.TK.k = K.ROAD;
        const fy = y / .62, row = Math.floor(fy), fx = x / 1.05 + (row & 1) * .5, col = Math.floor(fx);
        if (fy - row < .1 || fx - col < .06) return tone(ramp(TRACHYTE), 1.6, ix, iy);
        return tone(ramp(TRACHYTE), 2.4 + (hash(col, row) - .5) * 1.1 + (noise(x * .3, y * .3) - .5) * .6, ix, iy);
      },
    });
    // the canal, with a cut-away face where it meets the island's edge
    terrain({
      x0: -14, x1: 14, y0: Y0, y1: Y1, inside: (x, y) => ISL(x, y) && inCanal(y), h: () => WL, k: K.WATER,
      skirt: { bottom: -2.6, band: (zz) => (zz > WL - .9 ? [52, 108, 108] : zz > WL - 1.3 ? [70, 82, 76] : [120, 98, 80]) },
      paint(x, y, z, nx, ny, nz, ix, iy) {
        const shore = Math.min(y - Y0, Y1 - y) / ((Y1 - Y0) / 2);
        const v = .25 + shore * .45 + (noise(x * .5, y * 1.2) - .5) * .35;
        return rgb(...CANAL[clamp(Math.floor(v * 4 + PX.bay(ix, iy) * .7), 0, 3)]);
      },
    });
    // the back quay wall, with its green tide line
    wall('y', Y0, -13.4, 13.4, WL, -.32, ALGAE, { tex: 'stone' });
    wall('y', Y0, -13.4, 13.4, -.32, 0, [208, 200, 186], { tex: 'stone' });
  }

  // Venetian chimney: a slim stem flaring to a funnel
  function fumaiolo(x, y, z, c = [222, 204, 184]) {
    revolve(x, y, [[z, .2], [z + 1, .2], [z + 1.25, .3], [z + 1.65, .44], [z + 1.75, .44], [z + 1.75, .1]], c, { tex: 'plaster' });
    box(x - .26, y - .26, z - .3, x + .26, y + .26, z + .05, c);
  }
  function palina(x, y, cols, h = 2.6) {
    for (let k = 0; WL + k * .32 < WL + h; k++) cylinder(x, y, WL + k * .32, WL + (k + 1) * .32, .11, cols[k % 2]);
    sphere(x, y, WL + h + .08, .16, [226, 186, 84], 'solid');
  }

  function campanile() {
    const x0 = -12.2, y0 = -10.2, s = 2.5, x1 = x0 + s, y1 = y0 + s;
    box(x0, y0, 0, x1, y1, 10.4, BRICK, { tex: 'brick' });
    // the long pilaster strips that make the shaft read as tall
    for (const f of [['y', y1, x0], ['x', x1, y0]]) for (const c of [.18, s / 2, s - .18]) {
      paint(f[0], f[1], f[2] + c - .15, f[2] + c + .15, .2, 10.2, [190, 106, 76], (a, z) => (((z * 5) | 0) % 2 ? .3 : 0), { off: .05 });
    }
    // belfry: white stone loggia with four arches each side
    box(x0 - .15, y0 - .15, 10.4, x1 + .15, y1 + .15, 10.7, ISTRIA);
    box(x0, y0, 10.7, x1, y1, 12.5, ISTRIA, { tex: 'ashlar' });
    for (const f of [['y', y1 + .01, x0], ['x', x1 + .01, y0]]) for (let k = 0; k < 4; k++) {
      const ac = f[2] + .32 + k * .62;
      paint(f[0], f[1], ac - .21, ac + .21, 10.9, 12.25, [44, 40, 52], (a, z) => (z > 12.04 && Math.hypot(a - ac, z - 12.04) > .21 ? null : (z > 11.9 ? .5 : 0)), { off: .03 });
    }
    box(x0 - .18, y0 - .18, 12.5, x1 + .18, y1 + .18, 12.8, ISTRIA);
    box(x0 + .05, y0 + .05, 12.8, x1 - .05, y1 - .05, 14.1, [196, 112, 82], { tex: 'brick' });
    pyramidRoof(x0 + .05, y0 + .05, x1 - .05, y1 - .05, 14.1, 4.4, [96, 152, 128], { tex: 'copper' });
    capsule([x0 + s / 2, y0 + s / 2, 18.4], [x0 + s / 2, y0 + s / 2, 18.9], .08, .05, [226, 186, 84]);
    sphere(x0 + s / 2, y0 + s / 2, 19, .14, [240, 200, 96], 'solid');
  }

  function palazzo() {
    const x0 = -7.2, x1 = .7, y0 = -9.2, y1 = -3.8, h = 7.8, PINK = [236, 214, 204];
    box(x0, y0, 0, x1, y1, h, PINK, { tex: 'plaster' });
    // corner quoins and string courses in white stone
    for (const z of [2.45, 5.05]) { box(x0, y1, z, x1, y1 + .14, z + .16, ISTRIA); box(x1, y0, z, x1 + .14, y1 + .14, z + .16, ISTRIA); }
    // ground floor: a water portico of pointed arches
    for (let k = 0; k < 5; k++) {
      const ac = x0 + 1.0 + k * 1.48;
      paint('y', y1, ac - .58, ac + .58, 0, 2.2, ISTRIA, (a, z) => (z > 1.6 && Math.hypot(a - ac, z - 1.6) > .58 ? null : 0), { off: .02 });
      paint('y', y1, ac - .45, ac + .45, 0, 2.05, [40, 38, 48], (a, z) => {
        if (z > 1.55) { const r = .58, l = Math.hypot(a - (ac - .45 + r), z - 1.55), rr = Math.hypot(a - (ac + .45 - r), z - 1.55); if (l > r || rr > r) return null; }
        return z < .3 ? -.5 : 0;
      }, { off: .03 });
    }
    // piano nobile: a loggia of ogee arches behind a white balcony
    const lo = { w: .62, h: 1.55, arch: 'ogee', frame: ISTRIA, glass: [54, 54, 70], mullion: false, sill: false, frameW: .1 };
    for (let k = 0; k < 7; k++) windowAt('y', y1, x0 + .9 + k * 1.07, 2.85, lo.w, lo.h, lo);
    box(x0 + .35, y1, 2.62, x1 - .35, y1 + .42, 2.78, ISTRIA);
    for (let a = x0 + .4; a <= x1 - .4; a += .2) line([a, y1 + .4, 2.78], [a, y1 + .4, 3.3], ramp(ISTRIA)[2]);
    line([x0 + .35, y1 + .42, 3.32], [x1 - .35, y1 + .42, 3.32], ramp(ISTRIA)[3]);
    // second floor: smaller ogee windows, quatrefoil band above
    for (let k = 0; k < 7; k++) windowAt('y', y1, x0 + .9 + k * 1.07, 5.45, .52, 1.25, { ...lo, w: .52 });
    paint('y', y1, x0 + .3, x1 - .3, 6.95, 7.25, ISTRIA, (a, z) => (Math.abs(((a * 3) % 1 + 1) % 1 - .5) < .2 && Math.abs(z - 7.1) < .08 ? -1 : 0), { off: .03 });
    // the side wall: plain plaster, a few windows
    windows('x', x1, y0 + .6, y1 - .4, { cols: 3, rows: 2, z0: 3.0, dz: 2.6, w: .5, h: 1.2, arch: 'pointed', frame: ISTRIA, shutters: [70, 104, 80] });
    // crenellation: white merlons along the roof line
    for (let a = x0 + .15; a <= x1 - .15; a += .48) {
      box(a - .12, y1 - .2, h, a + .12, y1 + .02, h + .55, ISTRIA);
      sphere(a, y1 - .09, h + .64, .1, ISTRIA, 'solid');
    }
    for (let a = y0 + .25; a <= y1 - .2; a += .48) box(x1 - .22, a - .12, h, x1 + .02, a + .12, h + .55, ISTRIA);
    slab(x0, y0, x1 - .22, y1 - .22, h - .02, [150, 140, 136]);
    fumaiolo(x0 + 1.4, y0 + 1.6, h);
    fumaiolo(x0 + 5.6, y0 + 1.2, h);
  }

  function houses() {
    // the red house on the left corner
    box(-12.4, -7.6, 0, -7.4, -3.8, 5.8, [188, 92, 74], { tex: 'plaster', noTop: true });
    windows('y', -3.8, -12.2, -7.6, { cols: 3, rows: 3, z0: 1.0, dz: 1.55, w: .52, h: 1.0, arch: 'round', frame: ISTRIA, shutters: [62, 96, 74] });
    hip(-12.4, -7.6, -7.4, -3.8, 5.8, 1.3, [176, 92, 66]);
    fumaiolo(-9.2, -6, 6.4, [196, 104, 84]);
    // ochre house, gable to the canal
    const OCHRE = [222, 170, 98];
    box(1.0, -8.8, 0, 4.9, -3.8, 6.4, OCHRE, { tex: 'plaster', noTop: true });
    windows('y', -3.8, 1.2, 4.7, { cols: 2, rows: 3, z0: 1.0, dz: 1.7, w: .62, h: 1.15, frame: ISTRIA, shutters: [56, 98, 72], skip: (r, c) => r === 0 && c === 0 });
    door('y', -3.8, 1.95, .8, 1.7, [52, 82, 62], { arch: true, frame: ISTRIA });
    gable(1.0, -8.8, 4.9, -3.8, 6.4, 1.7, 'y', [180, 96, 66], { wall: OCHRE });
    windowAt('y', -3.8, 2.95, 6.7, .5, .7, { arch: 'round', frame: ISTRIA });
    fumaiolo(4.2, -7.2, 6.9, [214, 168, 120]);
    // geraniums on the sills
    for (const x of [3.7, 2.2]) for (const z of [2.62, 4.32]) for (let k = 0; k < 4; k++) sphere(x - .2 + k * .14, -3.62, z + .1, .1, hash(k, z * 9) > .5 ? [214, 52, 56] : [70, 110, 64], 'solid');
    // rose house with a wooden altana on the roof
    const ROSE = [218, 142, 134];
    box(5.3, -9.6, 0, 9.4, -3.8, 7.2, ROSE, { tex: 'plaster' });
    windows('y', -3.8, 5.5, 9.2, { cols: 3, rows: 3, z0: 1.0, dz: 1.9, w: .5, h: 1.15, arch: 'pointed', frame: ISTRIA, shutters: [64, 100, 78] });
    balcony('y', -3.8, 6.4, 8.3, 4.62, [52, 50, 56], .4);
    door('y', -3.8, 7.35, .9, 1.9, [74, 56, 44], { arch: true, frame: ISTRIA });
    const AW = [124, 92, 64];
    for (const [px, py] of [[5.9, -8.4], [8.8, -8.4], [5.9, -5.6], [8.8, -5.6]]) capsule([px, py, 7.2], [px, py, 8.5], .06, .06, AW, 'solid');
    box(5.7, -8.7, 8.5, 9.0, -5.3, 8.66, AW, { tex: 'planks', topTex: (x) => ((x * 4.5 | 0) % 2 ? -.4 : .1) });
    for (let a = 5.75; a <= 8.95; a += .22) line([a, -5.3, 8.66], [a, -5.3, 9.2], ramp(AW)[2]);
    line([5.7, -5.3, 9.22], [9.0, -5.3, 9.22], ramp(AW)[3]);
    for (let a = -8.65; a <= -5.35; a += .22) line([9.0, a, 8.66], [9.0, a, 9.2], ramp(AW)[1]);
    line([9.0, -8.7, 9.22], [9.0, -5.3, 9.22], ramp(AW)[2]);
    fumaiolo(6.0, -9.0, 7.2, [226, 204, 190]);
    // laundry on a line across the altana
    for (let k = 0; k < 5; k++) box(6.2 + k * .52, -7.05, 9.0 - (k % 2) * .15, 6.5 + k * .52, -6.95, 9.55, [[240, 240, 236], [96, 132, 190], [226, 110, 92], [240, 214, 110], [240, 240, 236]][k]);
    // cream house on the right corner, its side wall to the camera
    const CREAM = [234, 220, 176];
    box(9.8, -8.4, 0, 12.6, -3.8, 5.2, CREAM, { tex: 'plaster', noTop: true });
    windows('y', -3.8, 10, 12.4, { cols: 2, rows: 2, z0: 1.2, dz: 1.9, w: .5, h: 1.0, frame: [250, 248, 240], shutters: [56, 100, 76] });
    windows('x', 12.6, -8.2, -4, { cols: 3, rows: 2, z0: 1.2, dz: 1.9, w: .5, h: 1.0, frame: [250, 248, 240], shutters: [56, 100, 76] });
    hip(9.8, -8.4, 12.6, -3.8, 5.2, 1.2, [182, 98, 70]);
    fumaiolo(11.4, -7.4, 5.7);
  }

  function bridge() {
    const STEP = [214, 206, 190], SIDE = [176, 104, 78];
    const s = PX.step();
    const ys = [];
    for (let y = BA; y <= BB; y += s) ys.push(y);
    // the brick body seen from the +x side, with a white archivolt and coping
    for (const y of ys) {
      const top = deck(y), under = inCanal(y) ? archZ(y) : WL;
      for (let z = Math.min(under, top); z <= top; z += s) {
        const ring = inCanal(y) && z - under < .26;
        plotL(BX1, y, z, ramp(ring ? ISTRIA : SIDE), level(1, 0, 0) + (ring ? .3 : PX.TEX.brick(y, z)), F.RIGHT, K.SOLID);
      }
      // the underside of the arch, in shadow
      if (inCanal(y)) for (let x = BX0; x <= BX1; x += s) plotL(x, y, archZ(y), ramp(SIDE), .8, F.ROUND, K.SOLID);
      // the treads: brick with a white stone nosing on each step
      for (let x = BX0 + .18; x <= BX1 - .18; x += s) {
        const nose = deck(y + .07) !== top || deck(y - .07) !== top;
        plotL(x, y, top, ramp(nose ? ISTRIA : STEP), 3.2 + (nose ? .4 : (hash(x * 9 | 0, y * 9 | 0) - .5) * .5), F.UP, K.SOLID);
      }
      // parapets
      for (const px of [BX0, BX1 - .18]) for (let x = px; x <= px + .18; x += s) for (let z = top; z <= top + .62; z += s) {
        plotL(x, y, z, ramp(z > top + .5 ? ISTRIA : SIDE), (x > px + .12 ? level(1, 0, 0) : 3.1) + (z > top + .5 ? .4 : 0), x > px + .12 ? F.RIGHT : F.UP, K.SOLID);
      }
    }
  }

  function gondolaGeom(x, y, z, dir, moored) {
    const L = 5.2, H = L / 2, BLACK = [30, 30, 36];
    for (let s = -H; s <= H; s += .12) {
      const u = s / H, w = .4 * Math.pow(Math.max(0, 1 - u * u), .55) + .04, zc = z + .18 + .7 * Math.abs(u) ** 3.2 * (u > 0 ? 1.15 : .85);
      sphere(x + s * dir, y, zc, Math.max(.08, w * .85), BLACK, 'solid');
    }
    // the ferro at the prow and a small stern ornament
    const px = x + H * dir;
    for (let k = 0; k < 6; k++) line([px + dir * .05, y, z + .9 + k * .1], [px + dir * .32, y, z + .9 + k * .1], rgb(220, 222, 226));
    line([px, y, z + .8], [px + dir * .08, y, z + 1.6], rgb(230, 232, 236));
    // seats in red, with a gold trim
    box(x - .7, y - .22, z + .3, x + .3, y + .22, z + .5, [170, 40, 44]);
    box(x - .25, y - .26, z + .5, x + .3, y + .26, z + .78, [150, 34, 40]);
    sphere(x + .32, y - .25, z + .82, .06, [230, 190, 90], 'solid');
    if (moored) box(x - 2, y - .3, z + .26, x - 1.1, y + .3, z + .42, [40, 60, 96]);
  }

  function build() {
    ground();
    tagged('campanile', campanile);
    tagged('houses', houses);
    tagged('palazzo', palazzo);
    tagged('bridge', bridge);
    // mooring poles in house colours
    tagged('paline', () => {
      for (const x of [-5.4, -4.6, -.6, .2]) palina(x, -2.3, PALINE_RED, 2.5);
      for (const x of [6.6, 7.4]) palina(x, -2.3, PALINE_BLUE, 2.3);
      palina(5.2, 2.6, PALINE_RED, 2.2);
    });
    tagged('gondola', () => gondolaGeom(7.8, 2.35, WL, 1, true));
    // the walled garden, its tree peeking over
    wall('x', -6.2, 6.6, 12.2, 0, 1.6, BRICK, { tex: 'brick' });
    slab(-6.36, 6.6, -6.2, 12.2, 1.6, ISTRIA);
    wall('y', 6.6, -12.6, -6.2, 0, 1.6, BRICK, { tex: 'brick' });
    tree(-9.8, 9.4, { scale: 1.15, leaves: 'summer', seed: 3, h: 2.6 });
    bush(-7.4, 11, .7, [80, 118, 66], 4, [214, 120, 170]);
    // a well-head in the campo
    tagged('pozzo', () => revolve(2.4, 8.6, [[0, .78], [.12, .78], [.14, .66], [.9, .7], [1.0, .82], [1.12, .82], [1.12, .6], [.4, .5]], ISTRIA, { tex: 'ashlar' }));
    // lanterns along the fondamenta
    lamp(-8.8, 4.9, 2.7, { iron: [40, 40, 46] });
    lamp(1.2, 4.9, 2.7, { iron: [40, 40, 46] });
    lamp(10.2, 4.9, 2.7, { iron: [40, 40, 46] });
    // a newsstand on the campo's corner
    box(7.0, 8.4, 0, 9.0, 9.8, 2.0, [54, 92, 74], { top: [40, 70, 58] });
    paint('y', 9.8, 7.2, 8.8, .9, 1.7, [236, 226, 196], (a, z) => ((a * 6 | 0) % 2 ? -.6 : .3), { off: .03 });
    pyramidRoof(6.8, 8.2, 9.2, 10.0, 2.0, .7, [40, 70, 58], { tex: 'slate' });
  }

  /* ---------- what moves ---------- */
  let walkers = null, pigeons = null;
  function bridgePts(x, from, to) {
    const pts = [], n = 24;
    for (let k = 0; k <= n; k++) { const y = lerp(from, to, k / n); pts.push([x, y, deck(y)]); }
    return pts;
  }
  function life(t, dt) {
    if (!walkers) {
      const front = path([[-12, 4.3], [11.5, 4.3]]);
      const back = path([[-6.8, -3.25], [12, -3.25]]);
      const cross = path([[-3.3, 7.6], ...bridgePts(-3.3, 5.2, -3.6), [6, -3.25]]);
      const campo = path([[0, 6.4], [5.6, 11.2]]);
      walkers = LIFE.crowd([front, front, back, cross, campo], 13, { pace: .5, lane: .7, seed: 3 });
      pigeons = Array.from({ length: 7 }, (_, k) => [3.6 + hash(k, 1) * 3, 6.4 + hash(k, 2) * 2.4, hash(k, 3) * 6]);
    }
    walkers.draw(t);
    // pigeons peck about the well
    const pc = ramp([150, 150, 160]);
    for (const [x, y, ph] of pigeons) {
      const hop = Math.floor(t * 3 + ph) % 7 === 0 ? 1 : 0;
      PX.project(x + Math.sin(t * .2 + ph) * .3, y, 0);
      const ix = Math.round(PX.P.sx), iy = Math.round(PX.P.sy) - hop, d = PX.P.d + .02;
      KIT.dot(ix, iy, d, pc[3]); KIT.dot(ix + 1, iy, d, pc[2]); KIT.dot(ix - 1, iy - 1 + (Math.floor(t * 4 + ph) % 3 === 0 ? 1 : 0), d, pc[4]);
    }
    // the gondola glides down the canal and the gondolier rows
    const span = 34, gx = ((t * .85) % span) - 17, gy = .35;
    if (Math.abs(gx) < 12.6) {
      PX.curTag = tagOf('gondola');
      gondolaGeom(gx, gy, WL, 1, false);
      const sx = gx - 2.05, row = Math.sin(t * 1.8);
      KIT.person(sx, gy, WL + .42, { skin: [214, 164, 128], hair: [40, 34, 30], coat: (Math.floor(t * 0) % 2) ? [240, 240, 240] : [40, 50, 90], legs: [36, 36, 44], hat: [226, 200, 130] }, 0, 1, { still: true, noShadow: true });
      // striped shirt: repaint the torso in white bands
      PX.project(sx, gy, WL + .42);
      const bx = Math.round(PX.P.sx), by = Math.round(PX.P.sy) - 3, d = PX.P.d + .06;
      for (let c = -1; c <= 1; c++) KIT.dot(bx + c, by - 1, d, rgb(240, 240, 236));
      line([sx + .2, gy - .15, WL + 1.25], [sx + 1.2 + row * .5, gy - .55, WL + .02], rgb(120, 86, 56), K.ACTOR);
      PX.curTag = 0;
    }
  }

  CITIES.register({
    landmarks: LMK,
    alt: "威尼斯",
    blurb: "A reach of canal under the brick campanile: a Gothic palazzo with its ogee loggia and white merlons, pastel houses with funnel chimneys and a rooftop altana, striped mooring poles, a stepped stone bridge and a gondola gliding through. The canal mirrors whatever stands over it.",
    id: 'venice', name: 'Venice', native: 'Venezia', country: 'Italy', lat: 45.4371, lon: 12.3326,
    note: 'Grand Canal · Gondola · Campanile', birds: 'white',
    skyTint: [120, 176, 190], hazeColor: [220, 214, 200],
    camera: { S: 8.2, cx: 0, cy: 0, lift: 24, near: 12, far: -14 },
    layout: { phoneTop: 44, webLeft: 70, webTop: 3 },
    signature: { code: 45, temp: 6, feels: 3, hum: 94, clouds: 92, wind: 1.4, dir: 60, m: 8 * 60 + 25, rise: 7 * 60 + 28, set: 16 * 60 + 31, note: 'Nebbia on the lagoon', season: 'winter' },
    build, life,
    // the bells ring and the pigeons leave the belfry
    react(id) { if (id === 'campanile') { PX.project(-10.95, -8.95, 11.6); INTERACT.scatter(Math.round(PX.P.sx), Math.round(PX.P.sy)); PX.project(-10.6, -8.6, 11.2); INTERACT.scatter(Math.round(PX.P.sx), Math.round(PX.P.sy)); } },
  });
})();
