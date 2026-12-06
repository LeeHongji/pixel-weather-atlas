'use strict';
/* Barcelona — the Sagrada Família over an Eixample crossing: the Nativity façade with its four spindle bell towers
   (spiral bands of openings, mosaic pinnacles with crosses and balls), its sculpted portals and the green cypress of
   the Tree of Life, the taller central towers behind (Jesus, Mary, the Evangelists) and the tower cranes that have
   always stood over it, slewing slowly. Round it: an Eixample block with its corner cut off at the crossing, iron
   balconies and green shutters, a Modernista turret; plane trees, scooters and black-and-yellow taxis; and a corner
   of Park Güell — the serpentine bench in broken-tile trencadís on its terrace over the columns, the mosaic
   salamander on the stairs, the gatehouses with their mushroom and checkerboard towers. Winter sun from the sea.

   What it is made of: the Nativity façade is Montjuïc sandstone gone brown with age, sculpted so densely it seems
   to melt; its towers turn from square to round and taper like spindles to pinnacles of Venetian glass mosaic. The
   new central towers are pale stone and white ceramic. Eixample houses are six storeys of stucco and stone over
   shops, with a flat roof terrace; the blocks are squares with the corners cut at 45° (Cerdà's xamfrà). Park Güell
   is rubble stone, white columns and trencadís: tiles broken and reset in mosaic. */
