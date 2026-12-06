'use strict';
/* icons.js — weather glyphs drawn as pixel grids, so the controls speak the same language as the posters. */
var ICONS = (function () {
  const G = {
    live: ['.........', '...###...', '..#...#..', '.#.###.#.', '.#.#.#.#.', '.#.###.#.', '..#...#..', '...###...', '.........'],
    clear: ['....#....', '.#.....#.', '...###...', '..#####..', '#.#####.#', '..#####..', '...###...', '.#.....#.', '....#....'],
    partly: ['.#..#....', '...###...', '..#####..', '.##..###.', '..#######', '.########', '#########', '.#######.', '.........'],
    cloudy: ['.........', '...###...', '..#####..', '.#######.', '#########', '#########', '.#######.', '.........', '.........'],
    drizzle: ['...###...', '..#####..', '.#######.', '#########', '.#######.', '.........', '.#..#..#.', '.........', '..#..#..#'],
    rain: ['...###...', '..#####..', '.#######.', '#########', '.#######.', '.#..#..#.', '#..#..#..', '..#..#..#', '.#..#..#.'],
    snow: ['....#....', '.#..#..#.', '..#.#.#..', '...###...', '#########', '...###...', '..#.#.#..', '.#..#..#.', '....#....'],
    fog: ['.........', '.######..', '.........', '..#######', '.........', '#######..', '.........', '..######.', '.........'],
    storm: ['...###...', '..#####..', '.#######.', '#########', '.##.####.', '...##....', '..####...', '....##...', '...##....'],
  };
  function svg(name, size = 18) {
    const g = G[name] || G.clear, n = g.length;
    let d = '';
    for (let y = 0; y < n; y++) for (let x = 0; x < g[y].length; x++) if (g[y][x] === '#') d += 'M' + x + ' ' + y + 'h1v1h-1z';
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + n + ' ' + n + '" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="' + d + '"/></svg>';
  }
  // map a WMO code to a glyph
  function forCode(code) {
    if (code === 0) return 'clear'; if (code <= 2) return 'partly'; if (code === 3) return 'cloudy';
    if (code === 45 || code === 48) return 'fog'; if (code >= 51 && code <= 57) return 'drizzle';
    if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow'; if (code >= 95) return 'storm';
    return 'partly';
  }
  return { svg, forCode, names: Object.keys(G) };
})();
