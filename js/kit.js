'use strict';
/* kit.js — the parts every city borrows: windows, doors, roofs, trees, palms, lamps, rocks, people. */
var KIT = (function () {
  const { F, K, ramp, rgb, level, hash, noise, clamp, lerp, plot, plotL, step, wall, box, quad, tri, revolve,
    cylinder, cone, sphere, capsule, line, emitter, withEmit, project, P } = PX;

  /* ---------- light pools (lamps light the ground around them after dark) ---------- */
  const lights = [];
  function light(x, y, z, r, color = [255, 200, 120], strength = 1) { lights.push({ x, y, z, r, color, strength }); }

  /* ---------- facades ---------- */
  // a point on a facade: axis 'y' = the wall at y = at (lit), axis 'x' = the wall at x = at (shaded); off pushes it toward the camera
  const onWall = (axis, at, a, z, off = .02) => (axis === 'y' ? [a, at + off, z] : [at + off, a, z]);
  const faceL = axis => (axis === 'y' ? level(0, 1, 0) : level(1, 0, 0));
  const faceId = axis => (axis === 'y' ? F.LEFT : F.RIGHT);
  // fill a 2D shape on a facade; shape(a, z) returns a ramp level offset or null to skip
  function paint(axis, at, a0, a1, z0, z1, color, shape, o = {}) {
    const rp = ramp(color), s = step(), L0 = faceL(axis) + (o.dL || 0), f = faceId(axis), k = o.k != null ? o.k : PX.curKind;
    for (let a = a0; a <= a1 + 1e-6; a += s) for (let z = z0; z <= z1 + 1e-6; z += s) {
      const v = shape ? shape(a, z) : 0;
      if (v === null || v === undefined || v === false) continue;
      const p = onWall(axis, at, a, z, o.off != null ? o.off : .02);
      plotL(p[0], p[1], p[2], rp, L0 + (v === true ? 0 : v), f, k);
    }
  }
  const GLASS = [62, 70, 88];
  // one window: frame, glass that can light up at night, optional arch ('round' | 'pointed' | 'ogee'), mullions, shutters, sill
  function windowAt(axis, at, ac, z0, w, h, o = {}) {
    const fr = o.frameW != null ? o.frameW : Math.max(.07, .85 / PX.cam.S);
    const frame = o.frame || [236, 230, 216], glass = o.glass || GLASS;
    const top = z0 + h, hw = w / 2;
    const archR = hw;
    const inside = (a, z, pad) => {
      const dx = a - ac;
      if (Math.abs(dx) > hw - pad || z < z0 + pad) return false;
      if (o.arch === 'round' && z > top - archR) { const zz = z - (top - archR); return dx * dx + zz * zz <= (archR - pad) * (archR - pad); }
      if (o.arch === 'pointed' && z > top - archR * 1.2) {
        const zz = z - (top - archR * 1.2), r = archR * 1.25 - pad, l = Math.hypot(dx - (-hw + archR * 1.25), zz), rr = Math.hypot(dx - (hw - archR * 1.25), zz);
        return l <= r && rr <= r;
      }
      if (o.arch === 'ogee' && z > top - archR * 1.3) {
        const t = (z - (top - archR * 1.3)) / (archR * 1.3), lim = hw * (Math.cos(t * Math.PI) * .5 + .5) * (1 - t * .15) - pad;
        return Math.abs(dx) <= Math.max(0, lim);
      }
      return z <= top - pad;
    };
    if (o.frame !== false) paint(axis, at, ac - hw, ac + hw, z0, top, frame, (a, z) => (inside(a, z, 0) ? 0 : null), { off: .025 });
    const id = o.emit === false ? 0 : emitter(o.lit || [255, 204, 128], o.mode || 'window', { p: o.p });
    withEmit(id, () => paint(axis, at, ac - hw, ac + hw, z0, top, glass, (a, z) => {
      if (!inside(a, z, fr)) return null;
      if (o.mullion && (Math.abs(a - ac) < fr * .5 || (o.transom && Math.abs(z - (z0 + h * .62)) < fr * .5))) return null;
      return (z > top - h * .3 ? .5 : 0) + (a - ac < -hw * .3 ? .3 : 0);
    }, { off: .03, k: K.GLASS }));
    if (o.mullion) {
      paint(axis, at, ac - hw, ac + hw, z0, top, frame, (a, z) => (inside(a, z, fr) && (Math.abs(a - ac) < fr * .5 || (o.transom && Math.abs(z - (z0 + h * .62)) < fr * .5)) ? 0 : null), { off: .035 });
    }
    if (o.shutters) {
      const sw = hw * .95, sc = o.shutters;
      for (const side of [-1, 1]) paint(axis, at, ac + side * (hw + sw / 2) - sw / 2, ac + side * (hw + sw / 2) + sw / 2, z0, top - (o.arch ? archR * .6 : 0), sc,
        (a, z) => (((z - z0) / .14 | 0) % 2 ? -.4 : .2), { off: .04 });
    }
    if (o.sill !== false) {
      const sillC = o.sillColor || frame;
      box(...(axis === 'y' ? [ac - hw - .06, at, z0 - .1, ac + hw + .06, at + .14, z0] : [at, ac - hw - .06, z0 - .1, at + .14, ac + hw + .06, z0]), sillC);
    }
    if (o.balcony) balcony(axis, at, ac - hw - .25, ac + hw + .25, z0 - .06, o.balcony);
    return id;
  }
  // a row/grid of windows along a wall
  function windows(axis, at, a0, a1, o) {
    const cols = o.cols, ids = [];
    for (let r = 0; r < (o.rows || 1); r++) for (let c = 0; c < cols; c++) {
      const ac = a0 + (a1 - a0) * (c + .5) / cols;
      if (o.skip && o.skip(r, c)) continue;
      ids.push(windowAt(axis, at, ac, o.z0 + r * o.dz, o.w, o.h, o));
    }
    return ids;
  }
  function door(axis, at, ac, w, h, color = [92, 62, 44], o = {}) {
    const hw = w / 2;
    paint(axis, at, ac - hw - .08, ac + hw + .08, 0, h + .08, o.frame || [214, 204, 186], (a, z) => {
      if (o.arch && z > h - hw) { const d = Math.hypot(a - ac, z - (h - hw)); return d <= hw + .08 ? 0 : null; }
      return 0;
    }, { off: .02 });
    const id = o.lit ? emitter(o.lit, o.mode || 'always') : 0;
    withEmit(id, () => paint(axis, at, ac - hw, ac + hw, 0, h, color, (a, z) => {
      if (o.arch && z > h - hw) { const d = Math.hypot(a - ac, z - (h - hw)); if (d > hw) return null; }
      return (Math.abs(a - ac) < .03 ? -.8 : 0) + (((z * 4) | 0) % 3 === 0 ? -.3 : 0);
    }, { off: .03, k: o.lit ? K.GLASS : PX.curKind }));
  }
  // railing in front of a wall: a rail and balusters as hairlines
  function balcony(axis, at, a0, a1, z, color = [60, 58, 62], depth = .35) {
    const c = ramp(color);
    box(...(axis === 'y' ? [a0, at, z - .08, a1, at + depth, z] : [at, a0, z - .08, at + depth, a1, z]), [190, 184, 172]);
    const front = at + depth;
    for (let a = a0; a <= a1 + 1e-6; a += .16) line(onWall(axis, front, a, z, 0), onWall(axis, front, a, z + .5, 0), c[1]);
    line(onWall(axis, front, a0, z + .52, 0), onWall(axis, front, a1, z + .52, 0), c[2]);
    if (axis === 'y') { line([a1, at, z + .52], [a1, front, z + .52], c[1]); }
    else { line([at, a1, z + .52], [front, a1, z + .52], c[1]); }
  }
  function awning(axis, at, a0, a1, z, colors, depth = .7, drop = .45) {
    const n = Math.max(2, Math.round((a1 - a0) / .32));
    for (let k = 0; k < n; k++) {
      const s0 = a0 + (a1 - a0) * k / n, w = (a1 - a0) / n, col = colors[k % colors.length];
      const p0 = onWall(axis, at, s0, z, 0);
      const U = axis === 'y' ? [w, 0, 0] : [0, w, 0], V = axis === 'y' ? [0, depth, -drop] : [depth, 0, -drop];
      quad(p0, U, V, col, { k: K.SOLID });
      const fp = onWall(axis, at + depth, s0, z - drop, 0);
      quad(fp, U, [0, 0, -.16], col, { L: faceL(axis) - .3 });
    }
  }

  /* ---------- roofs ---------- */
  // ridge along 'x' (slopes face -y and +y) or along 'y' (slopes face -x and +x); gable triangle on the visible end
  function gable(x0, y0, x1, y1, z0, rise, axis, color, o = {}) {
    const ov = o.over != null ? o.over : .25, tex = o.tex || 'tile', end = o.end || o.wall, rk = PX.curKind === K.SOLID ? K.ROOF : PX.curKind;
    if (axis === 'x') {
      const ym = (y0 + y1) / 2, X0 = x0 - ov, X1 = x1 + ov;
      quad([X0, y0 - ov, z0 - ov * rise / (ym - y0)], [X1 - X0, 0, 0], [0, ym - y0 + ov, rise + ov * rise / (ym - y0)], color, { tex, k: rk });
      quad([X0, y1 + ov, z0 - ov * rise / (ym - y0)], [X1 - X0, 0, 0], [0, -(y1 - ym + ov), rise + ov * rise / (ym - y0)], color, { tex, k: rk });
      if (end) tri([x1, y0, z0], [x1, y1, z0], [x1, ym, z0 + rise], end, { L: level(1, 0, 0), tex: o.endTex, f: F.RIGHT });
      // a darker fascia under the eave lip
      line([X1, y0 - ov, z0 - ov * rise / (ym - y0)], [X1, ym, z0 + rise], ramp(color)[0]);
      line([X1, y1 + ov, z0 - ov * rise / (ym - y0)], [X1, ym, z0 + rise], ramp(color)[0]);
    } else {
      const xm = (x0 + x1) / 2, Y0 = y0 - ov, Y1 = y1 + ov;
      quad([x0 - ov, Y0, z0 - ov * rise / (xm - x0)], [0, Y1 - Y0, 0], [xm - x0 + ov, 0, rise + ov * rise / (xm - x0)], color, { tex, k: rk });
      quad([x1 + ov, Y0, z0 - ov * rise / (xm - x0)], [0, Y1 - Y0, 0], [-(x1 - xm + ov), 0, rise + ov * rise / (xm - x0)], color, { tex, k: rk });
      if (end) tri([x0, y1, z0], [x1, y1, z0], [xm, y1, z0 + rise], end, { L: level(0, 1, 0), tex: o.endTex, f: F.LEFT });
      line([x0 - ov, Y1, z0 - ov * rise / (xm - x0)], [xm, Y1, z0 + rise], ramp(color)[0]);
      line([x1 + ov, Y1, z0 - ov * rise / (xm - x0)], [xm, Y1, z0 + rise], ramp(color)[0]);
    }
  }
  // four slopes to a point (or to a short ridge when the footprint is long)
  function hip(x0, y0, x1, y1, z0, rise, color, o = {}) {
    const ov = o.over != null ? o.over : .2, X0 = x0 - ov, Y0 = y0 - ov, X1 = x1 + ov, Y1 = y1 + ov;
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hx = (X1 - X0) / 2, hy = (Y1 - Y0) / 2, m = Math.min(hx, hy);
    const ra = [cx - (hx - m), cy - (hy - m), z0 + rise], rb = [cx + (hx - m), cy + (hy - m), z0 + rise];
    const tex = o.tex || 'tile', k = PX.curKind === K.SOLID ? K.ROOF : PX.curKind;
    const zz = z0 - ov * .4;
    tri([X0, Y1, zz], [X1, Y1, zz], rb, color, { tex, k }); tri([X0, Y1, zz], rb, ra, color, { tex, k });
    tri([X1, Y0, zz], [X1, Y1, zz], rb, color, { tex, k }); tri([X1, Y0, zz], rb, ra, color, { tex, k });
    tri([X0, Y0, zz], [X1, Y0, zz], ra, color, { tex, k }); tri([X0, Y0, zz], [X0, Y1, zz], ra, color, { tex, k });
  }
  const pyramidRoof = (x0, y0, x1, y1, z0, rise, color, o = {}) => hip(x0, y0, x1, y1, z0, rise, color, { over: 0, ...o });
  function parapet(x0, y0, x1, y1, z, h, color, t = .14) {
    box(x0, y1 - t, z, x1, y1, z + h, color); box(x1 - t, y0, z, x1, y1, z + h, color);
    box(x0, y0, z, x1, y0 + t, z + h, color); box(x0, y0, z, x0 + t, y1, z + h, color);
  }
  // a simple house: walls, a roof, windows on the two visible walls
  function house(x0, y0, x1, y1, h, o = {}) {
    const wallC = o.wall || [226, 214, 190];
    box(x0, y0, 0, x1, y1, h, wallC, { tex: o.tex || 'plaster', noTop: !!o.roof && o.roof !== 'flat' });
    if (o.win !== false) {
      const wo = { w: .5, h: .75, frame: o.frame, shutters: o.shutters, arch: o.arch, ...(o.winOpts || {}) };
      const floors = Math.max(1, Math.floor((h - .4) / 1.4));
      windows('y', y1, x0 + .2, x1 - .2, { cols: Math.max(1, Math.round((x1 - x0) / 1.25)), rows: floors, z0: .9, dz: 1.35, ...wo, skip: o.skipY });
      windows('x', x1, y0 + .2, y1 - .2, { cols: Math.max(1, Math.round((y1 - y0) / 1.25)), rows: floors, z0: .9, dz: 1.35, ...wo, skip: o.skipX });
    }
    if (o.roof === 'gable' || o.roof == null) gable(x0, y0, x1, y1, h, o.rise || 1.4, o.axis || 'x', o.roofColor || [176, 88, 62], { wall: wallC, tex: o.roofTex });
    else if (o.roof === 'hip') hip(x0, y0, x1, y1, h, o.rise || 1.1, o.roofColor || [176, 88, 62], { tex: o.roofTex });
    else if (o.roof === 'flat' && o.parapet) parapet(x0, y0, x1, y1, h, o.parapet, wallC);
  }

  /* ---------- plants ---------- */
  const leaves = []; // captured clusters that sway every frame: {pix:[i,d,c,...], x, y, z, k}
  const LEAF_SETS = {
    summer: [[46, 78, 56], [84, 120, 70], [138, 160, 92]],
    autumn: [[150, 62, 40], [204, 112, 44], [236, 178, 70]],
    maple: [[150, 34, 36], [204, 62, 44], [240, 128, 66]],
    gold: [[176, 120, 40], [222, 170, 60], [246, 214, 110]],
    spring: [[86, 126, 72], [150, 178, 96], [242, 190, 204]],
    olive: [[70, 92, 70], [112, 132, 92], [164, 174, 128]],
    bare: [[96, 76, 62], [120, 94, 72], [140, 110, 84]],
    tropic: [[30, 84, 56], [56, 124, 60], [118, 164, 70]],
  };
  function captureCluster(fn, x, y, z, k) {
    PX.capture = [];
    fn();
    leaves.push({ pix: PX.capture, x, y, z, k });
    PX.capture = null;
  }
  // a round-crowned tree; sway: the crown is redrawn every frame with a small wind offset
  function tree(x, y, o = {}) {
    const sc = o.scale || 1, set = LEAF_SETS[o.leaves || 'summer'], seed = o.seed || 0, bark = o.bark || [88, 70, 58];
    const h = (o.h || 2.4) * sc, z0 = o.z || 0; // o.z: the ground height it stands on
    capsule([x, y, z0], [x + .15 * sc, y, z0 + h], .2 * sc, .12 * sc, bark, 'rough');
    capsule([x + .1 * sc, y, z0 + h * .7], [x - .7 * sc, y - .3 * sc, z0 + h + .7 * sc], .1 * sc, .07 * sc, bark, 'rough');
    capsule([x + .1 * sc, y, z0 + h * .75], [x + .8 * sc, y + .4 * sc, z0 + h + .8 * sc], .1 * sc, .07 * sc, bark, 'rough');
    if (o.bare) return;
    const count = o.count || 140, spread = (o.spread || 1.35) * sc, cz = z0 + h + .9 * sc;
    for (let n = 0; n < count; n++) {
      const kk = n + seed * 1000, a = hash(kk, 7) * 6.283, t = hash(kk, 8) * 2 - 1, d = Math.cbrt(hash(kk, 9)) * spread;
      const flat = Math.sqrt(1 - t * t), rx = Math.cos(a) * flat * d, ry = Math.sin(a) * flat * d, rz = t * d * (o.tall || .8);
      const tone = hash(kk, 10) + rz / spread * .35 - (rx + ry) / spread * .12;
      const leaf = tone > .74 ? set[2] : tone > .32 ? set[1] : set[0];
      captureCluster(() => sphere(x + rx, y + ry, cz + rz, (.22 + hash(kk, 11) * .2) * sc, leaf, 'leaf'), x + rx, y + ry, cz + rz, kk);
    }
  }
  // a tall narrow cypress / poplar
  function cypress(x, y, h = 4, r = .55, color = [52, 78, 56], seed = 0, z0 = 0) {
    capsule([x, y, z0], [x, y, z0 + .5], .1, .09, [80, 64, 52]);
    for (let n = 0; n < 70; n++) {
      const t = hash(n + seed, 3), z = z0 + .4 + t * h, rr = r * Math.sin(Math.min(1, (1 - t) * 1.25 + .05) * Math.PI * .5) * (t < .1 ? .8 : 1);
      const a = hash(n + seed, 4) * 6.283;
      captureCluster(() => sphere(x + Math.cos(a) * rr * .5, y + Math.sin(a) * rr * .5, z, rr * (.6 + hash(n, 5) * .4), hash(n, 6) > .7 ? [86, 112, 72] : color, 'leaf'), x, y, z, n + seed);
    }
  }
  // a fir: stacked drooping tiers
  function fir(x, y, h = 4.5, r = 1.4, color = [40, 74, 58], seed = 0, z0 = 0) {
    capsule([x, y, z0], [x, y, z0 + .8], .16, .12, [84, 62, 50]);
    const tiers = 6;
    for (let t = 0; t < tiers; t++) {
      const zt = z0 + .6 + t * (h - .8) / tiers, rr = r * (1 - t / tiers) + .15;
      for (let n = 0; n < 26; n++) {
        const a = n / 26 * 6.283 + t, d = rr * (.4 + hash(n, t + seed) * .6);
        captureCluster(() => sphere(x + Math.cos(a) * d, y + Math.sin(a) * d, zt + (rr - d) * .5, .22 + hash(n + seed, t) * .1, hash(n, t * 3) > .7 ? [76, 108, 76] : color, 'leaf'), x, y, zt, n + t * 31 + seed);
      }
    }
    sphere(x, y, z0 + h, .14, color, 'leaf');
  }
  // a palm: a curved ringed trunk and arching fronds of small leaflets (the fronds sway)
  function palm(x, y, o = {}) {
    const h = o.h || 4.2, lean = o.lean || [.6, .2], seed = o.seed || 0, z0 = o.z || 0;
    const pt = t => [x + lean[0] * t * t, y + lean[1] * t * t, z0 + h * t];
    for (let k = 0; k < 24; k++) {
      const a = pt(k / 24), b = pt((k + 1) / 24);
      capsule(a, b, .16 - k * .002, .15 - k * .002, (k % 3 === 0) ? [104, 84, 66] : [138, 112, 86], 'solid');
    }
    const top = pt(1), fronds = o.fronds || 9, greens = LEAF_SETS.tropic;
    for (let f = 0; f < fronds; f++) {
      const a = f / fronds * 6.283 + seed, len = 1.8 + hash(f, seed + 3) * .6;
      for (let q = 1; q <= 14; q++) {
        const t = q / 14, rr = len * t, droop = Math.sin(t * Math.PI * .5) * .5 - t * t * 1.5;
        const px = top[0] + Math.cos(a) * rr, py = top[1] + Math.sin(a) * rr, pz = top[2] + .35 + droop;
        captureCluster(() => sphere(px, py, pz, .16 - t * .08, greens[q % 3 === 0 ? 2 : t > .5 ? 1 : (hash(f, q) > .5 ? 1 : 0)], 'leaf'), px, py, pz, f * 31 + q);
        // leaflets hang either side
        if (q % 2 === 0) for (const side of [-1, 1]) {
          const lx = px - Math.sin(a) * .22 * side, ly = py + Math.cos(a) * .22 * side;
          captureCluster(() => sphere(lx, ly, pz - .12, .09, greens[1], 'leaf'), lx, ly, pz, f * 31 + q + side);
        }
      }
    }
    sphere(top[0], top[1], top[2] + .2, .28, [96, 78, 56], 'solid');
  }
  function bush(x, y, r = .6, color = [70, 108, 64], seed = 0, flowers = null, z0 = 0) {
    for (let n = 0; n < 18; n++) {
      const a = hash(n, seed) * 6.283, d = hash(n, seed + 1) * r * .7;
      const fl = flowers && hash(n, seed + 7) > .6;
      sphere(x + Math.cos(a) * d, y + Math.sin(a) * d, z0 + r * .55 + hash(n, seed + 2) * r * .4, r * (.35 + hash(n, seed + 3) * .25), fl ? flowers : color, 'leaf');
    }
  }
  function rock(x, y, r = .8, color = [196, 190, 176], seed = 0, z0 = 0) {
    for (let n = 0; n < 5; n++) {
      const a = hash(n, seed) * 6.283, d = hash(n, seed + 1) * r * .5;
      sphere(x + Math.cos(a) * d, y + Math.sin(a) * d, z0 + r * .35, r * (.45 + hash(n, seed + 2) * .3), color, 'rough');
    }
  }

  /* ---------- street furniture ---------- */
  function lamp(x, y, h = 2.6, o = {}) {
    const iron = o.iron || [52, 52, 58];
    capsule([x, y, 0], [x, y, h], .07, .05, iron, 'solid');
    if (o.arm) capsule([x, y, h], [x + o.arm[0], y + o.arm[1], h + .1], .04, .04, iron, 'solid');
    const lx = x + (o.arm ? o.arm[0] : 0), ly = y + (o.arm ? o.arm[1] : 0);
    const id = emitter(o.lit || [255, 214, 140], 'lamp');
    withEmit(id, () => withKindDo(K.GLASS, () => sphere(lx, ly, h + .1, .17, [236, 224, 190], 'solid')));
    capsule([lx, ly, h + .27], [lx, ly, h + .33], .14, .05, iron, 'solid');
    light(lx, ly, h, o.r || 3.2, o.lit || [255, 200, 120]);
    return id;
  }
  function withKindDo(k, fn) { const was = PX.curKind; PX.curKind = k; fn(); PX.curKind = was; }
  function bench(x, y, axis = 'x', color = [120, 84, 56]) {
    if (axis === 'x') { box(x - .6, y - .18, .34, x + .6, y + .18, .42, color); box(x - .6, y - .22, .42, x + .6, y - .14, .8, color); }
    else { box(x - .18, y - .6, .34, x + .18, y + .6, .42, color); box(x - .22, y - .6, .42, x - .14, y + .6, .8, color); }
  }
  function flag(x, y, z, colors) { // a static flag (cities animate their own if they want)
    capsule([x, y, 0], [x, y, z], .05, .04, [200, 200, 204], 'solid');
  }

  /* ---------- people: little sprites, 7 px tall, drawn in screen space with depth ---------- */
  const SKIN = [[236, 196, 160], [214, 164, 128], [168, 116, 84], [116, 78, 58]];
  const HAIR = [[44, 36, 34], [92, 62, 40], [196, 160, 96], [150, 140, 132], [30, 28, 30]];
  const COATS = [[54, 74, 112], [176, 62, 54], [64, 104, 78], [214, 170, 72], [236, 226, 206], [120, 82, 112], [42, 42, 48], [92, 130, 168], [204, 104, 66]];
  function palette(seed, o = {}) {
    return {
      skin: o.skin || SKIN[(hash(seed, 1) * SKIN.length) | 0], hair: o.hair || HAIR[(hash(seed, 2) * HAIR.length) | 0],
      coat: o.coat || COATS[(hash(seed, 3) * COATS.length) | 0], legs: o.legs || (hash(seed, 4) > .5 ? [44, 48, 64] : [90, 82, 74]),
      hat: o.hat || null, umbrella: o.umbrella || null,
    };
  }
  const dynShadow = new Uint8Array(PX.N);
  function contact(x, y, z, rx = 2, ry = 1) {
    project(x, y, z);
    const cx = Math.round(P.sx), cy = Math.round(P.sy);
    for (let dy = -ry; dy <= ry; dy++) for (let dx = -rx; dx <= rx; dx++) {
      if ((dx * dx) / (rx * rx + .5) + (dy * dy) / (ry * ry + .5) > 1) continue;
      const ix = cx + dx, iy = cy + dy;
      if (ix >= 0 && iy >= 0 && ix < PX.W && iy < PX.H) dynShadow[iy * PX.W + ix] = 1;
    }
  }
  // put one pixel at a screen spot with an explicit depth
  function dot(ix, iy, d, c, k = K.ACTOR) {
    if (ix < 0 || iy < 0 || ix >= PX.W || iy >= PX.H) return;
    const i = iy * PX.W + ix;
    if (d <= PX.zb[i]) return;
    PX.zb[i] = d; PX.pix[i] = c; PX.kind[i] = k; PX.emit[i] = 0; PX.face[i] = F.ROUND; PX.tag[i] = PX.curTag;
  }
  // a walking person; frame advances the stride, dir +1 faces screen-right, -1 screen-left
  function person(x, y, z, pal, frame = 0, dir = 1, o = {}) {
    project(x, y, z);
    const bx = Math.round(P.sx), by = Math.round(P.sy), d = P.d + .05;
    const sk = ramp(pal.skin), co = ramp(pal.coat), lg = ramp(pal.legs), hr = ramp(pal.hair);
    const step2 = o.still ? 0 : frame & 3;
    // legs
    const legA = step2 === 1 || step2 === 3 ? [[0, -1], [0, -2]] : [[-1, -1], [1, -1], [-1, -2], [1, -2]];
    if (o.sit) { dot(bx, by - 1, d, lg[2]); dot(bx + dir, by - 1, d, lg[2]); }
    else for (const [dx, dy] of legA) dot(bx + dx, by + dy, d, lg[dx > 0 ? 1 : 2]);
    const top = o.sit ? by - 2 : by - 3;
    // body: 3 wide, 3 tall, lit on the left
    for (let r = 0; r < 3; r++) for (let c = -1; c <= 1; c++) {
      if (r === 2 && c !== 0 && o.slim) continue;
      dot(bx + c, top - r, d, co[c < 0 ? 4 : c > 0 ? 2 : 3]);
    }
    // arms swing
    if (!o.sit && !o.still && (step2 === 0 || step2 === 2)) { dot(bx - 1 - (step2 === 0 ? 1 : 0) * 0, top, d, co[2]); }
    // head
    dot(bx, top - 3, d, sk[3]); dot(bx + dir, top - 3, d, sk[2]);
    dot(bx, top - 4, d, hr[2]); dot(bx - dir, top - 3, d, hr[1]); dot(bx + dir, top - 4, d, hr[3]);
    if (pal.hat) { const h = ramp(pal.hat); for (let c = -1; c <= 1; c++) dot(bx + c, top - 5, d, h[3]); dot(bx, top - 6, d, h[2]); }
    if (pal.umbrella && o.rain) {
      const u = ramp(pal.umbrella);
      for (let c = -3; c <= 3; c++) dot(bx + c, top - 7 + (Math.abs(c) === 3 ? 1 : 0), d, u[c < 0 ? 4 : c > 1 ? 2 : 3]);
      for (let c = -2; c <= 2; c++) dot(bx + c, top - 8, d, u[c < 0 ? 4 : 3]);
      dot(bx + dir, top - 5, d, rgb(40, 38, 40)); dot(bx + dir, top - 6, d, rgb(40, 38, 40));
    }
    if (!o.noShadow) contact(x, y, z, 2, 1);
  }

  /* ---------- paths for walkers, boats, cars ---------- */
  function path(pts, closed = false) {
    const seg = [];
    let total = 0;
    const n = closed ? pts.length : pts.length - 1;
    for (let k = 0; k < n; k++) {
      const a = pts[k], b = pts[(k + 1) % pts.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      seg.push({ a, b, l, at: total });
      total += l;
    }
    return {
      total, closed,
      at(dist) { // returns [x, y, z, dx, dy]
        let d = closed ? ((dist % total) + total) % total : clamp(dist, 0, total);
        for (const s of seg) if (d <= s.at + s.l || s === seg[seg.length - 1]) {
          const t = s.l ? clamp((d - s.at) / s.l, 0, 1) : 0;
          const z = lerp(s.a[2] || 0, s.b[2] || 0, t);
          return [lerp(s.a[0], s.b[0], t), lerp(s.a[1], s.b[1], t), z, (s.b[0] - s.a[0]) / (s.l || 1), (s.b[1] - s.a[1]) / (s.l || 1)];
        }
        return [pts[0][0], pts[0][1], 0, 1, 0];
      },
      // a ping-pong walk for open paths
      pingpong(dist) {
        const span = total * 2, d = ((dist % span) + span) % span;
        const r = d <= total ? this.at(d) : this.at(span - d);
        if (d > total) { r[3] = -r[3]; r[4] = -r[4]; }
        return r;
      },
    };
  }
  // which way a mover faces on screen: screen x grows with x - y
  const screenDir = (dx, dy) => (dx - dy >= 0 ? 1 : -1);

  function reset() { lights.length = 0; leaves.length = 0; }

  return {
    lights, light, onWall, paint, windowAt, windows, door, balcony, awning, gable, hip, pyramidRoof, parapet, house,
    leaves, LEAF_SETS, tree, cypress, fir, palm, bush, rock, lamp, bench, flag, withKindDo,
    SKIN, HAIR, COATS, palette, person, dot, contact, dynShadow, path, screenDir, reset, GLASS,
  };
})();