(function () {
  const LMK = [
    { id: 'sagrada', name: 'Sagrada Família', local: 'Basílica de la Sagrada Família', stat: '172.5 m · since 1882', text: 'Begun in 1882; Gaudí worked on it from 1883 until his death in 1926 and is buried in its crypt.' },
    { id: 'gruas', name: 'The cranes', local: 'Les grues', stat: 'still being built', text: 'The basilica is still unfinished, and its cranes have long been part of the skyline.' },
    { id: 'eixample', name: 'Eixample', local: 'L’Eixample', stat: 'Cerdà’s grid · 1859', text: 'Ildefons Cerdà’s plan cut the corners off every block, so each crossing opens into an octagon.' },
    { id: 'banc', name: 'Serpentine bench', local: 'Banc de trencadís · Park Güell', stat: 'Gaudí and Jujol', text: 'It winds round the park’s main square, covered in broken tiles laid by Josep Maria Jujol.' },
    { id: 'drac', name: 'Salamander', local: 'El Drac', stat: 'Park Güell stairs', text: 'The mosaic dragon on the main stairs has become the emblem of the park.' },
    { id: 'pavello', name: 'Gatehouses', local: 'Pavellons d’entrada', stat: 'Park Güell gate', text: 'Two lodges of rough stone at the gate, roofed in trencadís like houses from a fairy tale.' },
  ];
  const tagOf = id => LMK.findIndex(l => l.id === id) + 1;
  const tagged = (id, fn) => PX.withTag(tagOf(id), fn);

  const { F, K, ramp, rgb, level, hash, noise, fbm, clamp, lerp, tone, plot, plotL, wall, slab, box, quad, tri, revolve, cylinder, cone, sphere, capsule, line, terrain, emitter, withEmit, project, P, W, H } = PX;
  const { lamp, tree, palm, bush, person, path, screenDir, contact, dot, light } = KIT;

  /* ---------- the plan ---------- */
  const ISL = (x, y) => (Math.abs(x) / 13.6) ** 5 + (Math.abs(y) / 13.4) ** 5 <= 1 - (noise(x * .6 + 5, y * .6) - .5) * .05;
  const SY0 = 0, SY1 = 2.8, SX0 = 5.6, SX1 = 8.4, CH = 1.6, SW = .75;  // the two streets, the corner cut, the pavement
  // which block a point is in, and whether it is on the carriageway
  const inBlock = (x, y) => {
    if (x < SX0 && y < SY0) return (SX0 - x) + (SY0 - y) >= CH ? 'A' : null;
    if (x > SX1 && y < SY0) return (x - SX1) + (SY0 - y) >= CH ? 'B' : null;
    if (x < SX0 && y > SY1) return (SX0 - x) + (y - SY1) >= CH ? 'C' : null;
    if (x > SX1 && y > SY1) return (x - SX1) + (y - SY1) >= CH ? 'D' : null;
    return null;
  };
  // distance from a block's street edge (for the pavement band)
  const edgeDist = (x, y, b) => {
    if (b === 'A') return Math.min(SX0 - x, SY0 - y, ((SX0 - x) + (SY0 - y) - CH) / Math.SQRT2);
    if (b === 'B') return Math.min(x - SX1, SY0 - y, ((x - SX1) + (SY0 - y) - CH) / Math.SQRT2);
    if (b === 'C') return Math.min(SX0 - x, y - SY1, ((SX0 - x) + (y - SY1) - CH) / Math.SQRT2);
    return Math.min(x - SX1, y - SY1, ((x - SX1) + (y - SY1) - CH) / Math.SQRT2);
  };

  // the basilica, in units of 10 m: crossing centre, Nativity façade plane
  const G = 1.15, CX = -6.4, CY = -7.6, FY = CY + 3.2 * G, NAVE_END = -.9;
  const POND = { x0: -9.2, x1: -3.6, y0: -3.0, y1: -1.5, z: -.28 };
  const inPond = (x, y) => x > POND.x0 && x < POND.x1 && y > POND.y0 && y < POND.y1;

  // Park Güell: the terrace over the hypostyle hall, the stairs in front, the gate on the cross street
  const TER = { x0: -11.6, x1: -3.4, y0: 5.6, y1: 10.8, hall: .9, top: 2.3 };
  const STAIR = { x0: -3.4, x1: -.2, y0: 7.2, y1: 9.6 };

  /* ---------- materials ---------- */
  const SAND = [204, 172, 128], NEW = [226, 216, 198], WHITE = [238, 236, 228], DARK = [52, 44, 46];
  const RUBBLE = [150, 118, 90], ASPH = [96, 96, 104], PANOT = [184, 178, 172];
  const TRENC = [[244, 242, 234], [236, 230, 206], [56, 108, 196], [110, 180, 220], [240, 196, 56], [72, 160, 90], [232, 116, 50], [204, 56, 56], [240, 160, 180], [244, 242, 234]];
  const GROUT = [176, 170, 160];
  // trencadís: irregular broken tiles with pale grout; u, v in units along the surface
  function trenc(u, v, seed = 0, pal = TRENC) {
    const gu = u * 3.6 + Math.sin(v * 5.1 + seed) * .35, gv = v * 3.6 + Math.sin(u * 4.3 + seed) * .35;
    const cu = Math.floor(gu), cv = Math.floor(gv), fu = gu - cu, fv = gv - cv;
    const diag = ((fu + fv * (hash(cu, cv + seed) > .5 ? 1 : -1)) % 1 + 1) % 1;
    if (fu < .12 || fv < .12 || Math.abs(diag - .5) < .05) return [ramp(GROUT), -.1];
    const h = hash(cu * 3 + (diag > .5 ? 1 : 0) + seed * 17, cv);
    return [ramp(pal[(h * pal.length) | 0]), .2 + (hash(cv, cu + 7) - .5) * .6];
  }

  let E = {};

  /* ======================================================================
     helpers
     ====================================================================== */
  // a surface of revolution with a painter per point: fn(a, z, t, nx, ny, nz) -> [ramp, level offset, emitter, kind] or null
  function lathe(x, y, z0, z1, rF, fn) {
    const st = PX.step(), Hh = z1 - z0;
    for (let z = z0; z <= z1 + 1e-6; z += st) {
      const t = (z - z0) / Hh, r = rF(t);
      if (r <= .01) continue;
      const dr = (rF(Math.min(1, t + .01)) - rF(Math.max(0, t - .01))) / (.02 * Hh);
      const nr = 1 / Math.hypot(1, dr), nzz = -dr * nr, da = Math.min(.5, st / r);
      for (let a = 0; a < 6.2832; a += da) {
        const ca = Math.cos(a), sa = Math.sin(a), nx = ca * nr, ny = sa * nr;
        if (nx * .612 + ny * .612 + nzz * .5 < -.08) continue;
        const c = fn(a, z, t, nx, ny, nzz);
        if (!c) continue;
        PX.curEmit = c[2] || 0;
        plotL(x + ca * r, y + sa * r, z, c[0], level(nx, ny, nzz) + c[1], nzz > .6 ? F.UP : F.ROUND, c[3] || K.SOLID);
      }
    }
    PX.curEmit = 0;
  }
  // a vertical patch painted per point: axis 'y' (faces +y) or 'x' (faces +x); fn(a, z) -> [ramp, level offset, emitter, kind] or null
  function face(axis, at, a0, a1, z0, z1, fn) {
    const st = PX.step(), base = axis === 'y' ? level(0, 1, 0) : level(1, 0, 0), f = axis === 'y' ? F.LEFT : F.RIGHT;
    for (let a = a0; a <= a1 + 1e-6; a += st) for (let z = z0; z <= z1 + 1e-6; z += st) {
      const r = fn(a, z);
      if (!r) continue;
      PX.curEmit = r[2] || 0;
      if (axis === 'y') plotL(a, at, z, r[0], base + r[1], f, r[3] || K.SOLID); else plotL(at, a, z, r[0], base + r[1], f, r[3] || K.SOLID);
    }
    PX.curEmit = 0;
  }
  function mkPath(segs) {
    let total = 0;
    for (const g of segs) { g.len = Math.hypot(g.x1 - g.x0, g.y1 - g.y0); g.s0 = total; total += g.len; }
    const at = s => {
      let g = segs[segs.length - 1];
      for (const h of segs) if (s <= h.s0 + h.len) { g = h; break; }
      const u = clamp((s - g.s0) / (g.len || 1), 0, 1);
      return [lerp(g.x0, g.x1, u), lerp(g.y0, g.y1, u), g.nx, g.ny, g];
    };
    return { segs, total, at };
  }
  function skin(fp, s0, s1, z0, z1, fn, off = 0) {
    const st = PX.step();
    for (let s = s0; s <= s1 + 1e-6; s += st) {
      const [x, y, nx, ny] = fp.at(s), L0 = level(nx, ny, 0), f = ny >= nx ? F.LEFT : F.RIGHT;
      for (let z = z0; z <= z1 + 1e-6; z += st) {
        const r = fn(s, z);
        if (!r) continue;
        PX.curEmit = r[2] || 0;
        const o = off + (r[4] || 0);
        plotL(x + nx * o, y + ny * o, z, r[0], L0 + r[1], f, r[3] || K.SOLID);
      }
    }
    PX.curEmit = 0;
  }
  function ledge(fp, s0, s1, z, depth, th, color, lTop = 0) {
    const rp = ramp(color), st = PX.step();
    for (let s = s0; s <= s1 + 1e-6; s += st) {
      const [x, y, nx, ny] = fp.at(s), L0 = level(nx, ny, 0), f = ny >= nx ? F.LEFT : F.RIGHT;
      for (let d = 0; d <= depth + 1e-6; d += st) plotL(x + nx * d, y + ny * d, z, rp, 3.4 + lTop, F.UP, K.SOLID);
      for (let zz = z - th; zz <= z + 1e-6; zz += st) plotL(x + nx * depth, y + ny * depth, zz, rp, L0 + (zz > z - th * .45 ? .35 : -.25), f, K.SOLID);
    }
  }
  function railing(fp, s0, s1, z, off, h, c = [54, 56, 62]) {
    const rB = ramp(c), st = PX.step();
    for (let s = s0 + .03; s <= s1 - .02; s += .12) { const [x, y, nx, ny] = fp.at(s); line([x + nx * off, y + ny * off, z], [x + nx * off, y + ny * off, z + h], rB[ny >= nx ? 2 : 1]); }
    for (let s = s0; s <= s1 + 1e-6; s += st) {
      const [x, y, nx, ny] = fp.at(s), px = x + nx * off, py = y + ny * off;
      plot(px, py, z + h, rB[3]);
      if ((((s / .2) % 1) + 1) % 1 < .5) plot(px, py, z + h * .55 + Math.sin(s * 31) * .06, rB[2]);
    }
  }

  /* ======================================================================
     the Sagrada Família (G scales the whole basilica; the plan is in units of ~10 m)
     ====================================================================== */
  // the stone of the Nativity: sculpted so densely it seems to melt, darkened with age
  const meltTex = (a, z) => (fbm(a * 2.6, z * 1.9) - .5) * 1.5 + (noise(a * 9, z * .7) - .5) * .7;
  const TWX = [-2.5, -.85, .85, 2.5];                           // the four Nativity towers, across the façade
  const towerTop = i => (i === 0 || i === 3 ? 9.8 : 10.7) * G;   // the outer pair lower, the inner pair higher
  // a Nativity bell tower: square base, a round shaft with louvres climbing in spirals, tapering to a mosaic pinnacle
  function bellTower(x, y, zTop, seed) {
    const r0 = .42 * G, zs = 3.2 * G, zt = zTop - 1.6 * G, rS = ramp(SAND), rD = ramp(DARK), rL = ramp([226, 198, 156]), hb = .37 * G;
    box(x - hb, y - hb, 0, x + hb, y + hb, zs, SAND, { tex: meltTex, noTop: true });
    lathe(x, y, zs - .3, zt, t => { const tt = clamp(t, 0, 1); return r0 * (1 - .8 * Math.pow(tt, 2.3)) + (tt < .06 ? (.06 - tt) * 1.2 : 0); }, (a, z, t) => {
      // louvres in eight columns, each a step higher than the last, so they climb round the tower in a spiral
      const col = Math.floor(a / 6.2832 * 8), fa = ((a / 6.2832 * 8) % 1 + 1) % 1;
      const fz = (((z - zs) / (.5 * G) + col * .25) % 1 + 1) % 1;
      if (t > .05 && t < .88 && fa > .3 && fa < .72 && fz > .18 && fz < .62) return [rD, fz < .28 ? .5 : -.1];
      if (t > .05 && t < .88 && fa > .3 && fa < .72 && fz >= .62 && fz < .7) return [rL, .5];
      return [rS, (noise(a * 3 + seed, z * 2) - .5) * .5 + (fa < .08 ? -.3 : 0)];
    });
    pinnacle(x, y, zt, seed);
  }
  // the pinnacle: a stem, the mitre-like crown of Venetian glass mosaic, a ring of white balls, the cross
  function pinnacle(x, y, z, seed) {
    const GOLD = [232, 184, 64], RED = [196, 52, 48], g = G;
    revolve(x, y, [[z, .14 * g], [z + .35 * g, .1 * g], [z + .45 * g, .16 * g]], [204, 160, 96]);
    lathe(x, y, z + .45 * g, z + 1.15 * g, t => (.31 * Math.sin(Math.PI * (.12 + t * .8)) + .03) * g, (a, zz, t) => {
      const band = Math.floor(t * 5 + (a / 6.2832) * 2), c = [RED, GOLD, [240, 236, 226], RED, GOLD][((band % 5) + 5) % 5];
      return [ramp(c), (hash(Math.floor(a * 6), Math.floor(zz * 22) + seed) - .5) * .8 + .2];
    });
    for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283 + seed; sphere(x + Math.cos(a) * .27 * g, y + Math.sin(a) * .27 * g, z + 1.06 * g, .075, WHITE, 'solid'); }
    capsule([x, y, z + 1.15 * g], [x, y, z + 1.55 * g], .04, .03, GOLD);
    for (const [dx, dy] of [[.17, 0], [-.17, 0], [0, .17], [0, -.17]]) { line([x, y, z + 1.42 * g], [x + dx * g, y + dy * g, z + 1.42 * g], ramp(GOLD)[3]); sphere(x + dx * g, y + dy * g, z + 1.42 * g, .05, WHITE, 'solid'); }
    sphere(x, y, z + 1.6 * g, .06, WHITE, 'solid');
  }
  // a new central tower: pale stone ribs, rows of windows, white ceramic towards the top
  function centralTower(x, y, z0, z1, r0, top, seed) {
    const rS = ramp(NEW), rW = ramp(WHITE), rD = ramp([110, 104, 104]), g = G;
    lathe(x, y, z0, z1, t => r0 * Math.pow(1 - t, .62) + .02, (a, z, t) => {
      const rib = (((a / 6.2832) * 12) % 1 + 1) % 1, fz = (((z - z0) / .8) % 1 + 1) % 1;
      if (rib < .14) return [t > .6 ? rW : rS, .5];
      if (t < .82 && fz > .3 && fz < .62 && rib > .42 && rib < .72) return [rD, .1, t > .45 ? E.towerGlow : 0];
      return [t > .6 ? rW : rS, (noise(a * 2 + seed, z) - .5) * .3];
    });
    if (top === 'cross') {
      withEmit(E.cross, () => {
        for (const [dx, dy] of [[1, 0], [0, 1]]) box(x - .38 * g * dx - .08 * dy, y - .38 * g * dy - .08 * dx, z1 + .55 * g, x + .38 * g * dx + .08 * dy, y + .38 * g * dy + .08 * dx, z1 + .7 * g, WHITE, { k: K.GLASS });
        box(x - .08, y - .08, z1 - .1, x + .08, y + .08, z1 + 1.25 * g, WHITE, { k: K.GLASS });
      });
    } else if (top === 'star') {
      withEmit(E.cross, () => {
        sphere(x, y, z1 + .35, .19, WHITE, 'solid');
        for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; line([x, y, z1 + .35], [x + Math.cos(a) * .38, y + Math.sin(a) * .2, z1 + .35 + Math.sin(a) * .32], rgb(250, 250, 244)); }
      });
    } else { // an Evangelist's symbol: a winged figure in white and gold
      sphere(x, y, z1 + .17, .19, top, 'solid');
      sphere(x + .13, y - .05, z1 + .34, .11, [236, 200, 110], 'solid');
      sphere(x - .11, y + .08, z1 + .31, .1, WHITE, 'solid');
    }
  }
  // a Passion tower: straighter, more austere, with a mosaic tip
  function passionTower(x, y, zTop, seed) {
    const rS = ramp([210, 194, 164]), rD = ramp(DARK);
    lathe(x, y, 3.6 * G, zTop - 1.5 * G, t => .44 * G * (1 - .72 * t) + .02, (a, z, t) => {
      const fz = (((z - 3.6) / .4) % 1 + 1) % 1, p = (((a / 6.2832) * 8 + (z * .5)) % 1 + 1) % 1;
      if (t < .9 && p > .3 && p < .6 && fz > .2 && fz < .75) return [rD, -.2];
      return [rS, (noise(a * 3 + seed, z * 2) - .5) * .5];
    });
    pinnacle(x, y, zTop - 1.5 * G, seed + 7);
  }
  // the Nativity façade between the towers: three portals under sculpted gables, the cypress of the Tree of Life
  function nativity() {
    const rS = ramp(SAND), rD = ramp([60, 48, 46]), rH = ramp([226, 200, 160]), rBz = ramp([96, 124, 86]);
    face('y', FY - .2 * G, CX - 2.9 * G, CX + 2.9 * G, 0, 5.4 * G, (a, zr) => {
      const u = (a - CX) / G, au = Math.abs(u), z = zr / G;
      const gableC = 5.2 - au * 2.6, gableS = 3.7 - Math.abs(au - 1.68) * 2.4;
      if (au < .5) { // the portal of Charity: a tall parabolic opening, bronze doors, a gable climbing to the cypress
        const arch = 3.0 - (u / .5) ** 2 * 1.3;
        if (z < arch) {
          if (z < 1.15 && au < .3) return [rBz, ((au * 14) | 0) % 2 ? .2 : -.2];
          if (z < 1.25) return [rS, .5];
          return [z < arch - .12 ? (fbm(a * 4, z * 4) > .55 ? rH : rD) : rS, (fbm(a * 5, z * 3) - .5) * 1.2 + (z > arch - .12 ? .6 : 0)];
        }
        if (z < gableC) return [rS, meltTex(a, z) + (z > gableC - .2 ? .8 : 0)];
        return null;
      }
      if (au > 1.22 && au < 2.14) { // the portals of Hope and Faith
        const v = (au - 1.68) / .46, arch = 2.3 - v * v * .9;
        if (z < arch) {
          if (z < .95 && Math.abs(v) < .6) return [rD, -.4];
          return [z < arch - .1 ? (fbm(a * 4, z * 4) > .55 ? rH : rD) : rS, (fbm(a * 5, z * 3) - .5) * 1.2 + (z > arch - .1 ? .6 : 0)];
        }
        if (z < Math.max(gableS, 3.5)) return [rS, meltTex(a, z) + (Math.abs(z - gableS) < .16 ? .8 : 0)];
        return null;
      }
      if (z < 3.5 && au < 2.9) return [rS, meltTex(a, z)];
      return null;
    });
    // stalactites and figures along the gables
    for (let k = 0; k < 46; k++) {
      const u = (hash(k, 3) - .5) * 5.2, au = Math.abs(u), zz = (au < .5 ? 5.2 - au * 2.6 : 3.7 - Math.abs(au - 1.68) * 2.4) * G;
      if (zz < 2.6 * G || (au > .5 && au < 1.22)) continue;
      sphere(CX + u * G, FY - .1 * G, zz - .05, .07 + hash(k, 4) * .06, hash(k, 5) > .5 ? [226, 198, 156] : SAND, 'solid');
    }
    TWX.forEach((dx, i) => bellTower(CX + dx * G, FY - .55 * G, towerTop(i), i * 13));
    // the cypress: dark green ceramic, with white doves
    const cy = FY - .3 * G;
    lathe(CX, cy, 5.0 * G, 6.8 * G, t => .44 * G * Math.pow(1 - t, .9) * (t < .08 ? t / .08 : 1) + .02, (a, z) => [ramp([56, 116, 72]), (hash(Math.floor(a * 7), Math.floor(z * 9)) - .5) * .9 + (((a * 7 + z * 9) | 0) % 2 ? .2 : -.2)]);
    for (let k = 0; k < 10; k++) { const a = hash(k, 9) * 6.283, t = hash(k, 10); sphere(CX + Math.cos(a) * .4 * G * (1 - t), cy + Math.sin(a) * .4 * G * (1 - t) + .05, (5.15 + t * 1.45) * G, .055, WHITE, 'solid'); }
    sphere(CX, cy, 6.9 * G, .08, [196, 52, 48], 'solid');
  }
  function basilica() {
    const rS = ramp(NEW);
    // the transept to the Nativity façade, the nave towards the unfinished Glory façade, the apse behind
    box(CX - 1.6 * G, CY - 3.0 * G, 0, CX + 1.6 * G, FY - .45 * G, 4.8 * G, [214, 196, 168], { tex: meltTex, noTop: true });
    gable(CX - 1.6 * G, CY - 3.0 * G, CX + 1.6 * G, FY - .45 * G, 4.8 * G, 1.3 * G, 'y', [218, 204, 180]);
    // the nave's side wall: tall windows between buttresses, each buttress crowned with a basket of fruit
    const ny = CY + 2.25 * G, nx0 = CX + 1.6 * G, nx1 = NAVE_END, zw = 4.6 * G;
    box(nx0, CY - 2.25 * G, 0, nx1, ny, zw, NEW, { noTop: true });
    face('y', ny, nx0, nx1, 0, zw, (a, z) => {
      const b = (((a - nx0) / (.88 * G)) % 1 + 1) % 1, zn = z / G;
      if (b < .2) return [rS, .4 + (zn > 4.2 ? .3 : 0)];
      if (zn > .8 && zn < 4.0 && b > .32 && b < .9) {
        const arch = 3.4 + Math.sqrt(Math.max(0, 1 - ((b - .61) / .29) ** 2)) * .55;
        if (zn < arch) return [ramp([[74, 120, 150], [150, 70, 60], [90, 140, 90], [210, 170, 70]][(hash(Math.floor(a * 6), Math.floor(z * 5)) * 4) | 0]), -.4, E.glass, K.GLASS];
      }
      return [rS, (noise(a * 2, z * 2) - .5) * .4];
    });
    for (let x = nx0 + .1; x < nx1; x += .88 * G) {
      box(x - .13, ny, 0, x + .13, ny + .3, zw + .3, NEW);
      const fruit = [[214, 120, 40], [130, 60, 110], [196, 50, 50], [236, 196, 70], [90, 150, 70]][((((x * 3) | 0) % 5) + 5) % 5];
      revolve(x, ny + .15, [[zw + .3, .15], [zw + .45, .19], [zw + .5, .1]], [236, 232, 220]);
      for (let k = 0; k < 4; k++) sphere(x + (k % 2 - .5) * .11, ny + .15 + ((k >> 1) - .5) * .11, zw + .58 + (k > 1 ? .06 : 0), .09, fruit, 'solid');
      sphere(x, ny + .15, zw + .74, .08, fruit, 'solid');
    }
    KIT.gable(nx0, CY - 2.25 * G, nx1, ny, zw, 1.5 * G, 'x', [226, 214, 192], { tex: (a, v) => ((((a / .5) % 1) + 1) % 1 < .14 ? -.6 : 0) + (((v / .4) % 1) < .1 ? -.3 : 0), over: .15, wall: NEW });
    for (let x = nx0 + .5; x < nx1 - .3; x += 1.1) { lathe(x, CY, zw + 1.3 * G, zw + 2.0 * G, t => .2 * (1 - t) + .02, () => [rS, .3]); sphere(x, CY, zw + 2.05 * G, .06, [236, 196, 70], 'solid'); }
    // the Glory end: the building site, under scaffolding
    face('x', nx1, CY - 2.25 * G, ny, 0, 5.4 * G, (a, z) => {
      const scaff = ((((a - CY) / .45) % 1 + 1) % 1) < .1 || (((z / .5) % 1 + 1) % 1) < .08;
      return scaff ? [ramp([214, 190, 90]), .2] : [ramp([168, 166, 160]), (hash(Math.floor(a * 3), Math.floor(z * 3)) - .5) * .5];
    });
    // the apse and the Passion façade's towers behind the crossing
    const ax = CX - 2.4 * G;
    lathe(ax, CY, 0, 5.0 * G, t => 2.0 * G * (1 - .15 * t), (a, z) => [ramp([214, 198, 170]), (((a * 6 / 6.283) % 1 + 1) % 1 < .15 ? .5 : 0) + (noise(a * 3, z * 2) - .5) * .5]);
    for (let k = 0; k < 7; k++) { const a = Math.PI * (.5 + k / 6), px = ax + Math.cos(a) * 2.1 * G, py = CY + Math.sin(a) * 2.1 * G; lathe(px, py, 4.6 * G, 6.4 * G, t => .22 * G * (1 - t), () => [rS, 0]); }
    TWX.forEach((dx, i) => passionTower(CX + dx * G, CY - 3.5 * G, (i === 0 || i === 3 ? 10.4 : 11.2) * G, i * 5));
    // the central towers: the Evangelists round the tower of Jesus, Mary's over the apse
    centralTower(CX - 2.6 * G, CY, 4.6 * G, 13.4 * G, .62 * G, 'star', 3);
    const symbols = [[236, 200, 110], WHITE, [236, 200, 110], WHITE];
    [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]].forEach(([dx, dy], i) => centralTower(CX + dx * G, CY + dy * G, 4.6 * G, 13.3 * G, .5 * G, symbols[i], i));
    centralTower(CX, CY, 4.8 * G, 16.6 * G, 1.05 * G, 'cross', 9);
    nativity();
  }
  // a tile-roof gable (KIT.gable with an end wall)
  function gable(x0, y0, x1, y1, z0, rise, axis, color) { KIT.gable(x0, y0, x1, y1, z0, rise, axis, color, { tex: 'slate', over: .15, wall: color }); }

  /* ---------- the cranes ---------- */
  const CRANES = [
    { x: -2.0, y: -8.0, h: 20.6, jib: 8.6, cj: 3.0, col: [236, 186, 46], a0: 2.6, sp: .045, ph: 0 },
    { x: -11.0, y: -4.4, h: 16.4, jib: 7.0, cj: 2.6, col: [214, 64, 52], a0: -.9, sp: .06, ph: 2 },
  ];
  function craneMast(c) {
    const rc = ramp(c.col), w = .2, st = .5;
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) line([c.x + sx * w, c.y + sy * w, 0], [c.x + sx * w, c.y + sy * w, c.h], rc[sx > 0 || sy > 0 ? 3 : 2]);
    for (let z = 0; z < c.h; z += st) {
      line([c.x - w, c.y + w, z], [c.x + w, c.y + w, z + st], rc[3]);
      line([c.x + w, c.y - w, z], [c.x + w, c.y + w, z + st], rc[2]);
      line([c.x - w, c.y + w, z], [c.x + w, c.y + w, z], rc[2]);
      line([c.x + w, c.y - w, z], [c.x + w, c.y + w, z], rc[1]);
    }
    box(c.x - .45, c.y - .45, 0, c.x + .45, c.y + .45, .3, [150, 150, 146]);
  }
  // the parts that turn: slewing ring, cab, apex, jib, counter-jib with its weights, ties, trolley and hook
  function craneTop(c, ang, hookDrop) {
    const rc = ramp(c.col), ca = Math.cos(ang), sa = Math.sin(ang), z = c.h, px = -sa, py = ca;
    const J = (d, dz = 0, s = 0) => [c.x + ca * d + px * s, c.y + sa * d + py * s, z + dz];
    // jib: a triangular lattice
    const n = Math.round(c.jib / .45);
    for (let k = 0; k < n; k++) {
      const d0 = .3 + k * .45, d1 = d0 + .45;
      line(J(d0, 0, -.16), J(d1, 0, -.16), rc[3], K.ACTOR); line(J(d0, 0, .16), J(d1, 0, .16), rc[2], K.ACTOR);
      line(J(d0, .32, 0), J(d1, .32, 0), rc[3], K.ACTOR);
      line(J(d0, 0, k % 2 ? -.16 : .16), J(d1, .32, 0), rc[2], K.ACTOR);
    }
    // counter-jib and the concrete weights
    line(J(0, .1, -.14), J(-c.cj, .1, -.14), rc[2], K.ACTOR); line(J(0, .1, .14), J(-c.cj, .1, .14), rc[2], K.ACTOR);
    for (let k = 0; k < 3; k++) { const p = J(-c.cj + .25 + k * .22); box(p[0] - .12, p[1] - .12, z - .35, p[0] + .12, p[1] + .12, z + .15, [176, 174, 168], { k: K.ACTOR }); }
    // the apex and its ties
    const apex = [c.x, c.y, z + 1.7];
    line([c.x, c.y, z], apex, rc[3], K.ACTOR);
    line(apex, J(c.jib * .7, .32), rgb(70, 70, 76), K.ACTOR); line(apex, J(-c.cj + .2, .1), rgb(70, 70, 76), K.ACTOR);
    box(c.x - .2 + ca * .3, c.y - .2 + sa * .3, z - .45, c.x + .2 + ca * .3, c.y + .2 + sa * .3, z - .05, [236, 236, 230], { k: K.ACTOR });
    // trolley and hook
    const td = c.jib * .55 + Math.sin(c.ph + ang * 3) * c.jib * .2, tp = J(td);
    line(tp, [tp[0], tp[1], z - hookDrop], rgb(50, 50, 56), K.ACTOR);
    sphere(tp[0], tp[1], z - hookDrop - .06, .07, [236, 200, 60], 'solid');
    // aviation lights at the tips, blinking after dark
    return [J(c.jib), apex];
  }

  /* ======================================================================
     the Eixample
     ====================================================================== */
  // a block's street faces: +y front, the cut corner, +x side
  function chamferPath(x0, y0, x1, y1, c) {
    return mkPath([
      { x0, y0: y1, x1: x1 - c, y1, nx: 0, ny: 1 },
      { x0: x1 - c, y0: y1, x1, y1: y1 - c, nx: Math.SQRT1_2, ny: Math.SQRT1_2 },
      { x0: x1, y0: y1 - c, x1, y1: y0, nx: 1, ny: 0 },
    ]);
  }
  // b: { x0, y0, x1, y1, c, wall, shutter, floors, turret, tribune, shops }
  function eixample(b) {
    const fp = chamferPath(b.x0, b.y0, b.x1, b.y1, b.c), fl = b.floors || 5, gz = 1.35, fh = .92, top = gz + fl * fh + .25;
    const rW = ramp(b.wall), rT = ramp(b.trim || [240, 232, 214]), rSh = ramp(b.shutter || [62, 104, 76]), rG = ramp([92, 104, 124]), rDk = ramp([46, 42, 48]);
    const bays = [];
    for (const g of fp.segs) { const n = Math.max(1, Math.round(g.len / .95)); for (let k = 0; k < n; k++) bays.push({ s: g.s0 + (k + .5) * g.len / n, g, w: g.len / n }); }
    const wins = new Map();
    const winE = (k, f) => { const key = k * 16 + f; if (!wins.has(key)) wins.set(key, emitter([255, 200 + (hash(k, f) * 30 | 0), 130], 'window', { p: .6 })); return wins.get(key); };
    const shopE = emitter([255, 214, 150], 'window', { p: .9 });
    const shopCols = b.shops || [[52, 70, 60], [120, 40, 40], [40, 56, 90], [150, 110, 60]];
    const bayAt = s => { let best = bays[0], bd = 9; for (const q of bays) { const d = Math.abs(s - q.s); if (d < bd) { bd = d; best = q; } } return best; };
    skin(fp, 0, fp.total, 0, top, (s, z) => {
      const q = bayAt(s), k = bays.indexOf(q), u = s - q.s, au = Math.abs(u);
      if (z < gz) { // the ground floor: tall shop openings between stone piers
        if (au < q.w * .38 && z < gz - .18) {
          const rC = ramp(shopCols[k % shopCols.length]);
          if (au > q.w * .33 || z < .08) return [rC, .1];
          if (z > gz - .45) return [rC, (((s * 12) | 0) % 2 && z > gz - .38 && z < gz - .26) ? .9 : -.1];
          return [rG, (z > .9 ? .4 : 0) + (u < 0 ? .2 : 0), shopE, K.GLASS];
        }
        return [rT, (((z / .22) % 1) < .14 ? -.6 : .2)];
      }
      if (z > top - .25) return [rT, z > top - .08 ? .5 : 0];
      const f = Math.floor((z - gz) / fh), zf = z - gz - f * fh, w = .44, wz = .12, wh = f === 0 ? .74 : .66;
      // window with green louvred shutters folded back (or closed on some)
      if (au < w / 2 && zf > wz && zf < wz + wh) {
        if (hash(k, f + 30) < .3) return [rSh, (((zf * 14) | 0) % 2 ? .3 : -.3)];
        if (au > w / 2 - .04 || zf > wz + wh - .04) return [rT, .3];
        return [rG, (zf > wz + wh * .7 ? .5 : 0) + (u < 0 ? .25 : 0), winE(k, f), K.GLASS];
      }
      if (au < w / 2 + .17 && zf > wz && zf < wz + wh && hash(k, f + 30) >= .3) return [rSh, (((zf * 14) | 0) % 2 ? .25 : -.35)];
      if (au < w / 2 + .06 && zf > wz - .03 && zf < wz + wh + .07) return [rT, .35];
      // sgraffito between the windows: a floral band
      if (b.sgraffito && zf > .25 && zf < .65 && au > w / 2 + .22 && (hash(Math.floor(s * 7), Math.floor(z * 7)) > .55)) return [rT, .1];
      return [rW, (noise(s * 1.7, z * 1.7) - .5) * .4];
    });
    // a balcony for every window: a stone slab and an iron railing
    for (let f = 0; f < fl; f++) {
      const z = gz + f * fh + .1;
      ledge(fp, 0, fp.total, gz + f * fh, .05, .06, b.trim || [240, 232, 214], .2);
      for (const q of bays) {
        if (q.g.nx > .5 && q.g.ny > .5 && b.tribune && f < 3) continue;
        const hw = f === 0 ? q.w * .5 : .36;
        ledge(fp, q.s - hw, q.s + hw, z, .28, .07, b.trim || [240, 232, 214], .1);
        railing(fp, q.s - hw, q.s + hw, z, .26, .34);
      }
    }
    ledge(fp, 0, fp.total, top - .25, .14, .1, b.trim || [240, 232, 214], .3);
    // the cut corner: a glazed tribune over three floors, a turret with a tiled dome on top
    const cs = fp.segs[1], cm = cs.s0 + cs.len / 2;
    if (b.tribune) {
      const z0 = gz + .05, z1 = gz + 3 * fh;
      skin(fp, cs.s0 + .1, cs.s0 + cs.len - .1, z0, z1, (s, z) => {
        const zf = (((z - z0) / fh) % 1 + 1) % 1, us = (((s - cs.s0) / .32) % 1 + 1) % 1;
        if (zf < .18 || us < .14) return [rT, zf < .18 ? .4 : .1];
        return [ramp([[120, 170, 150], [200, 120, 90], [100, 130, 180]][((z / .5) | 0) % 3]), .2, E.tribune, K.GLASS];
      }, .35);
      ledge(fp, cs.s0 + .1, cs.s0 + cs.len - .1, z1 + .08, .4, .1, b.trim || [240, 232, 214], .3);
    }
    // the roof terrace: a slab, a balustrade, water tanks, a stair house, washing on a line
    const zt = top;
    for (let x = b.x0; x <= b.x1 + 1e-6; x += PX.step()) for (let y = b.y0; y <= b.y1 + 1e-6; y += PX.step()) {
      if ((x - (b.x1 - b.c)) + (y - b.y1) > 0) continue;
      plotL(x, y, zt, ramp([196, 158, 128]), 3.2 + (((((x / .3) | 0) + ((y / .3) | 0)) & 1) ? .3 : -.1), F.UP, K.SOLID);
    }
    const rB = ramp(b.trim || [240, 232, 214]);
    for (let s = .05; s < fp.total; s += .16) { const [x, y, nx, ny] = fp.at(s); line([x - nx * .05, y - ny * .05, zt], [x - nx * .05, y - ny * .05, zt + .32], rB[ny >= nx ? 3 : 2]); }
    for (let s = 0; s < fp.total; s += PX.step()) { const [x, y, nx, ny] = fp.at(s); plot(x - nx * .05, y - ny * .05, zt + .34, rB[3]); }
    if (b.turret) {
      const [x, y, nx, ny] = fp.at(cm), tx = x - nx * .55, ty = y - ny * .55;
      cylinder(tx, ty, zt, zt + 1.1, .5, b.wall);
      for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283 + .3; const wx = tx + Math.cos(a) * .51, wy = ty + Math.sin(a) * .51; if (Math.cos(a) + Math.sin(a) > 0) withEmit(winE(99, k), () => { for (let z = zt + .35; z < zt + .85; z += PX.step()) plot(wx, wy, z, rG[2], F.ROUND, K.GLASS); }); }
      lathe(tx, ty, zt + 1.1, zt + 2.0, t => .56 * Math.cos(t * Math.PI / 2) ** .8 + .02, (a, z, t) => trenc(a * .55, z, 4, [[60, 130, 110], [90, 160, 120], [236, 196, 70], [60, 130, 110], [240, 236, 226]]));
      revolve(tx, ty, [[zt + 2.0, .06], [zt + 2.45, .03]], [60, 60, 66]);
      sphere(tx, ty, zt + 2.45, .07, [236, 196, 70], 'solid');
    }
    for (const [dx, dy] of b.tanks || []) { cylinder(dx, dy, zt, zt + .55, .28, [214, 214, 206]); }
    if (b.stair) { const [sx, sy] = b.stair; box(sx, sy, zt, sx + .9, sy + .7, zt + .9, b.wall, { top: [196, 158, 128] }); }
    if (b.washing) {
      const [wx, wy] = b.washing;
      line([wx, wy, zt + .7], [wx + 1.6, wy, zt + .7], rgb(200, 200, 200));
      for (let k = 0; k < 5; k++) box(wx + .1 + k * .3, wy - .02, zt + .38 + (k % 2) * .08, wx + .32 + k * .3, wy + .02, zt + .7, [[240, 240, 236], [214, 70, 70], [90, 140, 200], [240, 214, 110], [240, 240, 236]][k]);
    }
    return fp;
  }

  /* ======================================================================
     Park Güell
     ====================================================================== */
  // the serpentine bench: a wavy seat with a curved back, all in trencadís, along the terrace edges
  function benchPath() {
    const pts = [];
    // along the front edge (+y) from left to the corner, then down the side (+x)
    for (let x = TER.x0 + .6; x <= TER.x1 - .5; x += .04) pts.push([x, TER.y1 - .25 - .5 * (1 + Math.sin((x - TER.x0) * 2.2)) * .5]);
    for (let y = TER.y1 - .5; y >= TER.y0 + .5; y -= .04) pts.push([TER.x1 - .25 - .5 * (1 + Math.sin((y - TER.y0) * 2.2 + 1)) * .5, y]);
    return pts;
  }
  function bench() {
    const pts = benchPath(), z = TER.top, st = PX.step();
    let s = 0;
    for (let k = 1; k < pts.length; k++) {
      const [x0, y0] = pts[k - 1], [x1, y1] = pts[k], dl = Math.hypot(x1 - x0, y1 - y0);
      s += dl;
      // outward normal: away from the terrace centre
      let nx = (y1 - y0) / dl, ny = -(x1 - x0) / dl;
      const cx = (TER.x0 + TER.x1) / 2, cy = (TER.y0 + TER.y1) / 2;
      if ((x0 - cx) * nx + (y0 - cy) * ny < 0) { nx = -nx; ny = -ny; }
      // the outer face of the back, curling over at the top; the seat behind it
      for (let h = -.2; h <= .66; h += st) {
        const out = h > .5 ? (h - .5) * .9 : 0;
        const c = trenc(s, h, 1);
        plotL(x0 + nx * out, y0 + ny * out, z + h, c[0], level(nx, ny, h > .5 ? .6 : 0) + c[1] + .3, ny >= nx ? F.LEFT : F.RIGHT, K.SOLID);
      }
      for (let d = .04; d <= .36; d += st) { const c = trenc(s + d, .5, 2); plotL(x0 - nx * d, y0 - ny * d, z + .3, c[0], 3.1 + c[1], F.UP, K.SOLID); }
      const cc = trenc(s, .9, 3);
      plotL(x0 + nx * .15, y0 + ny * .15, z + .69, cc[0], 3.3 + cc[1], F.UP, K.SOLID);
    }
  }
  // the terrace over the hypostyle: a cornice with gargoyle drips, white Doric columns in front of a dark hall
  function hypostyle() {
    const T = TER, rC = ramp([236, 232, 220]), rD = ramp([60, 54, 56]), rR = ramp(RUBBLE);
    // the hall's dark depth, the columns standing before it
    face('x', T.x1 - .35, T.y0 + .3, T.y1 - .3, T.hall, T.top - .32, (a, z) => [rD, (noise(a * 3, z * 3) - .5) * .6]);
    for (let y = T.y0 + .7; y < T.y1 - .4; y += .78) {
      const lean = (y - T.y0 < 1 || T.y1 - y < 1) ? .1 : 0;
      revolve(T.x1 - .1, y, [[T.hall, .2], [T.hall + .12, .2], [T.hall + .14, .16], [T.top - .5, .14], [T.top - .42, .22], [T.top - .34, .22]], [238, 234, 224], { tex: (a, z) => (((a * 2.6) % 1 + 1) % 1 < .25 ? -.3 : 0) });
      void lean;
    }
    // the entablature with its wavy cornice; the rubble wall on the front
    face('x', T.x1, T.y0, T.y1, T.top - .34, T.top, (a, z) => {
      const wave = T.top - .14 + Math.sin(a * 4) * .05;
      if (z > wave) { const c = trenc(a, z, 6, [[240, 236, 226], [236, 232, 214], [226, 196, 120], [130, 170, 200]]); return [c[0], c[1] + .2]; }
      return [rC, .2 + (((a * 1.27) % 1 + 1) % 1 < .1 && z < T.top - .26 ? -.8 : 0)];
    });
    // the front: a portico of leaning rubble columns (like the washerwoman's portico), dark walk behind
    face('y', T.y1 - .45, T.x0, T.x1, 0, T.top - .5, () => [rD, -.3]);
    face('y', T.y1, T.x0, T.x1, 0, T.top, (a, z) => {
      if (z > T.top - .14) { const c = trenc(a, z, 7, [[240, 236, 226], [226, 196, 120], [196, 140, 90]]); return [c[0], c[1]]; }
      const u = ((((a - T.x0) - z * .28) / .82) % 1 + 1) % 1, zz = z / (T.top - .55);
      if (zz < 1 && Math.abs(u - .55) < .3 * Math.sqrt(Math.max(0, 1 - zz ** 3))) return null;
      return [rR, PX.TEX.stone(a, z) * .8 + (noise(a * 2, z * 2) - .5) * .5 + (Math.abs(u - .55) < .36 && zz < 1.05 ? -.3 : 0)];
    });
    face('x', T.x1 - .35, T.y0, T.y0 + .3, 0, T.top, () => [rR, 0]);
    // the hall floor in front of the columns
    slab(T.x1 - .35, T.y0, T.x1 + .05, T.y1, T.hall, [200, 186, 160]);
    face('x', T.x1 + .05, T.y0, T.y1, 0, T.hall, (a, z) => [rR, PX.TEX.stone(a, z) * .8]);
  }
  // the double stair with the salamander on its central landing
  function stairs() {
    const S = STAIR, rS = ramp([196, 178, 150]), rR = ramp(RUBBLE), n = 8, st = PX.step();
    for (let k = 0; k < n; k++) {
      const xa = S.x0 + .4 + k * (S.x1 - S.x0 - .4) / n, xb = xa + (S.x1 - S.x0 - .4) / n, z = TER.hall * (1 - (k + 1) / (n + 1));
      slab(xa, S.y0, xb, S.y1, z, [204, 190, 166]);
      face('x', xb, S.y0, S.y1, 0, z, () => [rS, .3]);
    }
    slab(S.x0, S.y0, S.x0 + .4, S.y1, TER.hall, [204, 190, 166]);
    // the stair's side walls: rubble with a trencadís coping, crenellated
    for (const y of [S.y0, S.y1]) {
      const top = x => TER.hall + .55 - (x - S.x0) / (S.x1 - S.x0) * .5 + ((((x / .45) % 1) + 1) % 1 < .5 ? .12 : 0);
      face('y', y, S.x0, S.x1, 0, 1.6, (a, z) => {
        const tz = top(a);
        if (z > tz) return null;
        if (z > tz - .12) { const c = trenc(a, z, 9); return [c[0], c[1]]; }
        return [rR, PX.TEX.stone(a, z) * .7];
      });
      box(S.x0, y - .18, 0, S.x1, y, .02, RUBBLE);
    }
    // the central divider: a grotto with the salamander climbing over it
    const my = (S.y0 + S.y1) / 2;
    box(S.x0 + 1.0, my - .34, 0, S.x1 - .5, my + .34, .45, RUBBLE, { tex: 'stone' });
  }
  // the salamander: a curving body of spheres in trencadís, head down the stair, a spout in its mouth
  function salamander() {
    const S = STAIR, my = (S.y0 + S.y1) / 2, PAL = [[74, 160, 90], [240, 200, 60], [60, 120, 196], [226, 120, 50], [84, 172, 160]];
    const body = [];
    for (let k = 0; k <= 18; k++) {
      const t = k / 18, x = S.x0 + 1.3 + t * 1.5, y = my + Math.sin(t * 5.2) * .16, z = .5 + Math.sin(t * Math.PI) * .12 + (1 - t) * .08;
      body.push([x, y, z, .19 * (1 - Math.abs(t - .45) * 1.2) + .06]);
    }
    body.forEach(([x, y, z, r], k) => sphere(x, y, z, r, PAL[(hash(k, 3) * PAL.length) | 0], 'solid'));
    // tail curling back, legs, the head and the open mouth
    for (let k = 0; k < 8; k++) { const t = k / 7; sphere(S.x0 + 1.3 - t * .4, my + .1 + Math.sin(t * 3) * .2, .5 + t * .1, .07 - t * .03, PAL[k % 5], 'solid'); }
    for (const [t, sd] of [[.25, 1], [.25, -1], [.7, 1], [.7, -1]]) { const b = body[Math.round(t * 18)]; capsule([b[0], b[1], b[2]], [b[0] + .08, b[1] + sd * .3, .45], .05, .04, PAL[2]); }
    const hd = body[18];
    sphere(hd[0] + .14, hd[1], hd[2] + .05, .13, PAL[0], 'solid');
    sphere(hd[0] + .2, hd[1] + .07, hd[2] + .12, .035, [30, 30, 34], 'solid');
    revolve(hd[0] + .32, hd[1], [[.35, .12], [.4, .12], [.4, 0]], [150, 190, 200]);
  }
  // the gatehouses: rubble walls, roofs of trencadís, one crowned by a mushroom, one by a checkerboard tower and cross
  function gatehouse(x, y, kind) {
    const rR = ramp(RUBBLE), hw = .9, hd = .75, hgt = 1.9;
    box(x - hd, y - hw, 0, x + hd, y + hw, hgt, RUBBLE, { tex: (a, z) => PX.TEX.stone(a, z) * .7 + (((z / .5) % 1) < .08 ? -.4 : 0), noTop: true });
    // white-framed windows and an oval medallion
    for (const [ax, at, a0] of [['y', y + hw, x], ['x', x + hd, y]]) {
      KIT.paint(ax, at, a0 - .18, a0 + .18, .7, 1.35, [236, 230, 214], (a, z) => (Math.hypot((a - a0) / .18, (z - 1.15) / .2) < 1 || z < 1.15 ? 0 : null), { off: .02 });
      withEmit(emitter([255, 200, 130], 'window', { p: .7 }), () => KIT.paint(ax, at, a0 - .12, a0 + .12, .76, 1.28, [70, 80, 96], (a, z) => (Math.hypot((a - a0) / .12, (z - 1.15) / .14) < 1 || z < 1.15 ? .3 : null), { off: .03, k: K.GLASS }));
    }
    // the roof: a wavy hood of brown-and-cream trencadís
    const RPAL = [[120, 76, 52], [236, 226, 204], [120, 76, 52], [200, 150, 100], [80, 120, 180]];
    lathe(x, y, hgt, hgt + 1.0, t => Math.max(.02, 1.0 * Math.cos(t * Math.PI / 2) ** .7) * (1 + .06 * Math.sin(t * 20)), (a, z, t) => trenc(a * .8, z * 1.2, kind === 'mushroom' ? 11 : 12, RPAL));
    if (kind === 'mushroom') {
      cylinder(x, y, hgt + .7, hgt + 1.6, .14, WHITE);
      lathe(x, y, hgt + 1.5, hgt + 1.95, t => .42 * Math.sqrt(Math.max(0, 1 - t * t)) + .02, (a, z, t) => {
        const spot = hash(Math.floor(a * 3.5), Math.floor(z * 12)) > .72;
        return [ramp(spot ? WHITE : [204, 48, 44]), spot ? .3 : (t < .2 ? -.3 : .1)];
      });
      revolve(x, y, [[hgt + 1.5, .42], [hgt + 1.52, .3]], [236, 226, 204]);
    } else {
      // a slender tower of blue-and-white checkerboard, ending in the four-armed cross
      const tx = x + .25, ty = y - .25;
      lathe(tx, ty, hgt + .4, hgt + 3.1, t => .25 * (1 - .45 * t) + .02, (a, z) => {
        const chk = ((Math.floor(a * 3.2) + Math.floor(z * 4.5)) & 1);
        return [ramp(chk ? [56, 96, 176] : WHITE), chk ? 0 : .2];
      });
      for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { line([tx, ty, hgt + 3.25], [tx + dx * .16, ty + dy * .16, hgt + 3.25], rgb(236, 236, 228)); sphere(tx + dx * .16, ty + dy * .16, hgt + 3.25, .045, WHITE, 'solid'); }
      sphere(tx, ty, hgt + 3.4, .05, WHITE, 'solid');
    }
  }

  /* ======================================================================
     the ground
     ====================================================================== */
  function ground(season) {
    const rAs = ramp(ASPH), rPan = ramp(PANOT), rGrav = ramp([214, 190, 150]), rEarth = ramp([196, 160, 116]), rKerb = ramp([204, 200, 194]);
    const fr = v => ((v % 1) + 1) % 1;
    const GZ = (x, y) => {
      if (x > TER.x0 - .2 && x < TER.x1 && y > TER.y0 && y < TER.y1) return x > TER.x1 - .35 ? TER.hall : TER.top;
      if (inPond(x, y)) return POND.z;
      return 0;
    };
    terrain({
      x0: -14, x1: 14, y0: -14, y1: 14, inside: ISL, h: GZ,
      skirt: { color: [150, 112, 82], lip: [196, 176, 150], bottom: -2.3, fray: true },
      paint(x, y, z, nx, ny, nz, ix, iy) {
        const b = inBlock(x, y);
        if (!b) { // the carriageway: asphalt, lane lines, zebra crossings round the octagon
          PX.TK.k = K.ROAD;
          const zebraX = Math.abs(x - (SX0 - .2)) < .55 || Math.abs(x - (SX1 + .2)) < .55, zebraY = Math.abs(y - (SY0 - .2 + .4)) < .5 || Math.abs(y - (SY1 + .2 - .4)) < .5;
          if (zebraX && y > SY0 + .3 && y < SY1 - .3 && fr(y / .34) < .5) return tone(ramp([236, 234, 228]), 3, ix, iy, .3);
          if (zebraY && x > SX0 + .3 && x < SX1 - .3 && fr(x / .34) < .5) return tone(ramp([236, 234, 228]), 3, ix, iy, .3);
          const inX = x > SX0 && x < SX1, inY = y > SY0 && y < SY1;
          if (!inX && Math.abs(y - (SY0 + SY1) / 2) < .04 && fr(x / 1.1) < .5) return tone(ramp([236, 234, 228]), 3, ix, iy);
          if (!inY && Math.abs(x - (SX0 + SX1) / 2) < .04 && fr(y / 1.1) < .5) return tone(ramp([236, 234, 228]), 3, ix, iy);
          return tone(rAs, 2.55 + (noise(x * 1.3, y * 1.3) - .5) * .5 + (hash(ix, iy) - .5) * .3, ix, iy, .5);
        }
        const ed = edgeDist(x, y, b);
        if (ed < .08) return tone(rKerb, 3.1, ix, iy, .3);
        if (ed < SW && b !== 'C') { // pavement of panots: grey tiles, each with its flower
          PX.TK.k = K.ROAD;
          const tx = fr(x / .34), ty = fr(y / .34), petal = Math.hypot(tx - .5, ty - .5) < .18 && Math.hypot(tx - .5, ty - .5) > .07;
          return tone(rPan, (tx < .07 || ty < .07 ? 2.1 : 2.85) + (petal ? -.45 : 0), ix, iy, .4);
        }
        if (b === 'A') { // the basilica's precinct: pale paving, the pond, a garden strip
          if (inPond(x, y)) { PX.TK.k = K.WATER; const c = [[46, 92, 110], [58, 112, 124], [80, 134, 140], [108, 156, 156]]; return rgb(...c[clamp(Math.floor(1.6 + (noise(x * .8, y * 2) - .5) * 1.4 + PX.bay(ix, iy) * .8), 0, 3)]); }
          if (x > POND.x0 - .25 && x < POND.x1 + .25 && y > POND.y0 - .25 && y < POND.y1 + .25) return tone(rKerb, 2.9, ix, iy, .4);
          if (x < -11.2 || (y > FY + .3 && (x < POND.x0 - .8 || (x > POND.x1 + .8 && x < 0)))) { PX.TK.k = K.GRASS; return tone(ramp([100, 132, 70]), 2.3 + (fbm(x, y) - .5) * 1.2 + (hash(ix, iy) - .5) * .5, ix, iy); }
          return tone(ramp([214, 204, 186]), 2.8 + (fr(x / .7) < .05 || fr(y / .7) < .05 ? -.6 : 0) + (hash(Math.floor(x / .7), Math.floor(y / .7)) - .5) * .4, ix, iy, .4);
        }
        if (b === 'C') { // Park Güell: ochre gravel, the terrace's sand, planting beds
          if (z > 2) return tone(ramp([222, 200, 160]), 2.9 + (hash(ix, iy) - .5) * .6 + (noise(x * 2, y * 2) - .5) * .4, ix, iy, .5);
          if (z > .5) return tone(ramp([200, 186, 160]), 2.8, ix, iy, .4);
          if (ed < .3) return tone(rKerb, 2.9, ix, iy, .4);
          if (fbm(x * .5, y * .5) > .55 && (y > 10.9 || x < -11 || y < 4.6)) { PX.TK.k = K.GRASS; return tone(ramp([110, 128, 74]), 2.2 + (hash(ix, iy) - .5) * .8, ix, iy); }
          return tone(rEarth, 2.7 + (hash(ix, iy) - .5) * .7 + (noise(x, y) - .5) * .4, ix, iy, .5);
        }
        if (b === 'D') { // the plaça: sauló (pale sand) under the trees
          return tone(rGrav, 2.8 + (hash(ix, iy) - .5) * .6 + (noise(x * .7, y * .7) - .5) * .5, ix, iy, .5);
        }
        PX.TK.k = K.ROAD;
        return tone(rPan, 2.8 + (hash(ix, iy) - .5) * .3, ix, iy, .4);
      },
    });
    // the pond's rim
    for (const [ax, at, a0, a1] of [['y', POND.y0, POND.x0, POND.x1], ['x', POND.x0, POND.y0, POND.y1]]) wall(ax, at, a0, a1, POND.z, 0, [200, 194, 184]);
    // the terrace's side retaining wall on the cross street (rubble with a trencadís coping)
  }

  /* ======================================================================
     street things
     ====================================================================== */
  function plane(x, y, season, seed, sc = 1) {
    const leaves = { summer: 'summer', autumn: 'gold', spring: 'spring', winter: null }[season];
    tree(x, y, { scale: sc, leaves: leaves || 'summer', bare: !leaves, seed, h: 2.6, bark: [176, 166, 136], count: 110 });
    if (!leaves) { const rb = ramp([124, 106, 92]); for (let k = 0; k < 8; k++) { const a = hash(k, seed) * 6.283, l = (.6 + hash(k, seed + 1) * .6) * sc, z0 = (2.1 + hash(k, seed + 2) * .6) * sc; line([x, y, z0], [x + Math.cos(a) * l, y + Math.sin(a) * l, z0 + (.8 + hash(k, seed + 3) * .6) * sc], rb[2]); } }
  }
  // a bitter-orange tree: evergreen, with oranges all winter
  function orange(x, y, seed) {
    capsule([x, y, 0], [x, y, 1.0], .1, .08, [110, 86, 64], 'rough');
    for (let k = 0; k < 40; k++) {
      const a = hash(k, seed) * 6.283, d = Math.sqrt(hash(k, seed + 1)) * .75, z = 1.3 + hash(k, seed + 2) * .7 - d * .3;
      const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
      PX.capture = []; sphere(px, py, z, .2 + hash(k, 3) * .1, hash(k, seed + 4) > .3 ? [52, 96, 56] : [86, 130, 66], 'leaf'); KIT.leaves.push({ pix: PX.capture, x: px, y: py, z, k: k + seed }); PX.capture = null;
    }
    for (let k = 0; k < 9; k++) { const a = hash(k, seed + 9) * 6.283, d = .45 + hash(k, seed + 10) * .3; sphere(x + Math.cos(a) * d, y + Math.sin(a) * d, 1.25 + hash(k, seed + 11) * .6, .06, [240, 140, 30], 'solid'); }
  }
  function pine(x, y, z0, seed) { // a stone pine: a tall bare trunk and a flat umbrella crown
    capsule([x, y, z0], [x + .35, y - .1, z0 + 3.0], .14, .09, [126, 90, 70], 'rough');
    for (let k = 0; k < 60; k++) {
      const a = hash(k, seed) * 6.283, d = Math.sqrt(hash(k, seed + 1)) * 1.4, z = z0 + 3.0 + hash(k, seed + 2) * .4 - d * .15;
      const px = x + .35 + Math.cos(a) * d, py = y - .1 + Math.sin(a) * d;
      PX.capture = []; sphere(px, py, z, .24 + hash(k, 3) * .1, hash(k, seed + 4) > .7 ? [96, 124, 70] : [56, 88, 58], 'leaf'); KIT.leaves.push({ pix: PX.capture, x: px, y: py, z, k: k + seed }); PX.capture = null;
    }
  }
  // a parked scooter (moto): two wheels, a seat, a front shield
  function moto(x, y, dir, col, z = 0) {
    for (const d of [-.22, .22]) sphere(x + d * dir, y, z + .1, .09, [30, 30, 34], 'solid');
    capsule([x - .18 * dir, y, z + .24], [x + .08 * dir, y, z + .26], .08, .08, col);
    capsule([x + .2 * dir, y, z + .15], [x + .2 * dir, y, z + .45], .05, .05, col);
    line([x + .2 * dir, y - .12, z + .5], [x + .2 * dir, y + .12, z + .5], rgb(40, 40, 44));
  }
  function bicing(x0, y, n) { // a dock of red city bikes
    box(x0 - .1, y - .05, 0, x0 + n * .32 + .1, y + .05, .1, [120, 120, 126]);
    for (let k = 0; k < n; k++) {
      const x = x0 + .15 + k * .32;
      if (hash(k, 77) < .25) { box(x - .03, y - .03, 0, x + .03, y + .03, .5, [200, 40, 40]); continue; }
      for (const d of [-.17, .17]) { for (let a = 0; a < 6.28; a += .5) plot(x, y + d + Math.cos(a) * .12, .14 + Math.sin(a) * .12, rgb(40, 40, 44)); }
      line([x, y - .17, .14], [x, y + .1, .42], rgb(200, 40, 40)); line([x, y + .17, .14], [x, y - .05, .36], rgb(200, 40, 40));
      line([x, y - .1, .42], [x, y + .12, .42], rgb(200, 40, 40));
      box(x - .05, y - .2, .42, x + .05, y - .1, .46, [40, 40, 44]);
    }
  }

  /* ======================================================================
     the build
     ====================================================================== */
  let pinTips = [];
  function build(look) {
    const season = look.season || 'winter';
    flood = null;
    E = {
      cross: emitter([255, 250, 236], 'lamp'), towerGlow: emitter([255, 214, 150], 'lamp'), glass: emitter([255, 170, 120], 'lamp'),
      tribune: emitter([255, 210, 150], 'window', { p: .9 }), red: emitter([255, 40, 40], 'lamp'), head: emitter([255, 246, 210], 'lamp'),
      tail: emitter([255, 40, 40], 'lamp'), taxiSign: emitter([120, 255, 120], 'lamp'),
    };
    ground(season);

    // the basilica and its cranes
    tagged('sagrada', basilica);
    pinTips = TWX.map((dx, i) => [CX + dx * G, FY - .55 * G, towerTop(i) - .5]);
    tagged('gruas', () => CRANES.forEach(craneMast));
    // floodlights after dark: on the façade and up the towers
    for (const [x, z, r] of [[CX - 1.8, 1.0, 5.6], [CX + 1.8, 1.0, 5.6], [CX, 6.0, 5.4], [CX - 1.7, 9.8, 3.8], [CX + 1.7, 9.8, 3.8]]) light(x, FY + 1.6, z, r, [255, 206, 140], .8);
    light(CX, CY + .4, 14.5, 4.4, [255, 226, 180], .6);
    // palms round the pond, plane trees on the pavements
    for (const x of [-11.6, -.2, 3.0]) plane(x, SY0 - .4, season, (x * 11) | 0, .95);
    for (const x of [10.2, 12.2]) plane(x, SY0 - .4, season, (x * 11) | 0, .9);
    for (const x of [-11.2, -1.6]) plane(x, SY1 + .4, season, (x * 17) | 0, .95);
    for (const y of [-11, -7.8, -4.6]) plane(SX0 - .4, y, season, (y * 5) | 0, .9);
    for (const y of [4.2, 7.4, 10.6]) plane(SX1 + .4, y, season, (y * 9) | 0, .95);
    for (const [x, y] of [[4.0, SY0 - .4], [SX1 + .4, -3.4]]) lamp(x, y, 2.5, { iron: [54, 58, 62], arm: [0, .35] });
    for (const [x, y] of [[SX0 - .4, 3.4], [11.4, SY1 + .4], [-5.2, SY1 + .4]]) lamp(x, y, 2.5, { iron: [54, 58, 62], arm: [0, -.35] });

    // the Eixample: the block with its cut corner at the crossing, a turret and a tribune; another to the right
    tagged('eixample', () => {
      eixample({ x0: 1.2, y0: -6.8, x1: SX0 - SW, y1: SY0 - SW, c: 1.15, wall: [232, 206, 170], trim: [242, 234, 216], shutter: [62, 104, 76], floors: 5, turret: true, tribune: true, sgraffito: true, tanks: [[2.0, -5.6]], stair: [2.4, -4.6], washing: [1.6, -6.2] });
      eixample({ x0: SX1 + SW, y0: -9.4, x1: 12.4, y1: SY0 - SW, c: 1.1, wall: [222, 172, 150], trim: [238, 226, 210], shutter: [110, 70, 52], floors: 5, tanks: [[10.0, -7.6], [10.7, -7.6]], washing: [9.8, -6.2] });
    });
    // parked scooters along the kerb
    for (let k = 0; k < 5; k++) moto(1.0 + k * .45, SY0 - .55, 1, [[200, 40, 40], [236, 236, 230], [40, 60, 120], [60, 60, 66], [236, 196, 60]][k]);
    for (let k = 0; k < 4; k++) moto(SX1 + .55, 4.4 + k * .45, 1, [[60, 60, 66], [236, 236, 230], [200, 40, 40], [90, 140, 90]][k]);

    // Park Güell
    tagged('banc', () => { hypostyle(); bench(); });
    stairs();
    tagged('drac', salamander);
    tagged('pavello', () => { gatehouse(2.9, 5.0, 'mushroom'); gatehouse(2.9, 11.3, 'tower'); });
    // the park's wall along the cross street, its gate between the lodges
    { const rR = ramp(RUBBLE), x = SX0 - SW - .05;
      face('x', x, SY1 + SW + 1.2, 12.0, 0, 1.3, (a, z) => {
        if (a > 6.1 && a < 10.4) return null;
        const tz = 1.05 + Math.sin(a * 2.2) * .12;
        if (z > tz) return null;
        if (z > tz - .2) { const c = trenc(a, z, 15, [[240, 236, 226], [196, 140, 90], [80, 120, 180], [240, 236, 226]]); return [c[0], c[1]]; }
        if (Math.abs(a - 4.6) < .3 && Math.abs(z - .6) < .25) { const c = trenc(a, z, 16); return [c[0], c[1]]; }
        return [rR, PX.TEX.stone(a, z) * .8];
      });
      // the gate: green iron palm leaves
      for (let a = 6.2; a < 10.3; a += .16) line([x, a, 0], [x, a, .9 + Math.sin(a * 6) * .12], ramp([56, 90, 70])[2]);
    }
    for (const [x, y, s] of [[-12.2, 4.4, 1], [-12.7, 8.4, 3]]) palm(x, y, { h: 3.6, lean: [.3, -.2], seed: s });
    pine(-11.2, 5.9, TER.top, 9);
    for (const [x, y, z] of [[-9.0, 7.8, TER.top], [-6.0, 9.2, TER.top], [-.8, 10.7, 0], [1.2, 4.2, 0]]) bush(x, y, .45, [96, 120, 78], (x * 9) | 0, null, z);
    // agaves by the stairs
    for (const [x, y] of [[-.6, 6.7], [-.6, 10.1]]) for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; line([x, y, .05], [x + Math.cos(a) * .35, y + Math.sin(a) * .35, .45 + (k % 2) * .1], ramp([110, 150, 130])[k % 2 ? 3 : 2]); }

    // the plaça: orange trees, a Bicing dock, a bench, a kiosk
    for (const [x, y, s] of [[10.0, 6.4, 1], [11.6, 8.0, 2], [10.2, 9.8, 3]]) orange(x, y, s);
    bicing(9.3, 4.1, 7);
    KIT.bench(11.2, 5.4, 'x', [110, 80, 56]);
    { const x = 12.0, y = 9.6; box(x - .4, y - .35, 0, x + .4, y + .35, 1.2, [52, 70, 64]); box(x - .5, y - .45, 1.2, x + .5, y + .45, 1.3, [40, 56, 50]);
      KIT.paint('y', y + .35, x - .32, x + .32, .3, 1.05, [236, 230, 214], (a, z) => (((a * 5 | 0) + (z * 4 | 0)) % 3 ? (hash(a * 9 | 0, z * 9 | 0) - .5) : null), { off: .02 }); }
  }

  /* ======================================================================
     what moves
     ====================================================================== */
  let walkers = null, traffic = null, boost = -1, lastT = 0, spark = -1;
  function vehicle(x, y, dir, ax, kind, col) {
    // ax 'x': driving along x; 'y': along y
    const L = kind === 'moto' ? .3 : .6, w = .26;
    const A = (u, v) => (ax === 'x' ? [x + u * dir, y + v] : [x + v, y + u * dir]);
    if (kind === 'moto') {
      const p = A(0, 0);
      moto(p[0], p[1], ax === 'x' ? dir : 1, col, 0);
      person(p[0], p[1], .25, { skin: [214, 164, 128], hair: [40, 34, 30], coat: col, legs: [40, 40, 48], hat: [240, 240, 240] }, 0, ax === 'x' ? dir : (dir > 0 ? -1 : 1), { sit: true, still: true, noShadow: true });
      contact(p[0], p[1], 0, 2, 1);
      return;
    }
    const p0 = A(-L, -w), p1 = A(L, w), x0 = Math.min(p0[0], p1[0]), x1 = Math.max(p0[0], p1[0]), y0 = Math.min(p0[1], p1[1]), y1 = Math.max(p0[1], p1[1]);
    contact(x, y, 0, 4, 2);
    const taxi = kind === 'taxi';
    box(x0, y0, .14, x1, y1, .42, taxi ? [36, 36, 40] : col, { k: K.ACTOR, left: taxi ? [232, 196, 50] : null, right: taxi ? [232, 196, 50] : null, top: taxi ? [36, 36, 40] : null });
    const c0 = A(-L * .5, -w + .04), c1 = A(L * .45, w - .04);
    box(Math.min(c0[0], c1[0]), Math.min(c0[1], c1[1]), .42, Math.max(c0[0], c1[0]), Math.max(c0[1], c1[1]), .66, taxi ? [36, 36, 40] : col, { k: K.ACTOR, left: [80, 96, 118], right: [70, 84, 104] });
    if (taxi) { const q = A(0, 0); withEmit(E.taxiSign, () => box(q[0] - .05, q[1] - .05, .66, q[0] + .05, q[1] + .05, .72, [120, 220, 120])); }
    for (const u of [-L * .62, L * .62]) { const q = A(u, w); sphere(q[0], q[1], .13, .11, [30, 30, 34], 'solid'); }
    const hq = A(L, w * .6), tq = A(-L, w * .6);
    withEmit(E.head, () => sphere(hq[0], hq[1], .3, .05, [255, 240, 200], 'solid'));
    withEmit(E.tail, () => sphere(tq[0], tq[1], .3, .05, [220, 40, 40], 'solid'));
  }
  function life(t) {
    if (!walkers) {
      const pa = path([[-12.4, SY0 - .45], [SX0 - .45, SY0 - .45], [SX0 - .45, -11.6]]), pb = path([[-12, SY1 + .45], [SX0 - .45, SY1 + .45], [SX0 - .45, 12]]);
      const pc = path([[SX1 + .45, -10], [SX1 + .45, SY0 - .45], [12.6, SY0 - .45]]), pd = path([[SX1 + .45, 12], [SX1 + .45, SY1 + .45], [12.8, SY1 + .45]]);
      const plaza = path([[-9.6, FY + .5], [-3.2, FY + .5], [-1.5, -1.0]]), park = path([[4.6, 8.4], [-.2, 8.4]]), terrace = path([[-10.6, 9.8, TER.top], [-4.4, 9.6, TER.top], [-4.4, 6.4, TER.top]]);
      walkers = LIFE.crowd([pa, pa, pb, pc, pd, plaza, plaza, park, terrace, terrace], 16, { pace: .42, lane: .4, seed: 34 });
      traffic = [
        { ax: 'x', at: 1.0, dir: -1, v: 1.5, off: 0, kind: 'taxi' }, { ax: 'x', at: 1.45, dir: -1, v: 1.9, off: 9, kind: 'moto', col: [200, 40, 40] },
        { ax: 'x', at: 1.85, dir: 1, v: 1.4, off: 4, kind: 'car', col: [214, 214, 210] }, { ax: 'x', at: 1.85, dir: 1, v: 1.4, off: 19, kind: 'taxi' },
        { ax: 'y', at: 6.35, dir: 1, v: 1.6, off: 3, kind: 'taxi' }, { ax: 'y', at: 7.6, dir: -1, v: 2.0, off: 12, kind: 'moto', col: [236, 236, 230] },
        { ax: 'y', at: 7.6, dir: -1, v: 1.3, off: 22, kind: 'car', col: [60, 84, 130] },
      ];
    }
    lastT = t;
    walkers.draw(t);
    for (const v of traffic) {
      const span = 30, d = ((v.off + t * v.v) % span) - 15, pos = v.dir > 0 ? d : -d;
      const x = v.ax === 'x' ? pos : v.at, y = v.ax === 'x' ? v.at : pos;
      if (!ISL(x + .8, y + .8) || !ISL(x - .8, y - .8) || Math.abs(pos) > 13) continue;
      vehicle(x, y, v.dir, v.ax, v.kind, v.col);
    }
    // the cranes slew slowly (faster after a click)
    const fast = t < boost;
    PX.curTag = tagOf('gruas');
    CRANES.forEach((c, i) => {
      const ang = c.a0 + Math.sin(t * c.sp + c.ph) * .9 + (fast ? Math.sin((t - boost) * 1.4) * 1.2 : 0);
      const [tip, apex] = craneTop(c, ang, 2.2 + Math.sin(t * .3 + i) * 1.2);
      if (WX.V.lamps > .3 && Math.floor(t * 1.2 + i) % 2 === 0) withEmit(E.red, () => { sphere(tip[0], tip[1], tip[2] + .35, .06, [255, 60, 50], 'solid'); sphere(apex[0], apex[1], apex[2] + .05, .06, [255, 60, 50], 'solid'); });
    });
    PX.curTag = 0;
    // the salamander's fountain trickles
    { const S = STAIR, my = (S.y0 + S.y1) / 2, x = S.x0 + 1.3 + 1.5 + .45;
      for (let k = 0; k < 4; k++) { const ph = ((t * 1.6 + k * .25) % 1); project(x + ph * .3, my, .38 - ph * .36); dot(Math.round(P.sx), Math.round(P.sy), P.d + .05, rgb(190, 226, 236)); } }
    // sparks off the pinnacles after a click
    if (t < spark && Math.floor(t * 8) % 2 === 0) for (const [x, y, z] of pinTips) { project(x, y, z); INTERACT.spark(Math.round(P.sx), Math.round(P.sy), 2, [255, 230, 150]); }
  }

  // after dark the basilica is floodlit: its own stone colour, warmed, strongest low on the façade
  let flood = null;
  function overlay(t, out) {
    const V = WX.V, tg = tagOf('sagrada');
    if (!flood) {
      const ids = [], ws = [];
      for (let i = 0; i < W * H; i++) if (RENDER.bTag[i] === tg) { ids.push(i); ws.push(clamp(1.05 - PX.wz[i] / 26, .5, 1)); }
      flood = { ids: Int32Array.from(ids), ws: Float32Array.from(ws) };
    }
    if (V.lamps < .05) return;
    const { ids, ws } = flood, lev = RENDER.lampEmit;
    for (let n = 0; n < ids.length; n++) {
      const i = ids[n];
      if (PX.tag[i] !== tg) continue;
      const e = PX.emit[i];
      if (e && lev[e] > .5) continue;
      const b = RENDER.bPix[i], o = out[i], k = V.lamps * .78 * ws[n];
      const r = Math.min(255, (b & 255) * 1.12 + 18), g = Math.min(255, (b >> 8 & 255) * .94 + 8), bl = (b >> 16 & 255) * .66;
      out[i] = rgb(lerp(o & 255, r, k), lerp(o >> 8 & 255, g, k), lerp(o >> 16 & 255, bl, k));
    }
  }

  CITIES.register({
    landmarks: LMK,
    alt: '巴塞罗那',
    blurb: 'The Sagrada Família over an Eixample crossing: the Nativity façade with its spindle towers, spiral openings and mosaic pinnacles, the taller central towers behind and the cranes that still turn over it. A corner building with its xamfrà, iron balconies and green shutters, taxis and scooters at the octagon; and a corner of Park Güell with the trencadís bench, the salamander on the stairs and the gatehouses.',
    id: 'barcelona', name: 'Barcelona', native: 'Barcelona', country: 'Spain', lat: 41.4036, lon: 2.1744,
    note: 'Sagrada Família · Eixample · Park Güell',
    birds: 'dark', skyTint: [110, 170, 220], nightTint: [40, 50, 110], hazeColor: [230, 214, 190], haze: .1,
    camera: { S: 8.6, cx: 0, cy: 0, lift: 56, near: 13, far: -20 },
    layout: { phoneTop: 29, webLeft: 66, webTop: -1.5 },
    signature: { code: 0, temp: 16, feels: 15, hum: 62, clouds: 8, wind: 3, dir: 200, m: 15 * 60 + 30, rise: 8 * 60 + 10, set: 17 * 60 + 25, note: 'Mediterranean light', season: 'winter' },
    build, life, overlay,
    react(id) {
      if (id === 'sagrada' || id === 'gruas') { boost = lastT + 6; spark = lastT + 2.5; }
      if (id === 'drac') { project(STAIR.x0 + 3.1, (STAIR.y0 + STAIR.y1) / 2, .3); INTERACT.spark(Math.round(P.sx), Math.round(P.sy), 8, [150, 220, 240]); }
    },
  });
})();
