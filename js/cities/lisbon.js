'use strict';
/* Lisbon — Alfama on its hill over the Tagus: a steep street climbs from the river to São Jorge Castle with the
   yellow Tram 28 grinding up and coasting down it; the houses step up beside it, faced in azulejos or pastel
   plaster under terracotta roofs, with stone window frames, iron balconies, roller blinds, flower pots and washing
   on racks under the windows. In front, a lower row with a stepped lane (escadinhas) and terraced gardens; at the
   top a miradouro terrace with a green iron kiosk under umbrella pines; on the river the Belém Tower stands in the
   water on its bastion. Golden autumn light is its signature.

   What it is made of:
   - Belém Tower (1510s, Manueline, lioz limestone): a square four-storey tower about 30 m tall on a hexagonal
     bastion about a third of its height; ribbed domed watchtowers on the tower's top corners and the bastion's
     corners, battlements whose merlons carry shields with the Cross of the Order of Christ, a twisted-rope moulding
     round the tower, an arcaded Renaissance loggia on the river face, twin arched windows, the royal arms with
     armillary spheres. Here the river runs along y, so the bastion points +y and the loggia faces the lit side.
   - Remodelado tram: small, yellow lower body and window posts, a white band above the windows and a pale roof,
     chamfered three-window ends with a headlamp, a single four-wheel truck, a trolley pole trailing to one wire.
   - Alfama houses: three or four storeys of thick walls, stone (lioz) frames round tall windows, corner quoins,
     a plinth that grows on the downhill side, tiles over whole fronts (blue-and-white, green relief, yellow and blue),
     hipped or gabled roofs of orange Portuguese tiles with small white chimneys.
   - Calçada: hand-set cubes of white limestone and black basalt; waves on the Largo and the quay, stripes and
     diamonds on the narrow pavements, a rose on the miradouro. Grey basalt setts on the tram street.
   - São Jorge: buff stone curtain walls with square towers and rectangular merlons on a rocky mound, umbrella pines
     inside, the flag on the keep.
   World: x runs down the street toward the river (screen right-down), y across it; the river is x > XQ. */
