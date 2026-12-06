'use strict';
/* cities.js — the registry. Each file in js/cities/ calls CITIES.register({...}) once.
   A city is: who it is (name, native name, coordinates), what the poster says about it (note),
   how it looks under its most typical weather (signature), a camera, build() for the static
   diorama and life() for what moves. */
var CITIES = (function () {
  const ORDER = ['venice', 'santorini', 'kyoto', 'cairo', 'amsterdam', 'rio', 'sanfrancisco', 'hongkong', 'moscow', 'paris', 'beijing', 'havana', 'istanbul', 'chongqing', 'lisbon', 'marrakech', 'bangkok', 'barcelona'];
  const all = {};
  function register(c) {
    c.camera = Object.assign({ S: 9, cx: 0, cy: 0, lift: 0 }, c.camera || {});
    all[c.id] = c;
  }
  const list = () => ORDER.filter(id => all[id]).map(id => all[id]);
  const get = id => all[id] || list()[0];
  return { register, list, get, ORDER, all };
})();