(function () {
  const LMK = [
    { id: 'tram', name: 'Tram 28', local: 'Elétrico 28', stat: 'electric trams since 1901', text: 'The small yellow Remodelado cars take line 28 round the tight bends and up the steep hills of Graça, Alfama and Estrela.' },
    { id: 'belem', name: 'Belém Tower', local: 'Torre de Belém', stat: 'Manueline · 1519', text: 'Built to guard the mouth of the Tagus, it is a UNESCO World Heritage Site together with the Jerónimos Monastery.' },
    { id: 'castle', name: 'São Jorge Castle', local: 'Castelo de São Jorge', stat: 'taken in 1147', text: 'The Moorish castle on the hill above Alfama was taken by Afonso Henriques in the Siege of Lisbon of 1147.' },
    { id: 'alfama', name: 'Alfama', local: 'Alfama', stat: 'the oldest quarter', text: 'Lisbon’s oldest district largely survived the 1755 earthquake; its lanes and stairs climb from the river to the castle.' },
    { id: 'azulejos', name: 'Azulejos', local: 'azulejos', stat: 'glazed tiles', text: 'Patterned glazed tiles cover whole façades; the word comes from the Arabic for a small polished stone.' },
    { id: 'miradouro', name: 'Miradouro', local: 'viewpoint terrace', stat: 'kiosk & pines', text: 'Lisbon’s hilltop terraces, with a kiosk under the trees, look out over the roofs to the Tagus.' },
    { id: 'calcada', name: 'Portuguese pavement', local: 'calçada portuguesa', stat: 'limestone & basalt', text: 'Hand-set cubes of white limestone and black basalt; the wave pattern of Rossio inspired Copacabana’s promenade.' },
  ];
  const tagOf = id => LMK.findIndex(l => l.id === id) + 1;
  const tagged = (id, fn) => PX.withTag(tagOf(id), fn);
  const { F, K, ramp, rgb, level, hash, noise, clamp, lerp, ease, tone, plot, plotL, slab, box, quad, tri, revolve, cylinder, cone, disc, sphere, capsule, line, terrain, emitter, withEmit, withKind, project, P } = PX;
  const { light, person, palette, path, screenDir, contact, dot } = KIT;

  /* ---------- the plan ---------- */
  const ISL = (x, y) => (Math.abs(x) / 13.4) ** 4 + (Math.abs(y) / 12.9) ** 4 <= 1 - (noise(x * .7, y * .7) - .5) * .05;
  const WL = -.75, XQ = 8.4, XB = 7.0, XC = -5.4, HC = 4.8, QZ = .35;
  const YB0 = -5.4, YF = -1.6, YS0 = -1.0, YS1 = 1.05, YE = 1.75;   // back row | sidewalk | street | sidewalk
  const YC = .05, RG = .36, WZ = 2.9;                                // tram line, half gauge, contact wire height
  const DROP = 1.6, YL0 = 6.3, YL1 = 7.8, XM = -4.4;                // front row drop, stepped lane, miradouro edge
  const XSQ = 3.7, CX0 = -5.8, CY0 = -2.4, MOUND = 1.3, CXW = -6.9, CYW = -3.5; // castle mound and walls
  const MZ = HC + MOUND;

  const sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const fr = v => ((v % 1) + 1) % 1;
  function hill(x) {
    if (x >= XB) return QZ;
    if (x <= XC) return HC;
    const t = (XB - x) / (XB - XC);
    return QZ + (HC - QZ) * (t * .8 + t * t * (3 - 2 * t) * .2);
  }
  const front = x => Math.max(QZ, hill(x) - DROP);
  const STEP = .3;
  const laneZ = x => Math.max(QZ, Math.floor((hill(x) - DROP) / STEP + 1e-6) * STEP);
  const PLOT = 2.3;
  const plotOf = x => Math.floor((x - XM) / PLOT);
  const gardenZ = x => Math.max(QZ, laneZ(XM + (plotOf(x) + 1) * PLOT - .05) - .45);
  const moundM = (x, y) => ease(clamp((CX0 - x) / 1.0, 0, 1)) * ease(clamp((CY0 - y) / 1.0, 0, 1));
  function H(x, y) {
    if (x > XQ) return WL;
    if (x > XB) return QZ;
    if (x < CX0 && y < CY0) return HC + MOUND * moundM(x, y);
    if (y <= YE) return hill(x);
    if (x < XM) return HC;
    if (y < YL0) return front(x);
    if (y <= YL1) return laneZ(x);
    return gardenZ(x);
  }

  /* ---------- colours ---------- */
  const LIMEST = [234, 230, 214], BASALT = [74, 72, 80], SETT = [172, 166, 160], STEEL = [206, 208, 212];
  const STONE = [236, 228, 206], LIOZ = [232, 220, 190], CSTONE = [206, 188, 150], IRON = [42, 44, 50];
  const ROOFC = [[194, 100, 62], [182, 88, 56], [206, 118, 74], [176, 96, 66]];
  const RIVER = [[46, 84, 108], [58, 100, 122], [76, 120, 138], [106, 148, 160]];
  const GLASSC = [52, 60, 78];
  const swayCap = (fn, x, y, z, k) => { PX.capture = []; fn(); KIT.leaves.push({ pix: PX.capture, x, y, z, k }); PX.capture = null; };
  const onW = (axis, at, a, z) => (axis === 'y' ? [a, at, z] : [at, a, z]);

  /* ---------- painters ---------- */
  // a vertical face on y = at (axis 'y', lit) or x = at (axis 'x', shade); fn(a, z, col, row) -> [ramp, level offset, kind?]
  // col/row are the wall's own pixel grid (it follows the 2:1 slant), so tile patterns land pixel-exact
  function face(axis, at, a0, a1, z0, z1, fn, o = {}) {
    const s = PX.step(), off = o.off || 0, k0 = o.k != null ? o.k : PX.curKind, dith = o.dith != null ? o.dith : .7;
    const base = (axis === 'y' ? level(0, 1, 0) : level(1, 0, 0)) + (o.dL || 0), f = axis === 'y' ? F.LEFT : F.RIGHT;
    for (let a = a0; a <= a1 + 1e-6; a += s) {
      const za = typeof z0 === 'function' ? z0(a) : z0, zb = typeof z1 === 'function' ? z1(a) : z1;
      for (let z = za; z <= zb + 1e-6; z += s) {
        const x = axis === 'y' ? a : at + off, y = axis === 'y' ? at + off : a;
        project(x, y, z);
        const ix = P.sx | 0, iy = P.sy | 0;
        const r = fn(a, z, axis === 'y' ? ix : -ix, axis === 'y' ? iy - (ix >> 1) : iy + (ix >> 1));
        if (!r) continue;
        plotL(x, y, z, r[0], base + r[1], f, r[2] != null ? r[2] : k0, dith);
      }
    }
  }
  // any vertical panel between two plan points; out = a direction pointing away from the solid (back faces are skipped)
  function vpanel(p0, p1, z0, z1, fn, o = {}) {
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1], len = Math.hypot(dx, dy);
    let nx = dy / len, ny = -dx / len;
    if (o.out && nx * o.out[0] + ny * o.out[1] < 0) { nx = -nx; ny = -ny; }
    if (nx * .61 + ny * .61 < -.02) return;
    const s = PX.step(), off = o.off || 0, L0 = level(nx, ny, 0) + (o.dL || 0), k0 = o.k != null ? o.k : PX.curKind;
    const f = ny > Math.abs(nx) ? F.LEFT : nx > .3 ? F.RIGHT : F.ROUND;
    for (let d = 0; d <= len + 1e-6; d += s) for (let z = z0; z <= z1 + 1e-6; z += s) {
      const r = fn(d, z, len);
      if (!r) continue;
      plotL(p0[0] + dx * d / len + nx * off, p0[1] + dy * d / len + ny * off, z, r[0], L0 + r[1], f, r[2] != null ? r[2] : k0, o.dith != null ? o.dith : .45);
    }
  }
  // a convex prism: every visible side from z0 to z1; fn(edge, d, z, len); an optional top
  function prism(poly, z0, z1, fn, top) {
    const cx = poly.reduce((a, p) => a + p[0], 0) / poly.length, cy = poly.reduce((a, p) => a + p[1], 0) / poly.length;
    poly.forEach((p, e) => {
      const q = poly[(e + 1) % poly.length];
      vpanel(p, q, z0, z1, (d, z, len) => fn(e, d, z, len), { out: [(p[0] + q[0]) / 2 - cx, (p[1] + q[1]) / 2 - cy] });
    });
    if (top) polyTop(poly, z1, top);
  }
  function inPoly(poly, x, y) {
    let s = 0;
    for (let e = 0; e < poly.length; e++) {
      const p = poly[e], q = poly[(e + 1) % poly.length], c = (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]);
      if (c !== 0) { if (s === 0) s = Math.sign(c); else if (Math.sign(c) !== s) return false; }
    }
    return true;
  }
  function polyTop(poly, z, fn) {
    const s = PX.step(), xs = poly.map(p => p[0]), ys = poly.map(p => p[1]);
    for (let x = Math.min(...xs); x <= Math.max(...xs); x += s) for (let y = Math.min(...ys); y <= Math.max(...ys); y += s) {
      if (!inPoly(poly, x, y)) continue;
      const r = fn(x, y);
      if (r) plotL(x, y, z, r[0], 3.4 + r[1], F.UP, r[2] != null ? r[2] : PX.curKind);
    }
  }

  /* ---------- ground ---------- */
  function stoneAt(white, L, ix, iy) { // one calçada cube at this pixel
    const j = hash(ix * 3 + 1, iy * 7) > .86 ? -.6 : (hash(ix, iy * 3) - .5) * .35;
    return tone(ramp(white ? LIMEST : BASALT), L + j + (white ? 0 : .2), ix, iy, .3);
  }
  function groundPaint(x, y, z, nx, ny, nz, ix, iy) {
    const L = level(nx, ny, nz);
    PX.curTag = 0;
    if (x > XQ) { // the Tagus: deep green-blue, paler toward the far bank, a lace of foam at the quay foot
      PX.TK.k = K.WATER;
      if (x < XQ + .22 && hash(ix, iy * 5) > .45) return rgb(...(x < XQ + .1 ? [206, 222, 220] : [126, 168, 172]));
      const v = .35 + (noise(x * .5, y * .35) - .5) * .5 + (x - XQ) * .04;
      return rgb(...RIVER[clamp(Math.floor(v * 4 + PX.bay(ix, iy) * .8), 0, 3)]);
    }
    if (x > XB) { // the riverside promenade: calçada waves along the river, a white kerb at the edge
      PX.TK.k = K.ROAD; PX.curTag = tagOf('calcada');
      if (x > XQ - .14) return tone(ramp(STONE), 3.5, ix, iy, .3);
      const w = fr((x - XB) / .62 + .3 * Math.sin(y * 2.1));
      return stoneAt(w > .45, L, ix, iy);
    }
    if (x < CX0 && y < CY0 && z > HC + .03) { // the castle mound: grass, scrub and bare limestone
      PX.TK.k = K.GRASS;
      const path = Math.abs(x - (-8.6)) < .42 && y > CYW;
      if (path) { PX.TK.k = K.ROAD; return tone(ramp([196, 178, 146]), L + (hash(ix, iy) - .5) * .4, ix, iy, .4); }
      const n = noise(x * 1.4, y * 1.4);
      if (nz < .8 && n > .55) return tone(ramp([196, 184, 160]), L + (noise(x * 4, y * 4) - .5) * .8, ix, iy, .4);
      return tone(ramp(n > .4 ? [112, 128, 72] : [88, 112, 66]), L - .1 + (hash(ix, iy) - .5) * .8, ix, iy);
    }
    if (y <= YE) {
      const onRail = Math.abs(Math.abs(y - YC) - RG) < .045 && x > -9.8;
      const groove = Math.abs(Math.abs(y - YC) - (RG - .07)) < .025 && x > -9.8;
      if (x < XC + .05 && y > CYW - .1) { // the Largo by the castle gate: Rossio waves, the rails crossing
        if (onRail) { PX.TK.k = K.ROAD; return tone(ramp(STEEL), 3.6, ix, iy, .2); }
        if (groove) { PX.TK.k = K.ROAD; return tone(ramp(BASALT), 1.6, ix, iy, .2); }
        PX.TK.k = K.ROAD; PX.curTag = tagOf('calcada');
        const w = fr((y + 4) / .8 + .32 * Math.sin(x * 1.9));
        return stoneAt(w > .5, L, ix, iy);
      }
      if (y < YF - .02) { PX.TK.k = K.ROAD; return tone(ramp([150, 140, 132]), L - .4 + (hash(ix, iy) - .5) * .6, ix, iy); }
      if (y < YS0 || y > YS1) { // the narrow pavements: white with a black kerb stripe and black diamonds
        PX.TK.k = K.ROAD; PX.curTag = tagOf('calcada');
        const kerb = y < YS0 ? YS0 - y < .1 : y - YS1 < .1, mid = y < YS0 ? (YF + YS0) / 2 : (YS1 + YE) / 2;
        const dia = Math.abs(fr(x / 1.1) - .5) * 1.1 + Math.abs(y - mid) * 1.2 < .2;
        return stoneAt(!(kerb || dia), L, ix, iy);
      }
      // the tram street: grey setts in staggered rows, the two rails and their grooves
      PX.TK.k = K.ROAD;
      if (onRail) return tone(ramp(STEEL), 3.6, ix, iy, .2);
      if (groove) return tone(ramp(BASALT), 1.6, ix, iy, .2);
      const row = Math.floor((x + 40) / .2), fy = (y + 4) / .26 + (row & 1) * .5;
      const joint = fr((x + 40) / .2) < .18 || fr(fy) < .14;
      return tone(ramp(SETT), L - .2 + (joint ? -.7 : (hash(row, Math.floor(fy)) - .5) * .7), ix, iy, .4);
    }
    if (x < XM) { // the miradouro: white calçada with a black rose round a compass point
      PX.TK.k = K.ROAD; PX.curTag = tagOf('miradouro');
      const dx = x - (-7.0), dy = y - 8.3, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
      if (r < 2.0) {
        const petal = r < 1.75 * (.35 + .65 * Math.abs(Math.cos(a * 4)) ** 3) && r > .25;
        const ring = Math.abs(r - 1.85) < .09;
        return stoneAt(!(petal || ring || r < .12), L, ix, iy);
      }
      const w = fr((x - y * .25) / 1.1 + .28 * Math.sin(y * 1.6));
      return stoneAt(w > .34, L, ix, iy);
    }
    if (y < YL0) {
      if (x < XSQ) { PX.TK.k = K.ROAD; return tone(ramp([150, 140, 132]), L - .3, ix, iy); }
      // the little square by the fountain: calçada with a black border and a basalt star
      PX.TK.k = K.ROAD; PX.curTag = tagOf('calcada');
      const dx = x - 5.3, dy = y - 4.1, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
      const star = r > .95 && r < 1.5 && Math.abs(fr(a / (Math.PI / 4)) - .5) * 2 > (r - .95) / .55;
      const edge = x < XSQ + .2 || y > YL0 - .2;
      return stoneAt(!(star || edge || Math.abs(r - 1.6) < .07), L, ix, iy);
    }
    if (y <= YL1) { // the stepped lane: limestone treads with a darker nose, a basalt gutter down the middle
      PX.TK.k = K.ROAD; PX.curTag = tagOf('calcada');
      const z0 = laneZ(x), nose = laneZ(x + .09) < z0 - .01;
      if (Math.abs(y - (YL0 + YL1) / 2) < .07) return stoneAt(false, L, ix, iy);
      return tone(ramp(LIMEST), L + (nose ? -.9 : (hash(ix, iy) - .5) * .4), ix, iy, .3);
    }
    // terraced gardens: dug earth with rows of greens, a gravel path, grass
    PX.TK.k = K.GRASS;
    const p = plotOf(x), kind = hash(p, 5);
    if (y < YL1 + .55) return tone(ramp([196, 178, 150]), L + (hash(ix, iy) - .5) * .5, ix, iy, .4);
    if (kind > .5 && fr(y / .45) < .5) return tone(ramp([92, 132, 70]), L + (hash(ix, iy) - .5) * .8, ix, iy);
    if (kind > .5) return tone(ramp([136, 102, 76]), L - .2 + (hash(ix, iy) - .5) * .5, ix, iy);
    return tone(ramp([110, 140, 78]), L - .1 + (noise(x * 2, y * 2) - .5) + (hash(ix, iy) - .5) * .5, ix, iy);
  }
  function ground() {
    terrain({
      x0: -14, x1: 14, y0: -14, y1: 14, inside: ISL, h: H, paint: groundPaint,
      skirt: {
        bottom: -3.0, fray: true,
        band(zz, z, x, y) {
          PX.curTag = 0;
          if (z <= WL + .01) return zz > WL - 1.1 ? [40, 76, 100] : zz > WL - 1.45 ? [64, 66, 70] : [128, 104, 84];
          // the miradouro and the castle stand on masonry retaining walls, the rest on limestone and clay
          if ((x < XM || x < CX0) && z - zz < 2.2) {
            const row = Math.floor((z - zz) / .42), j = fr((x - y) / 1.1 + (row & 1) * .5);
            return fr((z - zz) / .42) < .12 || j < .06 ? [112, 102, 92] : [160, 148, 128];
          }
          if (z - zz < .3) return [150, 136, 118];
          const k = Math.floor(zz * 2.2 + noise(x * .4 + y * .4, zz) * .8);
          return [[150, 122, 96], [132, 108, 88], [168, 142, 110], [120, 100, 86]][((k % 4) + 4) % 4];
        },
      },
    });
    PX.curTag = 0;
  }
  // the walls the heightfield cannot draw: the quay into the river, the retaining wall under the street,
  // the miradouro's tiled wall, the risers of the lane and the garden terraces
  function retaining() {
    const rs = ramp([196, 186, 168]), rd = ramp([120, 116, 112]);
    const ashlar = (a, z) => { const row = Math.floor(z / .38), j = fr(a / .9 + (row & 1) * .5); return fr(z / .38) < .12 || j < .05 ? -.7 : (hash(Math.floor(a / .9 + (row & 1) * .5), row) - .5) * .5; };
    // the quay wall: ashlar, green-black below the tide line, iron mooring rings
    face('x', XQ, -12.6, 12.6, WL, QZ, (a, z) => (ISL(XQ + .1, a) ? (z < WL + .35 ? [rd, -.3 + (hash(a * 9 | 0, z * 9 | 0) - .5) * .6] : [rs, ashlar(a, z)]) : null));
    for (let y = -11; y < 12; y += 3.1) if (ISL(XQ + .2, y)) { const c = rgb(40, 42, 46); line([XQ + .03, y - .08, QZ - .3], [XQ + .03, y + .08, QZ - .3], c); line([XQ + .03, y, QZ - .38], [XQ + .03, y, QZ - .22], c); }
    // the retaining wall under the front pavement, with an iron railing on top
    face('y', YE + .02, XM, XB, a => front(a), a => hill(a), (a, z) => [rs, ashlar(a, z)]);
    const ir = ramp(IRON);
    for (let x = XM; x < XB - .2; x += .14) { const z = hill(x); line([x, YE - .06, z], [x, YE - .06, z + .52], ir[1]); }
    for (let x = XM; x < XB - .2; x += .1) line([x, YE - .06, hill(x) + .54], [x + .1, YE - .06, hill(x + .1) + .54], ir[2]);
    // the miradouro's wall toward the lane and the gardens: a big blue-and-white tile panel in a stone frame
    PX.curTag = tagOf('azulejos');
    face('x', XM, YL0, 12.4, a => (a <= YL1 ? laneZ(XM + .05) : gardenZ(XM + .05)), HC, (a, z, col, row) => {
      if (!ISL(XM + .1, a)) return null;
      const lo = a <= YL1 ? laneZ(XM + .05) : gardenZ(XM + .05);
      if (z < lo + .35 || z > HC - .25 || a < YL0 + .3 || a > 11.6) return [rs, ashlar(a, z) + .2];
      if (z < lo + .45 || z > HC - .35 || a < YL0 + .4 || a > 11.5) return [ramp([40, 78, 166]), .2];
      return tileAt('panel', col, row);
    });
    PX.curTag = 0;
    // the lane: a riser for every step, a parapet on its garden side
    let prev = laneZ(XM);
    for (let x = XM; x < XB + .5; x += .01) {
      const z = laneZ(x);
      if (z < prev - .01) face('x', x, YL0, YL1, z, prev, (a, zz) => [rs, -.5 + (hash(a * 7 | 0, 3) - .5) * .3]);
      prev = z;
    }
    face('y', YL1 + .12, XM, XB, a => gardenZ(a), a => laneZ(a) + .42, (a, z) => (z > laneZ(a) + .3 ? [ramp(STONE), .3] : [ramp([236, 232, 222]), (hash(a * 11 | 0, z * 11 | 0) > .93 ? -.4 : 0)]));
    slabRun(XM, XB, YL1, YL1 + .12, a => laneZ(a) + .42, STONE);
    // garden terraces stepping down
    for (let p = 0; XM + p * PLOT < XB; p++) {
      const x = XM + (p + 1) * PLOT;
      if (x >= XB) break;
      const hi = gardenZ(x - .05), lo = gardenZ(x + .05);
      if (hi > lo + .01) face('x', x, YL1 + .12, 12.6, lo, hi, (a, z) => (ISL(x + .1, a) ? [rs, ashlar(a, z) - .2] : null));
    }
  }
  function slabRun(x0, x1, y0, y1, zf, c) { // a coping that follows a sloping top
    const rp = ramp(c), s = PX.step();
    for (let x = x0; x <= x1; x += s) for (let y = y0; y <= y1; y += s) plotL(x, y, zf(x), rp, 3.4, F.UP, PX.curKind);
  }

  /* ---------- azulejos ---------- */
  const TILES = {
    blue: { c: { '.': [232, 234, 228], B: [40, 78, 166], b: [120, 154, 208] }, p: ['.B..', 'BbB.', '.B..', '...b'] },
    lattice: { c: { '.': [234, 236, 230], B: [44, 86, 172], b: [132, 166, 214] }, p: ['B.b.', '.B.b', 'b.B.', '.b.B'] },
    green: { c: { G: [48, 126, 92], g: [104, 176, 128], D: [30, 90, 66] }, p: ['gG', 'GD'] },
    yellow: { c: { Y: [222, 174, 62], '.': [236, 230, 210], B: [46, 84, 164] }, p: ['Y.YB', '.Y.Y', 'YBY.', '.Y.Y'] },
    panel: { c: { '.': [230, 232, 228], B: [42, 80, 168], b: [124, 160, 212] }, p: ['.bB.b..', 'b.B..b.', 'BBB.bBb', '.bB.b..', '..b.B.b', '.b.BbB.', 'b..b.B.'] },
  };
  const TR = {};
  for (const k in TILES) { TR[k] = {}; for (const ch in TILES[k].c) TR[k][ch] = ramp(TILES[k].c[ch]); }
  function tileAt(kind, col, row) {
    const T = TILES[kind], p = T.p, n = p.length, m = p[0].length;
    const ch = p[((row % n) + n) % n][((col % m) + m) % m];
    return [TR[kind][ch], ch === '.' || ch === 'g' ? .45 : ch === 'Y' ? .3 : 0, K.SOLID];
  }

  /* ---------- facade parts ---------- */
  const RSTONE = ramp(STONE), RGLASS = ramp(GLASSC);
  // a tall window in a stone surround: casement bars, a roller blind sometimes half down, a sill, an iron balcony
  function lwin(axis, at, ac, z0, w, h, o = {}) {
    const hw = w / 2, fw = .075, top = z0 + h, wood = ramp(o.wood || [236, 232, 222]);
    face(axis, at, ac - hw - fw, ac + hw + fw, z0 - fw, top + fw, () => [RSTONE, .35], { off: .012 });
    const blind = o.blind || 0;
    const id = emitter(o.lit || [255, 204, 132], 'window', { p: o.p != null ? o.p : .6 });
    withEmit(id, () => face(axis, at, ac - hw, ac + hw, z0, top, (a, z) => {
      if (blind && z > top - h * blind) return null;
      if (Math.abs(a - ac) < .035 || Math.abs(z - (z0 + h * .64)) < .03) return null;
      return [RGLASS, z > top - h * .3 ? .5 : (a < ac ? .25 : 0), K.GLASS];
    }, { off: .02 }));
    face(axis, at, ac - hw, ac + hw, z0, top, (a, z) => ((Math.abs(a - ac) < .035 || Math.abs(z - (z0 + h * .64)) < .03) && !(blind && z > top - h * blind) ? [wood, .3] : null), { off: .024 });
    if (blind) { const bl = ramp(o.blindC || [92, 122, 92]); face(axis, at, ac - hw, ac + hw, top - h * blind, top, (a, z) => [bl, fr(z / .07) < .3 ? -.6 : .2], { off: .026 }); }
    if (o.bal) sacada(axis, at, ac - hw - .14, ac + hw + .14, z0 - .03, o.flowers);
    else box(...(axis === 'y' ? [ac - hw - .1, at, z0 - .1, ac + hw + .1, at + .12, z0 - .02] : [at, ac - hw - .1, z0 - .1, at + .12, ac + hw + .1, z0 - .02]), STONE);
    if (!o.bal && o.flowers) pots(axis, at + .1, ac - hw + .06, ac + hw - .06, z0 - .02, o.flowers);
    return id;
  }
  // a wrought-iron balcony on a thin stone slab
  function sacada(axis, at, a0, a1, z, flowers) {
    const d = .3, ir = ramp(IRON);
    box(...(axis === 'y' ? [a0, at, z - .08, a1, at + d, z] : [at, a0, z - .08, at + d, a1, z]), STONE);
    const fA = at + d - .02;
    for (let a = a0 + .03; a <= a1 - .02; a += .085) line(onW(axis, fA, a, z), onW(axis, fA, a, z + .44), ir[(Math.round(a / .085) & 1) ? 1 : 2]);
    line(onW(axis, fA, a0, z + .46), onW(axis, fA, a1, z + .46), ir[3]);
    line(onW(axis, fA, a0, z + .2), onW(axis, fA, a1, z + .2), ir[1]);
    line(onW(axis, at, a1, z + .46), onW(axis, fA, a1, z + .46), ir[2]);
    if (flowers) pots(axis, at + .12, a0 + .08, a1 - .08, z, flowers);
  }
  // flower pots on a sill or a balcony: terracotta pots with geraniums
  function pots(axis, at, a0, a1, z, c) {
    for (let a = a0; a <= a1 + 1e-6; a += .2) {
      const p = onW(axis, at, a, z);
      cylinder(p[0], p[1], z, z + .1, .06, [176, 92, 60]);
      for (let n = 0; n < 3; n++) sphere(p[0] + (hash(a * 9 | 0, n) - .5) * .1, p[1] + (hash(n, a * 9 | 0) - .5) * .1, z + .14 + n * .03, .06, n === 2 ? [76, 120, 64] : c, 'leaf');
    }
  }
  function ldoor(axis, at, ac, z0, w, h, c, o = {}) {
    const hw = w / 2;
    face(axis, at, ac - hw - .08, ac + hw + .08, z0, z0 + h + .1, () => [RSTONE, .35], { off: .012 });
    const rp = ramp(c);
    face(axis, at, ac - hw, ac + hw, z0, z0 + h - .26, (a, z) => [rp, (Math.abs(a - ac) < .025 ? -.8 : 0) + (fr((z - z0) / .3) < .14 ? -.4 : .1)], { off: .02 });
    withEmit(emitter([255, 206, 140], 'window', { p: .7 }), () => face(axis, at, ac - hw, ac + hw, z0 + h - .22, z0 + h, (a, z) => (Math.hypot(a - ac, z - (z0 + h - .22)) < hw ? [RGLASS, .4, K.GLASS] : [RSTONE, .3]), { off: .02 }));
  }
  // an iron wall lantern on a bracket, lighting the pavement under it
  function wallLantern(axis, at, a, z) {
    const ir = ramp(IRON), p0 = onW(axis, at, a, z), p1 = onW(axis, at + .32, a, z + .06);
    line(p0, p1, ir[1]);
    const [lx, ly] = [p1[0], p1[1]];
    withEmit(emitter([255, 206, 130], 'lamp'), () => withKind(K.GLASS, () => box(lx - .07, ly - .07, z - .2, lx + .07, ly + .07, z, [236, 220, 180])));
    capsule([lx, ly, z], [lx, ly, z + .1], .09, .02, IRON, 'solid');
    light(lx, ly, z - .2, 2.6, [255, 196, 120], .9);
  }
  // a laundry rack under a window: two brackets and three lines; the washing on it moves in life()
  const RACKS = [];
  function rack(axis, at, a0, a1, z) {
    const ir = rgb(70, 70, 76), ln = rgb(214, 214, 210);
    for (const a of [a0, a1]) line(onW(axis, at, a, z - .06), onW(axis, at + .4, a, z), ir);
    for (const d of [.14, .27, .4]) line(onW(axis, at + d, a0, z), onW(axis, at + d, a1, z), ln);
    RACKS.push({ axis, at, a0, a1, z, seed: RACKS.length * 7 + 3 });
  }
  function chimney(x, y, z) {
    box(x - .16, y - .16, z - .4, x + .16, y + .16, z + .42, [240, 236, 226], { tex: 'plaster' });
    box(x - .2, y - .2, z + .42, x + .2, y + .2, z + .48, [226, 220, 208]);
    KIT.hip(x - .14, y - .14, x + .14, y + .14, z + .48, .16, [176, 90, 60], { over: .04 });
  }

  /* ---------- the houses of Alfama ---------- */
  // facade on y = yf (faces +y), from x0 to x1, back wall at y0; base on the lowest ground zb, ground floor at zf
  function lhouse(Hs) {
    const { x0, x1, y0, yf, zb, zf, floors } = Hs, w = x1 - x0, wallC = Hs.wall, rw = ramp(wallC), seed = Hs.seed;
    const gH = 1.1, fh = 1.0, zt = zf + gH + (floors - 1) * fh + .25;
    const plaster = (a, z) => (noise(a * .8 + seed, z * .8) - .5) * .45 + (hash(a * 11 | 0, z * 11 | 0) > .95 ? -.45 : 0) + (noise(a * 3 + seed, z * .3) > .78 ? -.35 : 0);
    // body, plinth, quoins, a cornice and the floor bands
    box(x0, y0, zb - .3, x1, yf, zt, wallC, { tex: plaster, noTop: true });
    face('y', yf, x0, x1, zb - .3, zf + .28, (a, z) => [RSTONE, (fr(z / .38) < .1 ? -.6 : 0) - .1 + (hash(a * 5 | 0, z * 5 | 0) - .5) * .3], { off: .01 });
    if (Hs.tile) {
      PX.curTag = tagOf('azulejos');
      face('y', yf, x0 + .1, x1 - .1, zf + gH - .05, zt - .2, (a, z, col, row) => tileAt(Hs.tile, col, row), { off: .008 });
      PX.curTag = tagOf('alfama');
    }
    for (const a of [x0, x1 - .11]) face('y', yf, a, a + .11, zf + .28, zt, (aa, z) => [RSTONE, .3 + (fr(z / .45) < .08 ? -.5 : 0)], { off: .014 });
    box(x0 - .05, yf - .1, zt - .2, x1 + .05, yf + .12, zt, STONE);
    if (Hs.bands) for (let f = 1; f < floors; f++) { const z = zf + gH + (f - 1) * fh - .05; face('y', yf, x0, x1, z, z + .07, () => [RSTONE, .3], { off: .016 }); }
    // windows: a row on every upper floor, balconies on some
    const n = Math.max(2, Math.round((w - .3) / .72)), col = c => x0 + .2 + (w - .4) * (c + .5) / n;
    for (let f = 1; f < floors; f++) {
      const z = zf + gH + (f - 1) * fh + .18;
      for (let c = 0; c < n; c++) {
        const bal = Hs.bal && Hs.bal.includes(f) && (Hs.balAll || c % 2 === (seed & 1));
        const fl = (Hs.flowers && hash(seed * 7 + f, c) > .45) ? [[214, 52, 60], [236, 120, 150], [226, 70, 50]][(seed + c) % 3] : null;
        lwin('y', yf, col(c), z, .4, .68, { wood: Hs.wood, bal, flowers: fl, blind: hash(seed * 13 + f, c) < (Hs.blinds || .25) ? .35 + hash(seed, f + c) * .3 : 0, blindC: Hs.blindC });
        if (Hs.laundry === f && c === Math.min(n - 1, 1)) rack('y', yf, col(c) - .34, col(c) + .34, z - .16);
      }
    }
    // the ground floor: a door at the uphill end, then a window or a shop front
    const da = x0 + .5, dz = Hs.doorZ != null ? Hs.doorZ : zf;
    ldoor('y', yf, da, dz, .46, 1.0, Hs.door || [70, 96, 76]);
    if (Hs.shop) {
      const a0 = x0 + 1.0, a1 = x1 - .25, zs = zf + .05;
      face('y', yf, a0 - .08, a1 + .08, zs, zs + 1.0, () => [RSTONE, .3], { off: .012 });
      withEmit(emitter([255, 214, 150], 'lamp'), () => face('y', yf, a0, a1, zs, zs + .9, (a, z) => (fr((a - a0) / .36) < .12 ? [ramp([120, 50, 40]), .2] : [RGLASS, z > zs + .6 ? .5 : .1, K.GLASS]), { off: .02 }));
      KIT.awning('y', yf, a0 - .05, a1 + .05, zs + 1.12, [[196, 54, 48], [240, 232, 214]], .45, .3);
    } else {
      for (let a = x0 + 1.15; a < x1 - .3; a += .8) lwin('y', yf, a, zf + .4, .4, .55, { wood: Hs.wood, p: .5 });
    }
    if (Hs.lantern) wallLantern('y', yf, x0 + .92, zf + 1.62);
    // the side wall where it shows over the downhill neighbour
    for (let f = 1; f < floors; f++) lwin('x', x1, (y0 + yf) / 2 + .4, zf + gH + (f - 1) * fh + .2, .34, .6, { wood: Hs.wood, p: .4 });
    // the roof, a white chimney
    const rc = ROOFC[seed % ROOFC.length];
    if (Hs.roof === 'hip') KIT.hip(x0, y0, x1, yf, zt, .95, rc, { over: .24 });
    else KIT.gable(x0, y0, x1, yf, zt, 1.0, 'x', rc, { wall: wallC, over: .24 });
    chimney(x1 - .5, y0 + .6 + hash(seed, 9) * 1.2, zt + .5);
    if (Hs.dormer) { // an attic window in the roof facing the street
      const dx = (x0 + x1) / 2, yy = yf - .55, z = zt + .1;
      box(dx - .32, yy - .5, z, dx + .32, yy, z + .55, wallC, { tex: plaster, noTop: true });
      lwin('y', yy, dx, z + .08, .3, .38, { wood: Hs.wood, p: .4 });
      KIT.gable(dx - .32, yy - .5, dx + .32, yy, z + .55, .32, 'y', rc, { wall: wallC, over: .08 });
    }
  }
  // the back rows: plain houses seen over the front roofs, their side walls stepping down the hill
  function backHouse(x0, y0, x1, y1, floors, c, seed) {
    const zb = hill(x1), zt = hill(x0) + .8 + floors * .95, rc = ROOFC[seed % 4];
    box(x0, y0, zb - .4, x1, y1, zt, c, { tex: 'plaster', noTop: true });
    for (let f = 0; f < floors; f++) {
      const z = zt - .95 * (f + 1) + .28;
      if (z < zb + .2) continue;
      KIT.windows('x', x1, y0 + .3, y1 - .3, { cols: Math.max(1, Math.round((y1 - y0) / 1.1)), rows: 1, z0: z, dz: 1, w: .32, h: .55, frame: STONE, glass: GLASSC, sill: false, p: .55 });
      KIT.windows('y', y1, x0 + .2, x1 - .2, { cols: Math.max(1, Math.round((x1 - x0) / .8)), rows: 1, z0: z, dz: 1, w: .32, h: .55, frame: STONE, glass: GLASSC, sill: false, p: .55 });
    }
    box(x0 - .04, y0, zt - .14, x1 + .04, y1 + .06, zt, STONE);
    if (hash(seed, 3) > .5) KIT.hip(x0, y0, x1, y1, zt, .85, rc, { over: .2 });
    else KIT.gable(x0, y0, x1, y1, zt, .9, hash(seed, 4) > .5 ? 'x' : 'y', rc, { wall: c, over: .2 });
    if (hash(seed, 5) > .3) chimney(x0 + .4 + hash(seed, 6) * (x1 - x0 - .8), y0 + .5, zt + .45);
  }
  function church(x0, y0, x1, y1) { // a whitewashed parish church with a stone-trimmed bell tower
    const zb = hill(x1), zt = hill(x0) + 3.4, W = [242, 240, 232];
    box(x0, y0, zb - .4, x1, y1, zt, W, { tex: 'plaster', noTop: true });
    KIT.gable(x0, y0, x1, y1, zt, 1.1, 'x', [186, 96, 62], { wall: W, over: .15 });
    face('x', x1, y0, y1, zb, zt, (a, z) => (Math.abs(a - (y0 + y1) / 2) < .5 && z < zb + 1.6 ? [ramp([120, 86, 60]), 0] : null), { off: .02 });
    const tx = x1 - .55, ty = y1 - .55, tz = zt + 2.2;
    box(tx - .55, ty - .55, zb - .4, tx + .55, ty + .55, tz, W, { tex: 'plaster' });
    for (const [ax, at] of [['x', tx + .55], ['y', ty + .55]]) {
      face(ax, at, (ax === 'x' ? ty : tx) - .55, (ax === 'x' ? ty : tx) + .55, zb, tz, (a, z) => (Math.abs(a - (ax === 'x' ? ty : tx)) > .45 ? [RSTONE, .3] : null), { off: .01 });
      face(ax, at, (ax === 'x' ? ty : tx) - .22, (ax === 'x' ? ty : tx) + .22, tz - 1.0, tz - .25, (a, z) => (z < tz - .47 || Math.hypot(a - (ax === 'x' ? ty : tx), z - (tz - .47)) < .22 ? [ramp([50, 50, 62]), 0] : null), { off: .02 });
    }
    sphere(tx + .5, ty, tz - .6, .12, [190, 150, 70], 'solid');
    box(tx - .62, ty - .62, tz, tx + .62, ty + .62, tz + .1, STONE);
    KIT.pyramidRoof(tx - .5, ty - .5, tx + .5, ty + .5, tz + .1, .9, [186, 96, 62]);
    capsule([tx, ty, tz + 1.0], [tx, ty, tz + 1.4], .03, .03, [60, 60, 66], 'solid');
    capsule([tx, ty - .12, tz + 1.28], [tx, ty + .12, tz + 1.28], .025, .025, [60, 60, 66], 'solid');
  }

  // the rows: back row on the tram street, front row on the stepped lane
  const ROWB = [
    { x0: -5.3, x1: -3.2, floors: 2, wall: [232, 186, 92], wood: [62, 104, 76], roof: 'hip', seed: 1, bal: [1], lantern: 1, flowers: 1, blinds: .4 },
    { x0: -3.2, x1: -1.0, floors: 3, tile: 'blue', wall: [236, 234, 226], wood: [236, 232, 222], roof: 'gable', seed: 2, bal: [1, 2], laundry: 2, dormer: 1 },
    { x0: -1.0, x1: 1.3, floors: 3, wall: [226, 150, 140], wood: [70, 106, 80], roof: 'gable', seed: 3, bal: [1], blinds: .5, blindC: [96, 74, 60], laundry: 1, lantern: 1, flowers: 1, bands: 1 },
    { x0: 1.3, x1: 3.3, floors: 4, tile: 'green', wall: [214, 222, 200], wood: [236, 232, 222], roof: 'hip', seed: 4, bal: [1, 2, 3], balAll: 1, flowers: 1 },
    { x0: 3.3, x1: 5.4, floors: 4, wall: [150, 184, 208], wood: [236, 232, 222], roof: 'gable', seed: 5, bal: [1], laundry: 2, lantern: 1, bands: 1, blinds: .4, blindC: [70, 96, 120] },
    { x0: 5.4, x1: 7.0, floors: 4, tile: 'yellow', wall: [236, 226, 200], wood: [120, 70, 48], roof: 'hip', seed: 6, shop: 1, bal: [1], flowers: 1 },
  ];
  const ROWF = [
    { x0: XM + .2, x1: -2.3, floors: 2, tile: 'lattice', wall: [236, 234, 228], wood: [236, 232, 222], roof: 'hip', seed: 7, laundry: 1, flowers: 1 },
    { x0: -2.3, x1: -.2, floors: 3, wall: [234, 198, 112], wood: [72, 108, 82], roof: 'hip', seed: 8, bal: [1], blinds: .5, lantern: 1, laundry: 2 },
    { x0: -.2, x1: 1.8, floors: 2, tile: 'blue', wall: [236, 234, 226], wood: [236, 232, 222], roof: 'gable', seed: 9, laundry: 1, flowers: 1 },
    { x0: 1.8, x1: 3.6, floors: 2, wall: [204, 112, 88], wood: [236, 232, 222], roof: 'hip', seed: 10, bal: [1], lantern: 1, flowers: 1 },
  ];
  function houses() {
    PX.curTag = tagOf('alfama');
    for (const Hs of ROWB) lhouse({ ...Hs, y0: YB0, yf: YF, zb: hill(Hs.x1), zf: hill(Hs.x0 + .3) + .08, doorZ: hill(Hs.x0 + .5) });
    for (const Hs of ROWF) lhouse({ ...Hs, y0: YE + .4, yf: YL0, zb: laneZ(Hs.x1 - .02), zf: laneZ(Hs.x0 + .3) + .05, doorZ: laneZ(Hs.x0 + .5) });
    // the rows behind: roofs and side walls climbing toward the castle, a parish church among them
    const C = [[236, 224, 196], [228, 196, 140], [214, 168, 150], [188, 204, 214], [240, 236, 226], [220, 206, 150], [200, 128, 104]];
    let k = 0;
    for (const [ya, yb] of [[-8.9, -5.75], [-12.2, -9.2]]) {
      let x = -5.5 + (ya < -9 ? .6 : 0);
      while (x < 7.2) {
        const w = 1.7 + hash(k, 1) * .9, x1 = Math.min(7.2, x + w);
        if (!(ya < -9 && x > 1.0 && x < 3.9)) if (ISL(x1, ya) && ISL(x, ya)) backHouse(x, ya, x1, yb - .05, 2 + (hash(k, 2) > .6 ? 1 : 0), C[(hash(k, 3) * C.length) | 0], k);
        x = x1 + .05; k++;
      }
    }
    church(1.1, -12.0, 3.8, -9.25);
    PX.curTag = 0;
  }

  /* ---------- street furniture, the wire ---------- */
  function hLamp(x, y, z0, h, o = {}) { // a Lisbon iron lantern on a post or a tram pole
    const iron = o.iron || [44, 58, 54];
    capsule([x, y, z0], [x, y, z0 + h], .055, .04, iron, 'solid');
    const lx = x + (o.arm ? o.arm[0] : 0), ly = y + (o.arm ? o.arm[1] : 0);
    if (o.arm) capsule([x, y, z0 + h - .05], [lx, ly, z0 + h + .08], .03, .03, iron, 'solid');
    withEmit(emitter([255, 210, 140], 'lamp'), () => withKind(K.GLASS, () => box(lx - .09, ly - .09, z0 + h - .2, lx + .09, ly + .09, z0 + h + .06, [236, 222, 184])));
    KIT.pyramidRoof(lx - .12, ly - .12, lx + .12, ly + .12, z0 + h + .06, .16, iron);
    light(lx, ly, z0 + h - .2, o.r || 3, [255, 200, 120], o.s || 1);
  }
  function wire() {
    const wc = rgb(40, 40, 46);
    const poles = [6.4, 3.4, .4, -2.6, -5.6, -8.6];
    for (const x of poles) {
      const z = hill(x), yp = YE - .3;
      hLamp(x, yp, z, WZ + .3, { arm: [0, -.35], r: 2.8 });
      line([x, yp, z + WZ + .25], [x, YC, z + WZ + .12], wc);
      line([x, YC, z + WZ + .12], [x, YC, z + WZ], wc);
    }
    for (let x = -9.4; x < 7.6; x += .1) {
      const sag = k => .08 * Math.sin(((k + 9.4) / 3) * Math.PI) ** 2;
      line([x, YC, hill(x) + WZ - sag(x)], [x + .1, YC, hill(x + .1) + WZ - sag(x + .1)], wc);
    }
  }
  function bench(x, y, z, axis) {
    const W2 = [96, 70, 50];
    if (axis === 'x') { box(x - .55, y - .16, z + .3, x + .55, y + .16, z + .37, W2); box(x - .55, y - .2, z + .37, x + .55, y - .13, z + .72, W2); for (const s of [-.45, .45]) box(x + s - .04, y - .16, z, x + s + .04, y + .16, z + .3, IRON); }
    else { box(x - .16, y - .55, z + .3, x + .16, y + .55, z + .37, W2); box(x - .2, y - .55, z + .37, x - .13, y + .55, z + .72, W2); for (const s of [-.45, .45]) box(x - .16, y + s - .04, z, x + .16, y + s + .04, z + .3, IRON); }
  }

  /* ---------- trees ---------- */
  function hTree(x, y, z0, o) { // a round crown on raised ground
    const sc = o.scale || 1, set = KIT.LEAF_SETS[o.leaves || 'summer'], seed = o.seed || 0, h = (o.h || 2.2) * sc, bark = [96, 78, 62];
    capsule([x, y, z0], [x + .1 * sc, y, z0 + h], .17 * sc, .1 * sc, bark, 'rough');
    capsule([x + .05, y, z0 + h * .7], [x - .6 * sc, y - .2 * sc, z0 + h + .5 * sc], .08 * sc, .05 * sc, bark, 'rough');
    const spread = (o.spread || 1.2) * sc, cz = z0 + h + .7 * sc;
    for (let n = 0; n < (o.count || 110); n++) {
      const kk = n + seed * 1000, a = hash(kk, 7) * 6.283, tt = hash(kk, 8) * 2 - 1, d = Math.cbrt(hash(kk, 9)) * spread;
      const fl = Math.sqrt(1 - tt * tt), rx = Math.cos(a) * fl * d, ry = Math.sin(a) * fl * d, rz = tt * d * .75;
      const tn = hash(kk, 10) + rz / spread * .35 - (rx + ry) / spread * .12;
      const fruit = o.fruit && hash(kk, 12) > .86;
      swayCap(() => sphere(x + rx, y + ry, cz + rz, fruit ? .09 : (.2 + hash(kk, 11) * .18) * sc, fruit ? o.fruit : tn > .74 ? set[2] : tn > .32 ? set[1] : set[0], 'leaf'), x + rx, y + ry, cz + rz, kk);
    }
  }
  // an umbrella pine: a bare leaning trunk forking under a wide flat crown
  function stonePine(x, y, z0, h, r, seed) {
    const BARK = [120, 88, 68], lean = [(hash(seed, 1) - .5) * .9, (hash(seed, 2) - .5) * .9];
    const top = [x + lean[0], y + lean[1], z0 + h];
    capsule([x, y, z0], [x + lean[0] * .7, y + lean[1] * .7, z0 + h * .72], .17, .12, BARK, 'rough');
    for (let b = 0; b < 4; b++) {
      const a = b * 1.6 + seed;
      capsule([x + lean[0] * .7, y + lean[1] * .7, z0 + h * .72], [top[0] + Math.cos(a) * r * .55, top[1] + Math.sin(a) * r * .55, top[2]], .08, .05, BARK, 'rough');
    }
    for (let n = 0; n < 150; n++) {
      const a = hash(n, seed + 3) * 6.283, d = Math.sqrt(hash(n, seed + 4)) * r;
      const px = top[0] + Math.cos(a) * d, py = top[1] + Math.sin(a) * d, pz = top[2] + .25 + (1 - (d / r) ** 2) * .5 + (hash(n, seed + 5) - .5) * .25;
      const tn = hash(n, seed + 6) + (pz - top[2]) * .5 - (Math.cos(a) + Math.sin(a)) * d / r * .15;
      swayCap(() => sphere(px, py, pz, .24 + hash(n, seed + 8) * .16, tn > .85 ? [112, 138, 78] : tn > .42 ? [66, 98, 60] : [42, 70, 50], 'leaf'), px, py, pz, n + seed * 50);
    }
  }
  function hBush(x, y, z0, r, color, seed, flowers) {
    for (let n = 0; n < 14; n++) {
      const a = hash(n, seed) * 6.283, d = hash(n, seed + 1) * r * .7, fl = flowers && hash(n, seed + 7) > .55;
      sphere(x + Math.cos(a) * d, y + Math.sin(a) * d, z0 + r * .55 + hash(n, seed + 2) * r * .4, r * (.35 + hash(n, seed + 3) * .25), fl ? flowers : color, 'leaf');
    }
  }

  /* ---------- the miradouro ---------- */
  let kioskLight = 0;
  function kiosk(x, y, z) { // a round green iron kiosk with a flared roof, its awning and café tables
    const G = [46, 96, 76];
    cylinder(x, y, z, z + .5, .6, G, { tex: (a) => (fr(a / .3) < .15 ? -.6 : 0) });
    withEmit(kioskLight, () => withKind(K.GLASS, () => cylinder(x, y, z + .5, z + 1.15, .56, [150, 186, 176])));
    for (let a = 0; a < 6.283; a += .785) { const c = Math.cos(a), s = Math.sin(a); if (c + s > -.4) line([x + c * .58, y + s * .58, z + .5], [x + c * .58, y + s * .58, z + 1.15], ramp(G)[2]); }
    revolve(x, y, [[z + 1.15, .64], [z + 1.22, .9], [z + 1.3, .9], [z + 1.55, .55], [z + 1.8, .22], [z + 1.95, .06]], G, { tex: (aR, zz, a) => (Math.cos(a * 8) > .7 ? -.6 : 0) });
    sphere(x, y, z + 2.02, .08, [214, 176, 80], 'solid');
    capsule([x, y, z + 2.05], [x, y, z + 2.3], .02, .02, [214, 176, 80], 'solid');
    // a scalloped awning skirt
    for (let a = 0; a < 6.283; a += .12) { const c = Math.cos(a), s = Math.sin(a); if (c + s < -.5) continue; const col = (a / .36 | 0) % 2 ? [236, 230, 212] : [46, 96, 76]; for (let q = 0; q < 3; q++) plot(x + c * .92, y + s * .92, z + 1.2 - q * .05, ramp(col)[c + s > .5 ? 3 : 2], F.ROUND, K.SOLID); }
    for (const [tx, ty, pc] of [[x + 1.5, y - .6, [222, 62, 50]], [x + 1.3, y + 1.0, [240, 236, 222]], [x - .3, y + 1.6, [222, 62, 50]]]) {
      cylinder(tx, ty, z, z + .42, .04, IRON); disc(tx, ty, z + .42, .22, [236, 232, 222]);
      line([tx, ty, z], [tx, ty, z + 1.25], rgb(220, 220, 216));
      revolve(tx, ty, [[z + 1.05, .62], [z + 1.12, .5], [z + 1.28, .06]], pc, { tex: (aR, zz, a) => (Math.cos(a * 4) > .2 ? .3 : -.2) });
      for (const s of [-1, 1]) box(tx + s * .38 - .1, ty - .1, z + .26, tx + s * .38 + .1, ty + .1, z + .3, [70, 60, 56]);
    }
  }
  function miradouro() {
    const z = HC;
    // the balustrade along the edge over the lane and the gardens, white stone
    for (let y = YE + .2; y < 12.2; y += .17) if (ISL(XM, y)) capsule([XM - .1, y, z], [XM - .1, y, z + .45], .045, .035, STONE, 'solid');
    for (let y = YE + .2; y < 12.1; y += .1) if (ISL(XM, y)) box(XM - .2, y, z + .45, XM, y + .1, z + .53, STONE);
    // a stone balustrade along the terrace's outer edge
    const edgeY = x => 12.9 * Math.max(0, 1 - (Math.abs(x) / 13.4) ** 4) ** .25 - .45;
    for (let x = -11.2; x < XM - .1; x += .17) capsule([x, edgeY(x), z], [x, edgeY(x), z + .42], .045, .035, STONE, 'solid');
    for (let x = -11.2; x < XM - .1; x += .08) box(x, edgeY(x) - .08, z + .42, x + .08, edgeY(x) + .06, z + .5, STONE);
    // a pergola of white columns with a timber trellis smothered in bougainvillea
    for (const y of [2.6, 4.4, 6.2, 8.0, 9.8]) {
      box(XM - 1.0, y - .1, z, XM - .8, y + .1, z + 2.1, [240, 236, 226]);
      box(XM - .2, y - .08, z + .53, XM - .02, y + .08, z + 2.1, [240, 236, 226]);
      box(XM - 1.1, y - .07, z + 2.1, XM + .05, y + .07, z + 2.2, [140, 100, 70]);
    }
    for (let y = 2.5; y < 10; y += .55) box(XM - 1.1, y - .04, z + 2.2, XM + .05, y + .04, z + 2.27, [150, 108, 76]);
    for (let n = 0; n < 160; n++) {
      const y = 2.4 + hash(n, 3) * 7.6, x = XM - 1.15 + hash(n, 4) * 1.25, zz = z + 2.25 + hash(n, 5) * .3;
      const fl = hash(n, 6) > .45;
      swayCap(() => sphere(x, y, zz, .16 + hash(n, 7) * .12, fl ? [204, 42, 128] : [64, 110, 62], 'leaf'), x, y, zz, n + 900);
      if (hash(n, 8) > .82) sphere(XM - .02, y, z + .5 + hash(n, 9) * 1.4, .12, fl ? [204, 42, 128] : [64, 110, 62], 'leaf'); // spilling over the rail
    }
    tagged('miradouro', () => kiosk(-9.0, 5.0, z));
    for (const [x, y] of [[-6.0, 3.0], [-6.0, 10.6]]) bench(x, y, z, 'x');
    for (const y of [3.6, 7.1]) bench(XM - .45, y, z, 'y');
    hLamp(-5.2, 6.5, z, 2.3, { r: 3.2 });
    hLamp(-9.6, 9.4, z, 2.3, { r: 3.2 });
    // a statue on a stone pedestal at the rose
    box(-7.25, 8.05, z, -6.75, 8.55, z + .8, STONE, { tex: 'ashlar' });
    box(-7.35, 7.95, z + .8, -6.65, 8.65, z + .9, STONE);
    capsule([-7.0, 8.3, z + .9], [-7.0, 8.3, z + 1.55], .12, .08, [96, 104, 98], 'solid');
    sphere(-7.0, 8.3, z + 1.65, .09, [96, 104, 98], 'solid');
  }

  /* ---------- São Jorge Castle ---------- */
  function merlonRow(axis, at, a0, a1, z, inward) { // rectangular merlons along a wall's outer edge
    for (let a = a0 + .05; a < a1 - .2; a += .5) {
      if (axis === 'x') box(at - .2, a, z, at, a + .3, z + .36, CSTONE, { tex: 'stone' });
      else box(a, at - .2, z, a + .3, at, z + .36, CSTONE, { tex: 'stone' });
    }
  }
  function ctower(x, y, s, z0, z1) {
    box(x - s, y - s, z0, x + s, y + s, z1, CSTONE, { tex: 'stone' });
    for (const [ax, at] of [['x', x + s], ['y', y + s]]) {
      face(ax, at, (ax === 'x' ? y : x) - .05, (ax === 'x' ? y : x) + .05, z1 - 1.3, z1 - .8, () => [ramp([60, 56, 62]), 0], { off: .02 });
      merlonRow(ax, at, (ax === 'x' ? y : x) - s, (ax === 'x' ? y : x) + s, z1);
    }
    merlonRow('x', x - s + .2, y - s, y + s, z1); merlonRow('y', y - s + .2, x - s, x + s, z1);
  }
  let flagAt = null;
  function castle() {
    const z0 = MZ - .5, zt = MZ + 2.0, rk = ramp([150, 136, 108]);
    // the curtain walls along the mound's edges: thick, with a darker plinth where they meet the rock
    box(CXW - .55, -12.3, z0, CXW, CYW, zt, CSTONE, { tex: 'stone' });
    box(-12.95, CYW - .55, z0, CXW, CYW, zt, CSTONE, { tex: 'stone' });
    face('x', CXW, -12.3, CYW, z0, MZ + .25, (a, z) => [rk, (hash(a * 7 | 0, z * 7 | 0) - .5) * .6 - .2], { off: .01 });
    face('y', CYW, -12.95, CXW, z0, MZ + .25, (a, z) => [rk, (hash(a * 7 | 0, z * 7 | 0) - .5) * .6], { off: .01 });
    merlonRow('x', CXW, -12.3, CYW, zt);
    merlonRow('y', CYW, -12.95, CXW, zt);
    // floodlit after dark from the foot of the walls
    for (const [x, y] of [[CXW + 1.2, -5.0], [CXW + 1.2, -9.0], [-8.6, CYW + 1.3], [-11.4, CYW + 1.3]]) light(x, y, MZ + .2, 4.2, [255, 214, 160], .9);
    // the gate: a pointed arch in a stone frame, a path up the mound
    const gx = -8.6;
    face('y', CYW, gx - .5, gx + .5, MZ, MZ + 1.55, (a, z) => {
      const dx = Math.abs(a - gx), inArch = z < MZ + 1.0 || Math.hypot(dx + .3, z - (MZ + 1.0)) < .62;
      const inOpen = z < MZ + .95 ? dx < .3 : Math.hypot(dx + .26, z - (MZ + .95)) < .52 && dx < .3;
      return inOpen ? [ramp([44, 40, 48]), 0] : inArch ? [ramp([224, 210, 176]), .3] : null;
    }, { off: .02 });
    // towers: the corner, along the walls, and the keep inside with its flag
    ctower(CXW + .05, CYW + .05, .62, z0, zt + 1.0);
    for (const y of [-6.9, -10.4]) ctower(CXW + .05, y, .55, z0, zt + .8);
    for (const x of [-10.4]) ctower(x, CYW + .05, .55, z0, zt + .8);
    ctower(-10.0, -8.2, .9, MZ, zt + 1.5);
    flagAt = [-10.0 + .7, -8.2 + .7, zt + 1.5 + .36];
    capsule([flagAt[0], flagAt[1], flagAt[2]], [flagAt[0], flagAt[1], flagAt[2] + 1.3], .03, .025, [220, 220, 214], 'solid');
    // umbrella pines and an olive inside the walls
    stonePine(-8.3, -5.8, MZ, 2.6, 1.6, 11);
    stonePine(-11.6, -6.0, MZ, 2.2, 1.3, 12);
    stonePine(-8.6, -11.0, MZ, 2.8, 1.5, 13);
    hTree(-11.4, -10.6, MZ, { scale: .7, leaves: 'olive', seed: 14, count: 70 });
    for (let k = 0; k < 9; k++) { const y = -11.6 + k * 1.0, x = CXW + .5 + hash(k, 1) * .4; if (y < CYW) hBush(x, y, H(x, y), .3, [76, 108, 62], k, null); }
  }

  /* ---------- Belém Tower ---------- */
  const BT = { x0: 9.7, x1: 12.1, y0: -7.8, y1: -5.4 }, ZB = 1.25, ZT = 5.6;
  const BAS = [[9.4, -5.4], [9.4, -3.1], [10.1, -2.0], [11.7, -2.0], [12.4, -3.1], [12.4, -5.4]];
  const RL = ramp(LIOZ), RLD = ramp([200, 188, 160]), RDK = ramp([56, 54, 66]);
  // ashlar of lioz limestone, weathered a little darker low down
  const lioz = (a, z) => {
    const row = Math.floor(z / .45);
    return (fr(z / .45) < .1 ? -.28 : (hash(Math.floor(a / .7 + (row & 1) * .5), row) - .5) * .14) + (z < WL + .45 ? -.7 : 0) + .15;
  };
  const rope = (u, z, zc) => (Math.abs(z - zc) < .07 ? (fr(u / .14 + (z - zc) / .14 * .7) < .5 ? .55 : -.45) : null); // the twisted Manueline cable
  function domeTurret(x, y, z) { // a watchtower: corbelled, a slit window, a ribbed melon dome and a finial
    revolve(x, y, [[z - .5, .04], [z - .32, .14], [z - .12, .24], [z, .28]], LIOZ, { tex: (aR, zz) => (fr(zz / .1) < .3 ? -.5 : .1) });
    revolve(x, y, [[z, .28], [z + .62, .28]], LIOZ, { tex: (aR, zz, a) => (Math.abs(Math.cos(a - .785)) > .985 && zz > z + .18 && zz < z + .48 ? -2.2 : (zz > z + .56 ? .3 : 0)) });
    revolve(x, y, [[z + .62, .33], [z + .67, .33], [z + .78, .3], [z + .92, .22], [z + 1.02, .12], [z + 1.08, 0]], LIOZ, { tex: (aR, zz, a) => (Math.cos(a * 8) > .6 ? -.55 : .2) });
    capsule([x, y, z + 1.06], [x, y, z + 1.2], .03, .02, LIOZ, 'solid');
    sphere(x, y, z + 1.22, .045, LIOZ, 'solid');
  }
  // merlons that carry shields with the cross of the Order of Christ
  function shieldMerlons(p0, p1, z, out) {
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1], len = Math.hypot(dx, dy);
    vpanel(p0, p1, z, z + .2, (d, zz) => [RL, lioz(d, zz) + .1], { out, off: .02 });
    for (let d = .1; d < len - .2; d += .48) {
      const a = [p0[0] + dx * d / len, p0[1] + dy * d / len], b = [p0[0] + dx * (d + .3) / len, p0[1] + dy * (d + .3) / len];
      vpanel(a, b, z + .2, z + .62, (dd, zz) => {
        const u = dd - .15, v = zz - (z + .2);
        if (v > .32 && Math.abs(u) > .47 - v) return null;                      // a small pointed cap
        const shield = Math.abs(u) < .1 && v > .06 && v < .28 && (v > .12 || Math.abs(u) < .1 * (v - .06) / .06 + .02);
        const cross = shield && (Math.abs(u) < .025 || Math.abs(v - .19) < .025);
        return cross ? [ramp([170, 72, 60]), .1] : shield ? [RL, .7] : [RL, .2];
      }, { out, off: .04 });
    }
  }
  function belem() {
    const { x0, x1, y0, y1 } = BT;
    // the tower: storeys of lioz from the river to the top terrace
    face('x', x1, y0, y1, WL - .1, ZT, (a, z) => {
      const r = rope(a, z, ZT - .22) ?? rope(a, z, ZB + 1.45);
      return [RL, r != null ? r : lioz(a, z)];
    });
    face('y', y1, x0, x1, ZB - .1, ZT, (a, z) => {
      const r = rope(a, z, ZT - .22) ?? rope(a, z, ZB + 2.35);
      return [RL, r != null ? r : lioz(a, z)];
    });
    slab(x0, y0, x1, y1, ZT, [214, 204, 180], { tex: (x, y) => (fr(x / .4) < .1 || fr(y / .4) < .1 ? -.4 : 0) });
    // battlements and the four domed watchtowers on the top corners
    shieldMerlons([x0, y1], [x1, y1], ZT, [0, 1]);
    shieldMerlons([x1, y1], [x1, y0], ZT, [1, 0]);
    for (const [x, y] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) domeTurret(x + (x === x1 ? .08 : -.08), y + (y === y1 ? .08 : -.08), ZT + .05);
    // the river face: the loggia's arcade and balustrade, the royal arms and armillary spheres, a twin window above
    const lz0 = ZB + .2, lz1 = ZB + 1.25, ly = y1 + .42, la0 = x0 + .18, la1 = x1 - .18;
    box(la0, y1, lz0 - .12, la1, ly, lz0, LIOZ);
    face('y', ly, la0, la1, lz0, lz1, (a, z) => {
      const n = 5, wA = (la1 - la0) / n, k = Math.floor((a - la0) / wA), c = la0 + (k + .5) * wA, dx = Math.abs(a - c), hw = wA / 2 - .06;
      if (z < lz0 + .28) return Math.abs(fr((a - la0) / .1) - .5) < .22 ? [RL, .5] : (z > lz0 + .22 ? [RL, .6] : null);
      const spring = lz1 - .32;
      const open = dx < hw && (z < spring || Math.hypot(dx, z - spring) < hw);
      return open ? [RDK, z > spring - .2 ? .3 : 0] : [RL, (z > lz1 - .1 ? .5 : 0) + (dx > hw ? .2 : 0)];
    });
    face('x', la1, y1, ly, lz0, lz1, (a, z) => (z > lz0 + .28 && z < lz1 - .14 && Math.abs(a - (y1 + ly) / 2) < .12 ? [RDK, 0] : [RL, .1]));
    slab(la0 - .06, y1, la1 + .06, ly + .06, lz1, LIOZ);
    for (let a = la0; a < la1; a += .14) box(a, ly - .02, lz1, a + .06, ly + .04, lz1 + .2, LIOZ);
    const ac = (x0 + x1) / 2, zA = ZB + 1.6;
    face('y', y1, ac - .26, ac + .26, zA, zA + .6, (a, z) => {
      const u = a - ac, v = z - zA, sh = Math.abs(u) < .2 * Math.min(1, (v + .05) / .22) && v < .5;
      return sh ? [Math.abs(u) < .13 && v > .08 && v < .42 ? ramp([206, 196, 170]) : RL, Math.abs(u) < .13 && v > .08 && v < .42 ? -.2 : .7] : (v > .5 && Math.abs(u) < .14 ? [RL, .8] : null);
    }, { off: .03 });
    for (const s of [-1, 1]) {
      const cx2 = ac + s * .62, cz = zA + .3;
      face('y', y1, cx2 - .2, cx2 + .2, cz - .2, cz + .2, (a, z) => { const r = Math.hypot(a - cx2, z - cz); return (Math.abs(r - .15) < .04 || Math.abs(a - cx2) < .02 || Math.abs(z - cz) < .02) && r < .2 ? [RL, .8] : null; }, { off: .03 });
    }
    const bifora = (axis, at, c, z, h) => { // a twin round-arched window with a colonnette and a little balcony
      face(axis, at, c - .38, c + .38, z, z + h, (a, zz) => {
        const k = a < c ? c - .19 : c + .19, dx = Math.abs(a - k), spring = z + h - .18;
        const open = Math.abs(a - c) > .03 && dx < .15 && (zz < spring || Math.hypot(dx, zz - spring) < .15);
        return open ? [RDK, zz > spring - .2 ? .3 : 0] : [RL, .45];
      }, { off: .02 });
      box(...(axis === 'y' ? [c - .45, at, z - .1, c + .45, at + .22, z] : [at, c - .45, z - .1, at + .22, c + .45, z]), LIOZ);
      for (let q = -.42; q <= .42; q += .1) line(onW(axis, at + .2, c + q, z), onW(axis, at + .2, c + q, z + .25), RL[3]);
    };
    bifora('y', y1, ac, ZB + 2.6, .9);
    bifora('x', x1, (y0 + y1) / 2, ZB + 2.6, .9);
    bifora('x', x1, (y0 + y1) / 2, ZB + .45, .8);
    for (const z of [WL + .6, ZB - .5]) face('x', x1, (y0 + y1) / 2 - .06, (y0 + y1) / 2 + .06, z, z + .3, () => [RDK, 0], { off: .02 });
    // the bastion: a hexagon of lioz standing in the river, gun ports low down, a cable moulding, shields along the parapet
    prism(BAS, WL - .1, ZB, (e, d, z, len) => {
      const r = rope(d, z, ZB - .14);
      if (r != null) return [RL, r];
      const port = z > WL + .55 && z < WL + .85 && Math.abs(fr(d / .75) - .5) < .1 && d > .3 && d < len - .3;
      return port ? [RDK, 0] : [RL, lioz(d + e * 3, z)];
    }, (x, y) => [RLD, (fr(x / .5) < .08 || fr(y / .5) < .08 ? -.4 : 0)]);
    const cx = BAS.reduce((a, p) => a + p[0], 0) / 6, cy = BAS.reduce((a, p) => a + p[1], 0) / 6;
    for (let e = 1; e < 5; e++) { const p = BAS[e], q = BAS[e + 1]; shieldMerlons(p, q, ZB, [(p[0] + q[0]) / 2 - cx, (p[1] + q[1]) / 2 - cy]); }
    for (const [x, y] of [BAS[1], BAS[2], BAS[3], BAS[4]]) domeTurret(x + Math.sign(x - cx) * .1, y + Math.sign(y - cy) * .1, ZB + .2);
    // the Virgin and Child on the terrace facing the river
    capsule([ac, -2.6, ZB], [ac, -2.6, ZB + .45], .09, .06, [236, 230, 214], 'solid');
    sphere(ac, -2.6, ZB + .52, .06, [236, 230, 214], 'solid');
    // a lace of foam round the foot, the footbridge from the quay
    for (let k = 0; k < 220; k++) {
      const e = k % 6, p = BAS[e], q = BAS[(e + 1) % 6], t = hash(k, 1), x = lerp(p[0], q[0], t), y = lerp(p[1], q[1], t);
      const ox = x - cx, oy = y - cy, l = Math.hypot(ox, oy), o = .08 + hash(k, 2) * .25;
      if (ox + oy > -1) plot(x + ox / l * o, y + oy / l * o, WL + .02, rgb(...(o < .2 ? [226, 236, 234] : [150, 190, 194])), F.UP, K.SOLID);
    }
    box(XQ, -4.95, QZ - .08, 9.4, -4.45, QZ, [132, 98, 70], { tex: 'planks' });
    for (const y of [-4.95, -4.45]) { line([XQ, y, QZ + .35], [9.4, y, QZ + .35], rgb(70, 60, 54)); for (let x = XQ; x <= 9.4; x += .25) line([x, y, QZ], [x, y, QZ + .35], rgb(80, 66, 56)); }
    for (const x of [8.8, 9.2]) box(x - .05, -4.8, WL, x + .05, -4.6, QZ - .08, [100, 80, 64]);
    // floodlit after dark
    light(12.9, -3.8, .4, 5.5, [255, 214, 160], 1.0);
    light(10.9, -1.2, .3, 4.5, [255, 214, 160], .9);
    light(12.6, -4.6, ZB + .7, 4.6, [255, 220, 170], 1.0);
    light(11.0, -4.4, ZB + .7, 4.6, [255, 220, 170], 1.0);
  }

  /* ---------- the square by the river: a fountain and a plane tree ---------- */
  function square(look) {
    const x = 5.3, y = 4.1, z = QZ;
    revolve(x, y, [[z, .82], [z + .36, .82], [z + .42, .9], [z + .46, .9]], STONE, { tex: (aR, zz) => (zz < z + .34 && fr(aR / .5) < .08 ? -.5 : 0) });
    withKind(K.WATER, () => PX.disc(x, y, z + .38, .76, [70, 120, 140]));
    revolve(x, y, [[z + .38, .2], [z + 1.0, .16], [z + 1.05, .42], [z + 1.16, .38], [z + 1.2, .12], [z + 1.6, .1], [z + 1.7, .16], [z + 1.8, 0]], STONE);
    withKind(K.WATER, () => PX.disc(x, y, z + 1.13, .34, [90, 140, 156]));
    for (const a of [.6, 2.2, 3.8, 5.4]) line([x + Math.cos(a) * .4, y + Math.sin(a) * .4, z + 1.08], [x + Math.cos(a) * .72, y + Math.sin(a) * .72, z + .42], rgb(200, 226, 236));
    hTree(4.5, 5.6, z, { scale: .95, leaves: look.season === 'autumn' ? 'gold' : 'summer', seed: 41, count: 120 });
    bench(6.6, 5.6, z, 'x');
    for (const [tx, ty] of [[4.3, 2.7], [6.4, 2.6]]) {
      cylinder(tx, ty, z, z + .42, .04, IRON); disc(tx, ty, z + .42, .22, [236, 232, 222]);
      for (const s of [-1, 1]) box(tx + s * .38 - .1, ty - .1, z + .26, tx + s * .38 + .1, ty + .1, z + .3, [70, 60, 56]);
    }
    line([5.35, 2.62, z], [5.35, 2.62, z + 1.3], rgb(220, 220, 216));
    revolve(5.35, 2.62, [[z + 1.1, .75], [z + 1.17, .6], [z + 1.34, .06]], [240, 236, 222], { tex: (aR, zz, a) => (Math.cos(a * 4) > .2 ? .3 : -.2) });
    hLamp(XSQ + .3, YL0 - .3, z, 2.3, { r: 3 });
  }

  /* ---------- the quay and the river ---------- */
  function quay() {
    for (const y of [-9.6, -2.4, 3.6, 9.6]) if (ISL(XB + .7, y)) hLamp(XB + .75, y, QZ, 2.3, { iron: [40, 44, 48], r: 3 });
    for (let y = -11; y < 12; y += 1.55) if (ISL(XQ - .2, y) && Math.abs(y + 4.7) > .6) { cylinder(XQ - .25, y, QZ, QZ + .28, .08, [60, 62, 66]); disc(XQ - .25, y, QZ + .28, .1, [70, 72, 76]); }
    bench(XB + .45, 1.0, QZ, 'y');
    bench(XB + .45, 6.6, QZ, 'y');
    // a small fishing boat moored at the steps
    const bx = XQ + .75, by = 6.0;
    for (let s = -1; s <= 1.001; s += .08) {
      const r = .3 * (1 - (s / 1.15) ** 2) + .05;
      sphere(bx, by + s * .8, WL + .14 + Math.abs(s) ** 3 * .2, r, Math.abs(s) > .9 ? [214, 70, 52] : s > 0 ? [40, 100, 170] : [240, 236, 226], 'solid');
    }
    box(bx - .2, by - .45, WL + .3, bx + .2, by + .45, WL + .36, [150, 110, 76]);
    line([bx, by - .1, WL + .36], [bx, by - .1, WL + 1.5], rgb(170, 150, 120));
    line([XQ, by - .6, QZ - .1], [bx - .1, by - .5, WL + .35], rgb(200, 190, 170));
    // steps down to the water
    for (let k = 0; k < 4; k++) box(XQ - .02, 4.8 + k * .0, WL + .1 + k * .26 - .1, XQ + .5 - k * .12, 5.4, WL + .1 + k * .26, [196, 186, 168], { tex: 'ashlar' });
  }

  /* ---------- build ---------- */
  const EM = { head: 0, cab: 0, spark: 0 };
  function build(look) {
    RACKS.length = 0;
    kioskLight = emitter([255, 220, 160], 'lamp');
    EM.head = emitter([255, 236, 190], 'lamp');
    EM.cab = emitter([255, 214, 150], 'always');
    EM.spark = emitter([200, 230, 255], 'day');
    ground();
    retaining();
    tagged('castle', castle);
    houses();
    PX.curTag = tagOf('miradouro'); miradouro(); PX.curTag = 0;
    wire();
    tagged('belem', belem);
    quay();
    square(look);
    // trees: umbrella pines on the miradouro, a plane tree turning gold, lemons and a fig in the gardens
    tagged('miradouro', () => { stonePine(-6.4, 10.6, HC, 2.9, 1.7, 3); stonePine(-10.4, 3.4, HC, 2.5, 1.5, 4); });
    hTree(-10.0, 9.0, HC, { scale: .8, leaves: look.season === 'autumn' ? 'gold' : 'summer', seed: 5, count: 90 });
    for (let p = 0; XM + p * PLOT < XB - 1; p++) {
      const x = XM + p * PLOT + 1.2, y = 9.6 + hash(p, 2) * 1.4;
      if (!ISL(x + .8, y + .8)) continue;
      if (hash(p, 3) > .45) hTree(x, y, gardenZ(x), { scale: .55, leaves: 'olive', seed: 20 + p, count: 60, fruit: [246, 214, 60], h: 1.6 });
      else hBush(x, y, gardenZ(x), .5, [70, 112, 64], p, [204, 42, 128]);
    }
    hTree(5.6, 10.6, gardenZ(5.6), { scale: .7, leaves: 'summer', seed: 31, count: 80 });
    // the Largo: a tram stop, café tables, a lamp
    hLamp(-7.4, YE - .35, HC, 2.4, { r: 3.2 });
    box(-6.05, 1.2, HC, -5.95, 1.3, HC + 2.0, [214, 176, 50]);
    box(-6.2, 1.18, HC + 1.6, -5.8, 1.32, HC + 1.9, [214, 176, 50]);
    for (const [x, y] of [[-10.2, -.3], [-10.4, 1.0]]) { cylinder(x, y, HC, HC + .4, .04, IRON); disc(x, y, HC + .4, .2, [236, 232, 222]); }
    line([-10.3, .35, HC], [-10.3, .35, HC + 1.3], rgb(220, 220, 216));
    revolve(-10.3, .35, [[HC + 1.1, .7], [HC + 1.17, .55], [HC + 1.32, .06]], [222, 62, 50], { tex: (aR, zz, a) => (Math.cos(a * 4) > .2 ? .3 : -.2) });
  }

  /* ---------- the tram ---------- */
  const TL = 3.9, TW = 1.08, CH = .32;
  const YEL = [252, 204, 44], TWHITE = [244, 240, 228], TROOF = [124, 126, 132];
  function tram(xc, dir, t, moving) {
    const xa = xc - TL / 2, za = hill(xa + .9), zbb = hill(xa + TL - .9), sl = (zbb - za) / (TL - 1.8);
    const zr = x => za + (x - xa - .9) * sl + .04, st = PX.step(), yS = YC + TW / 2;
    const RY = ramp(YEL), RW = ramp(TWHITE), RD = ramp([46, 44, 50]), RWOOD = ramp([126, 82, 50]);
    // a panel between two plan points of the car (s along it, y across); z relative to the rail
    const panel = (p0, p1, z0, z1, fn) => {
      const dx = p1[0] - p0[0], dy = p1[1] - p0[1], len = Math.hypot(dx, dy);
      let nx = dy / len, ny = -dx / len;
      const mx = (p0[0] + p1[0]) / 2 - TL / 2, my = (p0[1] + p1[1]) / 2 - YC;
      if (nx * mx + ny * my < 0) { nx = -nx; ny = -ny; }
      if (nx * .61 + ny * .61 < -.05) return;
      const L0 = level(nx, ny, 0), f = ny > Math.abs(nx) ? F.LEFT : nx > .3 ? F.RIGHT : F.ROUND;
      for (let d = 0; d <= len + 1e-6; d += st) {
        const s = p0[0] + dx * d / len, y = p0[1] + dy * d / len, zb0 = zr(xa + s);
        for (let z = z0; z <= z1 + 1e-6; z += st) {
          const r = fn(s, z, d, len);
          if (!r) continue;
          plotL(xa + s, y, zb0 + z, r[0], L0 + r[1], f, r[2] || K.ACTOR);
        }
      }
    };
    const side = [[CH, yS], [TL - CH, yS]];
    const ends = [[[TL - CH, yS], [TL, YC + .24]], [[TL, YC + .24], [TL, YC - .24]], [[TL, YC - .24], [TL - CH, YC - TW / 2]], [[CH, yS], [0, YC + .24]], [[0, YC + .24], [0, YC - .24]]];
    const nWin = 7, w0 = CH + .2, w1 = TL - CH - .2, ww = (w1 - w0) / nWin;
    const doorS = dir < 0 ? CH + .05 : TL - CH - .55;
    const Z0 = .3, ZS = .94, ZW = 1.5, ZT2 = 1.7;   // skirt, window sill, window head, top of the side
    const inWin = (s, z) => { const k = (s - w0) / ww; return k > 0 && k < nWin && fr(k) > .12 && fr(k) < .9 && z > ZS + .04 && z < ZW - .04 && !(s > doorS && s < doorS + .5); };
    // the long side: yellow below and between the windows, a white letterboard above, the door near the leading end
    panel(side[0], side[1], .22, ZT2, (s, z) => {
      if (z < Z0) return [RD, .2];
      if (z > ZW) return [RW, z > ZT2 - .06 ? .2 : .75];
      if (s > doorS && s < doorS + .5) return z > ZS ? (Math.abs(s - doorS - .25) < .03 ? [RWOOD, .2] : [RGLASS, .4, K.GLASS]) : [RY, .6 + (fr((z - Z0) / .35) < .12 ? -.7 : 0)];
      if (z > ZS) return inWin(s, z) ? null : [RY, .75];
      return [RY, .6 + (fr((s - .1) / .58) < .05 ? -.7 : 0) + (z < Z0 + .08 ? -.4 : 0) + (Math.abs(z - (ZS - .06)) < .03 ? -.5 : 0)];
    });
    withEmit(EM.cab, () => panel(side[0], side[1], ZS, ZW, (s, z) => (inWin(s, z) ? [RGLASS, z > ZW - .16 ? .6 : (z < ZS + .18 ? -.2 : .15), K.GLASS] : null)));
    // the chamfered ends: a dash with the headlamp, three windows, the destination box
    for (const [p0, p1] of ends) panel(p0, p1, .22, ZT2, (s, z, d, len) => {
      if (z < Z0) return [RD, .3];
      if (z > ZW) return z > ZW + .03 && z < ZT2 - .05 && d > .05 && d < len - .05 ? [RD, (hash(d * 20 | 0, z * 40 | 0) > .55 ? 1.8 : 0)] : [RW, .7];
      if (z > ZS) return d > .05 && d < len - .05 && z < ZW - .04 ? [RGLASS, z > ZW - .16 ? .7 : .2, K.GLASS] : [RY, .8];
      return [RY, .6];
    });
    // bumpers, the truck and wheels
    for (const s of [0, TL]) { const x = xa + s; box(x - .06, YC - .28, zr(x) + .12, x + .06, YC + .28, zr(x) + .22, [60, 58, 62], { k: K.ACTOR }); }
    for (const s of [TL / 2 - .62, TL / 2 + .62]) {
      const x = xa + s, z = zr(x);
      box(x - .24, yS - .06, z + .02, x + .24, yS, z + .22, [50, 48, 52], { k: K.ACTOR });
      project(x, yS + .02, z + .15);
      const ix = Math.round(P.sx), iy = Math.round(P.sy), d = P.d + .05;
      for (let q = -1; q <= 1; q++) for (let r = -1; r <= 1; r++) if (q * q + r * r < 2) dot(ix + q, iy + r, d, q === 0 && r === 0 ? rgb(150, 150, 156) : rgb(30, 30, 34), K.ACTOR);
    }
    // the headlamp on the leading end
    { const s = dir < 0 ? 0 : TL, x = xa + s; withEmit(EM.head, () => withKind(K.GLASS, () => sphere(x + (dir < 0 ? -.02 : .02), YC, zr(x) + .7, .08, [240, 232, 200], 'solid'))); }
    // the roof: a little arched, the pole base and the resistor boxes
    const RR = ramp(TROOF);
    for (let s = .04; s <= TL - .04; s += st) for (let y = YC - TW / 2 - .04; y <= yS + .04; y += st) {
      const u = (y - YC) / (TW / 2), endIn = Math.min(s, TL - s) < CH ? Math.abs(u) > .5 + Math.min(s, TL - s) / CH * .5 : false;
      if (endIn) continue;
      plotL(xa + s, y, zr(xa + s) + ZT2 + .02 + (1 - u * u) * .1, RR, 3.2 - Math.abs(u) * .3 + (u > .75 ? .6 : 0), F.UP, K.ACTOR, .3);
    }
    box(xa + TL / 2 - .2, YC - .15, zr(xa + TL / 2) + ZT2 + .1, xa + TL / 2 + .2, YC + .15, zr(xa + TL / 2) + ZT2 + .2, [70, 70, 76], { k: K.ACTOR });
    for (const s of [.7, TL - .7]) box(xa + s - .22, YC - .25, zr(xa + s) + ZT2 + .08, xa + s + .22, YC + .25, zr(xa + s) + ZT2 + .16, [120, 120, 126], { k: K.ACTOR });
    // the trolley pole trails to the contact wire, a wheel at its tip
    const trail = dir < 0 ? 1 : -1, bx = xa + TL / 2, bz = zr(bx) + 1.9, tx = bx + trail * 1.45, tz = hill(tx) + WZ - .02;
    line([bx, YC, bz], [tx, YC, tz], rgb(40, 40, 44), K.ACTOR);
    line([bx, YC + .04, bz], [tx, YC + .04, tz], rgb(70, 70, 76), K.ACTOR);
    if (moving && hash(Math.floor(t * 15), 7) < .06) withEmit(EM.spark, () => { project(tx, YC, tz + .02); const ix = Math.round(P.sx), iy = Math.round(P.sy); for (const [q, r] of [[0, 0], [1, -1], [-1, -1], [0, -2]]) dot(ix + q, iy + r, P.d + .3, rgb(220, 240, 255), K.GLASS); });
    // the driver and the passengers' heads at the windows
    const pal = KIT.SKIN, hairs = KIT.HAIR;
    for (let k = 0; k < nWin; k++) {
      if (hash(k, 77) > .6) continue;
      const s = w0 + (k + .5) * ww;
      if (s > doorS && s < doorS + .5) continue;
      project(xa + s, yS + .05, zr(xa + s) + 1.2);
      const ix = Math.round(P.sx), iy = Math.round(P.sy), d = P.d + .02;
      dot(ix, iy, d, ramp(pal[k % 4])[3], K.ACTOR); dot(ix, iy - 1, d, ramp(hairs[(k * 3) % 5])[2], K.ACTOR);
    }
    { const s = dir < 0 ? .22 : TL - .22; project(xa + s, YC + .1, zr(xa + s) + 1.2); const ix = Math.round(P.sx), iy = Math.round(P.sy); dot(ix, iy, P.d + .5, ramp(pal[1])[3], K.ACTOR); dot(ix, iy - 1, P.d + .5, ramp([60, 60, 70])[2], K.ACTOR); }
    for (let s = .3; s < TL; s += .6) contact(xa + s, YC, zr(xa + s), 3, 2);
  }

  /* ---------- what moves ---------- */
  const TRAM = { x: 2.2, dir: -1, v: .55, wait: 0 };
  const XLO = 5.1, XHI = -7.6;
  let bell = 0, gullLift = -99, wantLift = false, walkers = null, sitters = null, lastT = null;
  function stepTram(dt) {
    if (bell) { if (TRAM.wait > .4) TRAM.wait = .4; bell = 0; }
    if (TRAM.wait > 0) {
      TRAM.wait -= dt;
      if (TRAM.wait <= 0) { TRAM.dir = TRAM.x < 0 ? 1 : -1; TRAM.v = 0; }
      return false;
    }
    const end = TRAM.dir < 0 ? XHI : XLO, left = Math.abs(end - TRAM.x), target = (TRAM.dir < 0 ? .6 : .75) * clamp(left / 1.4, .18, 1);
    TRAM.v = lerp(TRAM.v, target, 1 - Math.exp(-dt * 1.4));
    TRAM.x += TRAM.dir * TRAM.v * dt;
    if ((TRAM.dir < 0 && TRAM.x <= XHI) || (TRAM.dir > 0 && TRAM.x >= XLO)) { TRAM.x = end; TRAM.wait = 5; }
    return true;
  }
  const hillPath = (y, x0, x1, zf) => { const pts = []; for (let k = 0; k <= 24; k++) { const x = lerp(x0, x1, k / 24); pts.push([x, y, zf(x)]); } return path(pts); };
  const GARB = [[246, 246, 240], [60, 98, 170], [214, 64, 60], [240, 200, 70], [236, 150, 170], [120, 170, 110], [250, 250, 250], [90, 90, 110]];
  function laundry(t) {
    const w = clamp(WX.V.wind / 6, .2, 1.4);
    for (const R of RACKS) {
      let k = 0;
      for (const d of [.14, .27, .4]) for (let a = R.a0 + .1; a < R.a1 - .05; a += .17) {
        k++;
        if (hash(R.seed, k) < .3) continue;
        const p = onW(R.axis, R.at + d, a, R.z);
        project(p[0], p[1], p[2]);
        const ix = Math.round(P.sx), iy = Math.round(P.sy), dd = P.d + .03, c = ramp(GARB[(hash(R.seed + 3, k) * GARB.length) | 0]);
        const gw = hash(R.seed, k + 50) > .5 ? 2 : 1, gh = 2 + (hash(R.seed, k + 90) * 3 | 0);
        const sway = Math.round(Math.sin(t * 2.6 + k * 1.7 + R.seed) * w * .9 + WX.V.windX * w * .5);
        for (let r = 0; r < gh; r++) for (let q = 0; q < gw; q++) dot(ix + q + (r >= 2 ? sway : 0), iy + 1 + r, dd, c[r === 0 ? 4 : q === 0 ? 3 : 2]);
      }
    }
  }
  function gull(x, y, z, t, ph) {
    project(x, y, z);
    const ix = Math.round(P.sx), iy = Math.round(P.sy), d = P.d + .1, W2 = rgb(246, 246, 242), G = rgb(150, 156, 168);
    const up = Math.floor(t * 7 + ph) & 1;
    dot(ix, iy, d, W2);
    if (up) { dot(ix - 1, iy - 1, d, W2); dot(ix + 1, iy - 1, d, W2); dot(ix - 2, iy - 2, d, G); dot(ix + 2, iy - 2, d, G); }
    else { dot(ix - 1, iy, d, W2); dot(ix + 1, iy, d, W2); dot(ix - 2, iy + 1, d, G); dot(ix + 2, iy + 1, d, G); }
  }
  const PERCH = [[11.0, -1.95, ZB + .6], [12.4, -4.0, ZB + .6], [10.6, -5.4, ZT + .6], [XQ - .25, -.15, QZ + .3], [XQ - .25, 3.0, QZ + .3]];
  function life(t, dt) {
    dt = lastT == null ? 0 : clamp(t - lastT, 0, .2); lastT = t;
    if (!walkers) {
      const lane = []; for (let x = XM + .3; x <= XB + .4; x += .1) lane.push([x, (YL0 + YL1) / 2, laneZ(x)]);
      walkers = LIFE.crowd([
        hillPath(-1.3, -5.2, 6.8, hill), hillPath(1.4, -5.2, 6.8, hill), path(lane),
        path([[XB + .45, -11, QZ], [XB + .45, 11, QZ]]), path([[-5.0, 2.4, HC], [-5.0, 11.2, HC]]), path([[-10.8, -1.6, HC], [-6.0, -1.8, HC], [-6.0, 1.6, HC]]),
      ], 15, { pace: .4, lane: .3, seed: 17 });
      sitters = [[-6.2, 3.0, 1], [-5.8, 3.0, -1], [-6.0, 10.6, 1], [XM - .45, 3.4, 1], [XM - .45, 7.3, 1], [-8.1, 4.4, 1], [-7.6, 6.2, -1], [-10.3, -.3, 1]].map(([x, y, d], k) => ({ x, y, d, pal: palette(k + 60) }));
    }
    walkers.draw(t);
    for (const s of sitters) person(s.x, s.y, HC + .1, s.pal, 0, s.d, { sit: true, still: true });
    // a fado guitarist by the balustrade
    person(-5.0, 5.4, HC + .1, palette(91, { coat: [30, 30, 34], legs: [30, 30, 34] }), 0, 1, { sit: true, still: true });
    project(-4.85, 5.42, HC + .45); dot(Math.round(P.sx), Math.round(P.sy), P.d + .2, rgb(176, 120, 64)); dot(Math.round(P.sx) + 1, Math.round(P.sy) - 1, P.d + .2, rgb(150, 100, 56));
    // Tram 28
    const moving = stepTram(dt);
    tagged('tram', () => tram(TRAM.x, TRAM.dir, t, moving));
    if (bellAt) {
      project(TRAM.x + (TRAM.dir < 0 ? -TL / 2 : TL / 2), YC + .5, hill(TRAM.x) + 1.6);
      INTERACT.spark(Math.round(P.sx), Math.round(P.sy), 14, [255, 232, 130]);
      bellAt = 0;
    }
    laundry(t);
    // the flag on the keep
    if (flagAt) {
      const ph = t * 5, w = clamp(WX.V.wind / 5, .3, 1.4);
      for (let u = 0; u < 7; u++) for (let v = 0; v < 4; v++) {
        project(flagAt[0], flagAt[1] - u * .1, flagAt[2] + 1.25 - v * .1);
        const c = u < 3 ? [40, 120, 60] : [206, 40, 44];
        dot(Math.round(P.sx), Math.round(P.sy + Math.sin(ph - u * .9) * w * (u / 6)), P.d + .1, ramp(c)[u === 3 && v === 1 ? 4 : 3]);
      }
    }
    // gulls circling over the river, perched gulls that lift when the tower is clicked
    if (wantLift) { gullLift = t; wantLift = false; }
    for (let k = 0; k < 5; k++) {
      const a = t * (.18 + k * .03) + k * 1.3, R = 2.2 + k * .5;
      gull(10.6 + Math.cos(a) * R * .55, -4 + Math.sin(a) * R, 5.0 + k * .6 + Math.sin(t * .7 + k) * .4, t, k);
    }
    const since = t - gullLift;
    PERCH.forEach(([x, y, z], k) => {
      if (since > 0 && since < 16) {
        const u = since * (1.4 + k * .2);
        if (u < 18) gull(x + u * .3 * (k % 2 ? 1 : -.4), y - u * .5, z + u * .45, t, k);
        return;
      }
      project(x, y, z);
      const ix = Math.round(P.sx), iy = Math.round(P.sy), d = P.d + .1;
      dot(ix, iy, d, rgb(246, 246, 242)); dot(ix, iy - 1, d, rgb(246, 246, 242)); dot(ix + 1, iy - 1, d, rgb(150, 156, 168)); dot(ix - 1, iy - 1, d, rgb(230, 180, 60));
    });
    // a sailboat working down the river
    const sy = ((t * .42 + 6) % 30) - 15, sx = 12.55;
    if (ISL(sx + .3, sy - .9) && ISL(sx + .3, sy + .9)) {
      for (let u = -1; u <= 1.001; u += .1) sphere(sx, sy + u * .75, WL + .12 + (u > .6 ? (u - .6) * .25 : 0), .22 * (1 - (u / 1.2) ** 2) + .05, [246, 244, 238], 'solid');
      line([sx, sy, WL + .25], [sx, sy, WL + 2.6], rgb(200, 196, 186), K.ACTOR);
      withKind(K.SAIL, () => {
        tri([sx - .02, sy - .05, WL + .45], [sx - .02, sy - .05, WL + 2.55], [sx - .02, sy - .95, WL + .5], [244, 240, 230], { L: 2.9 });
        tri([sx - .02, sy + .05, WL + .55], [sx - .02, sy + .05, WL + 2.3], [sx - .02, sy + .72, WL + .4], [228, 224, 214], { L: 2.6 });
      });
    }
  }
  let bellAt = 0;

  CITIES.register({
    landmarks: LMK,
    alt: '里斯本',
    blurb: 'Tram 28 grinds up a steep Alfama street past houses faced in blue, green and yellow azulejos, with iron balconies and washing at the windows, to a miradouro kiosk under umbrella pines below São Jorge Castle. On the Tagus the Belém Tower stands in the water with gulls on its battlements.',
    id: 'lisbon', name: 'Lisbon', native: 'Lisboa', country: 'Portugal', lat: 38.7139, lon: -9.1394,
    note: 'Tram 28 · Alfama · Belém Tower',
    birds: 'white', skyTint: [120, 170, 210], hazeColor: [236, 214, 186], haze: .08,
    camera: { S: 9.2, cx: .8, cy: -.4, lift: 20, near: 13, far: -14 },
    layout: { phoneTop: 36, webLeft: 63, webTop: 2 },
    signature: { code: 1, temp: 17, feels: 17, hum: 65, clouds: 15, wind: 4, dir: 320, m: 16 * 60 + 40, rise: 7 * 60 + 40, set: 17 * 60 + 15, note: 'Golden light over Alfama', season: 'autumn' },
    build, life,
    react(id) {
      if (id === 'tram') bell = bellAt = 1;
      if (id === 'belem') {
        wantLift = true;
        project((BT.x0 + BT.x1) / 2, (BT.y0 + BT.y1) / 2, ZT + 1);
        INTERACT.scatter(Math.round(P.sx), Math.round(P.sy));
      }
    },
  });
})();
