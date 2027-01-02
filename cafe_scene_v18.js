/**
 * cafe_scene_v18.js: isometric cafe scene driven by the game state.
 *
 * DO NOT REWRITE THIS FILE FROM SCRATCH. Change it with small, local edits.
 * New equipment goes in section 8b (EQUIP), new decorations in TREND_ART + ART.
 *
 * Drop-in: replaces cafe_scene_v13.js, needs no library and no image file.
 * The scene only READS the game state (window.G). It never writes to it.
 *
 *   getState() -> snapshot() -> diff() -> actors + effects -> draw()
 *
 * World space: x runs right-down, y runs left-down, z is up (in px).
 * One floor tile = 1 unit. The room is N x N tiles; N, tables, display slots and features
 * come from ROOMS[venue]. Guests find their own way around the furniture (section 4b).
 */
(function () {
  'use strict';

  // ── 1. World constants ─────────────────────────────────────
  const VW = 480, VH = 344;          // what the player sees, in HUD units
  let W = 480, H = 344, K = 1;       // size of the drawn world; K = W / VW
  let N = 9;                         // room size in tiles, see setRoom()
  const HW = 24, HH = 12;            // half tile: 2:1 isometric
  const WALL = 98;                   // wall height in px
  let OX = 240, OY = 112;            // screen position of world (0,0,0)
  const DAY_MS = 60000;              // must match the game's day length

  const iso = (x, y, z = 0) => [OX + (x - y) * HW, OY + (x + y) * HH - z];

  // ── 2. Themes: one per G.venueLevel ────────────────────────
  const THEMES = [
    { id: 'street', floor: 'gachbong', f1: '#efe3c8', f2: '#2f7f79', f3: '#d9743f',
      wall: '#eebc5a', wall2: '#e3a945', skirt: '#2c6e63', trim: '#2c6e63', wood: '#a5673a',
      counter: '#2f8577', counterTop: '#f3e6cf', chair: '#e2503f', chair2: '#3b7fc4', ground: '#b9aa98', sign: '#ff5a7a' },
    { id: 'mall', floor: 'marble', f1: '#f4f0ec', f2: '#e4dcd6', f3: '#c9a25a',
      wall: '#e9ded6', wall2: '#dccdc3', skirt: '#4a3b46', trim: '#c9a25a', wood: '#7b4b3a',
      counter: '#4a3b46', counterTop: '#fbf7f2', chair: '#c7647a', chair2: '#5b6f9c', ground: '#cfc8cc', sign: '#ffd06a' },
    { id: 'garden', floor: 'brick', f1: '#cd7b57', f2: '#b96848', f3: '#8fae5d',
      wall: '#6f9e58', wall2: '#5c8a4b', skirt: '#7a5236', trim: '#f2ead8', wood: '#8a5a36',
      counter: '#f2ead8', counterTop: '#b27a4b', chair: '#f2ead8', chair2: '#f0b54a', ground: '#86a957', sign: '#ffe08a' },
    { id: 'park', floor: 'deck', f1: '#c99460', f2: '#bb8550', f3: '#a87443',
      wall: '#79b8c9', wall2: '#5fa3b8', skirt: '#f5efe2', trim: '#f5efe2', wood: '#9a653b',
      counter: '#ea7a54', counterTop: '#fdf3e0', chair: '#fdf3e0', chair2: '#ea7a54', ground: '#7fb069', sign: '#fff2c2' }
  ];

  // Light over one game day: [t, multiply tint, sky top, sky bottom, lamp strength]
  const LIGHT = [
    [0.00, '#ffe9d6', '#8fc7e8', '#ffe3c0', 0.15],
    [0.25, '#fffdf6', '#6db9ec', '#cfeefb', 0.00],
    [0.52, '#ffd9b0', '#f39a63', '#ffd9a0', 0.35],
    [0.66, '#9a8fc4', '#3a3a78', '#c86f7f', 0.85],
    [0.80, '#7f83bd', '#141a3f', '#39406f', 1.00],
    [0.93, '#a79cc6', '#4b5a94', '#e2a58e', 0.80],
    [1.00, '#ffe9d6', '#8fc7e8', '#ffe3c0', 0.15]
  ];

  // Looks of customers, by order.customer.name
  const LOOKS = {
    'Tourist':          { shirt: '#f2a541', pants: '#5d7ea6', hair: '#c98a4b', acc: 'nonla' },
    'Student':          { shirt: '#f6f6f2', pants: '#2f4a7c', hair: '#2a211f', acc: 'bag' },
    'Office Worker':    { shirt: '#dfe8f2', pants: '#3c3f52', hair: '#33261f', acc: 'tie' },
    'Girlfriend Date':  { shirt: '#f08aa4', pants: '#fbe4ea', hair: '#5a2f28', acc: 'long' },
    'Regular Customer': { shirt: '#4d9a7a', pants: '#6a5442', hair: '#7a4a2a', acc: '' },
    'Food Blogger':     { shirt: '#b56bd0', pants: '#33304a', hair: '#1f1b24', acc: 'phone' },
    'Business Person':  { shirt: '#3a4560', pants: '#2a3044', hair: '#2a211f', acc: 'tie' },
    'Artist':           { shirt: '#e7dcc8', pants: '#7b4b3a', hair: '#a8512e', acc: 'beret' }
  };
  const STAFF_LOOKS = {
    intern: ['#9ec9b0', 'cap'], barista: ['#2f6f8f', 'cap'], chef: ['#ffffff', 'toque'], senior: ['#7a4b8c', ''],
    master: ['#a33b3b', 'beret'], manager: ['#2c2f3e', 'tie'], legend: ['#f3c14b', 'toque'], epic_coach: ['#5b57c9', 'cap']
  };
  const SKINS = ['#ffdcb8', '#f3c39a', '#dba074', '#a86f4a'];

  // ── 2b. Rooms: one per G.venueLevel. Change the floor plan here ──
  // tables: [x, y, seats]. slots: [x, y, zone] = where decorations may stand. base = tables before any Cozy Seating.
  // Every slot must leave a path to every seat; scene_check.js tests that with all slots full.
  const ROOMS = [
    { n: 9, base: 3, tables: [[2.2, 4.1, 2], [4.8, 6.6, 2], [7.2, 4.1, 2], [2.2, 6.6, 2], [4.8, 4.1, 2], [7.2, 6.6, 2]],
      slots: [[2.3, 8.5, 'show'], [3.8, 8.5, 'show'], [5.3, 8.5, 'show'], [0.6, 2.1, 'lounge'], [8.5, 5.35, 'lounge'], [8.3, 8.4, 'stage'], [6.8, 8.5, 'play'], [0.6, 5.35, 'trophy'], [0.5, 0.6, 'green'], [8.6, 3.35, 'green']], rugs: [], feat: [] },
    { n: 11, base: 5, tables: [[2.3, 4.4, 2], [4.8, 6.8, 2], [7.3, 4.4, 2], [2.3, 6.8, 2], [4.8, 4.4, 2], [7.3, 6.8, 2], [3.5, 8.9, 2], [6.2, 8.9, 2]],
      slots: [[2.5, 10.4, 'show'], [4.1, 10.4, 'show'], [5.7, 10.4, 'show'], [7.3, 10.4, 'show'], [9.9, 4.3, 'lounge'], [9.9, 5.9, 'lounge'], [0.6, 2.2, 'lounge'], [10.0, 1.7, 'stage'], [10.1, 10.0, 'stage'], [9.9, 7.6, 'play'], [8.7, 10.4, 'play'], [0.6, 5.6, 'trophy'], [0.6, 7.9, 'trophy'], [0.5, 0.6, 'green'], [10.5, 3.0, 'green']],
      rugs: [[9.1, 3.5, 1.7, 3.2, '#c7647a'], [9.2, 0.9, 1.6, 1.5, '#4a3b46']], feat: [] },
    { n: 13, base: 5, tables: [[2.5, 4.7, 2], [8.5, 4.7, 4], [5.4, 4.7, 2], [2.5, 7.4, 4], [9.0, 7.5, 2], [5.9, 10.1, 4], [3.0, 10.1, 2], [9.0, 10.1, 4]],
      slots: [[2.4, 12.4, 'show'], [4.1, 12.4, 'show'], [5.8, 12.4, 'show'], [7.5, 12.4, 'show'], [9.2, 12.4, 'show'], [11.7, 4.5, 'lounge'], [11.7, 6.1, 'lounge'], [0.7, 2.4, 'lounge'], [11.3, 1.7, 'stage'], [11.9, 11.9, 'stage'], [11.7, 7.9, 'play'], [11.7, 9.6, 'play'], [0.6, 6.0, 'trophy'], [0.6, 8.7, 'trophy'], [9.8, 1.0, 'trophy'], [0.5, 0.6, 'green'], [12.4, 3.1, 'green'], [10.6, 12.4, 'green']],
      rugs: [[10.9, 3.7, 1.7, 3.2, '#e9a24a'], [10.4, 0.9, 1.8, 1.6, '#6f4a30']], feat: [['fountain', 5.8, 7.4, 1.05], ['lantern', 7.2, 6.1, 0.2], ['lantern', 4.3, 8.8, 0.2]] },
    { n: 15, base: 5, tables: [[2.5, 4.8, 4], [8.6, 4.8, 4], [5.5, 4.8, 2], [2.5, 7.9, 2], [10.8, 7.8, 4], [5.8, 11.3, 4], [2.7, 11.0, 4], [8.9, 11.4, 2], [11.7, 11.0, 4]],
      slots: [[2.4, 14.3, 'show'], [4.1, 14.3, 'show'], [5.8, 14.3, 'show'], [7.5, 14.3, 'show'], [9.2, 14.3, 'show'], [10.9, 14.3, 'show'], [13.7, 4.9, 'lounge'], [13.7, 6.5, 'lounge'], [13.7, 8.1, 'lounge'], [0.7, 2.4, 'lounge'], [12.7, 1.9, 'stage'], [13.8, 13.8, 'stage'], [13.7, 9.9, 'play'], [12.4, 14.3, 'play'], [0.6, 6.3, 'trophy'], [0.6, 9.4, 'trophy'], [10.4, 1.0, 'trophy'], [0.5, 0.6, 'green'], [14.4, 3.4, 'green'], [13.9, 11.8, 'green']],
      rugs: [[12.9, 4.1, 1.7, 4.8, '#4f97ab'], [11.7, 1.0, 2.0, 1.8, '#f5efe2']], feat: [['tree', 6.9, 8.1, 1.15], ['lantern', 4.3, 9.5, 0.2], ['lantern', 9.3, 9.5, 0.2], ['lantern', 11.0, 5.9, 0.2]] }
  ];
  // Which corner an item belongs to. Anything not listed is a 'show' piece.
  const ZONE_OF = { sofa: 'lounge', books: 'lounge', boardgame: 'lounge', stage: 'stage', piano: 'stage', decks: 'stage', arcade: 'play', screen: 'play', pethouse: 'play', jersey: 'trophy', trophy: 'trophy', plant: 'green', bonsai: 'green' };
  const ZONE_COL = { show: '#f0b94e', lounge: '#e8638a', stage: '#7a68b8', play: '#3b7fc4', trophy: '#d9542f', green: '#3fae7a' };
  let R = ROOMS[0], venueNow = 0, DOOR = [0.5, 8.35], grid = null, routes = {}, gridKey = '';
  function setRoom(v) {
    if (v === venueNow) return false; venueNow = v; R = ROOMS[v]; N = R.n;
    W = Math.max(VW, N * 48 + 48); K = W / VW; H = VH * K; OX = W / 2; OY = 112 + Math.max(0, (H - 24 * N - 128) * 0.3);
    DOOR = [0.5, N - 0.65]; grid = null; routes = {}; gridKey = ''; themeKey = ''; if (cv) S = cv.width / W; return true;
  }
  const hangAt = () => venueNow > 1 ? R.tables[1] : [N / 2 + 0.1, N / 2 + 0.3];       // chandelier
  const tentAt = n => n ? [N + 2.1, N * 0.36] : [N * 0.36, N + 2.1];

  const DRINK = {
    coffee: ['#4a2a1a', 'cup'], milk_coffee: ['#b98253', 'glass'], espresso: ['#3a1f14', 'cup'], latte: ['#d9a066', 'glass'],
    matcha: ['#8fbf5a', 'cup'], bubble_tea: ['#cfa07a', 'boba'], smoothie: ['#b0508f', 'glass'], mocha: ['#6b4030', 'glass'],
    cheesecake: ['#f6dc94', 'cake'], croissant: ['#dd9a46', 'bun'], waffle: ['#e0a550', 'cake'], tiramisu: ['#8a5a3c', 'cake'], special: ['#f3c14b', 'boba'],
    // Vietnamese drinks: [colour, glass type, second colour, garnish colour]
    bac_xiu: ['#f1dfc4', 'layer', '#a8683a', '#6b3a24'], tra_tac: ['#e9a63a', 'ice', '#ffe9a8', '#7fae3c'], ca_phe_muoi: ['#4a2a1a', 'layer', '#8a5a36', '#fffaf0'], ca_phe_trung: ['#f5c95c', 'foam', '#4a2a1a', '#6b3a24'],
    ca_phe_dua: ['#6b4030', 'layer', '#f7f2e8', '#ffffff'], tra_dao: ['#e8803a', 'ice', '#ffc07a', '#f08a5a'], tra_sen: ['#e3b548', 'ice', '#f6df9a', '#f5a3bd'], nuoc_mia: ['#cfd86a', 'ice', '#e9eea0', '#7fae3c'],
    rau_ma: ['#4f9a4a', 'layer', '#d9cf7a', '#f2eab0'], sinh_to_bo: ['#a9c75a', 'layer', '#c5dc82', '#fffaf0'], tra_mang_cau: ['#f0e6bc', 'ice', '#ffffff', '#7fae3c'], dua_tac: ['#6fa548', 'coco', '#fffaf0', '#e9a63a']
  };
  // Trend items that have their own drawing. Everything else uses the plinth fallback.
  const TREND_ART = {
    t_doge: { slot: 'pet', at: [3.5, 5.4], draw: 'dog' }, t_cat: { slot: 'pet', at: [1.1, 7.4], draw: 'cat' },      // pets walk around
    t_plant: { slot: 'auto', draw: 'plant' }, t_miniplant: { slot: 'auto', draw: 'plant' },
    t_neongirl: { slot: 'wall' }, t_neon: { slot: 'wall' }, t_art: { slot: 'wall' }, t_fairy: { slot: 'air' },
    t_book: { slot: 'auto', draw: 'books' }, t_piano: { slot: 'auto', draw: 'piano' }
  };
  // Items that share a drawing and differ by colour. They go to display slots by zone.
  const family = (draw, list) => Object.keys(list).forEach(id => { TREND_ART['t_' + id] = { slot: 'auto', draw, c: list[id] }; });
  family('cart', { kencoffe: ['#f3c14b', 'milk_coffee'], saltcoffee: ['#8fc7e8', 'milk_coffee'], duriant: ['#b7b94a', 'latte'], duriancoffee: ['#a3a83a', 'latte'], coconutcoffee: ['#8a5a36', 'bubble_tea'], yuzucoffee: ['#f0a92e', 'latte'], rose: ['#e8638a', 'smoothie'], avocado: ['#6f9e58', 'matcha'], goldespresso: ['#e0a830', 'espresso'], aromatherapy: ['#7fb069', 'matcha'] });
  family('sofa', { girl: ['#f08aa4'], aesthetic: ['#d8c8b0'], minimalist: ['#e6e2dc'], boho: ['#d9743f'], date: ['#c23a55'], privroom: ['#5b57c9'], privatevip: ['#7a2f4f'], diamondseating: ['#8fd0e4'] });
  family('stage', { kpop: ['#b56bd0'], karaoke: ['#e8437f'], livemusic: ['#c98a4b'], taylor: ['#8f7fd0'], jazz: ['#2c4a7c'], tiktok: ['#3a3550'] });
  family('arcade', { gaming: ['#5b57c9'], genshin: ['#4fa3b8'], mlbb: ['#d6542f'] });
  family('screen', { netflix: ['#c23a3a'], anime: ['#f08aa4'], smarthome: ['#3fae7a'], smartorder: ['#3b7fc4'], cowork: ['#8a7a99'] });
  family('jersey', { inter: ['#2f5fb0', '#1f2430'], real: ['#f6f3ee', '#d8c27a'], barca: ['#2f4fa0', '#b0304a'], psg: ['#243a70', '#c2384a'], vnm: ['#d9322f', '#ffd45e'] });
  family('trophy', { ucl: ['#d5dbe6'], worldcup: ['#f3c14b'], michelin: ['#e2503f'] });
  family('mirror', { mirror: ['#c9a25a'], instawall: ['#f08aa4'], artwall: ['#2f8577'] });
  family('bonsai', { japanese: ['#c23a55'], yoga: ['#8f7fd0'], rooftopgarden: ['#e8638a'] });
  family('decks', { dj: ['#3a2f45'], lofig: ['#5b6f9c'] });
  family('pethouse', { petzone: ['#d9743f'] });
  family('boardgame', { boardgame: ['#3fae7a'] });

  // ── 3. Small helpers ───────────────────────────────────────
  let cv, c, S = 1, getState = () => window.G, themeCanvas = null, themeKey = '';
  let snap = null, actors = [], fx = [], time = 0, last = 0, wipe = 0, running = false;
  const calm = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;

  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const hex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => { const p = rgb(a), q = rgb(b); return hex(p.map((v, i) => v + (q[i] - v) * t)); };
  // Shadows go towards violet and lights towards cream. Never plain black or white.
  const dark = (h, t) => mix(h, '#3a2350', t), light = (h, t) => mix(h, '#fff3d6', t);
  const hash = s => { let n = 7; for (const ch of String(s)) n = (n * 31 + ch.charCodeAt(0)) >>> 0; return n; };

  function poly(pts, fill) {
    c.fillStyle = fill; c.beginPath();
    pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]));
    c.closePath(); c.fill();
  }
  function rr(x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
  function oval(x, y, rx, ry, fill) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); }
  function line(x1, y1, x2, y2, col, w) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }

  /** The one 3D primitive: box standing on (x,y,z), w along x, d along y, h up. */
  function box(x, y, z, w, d, h, col, topCol) {
    const A = iso(x, y + d, z), B = iso(x + w, y + d, z), C = iso(x + w, y, z);
    const up = p => [p[0], p[1] - h], D = up(iso(x, y, z));
    poly([A, B, up(B), up(A)], dark(col, 0.10));             // face towards +y (left)
    poly([B, C, up(C), up(B)], dark(col, 0.30));             // face towards +x (right)
    poly([up(A), up(B), up(C), D], topCol || light(col, 0.22));
  }
  function shadow(x, y, r, a = 0.22) { const [sx, sy] = iso(x, y); oval(sx, sy, r * HW, r * HH, `rgba(58,35,80,${a})`); }

  /** Draw flat 2D art on a surface. (u,v) are px from the top-left corner. */
  const onLeftWall = f => surface([1, -0.5, 0, 1], iso(0, N, WALL), f);
  const onRightWall = f => surface([1, 0.5, 0, 1], iso(0, 0, WALL), f);
  const onFaceY = (x, y, z, f) => surface([1, 0.5, 0, 1], iso(x, y, z), f);
  const onFaceTop = (x, y, z, f) => surface([HW, HH, -HW, HH], iso(x, y, z), f);
  const onFloor = f => surface([HW, HH, -HW, HH], [OX, OY], f);
  function surface(m, o, f) { c.save(); c.transform(m[0], m[1], m[2], m[3], o[0], o[1]); f(); c.restore(); }

  function lightAt(t) {
    let i = 1; while (i < LIGHT.length - 1 && LIGHT[i][0] < t) i++;
    const a = LIGHT[i - 1], b = LIGHT[i], k = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0])));
    return { tint: mix(a[1], b[1], k), top: mix(a[2], b[2], k), bot: mix(a[3], b[3], k), lamp: a[4] + (b[4] - a[4]) * k };
  }

  // ── 4. State: read G once per frame, react to differences ──
  // Season and rush hour live in `let` variables of index.html, so read them defensively.
  const peek = f => { try { return f(); } catch (e) { return undefined; } };
  let hookSeason = '';
  function snapshot() {
    const g = getState(); if (!g) return null;
    const e = g.equipment || {};
    const day = {
      venue: Math.max(0, Math.min(THEMES.length - 1, g.venueLevel || 0)), lv: g.lv || 1, coins: g.coins || 0,
      eq: Object.assign({}, e), staff: (g.staff || []).map(s => ({ id: s.id, mood: s.mood == null ? 100 : s.mood })),
      orders: (g.orders || []).map(o => ({ id: o.id, menu: o.menuId, who: (o.customer && (o.customer.look || o.customer.name)) || '', left: o.timeLeft, full: o.patience, price: o.price, art: (o.customer && o.customer.art) || null, friend: (o.customer && o.customer.friend) || '', tag: (o.customer && o.customer.friend && o.customer.name) || '' })),
      daily: peek(() => window.TrendyDaily.scene()) || null, city: peek(() => window.TrendyCity.scene()) || null, talk: !!peek(() => window.TrendyNews.talking()),
      season: peek(() => currentSeason) || hookSeason || '', rush: !!peek(() => isRushHour()),
      trends: (g.trendItems || []).map(t => ({ id: t.id, icon: t.icon })),
      t: ((Date.now() - (g.lastDayChange || 0)) % DAY_MS) / DAY_MS,
      rain: !!(window.weatherSystem && /rain/i.test(String((window.weatherSystem.getWeather() || {}).type || window.weatherSystem.getWeather())))
    };
    if (day.daily && day.daily.decor === 'rain') day.rain = true;
    return day;
  }

  const tableCount = s => Math.min(R.tables.length, R.base + (s.eq.seating || 0));
  const tables = s => R.tables.slice(0, tableCount(s));
  function seatList(s) {
    const out = [];
    tables(s).forEach(([x, y, n], t) => { const d = n > 2 ? 0.95 : 0.78; out.push({ x: x - d, y, t, dir: 1 }, { x: x + d, y, t, dir: -1 }); if (n > 2) out.push({ x, y: y - d, t, dir: -1, side: 1 }, { x, y: y + d, t, dir: 1, side: 1 }); });
    for (let i = 0; i < 5; i++) out.push({ x: 3.6 + i * 1.05, y: 2.8, t: -1, dir: 1 });   // standing queue
    return out;
  }

  // ── 4b. Decorations on their slots, and walking routes ─────
  const artOf = id => TREND_ART[id], zoneOf = id => { const A = artOf(id); return (A && ZONE_OF[A.draw]) || 'show'; };
  const standing = id => { const A = artOf(id); return !A || A.slot === 'auto'; };       // pets, wall art and fairy lights need no slot
  /** saved: {slotIndex: itemId | ''} chosen by the player ('' = keep empty). The rest is placed by zone, newest first. */
  function arrange(ids, saved) {
    const out = R.slots.map(() => null), left = new Set(ids.filter(standing)); saved = saved || {};
    R.slots.forEach((_, i) => { const id = saved[i]; if (id && left.has(id)) { out[i] = id; left.delete(id); } });
    const free = i => out[i] === null && saved[i] !== '', rest = [...left].reverse();
    [true, false].forEach(match => rest.slice().forEach(id => { const i = R.slots.findIndex((sl, k) => free(k) && (!match || sl[2] === zoneOf(id))); if (i >= 0) { out[i] = id; rest.splice(rest.indexOf(id), 1); } }));
    return out;
  }
  let placed = [], placedKey = '';
  function syncRoom(s) {
    const saved = peek(() => window.TrendyRoom.saved(s.venue)) || {}, key = s.venue + '|' + s.trends.map(t => t.id).join() + '|' + JSON.stringify(saved);
    if (key !== placedKey) { placedKey = key; placed = arrange(s.trends.map(t => t.id), saved); }
    const gk = key + tableCount(s); if (gk !== gridKey) { gridKey = gk; routes = {}; grid = makeGrid(s); }
  }
  /** Half-tile grid. 1 = blocked. The bar takes the strip along the right wall. */
  function makeGrid(s) {
    const G2 = N * 2, g = new Uint8Array(G2 * G2), hit = (x, y, q) => { for (let j = 0; j < G2; j++) for (let i = 0; i < G2; i++) if (Math.hypot(i / 2 + 0.25 - x, j / 2 + 0.25 - y) < q) g[j * G2 + i] = 1; };
    for (let j = 0; j < G2; j++) for (let i = 0; i < G2; i++) if (i / 2 < 9.1 && i / 2 >= 1.5 && j / 2 < 2.1) g[j * G2 + i] = 1;
    tables(s).forEach(t => hit(t[0], t[1], t[2] > 2 ? 0.72 : 0.6)); R.feat.forEach(f => hit(f[1], f[2], f[3] + 0.15)); placed.forEach((id, i) => { if (id) hit(R.slots[i][0], R.slots[i][1], 0.5); });
    return g;
  }
  const cell = (x, y) => { const G2 = N * 2, m = v => Math.max(0, Math.min(G2 - 1, Math.floor(v * 2))); return m(y) * G2 + m(x); };
  function nearFree(x, y) {
    const G2 = N * 2, a = cell(x, y); if (!grid[a]) return a; let best = a, d = 99;
    for (let k = 0; k < grid.length; k++) if (!grid[k]) { const q = Math.hypot((k % G2) / 2 + 0.25 - x, (k / G2 | 0) / 2 + 0.25 - y); if (q < d) { d = q; best = k; } } return best;
  }
  /** Breadth-first route between two points, then straightened. Returns null when there is none. */
  function route(x0, y0, x1, y1) {
    const G2 = N * 2, from = nearFree(x0, y0), to = nearFree(x1, y1), key = from + '>' + to; if (routes[key]) return routes[key].concat([[x1, y1]]);
    const prev = new Int32Array(grid.length).fill(-1), q = [from]; prev[from] = from;
    for (let h = 0; h < q.length && prev[to] < 0; h++) { const k = q[h], i = k % G2, j = k / G2 | 0;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= G2 || v >= G2) continue; const n = v * G2 + u; if (grid[n] || prev[n] >= 0 || (a && b && (grid[j * G2 + u] || grid[v * G2 + i]))) continue; prev[n] = k; q.push(n); } }
    if (prev[to] < 0) return null; const pts = []; for (let k = to; ; k = prev[k]) { pts.push([(k % G2) / 2 + 0.25, (k / G2 | 0) / 2 + 0.25]); if (k === from) break; } pts.reverse();
    const clear = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 5); for (let i = 0; i <= n; i++) if (grid[cell(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)]) return false; return true; };
    const out = [pts[0]]; for (let i = 0; i < pts.length - 1;) { let j = pts.length - 1; while (j > i + 1 && !clear(pts[i], pts[j])) j--; out.push(pts[j]); i = j; } routes[key] = out; return out.concat([[x1, y1]]);
  }
  const walkTo = (x0, y0, x1, y1) => route(x0, y0, x1, y1) || [[x1, y1]];
  const pathIn = seat => [[DOOR[0], DOOR[1]], ...walkTo(DOOR[0], DOOR[1], seat.x, seat.y)];
  const pathOut = a => [...walkTo(a.x, a.y, DOOR[0], DOOR[1]), [DOOR[0], DOOR[1] + 1.4]];

  function diff(s) {
    const old = snap; snap = s; const moved = setRoom(s.venue); syncRoom(s);
    if (moved) { actors = []; runners = []; pets = {}; cam.z = cam.tz = 1; cam.x = cam.y = 0; }
    if (!old) { wipe = 0; } else {
      if (old.venue !== s.venue) { wipe = 1; burst(OX, OY + 60, 60, 'confetti'); }
      if (s.lv > old.lv) burst(OX, OY - 22, 50, 'confetti');
      for (const k in s.eq) if ((s.eq[k] || 0) > (old.eq[k] || 0)) { const v = k === 'outdoor_tent' ? [...tentAt(0), 30] : EQUIP_AT[k] || [6.4, 1.5, 45], p = iso(v[0], v[1], v[2]); burst(p[0], p[1], 22, 'spark'); }
      if (s.staff.length > old.staff.length) { const p = iso(3.6 + (s.staff.length - 1) * 1.05, 0.7, 25); burst(p[0], p[1], 18, 'spark'); }
      if (s.trends.length > old.trends.length) {
        const t = s.trends[s.trends.length - 1], i = placed.indexOf(t.id), at = i >= 0 ? R.slots[i] : (TREND_ART[t.id] && TREND_ART[t.id].at) || [4.5, 4.5], p = iso(at[0], at[1], 20);
        burst(p[0], p[1], 22, 'spark');
      }
    }
    const live = new Set(s.orders.map(o => o.id));
    // Orders that vanished: patience left means served, none left means the guest gave up.
    actors.forEach(a => {
      if (a.state !== 'walk' && a.state !== 'wait' || live.has(a.id)) return;
      if (a.left > 1000) { a.state = 'happy'; a.timer = 5 + a.seed % 4; a.mood = 1; if (a.path && a.path.length) a.due = true; else deliver(a); }
      else { a.mood = -1; leave(a); }
    });
    const seats = seatList(s);
    s.orders.forEach(o => {
      let a = actors.find(q => q.id === o.id);
      if (!a) {
        const used = new Set(actors.filter(q => q.state !== 'leave').map(q => q.seat));
        const free = seats.map((_, i) => i).filter(i => !used.has(i)); if (!free.length) return;
        const sitting = free.filter(i => seats[i].t >= 0), i = sitting.length ? sitting[hash(o.id) % sitting.length] : free[0];
        const h = hash(o.id);
        a = { id: o.id, seat: i, sx: seats[i], x: DOOR[0], y: DOOR[1] + 1.4, path: pathIn(seats[i]), state: 'walk', mood: 0, timer: 0, friend: o.friend, tag: o.tag,
          look: o.art || LOOKS[o.who] || { shirt: ['#d9743f', '#3f8f86', '#7a68b8', '#d65a6f'][h % 4], pants: '#454056', hair: ['#2a211f', '#7a4a2a', '#c98a4b'][h % 3], acc: '' },
          skin: SKINS[h % 4], seed: h % 100, dir: 1 };
        actors.push(a);
      }
      a.left = o.left; a.full = o.full; a.menu = o.menu; a.price = o.price;
    });
  }
  function leave(a) { a.state = 'leave'; a.path = pathOut(a); }
  /** After the drink, some guests walk over to a decoration, look at it, then go home. */
  function admire(a) {
    const l = placed.map((id, i) => id && i).filter(i => i !== null && i !== false); if (!l.length || a.mood < 0 || a.seed % 100 > 45) return leave(a);
    const i = l[(a.seed * 7 + l.length) % l.length], sl = R.slots[i], to = [sl[0] + (sl[0] > N / 2 ? -0.85 : 0.85), sl[1] + (sl[1] > N / 2 ? -0.85 : 0.85)];
    a.state = 'visit'; a.item = placed[i]; a.slot = i; a.path = walkTo(a.x, a.y, to[0], to[1]); a.timer = 2.8;
  }
  const shout = (name, detail) => cv && cv.dispatchEvent(new CustomEvent(name, { bubbles: true, detail }));

  // Waiters: staff beyond the first carry the cup to the table. When all are busy the cup flies.
  let runners = [], pets = {}, talk = {};
  function deliver(a) {
    const spare = Math.min(3, (snap ? snap.staff.length : 0) - 1); if (calm || runners.length >= spare) return serveFx(a);
    const used = new Set(runners.map(r => r.i)); let i = 1; while (used.has(i)) i++; const st = snap.staff[i] || snap.staff[0];
    a.timer += 6; runners.push({ i, kind: st.id, x: 2.4, y: 2.45, path: walkTo(2.4, 2.45, a.sx.x + a.sx.dir * -0.1, a.sx.y + 0.05).slice(0, -1), to: a, menu: a.menu, dir: 1, seed: i * 9 });
  }
  function landed(a) { const to = iso(a.sx.x, a.sx.y, 30); reward(a, to); }

  // ── 5. Effects ─────────────────────────────────────────────
  function burst(x, y, n, kind) {
    const cols = kind === 'spark' ? ['#fff3b8', '#ffd45e', '#ffffff'] : ['#ff6b81', '#ffd45e', '#5ed0b5', '#6aa8ff', '#ffffff'];
    for (let i = 0; i < n && fx.length < 220; i++) {
      const a = Math.random() * 6.3, v = 30 + Math.random() * 90;
      fx.push({ kind, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, g: kind === 'spark' ? 60 : 160, life: 1, k: kind === 'spark' ? 1.5 : 0.7, col: cols[i % cols.length], r: Math.random() * 6 });
    }
  }
  function serveFx(a) {
    const from = iso(5.6, 1.6, 30), to = iso(a.sx.x, a.sx.y, 30);
    fx.push({ kind: 'cup', from, to, life: 1, k: 2, menu: a.menu, done: () => reward(a, to) });
  }
  function reward(a, to) {
    a.got = true; for (let i = 0; i < 5; i++) fx.push({ kind: 'coin', x: to[0], y: to[1] - 14, tx: cam.x + 34 * K / cam.z, ty: cam.y - 6, delay: i * 0.07, life: 1, k: 1.3 });
    fx.push({ kind: 'text', x: to[0], y: to[1] - 34, text: '+' + (a.price || '') + '₫', life: 1, k: 0.9 });
  }
  function drawCup(x, y, menu, s = 1) {
    const [col, type, col2, top] = DRINK[menu] || DRINK.coffee; c.save(); c.translate(x, y); c.scale(s, s);
    if (type === 'cup') { oval(0, 3.4, 6, 2, '#e9ddce'); rr(-4, -3, 8, 6.5, [1, 1, 3, 3], '#fffaf0'); oval(0, -3, 4, 1.4, col); c.strokeStyle = '#fffaf0'; c.lineWidth = 1.3; c.beginPath(); c.arc(4.6, 0, 1.8, -1.5, 1.5); c.stroke(); }
    else if (type === 'foam') { oval(0, 3.6, 7, 2.3, '#e9ddce'); rr(-5, -3, 10, 7, [1, 1, 4, 4], '#fffaf0'); rr(-5, 0.6, 10, 1.1, 0, col2); oval(0, -3.4, 5.4, 2.7, col); oval(-1, -4.3, 3.2, 1.3, light(col, 0.5)); [[-2, -3.4], [1.4, -4], [2.6, -3]].forEach(p => oval(p[0], p[1], 0.55, 0.4, top)); }
    else if (type === 'coco') { oval(0, 0.6, 6.6, 6.2, col); oval(1.8, 1.6, 4.4, 4.6, dark(col, 0.18)); oval(0, -3.8, 4.5, 1.9, col2); oval(0, -3.7, 3.2, 1.2, '#dff0ee'); line(1, -4, 4, -11, '#e2503f', 1.3); oval(-3.2, -4.8, 2.3, 2.3, top); oval(-3.2, -4.8, 1.5, 1.5, light(top, 0.5)); }
    else if (type === 'layer') { poly([[-4.6, -7], [4.6, -7], [3.4, 5.4], [-3.4, 5.4]], 'rgba(255,255,255,.6)'); poly([[-3.9, -1.2], [3.9, -1.2], [3, 5], [-3, 5]], col); poly([[-4.2, -4.4], [4.2, -4.4], [3.9, -1], [-3.9, -1]], col2); oval(0, -5, 4.5, 2, top); oval(-1, -5.6, 2.6, 0.9, light(top, 0.5)); line(1.4, -5, 3.4, -12.5, '#2f8577', 1.3); }
    else if (type === 'ice') { poly([[-4.6, -7], [4.6, -7], [3.4, 5.4], [-3.4, 5.4]], 'rgba(255,255,255,.6)'); poly([[-4.2, -4.8], [4.2, -4.8], [3, 5], [-3, 5]], col); [[-2.4, -3.6, 0.3], [0.6, -4.4, -0.2], [-0.6, -0.6, 0.5]].forEach(q => { c.save(); c.translate(q[0], q[1]); c.rotate(q[2]); rr(0, 0, 2.7, 2.7, 0.6, col2); c.restore(); }); oval(4, -6.6, 2.7, 2.7, top); oval(4, -6.6, 1.6, 1.6, light(top, 0.55)); line(-0.6, -6, -2.6, -12.5, '#e2503f', 1.3); }
    else if (type === 'cake') { poly([[-6, 2], [4, 4], [6, 0], [-3, -3]], light(col, 0.3)); poly([[-6, 2], [4, 4], [4, 7], [-6, 5]], col); oval(1, -1, 1.6, 1.4, '#e2503f'); }
    else if (type === 'bun') { c.strokeStyle = col; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.arc(0, 4, 5, 3.5, 6); c.stroke(); line(-1, -2, -2, 1, light(col, 0.4), 1); line(2, -2, 2, 1, light(col, 0.4), 1); }
    else { poly([[-4, -7], [4, -7], [3, 5], [-3, 5]], 'rgba(255,255,255,.55)'); poly([[-3.6, -4], [3.6, -4], [2.7, 4.6], [-2.7, 4.6]], col); rr(-4.4, -8, 8.8, 1.8, 1, '#fff'); line(1, -8, 3, -13, '#e2503f', 1.3); if (type === 'boba') [[-1.4, 3], [1.2, 3.2], [0, 1.2]].forEach(p => oval(p[0], p[1], 0.9, 0.9, '#2f1a16')); }
    c.restore();
  }

  // ── 6. Characters ──────────────────────────────────────────
  /** o: {skin, look:{shirt,pants,hair,acc}, dir, walk, sit, mood, seed, apron, hat} */
  function person(x, y, o) {
    const [sx, sy0] = iso(x, y); const t = time + o.seed, walk = o.walk ? Math.sin(t * 9) : 0;
    const bob = calm ? 0 : (o.walk ? Math.abs(Math.cos(t * 9)) * 1.6 : Math.sin(t * 2) * 0.6), L = o.look, d = o.dir;
    const sy = sy0 - (o.sit ? 7 : 0);
    if (!o.noShadow) oval(sx, sy0, 9, 4, 'rgba(58,35,80,.25)');
    // legs
    if (o.sit) { line(sx - 2, sy - 6, sx + d * 6, sy - 4, L.pants, 5); line(sx + d * 6, sy - 4, sx + d * 6.5, sy + 3, dark(L.pants, 0.15), 4.2); }
    else { line(sx - 3, sy - 10, sx - 3 + walk * 3, sy - 2, L.pants, 4.6); line(sx + 3, sy - 10, sx + 3 - walk * 3, sy - 2, dark(L.pants, 0.12), 4.6); oval(sx - 2 + walk * 3, sy - 1, 3.2, 1.8, '#3b2a33'); oval(sx + 4 - walk * 3, sy - 1, 3.2, 1.8, '#3b2a33'); }
    const by = sy - 10 - bob;
    if (L.acc === 'bag') rr(sx - d * 9 - 3, by - 13, 7, 12, 3, '#d9543f');
    if (L.acc === 'long') rr(sx - 8.5, by - 29, 17, 21, 7, L.hair);
    // back arm, torso, front arm
    line(sx + 6, by - 11, sx + 8 - walk * 2, by - 3, dark(L.shirt, 0.22), 4);
    c.fillStyle = L.shirt; c.beginPath(); c.roundRect(sx - 7, by - 15, 14, 16, [6, 6, 4, 4]); c.fill();
    c.save(); c.clip(); c.fillStyle = dark(L.shirt, 0.16); c.fillRect(sx + 2, by - 16, 8, 20);
    if (o.apron) { c.fillStyle = '#fbf1de'; c.fillRect(sx - 4.5, by - 10, 9, 14); }
    c.restore();
    if (L.acc === 'tie') poly([[sx - 1.5, by - 14], [sx + 1.5, by - 14], [sx + 1.2, by - 5], [sx, by - 3], [sx - 1.2, by - 5]], '#d9543f');
    if (o.work) { const w = Math.sin(t * 6) * 2; line(sx - 6, by - 11, sx - 2, by - 4 + w, L.shirt, 4); oval(sx - 1.5, by - 3.5 + w, 2.1, 2.1, o.skin); }
    else if (o.mood > 0 && o.sit) { line(sx - 6, by - 11, sx + d * 6, by - 8, L.shirt, 4); oval(sx + d * 7, by - 9, 2.1, 2.1, o.skin); }
    else { line(sx - 6, by - 11, sx - 8 + walk * 2, by - 3, L.shirt, 4); oval(sx - 8 + walk * 2, by - 2, 2, 2, o.skin); }
    // head
    const hy = by - 23; rr(sx - 2, by - 17, 4, 4, 1, dark(o.skin, 0.18));
    oval(sx, hy - 1.5, 9.4, 9, L.hair);
    rr(sx - 8, hy - 7, 16, 15.5, 7.5, o.skin);
    c.save(); c.beginPath(); c.roundRect(sx - 8.6, hy - 9.6, 17.2, 18, 8); c.clip();
    c.fillStyle = L.hair; c.beginPath(); c.moveTo(sx - 10, hy - 12); c.lineTo(sx + 10, hy - 12); c.lineTo(sx + 9, hy - 1); c.quadraticCurveTo(sx + 5 * d, hy - 3, sx + 2 * d, hy - 5); c.quadraticCurveTo(sx - 4 * d, hy - 2, sx - 9, hy - 1); c.fill();
    c.fillStyle = 'rgba(255,243,214,.16)'; c.fillRect(sx - 9, hy - 12, 6, 7); c.restore();
    // face
    const ex = sx + d * 1.6, blink = Math.sin(t * 1.7) > 0.985, ey = hy + 1.6;
    if (o.mood > 0) { c.strokeStyle = '#3a2430'; c.lineWidth = 1.3; [-3.3, 3.3].forEach(q => { c.beginPath(); c.arc(ex + q, ey + 0.8, 1.7, 3.3, 6.1); c.stroke(); }); }
    else if (blink) [-3.3, 3.3].forEach(q => line(ex + q - 1, ey, ex + q + 1, ey, '#3a2430', 1.1));
    else [-3.3, 3.3].forEach(q => { oval(ex + q, ey, 1.35, 1.8, '#3a2430'); oval(ex + q - 0.4, ey - 0.6, 0.5, 0.5, '#fff'); });
    if (o.mood < 0) { line(ex - 5, ey - 3.6, ex - 2, ey - 2.4, '#3a2430', 1.2); line(ex + 5, ey - 3.6, ex + 2, ey - 2.4, '#3a2430', 1.2); }
    oval(ex - 5.2, hy + 4, 1.7, 1, 'rgba(240,110,110,.45)'); oval(ex + 5.2, hy + 4, 1.7, 1, 'rgba(240,110,110,.45)');
    c.strokeStyle = '#8a3f3c'; c.lineWidth = 1.1; c.beginPath();
    if (o.mood < 0) c.arc(ex, hy + 6.4, 1.6, 3.5, 5.9); else c.arc(ex, hy + 3.8, o.mood > 0 ? 2.1 : 1.4, 0.3, 2.85); c.stroke();
    // headgear and props
    const hat = o.hat || L.acc;
    if (hat === 'nonla') { poly([[sx, hy - 18], [sx + 14, hy - 3.5], [sx - 14, hy - 3.5]], '#efd9a0'); poly([[sx, hy - 18], [sx + 14, hy - 3.5], [sx + 3, hy - 3.5]], '#d9bb78'); oval(sx, hy - 3.5, 14, 2.4, '#e4c98a'); }
    if (hat === 'cap') { rr(sx - 9, hy - 11, 18, 7, [7, 7, 1, 1], L.shirt); rr(sx + (d > 0 ? 1 : -13), hy - 5.5, 12, 2.6, 1.3, dark(L.shirt, 0.25)); }
    if (hat === 'toque') { rr(sx - 7, hy - 12, 14, 7, 1.5, '#fff'); oval(sx - 4, hy - 14, 5, 4.6, '#fff'); oval(sx + 4, hy - 14, 5, 4.6, '#f0e9ee'); oval(sx, hy - 16, 5, 4.6, '#fff'); }
    if (hat === 'beret') { oval(sx - d * 2, hy - 8.5, 10.5, 4.4, '#b8374a'); oval(sx - d * 2, hy - 12.6, 1.2, 1.4, '#b8374a'); }
    if (L.acc === 'phone' && !o.walk) { rr(sx + d * 8 - 2, by - 14, 4.4, 7.5, 1, '#2a2733'); rr(sx + d * 8 - 1.2, by - 13, 2.8, 5, 0.5, '#8fe0ff'); }
  }

  /** World px -> HUD units (480 x 344), following the camera. Bubbles and labels are drawn there so they stay readable. */
  const hudAt = p => [(p[0] - cam.x) * cam.z / K, (p[1] - cam.y) * cam.z / K];
  const hudScale = () => Math.max(0.8, Math.min(1.2, cam.z / K));
  function bubbleAt(a) { const p = hudAt(iso(a.x, a.y, a.sx.t >= 0 ? 45 : 39)), u = hudScale(); return [p[0], p[1] - 13 * u, u]; }
  function bubble(a) {
    const [x, y, u] = bubbleAt(a), k = Math.max(0, a.left / a.full);
    const col = k > 0.6 ? '#3fae7a' : k > 0.3 ? '#f0a92e' : '#e2503f', sh = k < 0.3 && !calm ? Math.sin(time * 30) * 1.1 : 0;
    c.save(); c.translate(x + sh, y); c.scale(u, u);
    poly([[-3, 10], [3, 10], [0, 15]], '#fffaf0'); oval(0, 0, 12, 12, '#fffaf0');
    c.strokeStyle = 'rgba(58,35,80,.14)'; c.lineWidth = 2.4; c.beginPath(); c.arc(0, 0, 10.6, 0, 7); c.stroke();
    c.strokeStyle = col; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, 10.6, -1.57, -1.57 + 6.283 * k); c.stroke();
    drawCup(0, 1.5, a.menu, 0.95); c.restore();
  }
  function heart(x, y, r, col) { oval(x - r * 0.5, y, r * 0.56, r * 0.56, col); oval(x + r * 0.5, y, r * 0.56, r * 0.56, col); poly([[x - r, y + r * 0.2], [x + r, y + r * 0.2], [x, y + r * 1.25]], col); }
  /** Small picture above a guest: heart, camera, note or chat dots. */
  function emote(p, kind, u) {
    c.save(); c.translate(p[0], p[1] + (calm ? 0 : Math.sin(time * 4 + p[0]) * 1.5)); c.scale(u, u); oval(0, 0, 9.5, 9.5, '#fffaf0');
    if (kind === 'camera') { rr(-6, -3.5, 12, 8, 1.6, '#3a2430'); oval(0, 0.5, 2.7, 2.7, '#8fe0ff'); rr(-2.5, -5, 5, 2, 0.6, '#3a2430'); } else if (kind === 'note') { c.fillStyle = '#7a68b8'; c.font = '800 13px sans-serif'; c.textAlign = 'center'; c.fillText('♪', 0, 4.5); c.textAlign = 'left'; }
    else if (kind === 'chat') [-4, 0, 4].forEach((x, i) => oval(x, (calm ? 0 : Math.sin(time * 6 - i) * 1.3), 1.5, 1.5, '#7a5f62')); else heart(0, -1.5, 4.6, '#e8437f'); c.restore();
  }
  function label(x, y, text, u, bg = '#3a2430', fg = '#fff6e2') { c.save(); c.translate(x, y); c.scale(u, u); c.font = '800 10.5px "Baloo 2",sans-serif'; const w = c.measureText(text).width + 12; rr(-w / 2, -8, w, 16, 8, bg); c.fillStyle = fg; c.textAlign = 'center'; c.fillText(text, 0, 3.8); c.textAlign = 'left'; c.restore(); }
  /** A line of speech over a guest, a member of staff or an item. */
  function speech(p, text, u) {
    c.save(); c.font = '700 12px "Baloo 2",sans-serif'; const words = text.split(' '), lines = ['']; words.forEach(w => { const l = lines[lines.length - 1]; if (l && c.measureText(l + ' ' + w).width > 150) lines.push(w); else lines[lines.length - 1] = l ? l + ' ' + w : w; });
    const w = Math.max(...lines.map(l => c.measureText(l).width)) + 20, h = lines.length * 15 + 11, x = Math.max(w / 2 + 6, Math.min(VW - w / 2 - 6, p[0])), y = Math.max(6, p[1] - h - 8);
    poly([[p[0] - 5, y + h - 1], [p[0] + 5, y + h - 1], [p[0], y + h + 8]], '#fffaf0'); rr(x - w / 2, y, w, h, 10, '#fffaf0'); c.fillStyle = '#3a2430'; c.textAlign = 'center'; lines.forEach((l, i) => c.fillText(l, x, y + 17 + i * 15)); c.restore();
  }

  // ── 7. Static layer: sky, ground, floor, walls (cached) ────
  function drawStatic(T, s, Lt) {
    // sky + skyline
    const HZ = OY + 64, g = c.createLinearGradient(0, 0, 0, HZ - 6); g.addColorStop(0, Lt.top); g.addColorStop(1, Lt.bot); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const far = mix(Lt.bot, '#5a4a7a', 0.35);
    if (s.venue === 0) for (let i = 0; i < W / 30 + 1; i++) { const h = 40 + hash('b' + i) % 62; c.fillStyle = i % 2 ? far : mix(far, Lt.bot, 0.35); c.fillRect(i * 30 - 8, HZ - h, 27, h + 40); if (Lt.lamp > 0.5) for (let k = 0; k < 8; k++) if (hash(i + '-' + k) % 3) { c.fillStyle = 'rgba(255,214,120,.8)'; c.fillRect(i * 30 - 3 + (k % 3) * 7, HZ + 6 - h + (k / 3 | 0) * 11, 3, 4); } }
    else if (s.venue === 1) {                               // inside a mall: a glass roof and the shops next door
      const hall = mix('#efe4dc', Lt.bot, 0.35); c.fillStyle = hall; c.fillRect(0, 34, W, HZ); for (let i = 0; i < W / 46; i++) { c.fillStyle = mix(Lt.top, '#ffffff', 0.25); c.fillRect(i * 46, 0, 43, 31); } rr(0, 31, W, 5, 0, '#c9a25a');
      for (let i = 0; i < W / 92 + 1; i++) { const x = i * 92 - 20, col = ['#5b6f9c', '#c7647a', '#4f9a8a', '#8a6fb0'][i % 4], y = HZ - 92; rr(x, y, 84, 100, 2, mix(hall, col, 0.35)); rr(x + 6, y + 24, 72, 70, 1, Lt.lamp > 0.3 ? '#ffe9b0' : '#dcecf0'); rr(x + 6, y + 7, 72, 13, 2, col); rr(x + 18, y + 11, 48, 4, 2, '#fffaf0'); for (let m = 0; m < 2; m++) { rr(x + 18 + m * 28, y + 48, 13, 30, 5, mix(col, '#fffaf0', 0.25 + m * 0.3)); oval(x + 24.5 + m * 28, y + 43, 4.5, 5, '#e8d8cc'); } }
    } else for (let i = 0; i < W / 36 + 1; i++) { const x = i * 36 - 10, q = 24 + hash('t' + i) % 14; rr(x - 2, HZ - 8, 4, 14, 0, mix(far, '#5c4030', 0.5)); oval(x, HZ - 8, q, q * 1.2, i % 2 ? mix(far, '#3f7d4a', 0.55) : mix(far, '#5c9a52', 0.55)); oval(x - q * 0.25, HZ - 14 - q * 0.3, q * 0.5, q * 0.5, mix(far, '#86b867', 0.5)); }
    // ground around the shop
    c.fillStyle = T.ground; c.fillRect(0, HZ, W, H - HZ);
    if (s.venue < 2) for (let i = -8; i < W / 40 + 8; i++) { line(i * 40, H, i * 40 + (H - HZ) * 2, HZ, 'rgba(58,35,80,.07)', 1); line(i * 40 + (H - HZ) * 2, H, i * 40, HZ, 'rgba(58,35,80,.07)', 1); }
    if (s.venue >= 2) { for (let i = 0; i < 90 * K * K; i++) { const x = hash('g' + i) % W, y = HZ + 4 + hash('h' + i) % Math.floor(H - HZ - 8); line(x, y, x + 1, y - 4, i % 3 ? dark(T.ground, 0.18) : light(T.ground, 0.3), 1.2); if (i % 11 === 0) oval(x, y - 5, 1.7, 1.7, ['#fff', '#ffd45e', '#ff9ab0'][i % 3]); }
      for (let i = 0; i < 7; i++) { const p = iso(DOOR[0] - 0.9 - i * 0.8, DOOR[1] + 0.5 + (i % 2) * 0.35); oval(p[0], p[1], 12, 5.4, dark(T.ground, 0.2)); oval(p[0], p[1] - 1.5, 12, 5.4, '#d9cdbb'); } }
    // slab
    const a = iso(0, N), b = iso(N, N), d = iso(N, 0);
    poly([a, b, [b[0], b[1] + 9], [a[0], a[1] + 9]], dark(T.skirt, 0.15)); poly([b, d, [d[0], d[1] + 9], [b[0], b[1] + 9]], dark(T.skirt, 0.38));
    onFloor(() => floor(T));
    onFloor(() => { R.rugs.forEach(q => { c.fillStyle = light(q[4], 0.25); c.beginPath(); c.roundRect(q[0], q[1], q[2], q[3], 0.25); c.fill(); c.strokeStyle = q[4]; c.lineWidth = 0.09; c.beginPath(); c.roundRect(q[0] + 0.13, q[1] + 0.13, q[2] - 0.26, q[3] - 0.26, 0.16); c.stroke(); });
      c.fillStyle = dark(T.skirt, 0.1); c.beginPath(); c.roundRect(0.1, DOOR[1] - 0.45, 0.85, 0.95, 0.08); c.fill(); c.strokeStyle = light(T.skirt, 0.4); c.lineWidth = 0.05; c.strokeRect(0.2, DOOR[1] - 0.35, 0.65, 0.75); });
    walls(T, s, Lt);
  }

  function floor(T) {
    const at = (i, j, f) => { c.save(); c.translate(i, j); f(); c.restore(); };
    c.beginPath(); c.rect(0, 0, N, N); c.clip(); c.fillStyle = T.f1; c.fillRect(0, 0, N, N);
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) at(i, j, () => {
      if (T.floor === 'gachbong') {                         // Saigon encaustic tile
        c.fillStyle = T.f2;[[0, 0], [1, 0], [0, 1], [1, 1]].forEach(p => { c.beginPath(); c.moveTo(p[0], p[1]); c.arc(p[0], p[1], 0.36, 0, 7); c.fill(); });
        c.fillStyle = T.f1;[[0, 0], [1, 0], [0, 1], [1, 1]].forEach(p => { c.beginPath(); c.arc(p[0], p[1], 0.2, 0, 7); c.fill(); });
        c.fillStyle = T.f3; for (let k = 0; k < 4; k++) { c.save(); c.translate(0.5, 0.5); c.rotate(k * Math.PI / 2); c.beginPath(); c.ellipse(0.17, 0, 0.17, 0.085, 0, 0, 7); c.fill(); c.restore(); }
        c.fillStyle = T.f2; c.beginPath(); c.arc(0.5, 0.5, 0.07, 0, 7); c.fill();
        c.strokeStyle = 'rgba(58,35,80,.13)'; c.lineWidth = 0.025; c.strokeRect(0, 0, 1, 1);
      } else if (T.floor === 'marble') {
        c.fillStyle = (i + j) % 2 ? T.f1 : T.f2; c.fillRect(0, 0, 1, 1); c.strokeStyle = 'rgba(120,100,120,.16)'; c.lineWidth = 0.02;
        const q = (hash(i + ':' + j) % 10) / 10; c.beginPath(); c.moveTo(0, q); c.quadraticCurveTo(0.5, 1 - q, 1, q * 0.6); c.stroke();
        c.fillStyle = T.f3; c.save(); c.rotate(Math.PI / 4); c.fillRect(-0.07, -0.07, 0.14, 0.14); c.restore();
      } else if (T.floor === 'brick') {
        for (let k = 0; k < 4; k++) for (let m = 0; m < 2; m++) { c.fillStyle = mix(T.f1, T.f2, (hash(i + 'x' + j + k + m) % 10) / 10); c.fillRect(m * 0.5 + 0.02 + (k % 2 ? 0.0 : 0), k * 0.25 + 0.02, 0.46, 0.21); }
      } else for (let k = 0; k < 3; k++) { c.fillStyle = [T.f1, T.f2, mix(T.f1, T.f2, 0.5)][(k + j * 3 + (i >> 1)) % 3]; c.fillRect(0, k / 3, 1.01, 0.315); }
    });
  }

  function walls(T, s, Lt) {
    const len = N * HW, open = s.venue >= 2, wh = open ? 40 : WALL, off = WALL - wh;
    const paint = (left) => {
      const base = left ? T.wall : T.wall2;
      if (s.venue === 2) {                                   // hedge with flowers
        for (let i = 0; i < len / 8.3; i++) oval(4 + i * 8.3, off + 6 + (i % 2) * 3, 10, 10, i % 2 ? base : light(base, 0.12));
        c.fillStyle = base; c.fillRect(0, off + 8, len, wh - 8);
        for (let i = 0; i < len / 3.6; i++) { const x = hash('l' + i + left) % len, y = off + 6 + hash('m' + i) % (wh - 10); oval(x, y, 3, 2, i % 2 ? light(base, 0.18) : dark(base, 0.18)); if (i % 8 === 0) oval(x, y - 2, 2.3, 2.3, ['#ff9ab0', '#fff', '#ffd45e'][i % 3]); }
      } else if (s.venue === 3) {                            // white railing in front of a lake
        c.fillStyle = base; c.fillRect(0, off - 26, len, wh + 26); for (let i = 0; i < len / 8; i++) line(hash('w' + i + left) % (len - 16), off - 20 + hash('v' + i) % 50, 14 + hash('w' + i + left) % (len - 16), off - 20 + hash('v' + i) % 50, 'rgba(255,255,255,.35)', 1.3);
        c.fillStyle = T.trim; c.fillRect(0, off + 6, len, 4); c.fillRect(0, WALL - 6, len, 6); for (let x = 2; x < len; x += 12) c.fillRect(x, off + 8, 3, wh - 10);
      } else {
        const g = c.createLinearGradient(0, 0, 0, WALL); g.addColorStop(0, light(base, 0.16)); g.addColorStop(1, dark(base, 0.06)); c.fillStyle = g; c.fillRect(0, 0, len, WALL);
        c.fillStyle = T.skirt; c.fillRect(0, WALL - 24, len, 24); c.fillStyle = light(T.skirt, 0.22); c.fillRect(0, WALL - 25, len, 2.5);
        for (let x = 10; x < len; x += 24) { c.strokeStyle = 'rgba(255,243,214,.13)'; c.lineWidth = 1.4; c.strokeRect(x, WALL - 19, 16, 13); }
        c.fillStyle = light(T.trim, 0.1); c.fillRect(0, 0, len, 4);
      }
    };
    onLeftWall(() => {
      paint(true);
      if (!open) { doorway(T, Lt); if (s.venue === 1) { windowPane(T, s, Lt, 58, 16, 72, 50); windowPane(T, s, Lt, 146, 16, 62, 50); } else windowPane(T, s, Lt, 66, 16, 92, 50); }
      else { rr(6, off - 6, 28, wh + 6, 0, T.ground); rr(2, off - 34, 5, wh + 34, 1, T.wood); rr(34, off - 34, 5, wh + 34, 1, T.wood); rr(-2, off - 38, 45, 7, 3, T.trim); }
      const pics = Math.min(3, s.eq.decoration || 0);
      if (!open) for (let i = 0; i < pics; i++) { const x = (s.venue ? 218 : 168) + (i % 2) * 22, y = 14 + (i >> 1) * 28 + (i % 2) * 6; rr(x, y, 17, 22, 1, T.wood); rr(x + 2, y + 2, 13, 18, 0.5, ['#fff3d6', '#d9efe6', '#fbdcd2'][i]); oval(x + 8.5, y + 9, 4, 4, ['#d9743f', '#2f7f79', '#e2503f'][i]); rr(x + 4, y + 14, 9, 3, 1, '#4a2a3a'); }
    });
    onRightWall(() => { paint(false); if (!open) backShelf(T, s); if (s.venue === 1) { rr(222, 14, 36, 42, 2, T.wood); rr(225, 17, 30, 36, 1, '#fff6e2'); drawCup(240, 36, 'latte', 1.5); rr(231, 47, 18, 2, 1, T.trim); } });
    if (open) [onLeftWall, onRightWall].forEach(on => on(() => { for (let k = 0; k < (s.eq.decoration || 0); k++) for (let i = 0; i < (len - 40) / 19; i++) { const x = (on === onLeftWall ? 44 : 4) + i * (on === onLeftWall ? 19 : 21), y = off - 4 + k * 12 + Math.sin(i * 1.1) * 2; poly([[x, y], [x + 11, y], [x + 5.5, y + 10]], ['#e2503f', '#f3c14b', '#3fae7a', '#f08aa4', '#fffaf0'][(i + k) % 5]); } }));
    if (!open) { const o = iso(0, 0); const g = c.createLinearGradient(o[0] - 26, 0, o[0] + 26, 0); g.addColorStop(0, 'rgba(58,35,80,0)'); g.addColorStop(0.5, 'rgba(58,35,80,.20)'); g.addColorStop(1, 'rgba(58,35,80,0)'); c.fillStyle = g; poly([[o[0] - 26, o[1] - WALL + 13], [o[0], o[1] - WALL], [o[0] + 26, o[1] - WALL + 13], [o[0] + 26, o[1] + 13], o, [o[0] - 26, o[1] + 13]], g); }
    // soft contact shadow where walls meet the floor
    onFloor(() => { [[1, 0], [0, 1]].forEach(v => { const g = c.createLinearGradient(0, 0, v[0] * 1.1, v[1] * 1.1); g.addColorStop(0, 'rgba(58,35,80,.30)'); g.addColorStop(1, 'rgba(58,35,80,0)'); c.fillStyle = g; c.fillRect(0, 0, N, N); }); });
  }
  function doorway(T, Lt) {
    rr(4, 26, 34, 72, [4, 4, 0, 0], T.wood); rr(7, 29, 28, 69, [3, 3, 0, 0], mix(Lt.bot, '#fff6e2', 0.25)); rr(7, 70, 28, 28, 0, light(T.wood, 0.1)); rr(20, 29, 2, 69, 0, T.wood); rr(17, 64, 2, 8, 1, '#f3c14b'); rr(24, 64, 2, 8, 1, '#f3c14b');
    rr(9, 38, 11, 8, 1.5, '#fff8e8'); c.fillStyle = '#2c6e63'; c.font = '700 5.5px sans-serif'; c.fillText('MỞ', 10.2, 44);
  }
  function windowPane(T, s, Lt, x, y, w, h) {
    rr(x - 4, y - 4, w + 8, h + 8, 3, T.wood); const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, Lt.top); g.addColorStop(1, Lt.bot); c.fillStyle = g; c.fillRect(x, y, w, h);
    const far = mix(Lt.bot, '#5a4a7a', 0.45); for (let i = 0; i < 7; i++) { const bh = 10 + hash('q' + i) % 24; c.fillStyle = i % 2 ? far : mix(far, Lt.bot, 0.3); c.fillRect(x + i * w / 7, y + h - bh, w / 7, bh); if (Lt.lamp > 0.5) { c.fillStyle = '#ffd678'; c.fillRect(x + i * w / 7 + 3, y + h - bh + 4, 2.4, 3); c.fillRect(x + i * w / 7 + 8, y + h - bh + 9, 2.4, 3); } }
    rr(x + w / 2 - 1.5, y, 3, h, 0, T.wood); rr(x, y + h * 0.42, w, 2.4, 0, T.wood); rr(x - 8, y + h + 3, w + 16, 5, 1.5, light(T.wood, 0.25));
    if (s.venue === 0) [[x - 21, 1], [x + w + 5, -1]].forEach(p => { rr(p[0], y - 3, 16, h + 6, 1.5, T.trim); for (let i = 0; i < 9; i++) rr(p[0] + 2.5, y + 1 + i * 5.6, 11, 2.6, 0.5, dark(T.trim, 0.25)); });
  }
  function backShelf(T, s) {
    const sh = (y) => { rr(92, y, 104, 4, 1, T.wood); rr(92, y + 4, 104, 2, 0, 'rgba(58,35,80,.22)'); };
    sh(30); sh(54); const jar = ['#6b3a24', '#c98a4b', '#8fbf5a', '#e6c98f', '#b0508f', '#3a1f14'];
    for (let i = 0; i < 6; i++) { rr(97 + i * 16, 17, 10, 13, 2, 'rgba(255,255,255,.75)'); rr(98 + i * 16, 21, 8, 8.5, 1.5, jar[i]); rr(97 + i * 16, 15, 10, 3, 1, T.wood); }
    for (let i = 0; i < 8; i++) { rr(96 + i * 12.4, 46, 7, 8, [1, 1, 3, 3], i % 3 === 1 ? T.chair : '#fffaf0'); }
    rr(40, 14, 40, 46, 2, T.wood); rr(43, 17, 34, 40, 1, '#33403c'); c.fillStyle = '#ffe9b8'; c.font = '700 6.5px sans-serif'; c.fillText('MENU', 50, 26); for (let i = 0; i < 4; i++) { rr(47, 31 + i * 6.2, 14 + (i * 5) % 7, 1.6, 0.8, '#f5efe2'); rr(68, 31 + i * 6.2, 6, 1.6, 0.8, '#f3c14b'); }
  }

  // ── 8. Furniture and trend items (depth-sorted) ────────────
  function counterSeg(T, i) { box(3 + i, 1.2, 0, 1.02, 0.8, 24, T.counter); onFaceY(3 + i, 2.0, 24, () => { rr(3, 5, 18, 14, 1.5, light(T.counter, 0.12)); rr(5, 7, 14, 10, 1, T.counter); }); box(3 + i, 1.12, 24, 1.02, 0.96, 3.5, T.counterTop); }
  function machine(T, s) {
    const lv = s.eq.espresso_mach || 0, col = ['#b9bcc6', '#d65a4a', '#2f8577', '#f3c14b'][lv], w = 0.95 + lv * 0.18, x = 6.2, z = 27.5;
    box(x, 1.28, z, w, 0.62, 5, dark(col, 0.2)); box(x, 1.28, z + 5, w, 0.3, 9, col); box(x - 0.03, 1.25, z + 14, w + 0.06, 0.68, 8, col);
    for (let i = 0; i <= Math.min(2, lv); i++) { const p = iso(x + 0.26 + i * 0.34, 1.75, z + 13); line(p[0], p[1], p[0], p[1] + 3, '#4a3b46', 2.6); drawCup(p[0], p[1] + 7, 'coffee', 0.5); }
    onFaceY(x - 0.03, 1.93, z + 22, () => { [0, 1, 2].forEach(i => oval(5 + i * 5, 4, 1.2, 1.2, ['#5ed0b5', '#ffd45e', '#ff6b81'][(i + (time * 1.5 | 0)) % 3])); });
    if (lv === 3) { const p = iso(x + w / 2, 1.6, z + 22); poly([[p[0] - 6, p[1]], [p[0] - 7, p[1] - 8], [p[0] - 3, p[1] - 4], [p[0], p[1] - 10], [p[0] + 3, p[1] - 4], [p[0] + 7, p[1] - 8], [p[0] + 6, p[1]]], '#ffe08a'); }
  }
  function pastry(T, s) {
    const lv = s.eq.bakery || 0; box(3.25, 1.3, 27.5, 1.3, 0.6, 3, T.wood);
    for (let r = 0; r <= Math.min(1, lv); r++) for (let i = 0; i < 3; i++) { const p = iso(3.5 + i * 0.38, 1.65, 34 + r * 9); drawCup(p[0], p[1], ['croissant', 'cheesecake', 'tiramisu'][(i + r) % 3], 0.72); }
    const h = 13 + Math.min(1, lv) * 8, A = iso(3.25, 1.9, 30.5), B = iso(4.55, 1.9, 30.5), C = iso(4.55, 1.3, 30.5);
    poly([A, B, [B[0], B[1] - h], [A[0], A[1] - h]], 'rgba(210,240,250,.30)'); poly([B, C, [C[0], C[1] - h], [B[0], B[1] - h]], 'rgba(160,200,230,.32)');
    if (lv > 1) { const p = iso(3.9, 1.6, 31 + h); oval(p[0], p[1], 9, 4, '#fffaf0'); rr(p[0] - 6, p[1] - 9, 12, 8, 2, '#f7c6cf'); oval(p[0], p[1] - 9, 6, 2.6, '#fff3f0'); oval(p[0], p[1] - 11, 1.7, 1.7, '#e2503f'); }
    line(A[0], A[1] - h, B[0], B[1] - h, 'rgba(255,255,255,.85)', 1.2); line(B[0], B[1] - h, C[0], C[1] - h, 'rgba(255,255,255,.7)', 1.2); line(A[0] + 5, A[1] - 2, A[0] + 11, A[1] - h + 6, 'rgba(255,255,255,.5)', 2);
  }
  function chair(T, x, y, dir, i, side) {
    const col = i % 2 ? T.chair2 : T.chair; shadow(x, y, 0.42, 0.18);
    if (side && T.id !== 'street') { box(x - 0.07, y - 0.07, 0, 0.14, 0.14, 7, T.wood); box(x - 0.25, y - 0.25, 7, 0.5, 0.5, 3, col); }
    else if (T.id === 'street') { box(x - 0.24, y - 0.24, 0, 0.48, 0.48, 9, dark(col, 0.12), light(col, 0.15)); }   // low plastic stool
    else { box(x - 0.07, y - 0.07, 0, 0.14, 0.14, 7, T.wood); box(x - 0.27, y - 0.27, 7, 0.54, 0.54, 3, col); if (dir > 0) box(x - 0.31, y - 0.27, 8, 0.1, 0.54, 15, col); }
  }
  function chairBack(T, x, y, dir, i) { if (T.id !== 'street' && dir < 0) box(x + 0.22, y - 0.27, 8, 0.1, 0.54, 13, i % 2 ? T.chair2 : T.chair); }
  function table(T, x, y, n) {
    const p = iso(x, y), k = n > 2 ? 1.32 : 1; shadow(x, y, 0.6 * k); line(p[0], p[1] - 2, p[0], p[1] - 17, dark(T.wood, 0.25), 4 * k); oval(p[0], p[1] - 1, 7 * k, 3.5 * k, dark(T.wood, 0.3));
    oval(p[0], p[1] - 17, 16.5 * k, 8.3 * k, dark(T.wood, 0.22)); oval(p[0], p[1] - 20, 16.5 * k, 8.3 * k, light(T.wood, 0.28)); oval(p[0] - 2, p[1] - 20.8, 12.5 * k, 5.6 * k, light(T.wood, 0.36));
    rr(p[0] - 1.6, p[1] - 27, 3.4, 5.5, 1, '#fffaf0'); oval(p[0], p[1] - 29, 2.4, 2.4, '#ff8a9c'); oval(p[0], p[1] - 29, 0.9, 0.9, '#ffd45e');
  }
  // Big things that belong to the place itself. They stand in ROOMS[].feat.
  const FEAT = {
    fountain(x, y) {
      const p = iso(x, y), w = calm ? 0.5 : time; oval(p[0], p[1] + 2, 40, 20, 'rgba(58,35,80,.22)'); oval(p[0], p[1], 37, 18.5, '#a99a8c'); oval(p[0], p[1] - 9, 37, 18.5, '#e9dfd0'); oval(p[0], p[1] - 9, 31, 15, '#4fa9bd');
      for (let i = 0; i < 3; i++) { const k = (w * 0.5 + i / 3) % 1; c.strokeStyle = `rgba(255,255,255,${0.6 * (1 - k)})`; c.lineWidth = 1.3; c.beginPath(); c.ellipse(p[0], p[1] - 9, 8 + k * 21, 4 + k * 10, 0, 0, 7); c.stroke(); }
      [[-19, -6], [17, -3], [4, 2]].forEach((q, i) => { oval(p[0] + q[0], p[1] - 9 + q[1], 5, 2.5, '#3f8f5a'); if (i < 2) { oval(p[0] + q[0], p[1] - 11.5 + q[1], 2.8, 2.3, '#f6a8c0'); oval(p[0] + q[0], p[1] - 12 + q[1], 1.1, 1, '#ffe08a'); } });
      rr(p[0] - 4, p[1] - 34, 8, 26, 2, '#cfc2b2'); oval(p[0], p[1] - 34, 15, 6.5, '#bdb0a0'); oval(p[0], p[1] - 36, 15, 6.5, '#e9dfd0'); oval(p[0], p[1] - 36, 11.5, 4.6, '#6fc3d3');
      for (let i = 0; i < 9; i++) { const a = i * 0.7, k = (w * 0.9 + i * 0.23) % 1; oval(p[0] + Math.cos(a) * (4 + k * 15), p[1] - 46 - Math.sin(k * 3.14) * 12 + k * k * 34, 1.5, 2.1, 'rgba(226,246,252,.9)'); }
    },
    tree(x, y, T) {
      const p = iso(x, y), sw = calm ? 0 : Math.sin(time * 0.9) * 1.6; oval(p[0], p[1] + 2, 44, 21, 'rgba(58,35,80,.24)'); oval(p[0], p[1] - 4, 36, 18, dark(T.wood, 0.3)); oval(p[0], p[1] - 9, 36, 18, light(T.wood, 0.3)); oval(p[0], p[1] - 9, 22, 11, dark(T.wood, 0.15)); oval(p[0], p[1] - 9, 20, 9.5, '#6b4a34');
      c.fillStyle = '#7d5236'; c.beginPath(); c.moveTo(p[0] - 10, p[1] - 8); c.quadraticCurveTo(p[0] - 5, p[1] - 34, p[0] - 8, p[1] - 66); c.lineTo(p[0] + 8, p[1] - 66); c.quadraticCurveTo(p[0] + 4, p[1] - 34, p[0] + 11, p[1] - 8); c.fill(); line(p[0] + 2, p[1] - 46, p[0] + 18, p[1] - 66, '#7d5236', 5);
      [[-24, -78, 23, '#4c8a4a'], [22, -80, 24, '#4c8a4a'], [0, -98, 28, '#5d9e54'], [-16, -96, 19, '#73b262'], [16, -102, 18, '#73b262'], [-2, -112, 15, '#8cc474']].forEach((q, i) => oval(p[0] + q[0] + sw * (1 + i * 0.2), p[1] + q[1], q[2], q[2] * 0.82, q[3]));
      [[-27, -66], [-6, -72], [17, -66], [30, -74]].forEach((q, i) => { line(p[0] + q[0] + sw, p[1] + q[1], p[0] + q[0] + sw, p[1] + q[1] + 9, '#4a3b46', 0.9); oval(p[0] + q[0] + sw, p[1] + q[1] + 14, 4.4, 5.2, ['#e2503f', '#f3a12e', '#d9437a', '#ffd45e'][i]); });
    },
    lantern(x, y, T, lamp) { const p = iso(x, y); oval(p[0], p[1], 6, 3, 'rgba(58,35,80,.25)'); line(p[0], p[1], p[0], p[1] - 44, '#4a3b46', 2.6); rr(p[0] - 5, p[1] - 56, 10, 12, 2, lamp > 0.25 ? '#ffe08a' : '#fff3cf'); rr(p[0] - 6.5, p[1] - 59, 13, 3.5, 1, '#4a3b46'); rr(p[0] - 5.5, p[1] - 45, 11, 2.4, 1, '#4a3b46'); }
  };
  const ART = {
    plant(x, y) { box(x - 0.25, y - 0.25, 0, 0.5, 0.5, 12, '#d9743f'); const p = iso(x, y, 12), w = calm ? 0 : Math.sin(time * 1.3 + x) * 1.2; [[-11, -12], [11, -13], [-6, -24], [7, -25], [0, -30], [-13, -4], [13, -5]].forEach((q, i) => { c.strokeStyle = i % 2 ? '#4f9a57' : '#357a4b'; c.lineWidth = 5.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(p[0], p[1]); c.quadraticCurveTo(p[0] + q[0] * 0.2, p[1] + q[1] * 0.9, p[0] + q[0] + w, p[1] + q[1]); c.stroke(); }); },
    cat(x, y) { const p = iso(x, y), s = calm ? 0 : Math.sin(time * 3) * 3; oval(p[0], p[1], 9, 4, 'rgba(58,35,80,.25)'); c.strokeStyle = '#e8963f'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(p[0] - 7, p[1] - 3); c.quadraticCurveTo(p[0] - 15, p[1] - 5, p[0] - 13 + s, p[1] - 14); c.stroke(); oval(p[0], p[1] - 6, 8, 6.5, '#f2a54e'); oval(p[0] + 5, p[1] - 13, 6.2, 5.4, '#f2a54e'); poly([[p[0], p[1] - 16], [p[0] + 1, p[1] - 22], [p[0] + 5, p[1] - 18]], '#e8963f'); poly([[p[0] + 6, p[1] - 18], [p[0] + 10, p[1] - 22], [p[0] + 11, p[1] - 15]], '#e8963f'); oval(p[0] + 3.5, p[1] - 13, 0.9, 1.3, '#3a2430'); oval(p[0] + 8, p[1] - 13, 0.9, 1.3, '#3a2430'); oval(p[0] + 2, p[1] - 3, 3.4, 2.6, '#fff3d6'); },
    dog(x, y) { const p = iso(x, y), s = calm ? 0 : Math.sin(time * 9) * 2; oval(p[0], p[1], 12, 5, 'rgba(58,35,80,.25)'); line(p[0] - 9, p[1] - 11, p[0] - 13, p[1] - 17 + s, '#e0a64c', 4.5); [[-6, 0], [5, 1], [-2, -1], [9, -1]].forEach(q => line(p[0] + q[0], p[1] - 7, p[0] + q[0], p[1] - 1 + q[1], '#d99a3e', 3.6)); rr(p[0] - 11, p[1] - 15, 21, 10, 5, '#e9b25a'); oval(p[0] + 10, p[1] - 18, 7.6, 7, '#e9b25a'); oval(p[0] + 13, p[1] - 15.5, 4.6, 3.6, '#fff3d6'); oval(p[0] + 16, p[1] - 17, 1.4, 1.1, '#3a2430'); oval(p[0] + 10.5, p[1] - 19.5, 1, 1.3, '#3a2430'); poly([[p[0] + 4, p[1] - 21], [p[0] + 5, p[1] - 28], [p[0] + 9, p[1] - 24]], '#cf8f35'); poly([[p[0] + 10, p[1] - 24], [p[0] + 14, p[1] - 28], [p[0] + 15, p[1] - 21]], '#cf8f35'); rr(p[0] + 4, p[1] - 13, 9, 2.4, 1, '#e2503f'); },
    books(x, y, T) { box(x - 0.35, y - 0.7, 0, 0.55, 1.4, 58, T.wood); const f = iso(x + 0.2, y + 0.7, 58); surface([1, -0.5, 0, 1], f, () => { for (let r = 0; r < 3; r++) { rr(3, 4 + r * 18, 28, 14, 0.5, dark(T.wood, 0.5)); for (let i = 0; i < 7; i++) { const h = 9 + hash(r + 'k' + i) % 5; rr(4 + i * 3.8, 18 + r * 18 - h, 3.2, h, 0.5, ['#d9543f', '#f3c14b', '#3f8f86', '#fff3d6', '#5b6f9c', '#f08aa4'][(i + r) % 6]); } } }); },
    piano(x, y) { box(x - 0.55, y - 0.35, 0, 1.2, 0.6, 32, '#3a2a3f'); box(x - 0.55, y + 0.2, 14, 1.2, 0.3, 4, '#fffaf0'); const p = iso(x, y, 46), t = time % 2 / 2; c.fillStyle = `rgba(255,243,214,${1 - t})`; c.font = '700 13px sans-serif'; c.fillText('♪', p[0] + Math.sin(time * 3) * 5, p[1] - t * 22); },
    cart(x, y, T, a) { shadow(x, y, 0.55); box(x - 0.36, y - 0.26, 0, 0.72, 0.52, 15, a[0], T.counterTop); const q = iso(x - 0.12, y, 19), q2 = iso(x + 0.2, y, 19); drawCup(q[0], q[1], a[1], 0.62); drawCup(q2[0], q2[1], a[1], 0.62);
      [[-0.34, 0.24], [0.34, 0.24], [0.34, -0.24]].forEach(k => { const b = iso(x + k[0], y + k[1], 15); line(b[0], b[1], b[0], b[1] - 17, '#fffaf0', 1.4); });
      const A = iso(x - 0.44, y + 0.34, 32), B = iso(x + 0.44, y + 0.34, 32), C = iso(x + 0.44, y - 0.34, 32), D = iso(x - 0.44, y - 0.34, 32), M = iso(x, y, 41); for (const [u, v, n] of [[D, C, 0], [A, D, 0], [B, C, 0.18], [A, B, 0]]) for (let i = 0; i < 4; i++) { const l = k => [u[0] + (v[0] - u[0]) * k, u[1] + (v[1] - u[1]) * k]; poly([l(i / 4), l((i + 1) / 4), M], dark(i % 2 ? '#fffaf0' : a[0], n)); } },
    sofa(x, y, T, a) { const p = iso(x, y); oval(p[0], p[1], 21, 10.5, light(a[0], 0.45)); oval(p[0], p[1], 17, 8.5, light(a[0], 0.25)); box(x - 0.34, y - 0.34, 2, 0.16, 0.68, 20, a[0]); box(x - 0.34, y - 0.38, 2, 0.66, 0.14, 13, a[0]); box(x - 0.18, y - 0.24, 2, 0.46, 0.48, 8, light(a[0], 0.2)); box(x - 0.34, y + 0.24, 2, 0.66, 0.14, 13, a[0]); },
    stage(x, y, T, a) { const p = iso(x, y); oval(p[0], p[1] + 1, 21, 10.5, dark(a[0], 0.35)); oval(p[0], p[1] - 4, 21, 10.5, a[0]); oval(p[0], p[1] - 4, 16, 8, light(a[0], 0.22)); line(p[0], p[1] - 4, p[0], p[1] - 29, '#4a3b46', 1.8); line(p[0], p[1] - 29, p[0] + 5, p[1] - 33, '#4a3b46', 1.8); oval(p[0] + 6, p[1] - 34, 2.9, 2.9, '#d5dbe6'); oval(p[0], p[1] - 4, 5, 2.4, '#4a3b46');
      for (let i = 0; i < 2; i++) { const k = calm ? 0.3 : (time * 0.5 + i / 2) % 1; c.fillStyle = `rgba(255,243,214,${1 - k})`; c.font = '700 11px sans-serif'; c.fillText(i ? '♫' : '♪', p[0] - 12 + i * 20 + Math.sin(time * 3 + i) * 3, p[1] - 14 - k * 26); } },
    arcade(x, y, T, a) { shadow(x, y, 0.5); box(x - 0.28, y - 0.28, 0, 0.56, 0.56, 22, a[0]); box(x - 0.28, y - 0.28, 22, 0.56, 0.36, 20, a[0], light(a[0], 0.4)); onFaceY(x - 0.28, y + 0.08, 42, () => { rr(1.6, 2, 10, 4, 1, '#ffd45e'); rr(1.6, 8, 10, 9, 1, '#1f2440'); oval(4 + (calm ? 0 : (time * 5 | 0) % 6), 13, 1.2, 1.2, '#5ed0b5'); oval(9, 10.5, 1, 1, '#ff6b81'); }); const j = iso(x - 0.1, y + 0.18, 22); line(j[0], j[1], j[0], j[1] - 4, '#2a2230', 1.4); oval(j[0], j[1] - 5, 1.8, 1.8, '#e2503f'); },
    screen(x, y, T, a) { shadow(x, y, 0.5); box(x - 0.4, y - 0.18, 0, 0.8, 0.36, 10, T.wood); box(x - 0.44, y - 0.04, 12, 0.88, 0.08, 23, '#2a2733'); onFaceY(x - 0.44, y + 0.04, 35, () => { rr(1.6, 1.8, 18, 18.5, 1, a[0]); poly([[8, 7], [14, 11], [8, 15]], '#fffaf0'); }); },
    jersey(x, y, T, a) { const p = iso(x, y); shadow(x, y, 0.45); line(p[0], p[1] - 1, p[0], p[1] - 34, T.wood, 2); oval(p[0], p[1] - 1, 7, 3.5, dark(T.wood, 0.2)); const Y = p[1] - 33; poly([[p[0] - 7, Y], [p[0] + 7, Y], [p[0] + 14, Y + 7], [p[0] + 9, Y + 11], [p[0] + 7.5, Y + 9], [p[0] + 7.5, Y + 23], [p[0] - 7.5, Y + 23], [p[0] - 7.5, Y + 9], [p[0] - 9, Y + 11], [p[0] - 14, Y + 7]], a[0]); [-4.5, 2].forEach(k => rr(p[0] + k, Y + 1, 2.8, 22, 0, a[1])); oval(p[0], Y, 3.2, 2, dark(a[0], 0.3)); },
    trophy(x, y, T, a) { shadow(x, y, 0.45); box(x - 0.26, y - 0.26, 0, 0.52, 0.52, 15, '#4a3b46', T.counterTop); const p = iso(x, y, 15); rr(p[0] - 4.5, p[1] - 4, 9, 4, 1, dark(a[0], 0.3)); line(p[0], p[1] - 4, p[0], p[1] - 9, a[0], 3); c.strokeStyle = dark(a[0], 0.15); c.lineWidth = 1.8; c.beginPath(); c.arc(p[0] - 7, p[1] - 16, 3.6, 1.2, 5.2); c.stroke(); c.beginPath(); c.arc(p[0] + 7, p[1] - 16, 3.6, -2, 2); c.stroke(); c.fillStyle = a[0]; c.beginPath(); c.moveTo(p[0] - 7.5, p[1] - 22); c.lineTo(p[0] + 7.5, p[1] - 22); c.quadraticCurveTo(p[0] + 6.5, p[1] - 9, p[0], p[1] - 8); c.quadraticCurveTo(p[0] - 6.5, p[1] - 9, p[0] - 7.5, p[1] - 22); c.fill(); oval(p[0], p[1] - 22, 7.5, 2.4, light(a[0], 0.5)); line(p[0] - 4, p[1] - 19, p[0] - 3, p[1] - 13, 'rgba(255,255,255,.7)', 1.6); },
    mirror(x, y, T, a) { shadow(x, y, 0.5); box(x - 0.4, y - 0.05, 0, 0.8, 0.1, 42, a[0]); onFaceY(x - 0.4, y + 0.05, 42, () => { const g = c.createLinearGradient(0, 0, 18, 40); g.addColorStop(0, '#e6f6fa'); g.addColorStop(1, '#a9cfe0'); rr(2, 2.4, 15.2, 36, 2, g); line(5, 14, 11, 6, 'rgba(255,255,255,.9)', 2); line(6, 21, 14, 10, 'rgba(255,255,255,.7)', 1.4); }); },
    bonsai(x, y, T, a) { shadow(x, y, 0.5); box(x - 0.38, y - 0.3, 0, 0.76, 0.6, 5, T.wood, '#efe6d2'); const p = iso(x, y, 5); c.strokeStyle = '#7a4a2a'; c.lineWidth = 3; c.beginPath(); c.moveTo(p[0], p[1]); c.quadraticCurveTo(p[0] + 7, p[1] - 9, p[0] - 1, p[1] - 18); c.stroke(); [[-7, -18], [4, -23], [9, -13]].forEach((k, i) => { oval(p[0] + k[0], p[1] + k[1], 8, 5, i % 2 ? light(a[0], 0.25) : a[0]); oval(p[0] + k[0] - 2, p[1] + k[1] - 1.5, 4, 2, light(a[0], 0.45)); }); oval(p[0] - 10, p[1] - 1, 3, 2, '#9a95a8'); },
    decks(x, y, T, a) { shadow(x, y, 0.6); box(x - 0.48, y - 0.26, 0, 0.96, 0.52, 20, a[0]); [-0.24, 0.24].forEach((k, i) => { const p = iso(x + k, y, 20.5), t = calm ? 0 : time * 4 + i; oval(p[0], p[1], 7.5, 3.8, '#1f1b24'); oval(p[0], p[1], 2.4, 1.2, i ? '#5ed0b5' : '#ff6b81'); line(p[0], p[1], p[0] + Math.cos(t) * 6, p[1] + Math.sin(t) * 3, 'rgba(255,255,255,.5)', 0.8); }); onFaceY(x - 0.48, y + 0.26, 20, () => { for (let i = 0; i < 6; i++) { const h = calm ? 7 : 4 + Math.abs(Math.sin(time * 6 + i * 1.3)) * 9; rr(3 + i * 3, 17 - h, 2, h, 0.5, ['#ff6b81', '#ffd45e', '#5ed0b5'][i % 3]); } }); },
    pethouse(x, y, T, a) { shadow(x, y, 0.6); box(x - 0.34, y - 0.3, 0, 0.68, 0.6, 15, '#f6dcb4'); onFaceY(x - 0.34, y + 0.3, 15, () => { rr(4.5, 4, 7.5, 11, [4, 4, 0, 0], '#4a2a3a'); }); const A = iso(x - 0.42, y + 0.38, 15), B = iso(x + 0.42, y + 0.38, 15), C = iso(x + 0.42, y - 0.38, 15), R1 = iso(x, y + 0.38, 29), R2 = iso(x, y - 0.38, 29); poly([A, B, R1], light(a[0], 0.1)); poly([B, C, R2, R1], dark(a[0], 0.18)); },
    boardgame(x, y, T, a) { shadow(x, y, 0.55); box(x - 0.36, y - 0.36, 0, 0.72, 0.72, 13, T.wood, a[0]); onFaceTop(x - 0.28, y - 0.28, 13.2, () => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? '#fffaf0' : '#3a2430'; c.fillRect(i * 0.14, j * 0.14, 0.14, 0.14); } }); const p = iso(x + 0.05, y, 15); oval(p[0], p[1] - 2, 2, 2.6, '#e2503f'); oval(p[0] - 6, p[1] - 1, 2, 2.6, '#ffd45e'); },
    plinth(x, y, T, icon) { shadow(x, y, 0.45); box(x - 0.3, y - 0.3, 0, 0.6, 0.6, 9, T.counter, T.counterTop); const p = iso(x, y, 9); c.font = '19px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#000'; c.fillText(icon || '✨', p[0], p[1] - 1 + (calm ? 0 : Math.sin(time * 2 + x) * 1)); c.textAlign = 'left'; }
  };
  function speaker(T, s) { const h = s.eq.speaker > 1 ? 54 : 38; box(8.35, 0.4, 0, 0.5, 0.5, h, '#3a2f45', s.eq.speaker > 1 ? '#f3c14b' : undefined); onFaceY(8.35, 0.9, h, () => { const k = calm ? 0 : Math.abs(Math.sin(time * 7)); oval(6, 10, 3 + k * 0.5, 3 + k * 0.5, '#8a7a99'); oval(6, 25, 4.4 + k * 0.7, 4.4 + k * 0.7, '#8a7a99'); oval(6, 25, 2, 2, '#ffd45e'); }); }
  function fridge(T, s) { const h = s.eq.fridge > 1 ? 74 : 62; box(1.6, 0.25, 0, 0.9, 0.7, h, s.eq.fridge > 1 ? '#f0b94e' : '#dfe9ee'); onFaceY(1.6, 0.95, h, () => { rr(3, 5, 16, 50, 1.5, '#8fd0e4'); for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) rr(5 + i * 4.6, 10 + r * 16, 3.4, 9, 1, ['#e2503f', '#f3c14b', '#3fae7a', '#b56bd0'][(i + r + s.eq.fridge) % 4]); }); }

  // ── 8b. Equipment that came with V14. Each: [depth key, draw(T, s, level)] ──
  const EQUIP_AT = { espresso_mach: [6.6, 1.5, 45], seating: [4.8, 6.6, 20], decoration: [0, 1, 70], speaker: [8.6, 0.6, 30], fridge: [2, 0.6, 50], bakery: [3.9, 1.5, 40], wifi: [8.5, 0, 74], bar_counter: [8.5, 1.5, 30], auto_espresso: [5.9, 1.5, 40], cooling_sys: [5.2, 0, 90], premium_store: [2.9, 0.5, 25], outdoor_tent: [3.4, 11, 30], chandelier: [4.6, 4.8, 92], smart_pos: [5.3, 1.5, 42] };
  const EQUIP = {
    bar_counter: [9.4, (T, s, lv) => {
      box(8.05, 1.2, 0, 0.9, 0.8, 30, T.wood); box(8.0, 1.12, 30, 1.0, 0.96, 3, lv > 1 ? '#f3c14b' : T.counterTop);
      for (let i = 0; i < 2 + lv; i++) { const p = iso(8.18 + i * 0.2, 1.45, 33), col = ['#3fae7a', '#e2503f', '#f3c14b', '#b56bd0'][i]; rr(p[0] - 2, p[1] - 10, 4, 10, 1.2, col); rr(p[0] - 0.9, p[1] - 14, 1.8, 5, 0.6, col); rr(p[0] - 1.6, p[1] - 7, 3.2, 3, 0, '#fffaf0'); }
      [8.25, 8.75].slice(0, lv).forEach(x => { const p = iso(x, 2.4); oval(p[0], p[1], 5, 2.5, '#4a3b46'); line(p[0], p[1], p[0], p[1] - 15, '#c9a25a', 2); oval(p[0], p[1] - 15, 6.5, 3.3, dark(T.chair, 0.25)); oval(p[0], p[1] - 17, 6.5, 3.3, T.chair); });
    }],
    auto_espresso: [7.6, (T, s, lv) => {
      const p = iso(5.9, 1.6, 27.5), w = calm ? 0 : Math.sin(time * 5) * 3, col = ['', '#dfe9ee', '#5ed0b5', '#f3c14b'][lv];
      line(p[0] - 6, p[1] - 9, p[0] - 10, p[1] - 4 + w, '#6d6478', 2.4); line(p[0] + 6, p[1] - 9, p[0] + 10, p[1] - 12 - w, '#6d6478', 2.4); oval(p[0] + 10.5, p[1] - 13 - w, 1.8, 1.8, '#e2503f');
      rr(p[0] - 6, p[1] - 13, 12, 13, 3, col); rr(p[0] + 1, p[1] - 13, 5, 13, [0, 3, 3, 0], dark(col, 0.16)); rr(p[0] - 7, p[1] - 24, 14, 10, 4, col); rr(p[0] - 5, p[1] - 22, 10, 6, 2.4, '#2a2733'); [-2.2, 2.2].forEach(k => oval(p[0] + k, p[1] - 19, 1.1, 1.4, '#8fe0ff')); line(p[0], p[1] - 24, p[0], p[1] - 28, '#6d6478', 1.2); oval(p[0], p[1] - 29, 1.6, 1.6, (time * 2 | 0) % 2 ? '#ff6b81' : '#ffd45e');
      if (lv > 1) rr(p[0] - 2.5, p[1] - 9, 5, 4, 1, '#fffaf0'); if (lv > 2) poly([[p[0] - 4, p[1] - 24], [p[0] - 5, p[1] - 30], [p[0], p[1] - 27], [p[0] + 5, p[1] - 30], [p[0] + 4, p[1] - 24]], '#e2503f');
    }],
    premium_store: [3.3, (T, s, lv) => {
      box(2.62, 0.2, 0, 0.5, 0.5, 15, '#c98a4b'); onFaceY(2.62, 0.7, 15, () => rr(3, 4, 6, 5, 0.5, '#fffaf0'));
      if (lv > 1) { box(2.64, 0.22, 15, 0.46, 0.46, 13, '#b5743a'); onFaceY(2.64, 0.68, 28, () => rr(3, 4, 5.5, 4, 0.5, '#f3c14b')); }
      if (lv > 2) { const p = iso(2.87, 0.45, 28); rr(p[0] - 7, p[1] - 15, 14, 16, 5, '#e6d2ac'); rr(p[0] - 4, p[1] - 18, 8, 5, 2, '#d3bb8c'); oval(p[0], p[1] - 7, 2.6, 3.4, '#6b3a24'); }
    }],
    outdoor_tent: [99, (T, s, lv) => {
      [tentAt(0), tentAt(1)].slice(0, lv).forEach(([x, y], n) => { const p = iso(x, y), cols = n ? ['#2f8577', '#fffaf0'] : ['#e2503f', '#fffaf0'];
        oval(p[0], p[1] + 1, 30, 13, 'rgba(58,35,80,.2)'); [[-0.75, 0.1], [0.75, -0.1]].forEach(k => box(x + k[0] - 0.2, y + k[1] - 0.2, 0, 0.4, 0.4, 8, n ? T.chair2 : T.chair)); oval(p[0], p[1] - 13, 12, 6, dark(T.wood, 0.2)); oval(p[0], p[1] - 15, 12, 6, light(T.wood, 0.3)); line(p[0], p[1], p[0], p[1] - 50, '#fffaf0', 2.2); drawCup(p[0] + 5, p[1] - 18, 'bubble_tea', 0.6);
        for (let i = 0; i < 8; i++) { const a = i * 0.7854, b = a + 0.7854; if (Math.sin(a + 0.39) < 0) poly([[p[0], p[1] - 62], [p[0] + Math.cos(a) * 31, p[1] - 44 + Math.sin(a) * 11], [p[0] + Math.cos(b) * 31, p[1] - 44 + Math.sin(b) * 11]], dark(cols[i % 2], 0.25)); }
        for (let i = 0; i < 8; i++) { const a = i * 0.7854, b = a + 0.7854; if (Math.sin(a + 0.39) >= 0) poly([[p[0], p[1] - 62], [p[0] + Math.cos(a) * 31, p[1] - 44 + Math.sin(a) * 11], [p[0] + Math.cos(b) * 31, p[1] - 44 + Math.sin(b) * 11]], dark(cols[i % 2], i < 2 ? 0.1 : 0)); } oval(p[0], p[1] - 62, 2, 2, '#f3c14b'); });
    }],
    smart_pos: [7.1, (T, s, lv) => {
      const w = 0.42 + lv * 0.08, h = 14 + lv * 3, x = 5.12; box(x + 0.12, 1.42, 27.5, 0.24, 0.3, 4, '#4a3b46'); box(x, 1.5, 31, w, 0.08, h, '#2a2733');
      onFaceY(x, 1.58, 31 + h, () => { rr(1.2, 1.4, w * 24 - 2.4, h - 2.8, 1, '#1f5a52'); for (let i = 0; i < 2 + lv; i++) { const k = 3 + i * (h - 8) / (1 + lv); rr(2.4 + i * 2.5, h - 2.6 - k, 1.7, k, 0.3, i % 2 ? '#5ed0b5' : '#ffd45e'); } });
    }]
  };
  /** Equipment hanging on the right wall. In the open venues it hangs on a post. */
  function wallGear(T, s, open) {
    if (s.eq.cooling_sys) { if (open) { rr(112, 4, 3, 56, 1, T.wood); rr(140, 4, 3, 56, 1, T.wood); } const w = 34 + s.eq.cooling_sys * 8, x = 102; rr(x, 2.5, w, 11, 2, '#f4f8fa'); rr(x, 9.5, w, 4, [0, 0, 2, 2], '#cfdde4'); rr(x + 3, 10.8, w - 6, 1.2, 0.5, '#8aa3b0'); oval(x + w - 4, 5.5, 1.1, 1.1, '#3fae7a');
      for (let i = 0; i < 3 * s.eq.cooling_sys; i++) { const k = calm ? 0.4 : (time * 0.7 + i * 0.27) % 1, px = x + 6 + (i * 9) % (w - 10); c.strokeStyle = `rgba(190,232,255,${0.8 * (1 - k)})`; c.lineWidth = 1.3; c.beginPath(); c.moveTo(px, 15 + k * 14); c.quadraticCurveTo(px + 3, 18 + k * 14, px, 21 + k * 14); c.stroke(); } }
    if (s.eq.wifi) { const x = 206, y = open ? 30 : 34; if (open) rr(x - 1, y, 2, 30, 0, T.wood); rr(x - 6, y, 12, 5, 1.5, '#fffaf0'); line(x - 4, y, x - 5, y - 6, '#6d6478', 1.3); line(x + 4, y, x + 5, y - 6, '#6d6478', 1.3); oval(x - 3, y + 2.5, 0.8, 0.8, '#3fae7a');
      const n = 1 + s.eq.wifi, on = calm ? n : 1 + (time * 2 | 0) % n; for (let i = 0; i < on; i++) { c.strokeStyle = '#2f9fd0'; c.lineWidth = 1.7; c.beginPath(); c.arc(x, y - 5, 4 + i * 4, -2.4, -0.74); c.stroke(); } }
  }
  function chandelier(lv, lamp, top = 0) {
    const p = iso(...hangAt(), 92), r = 15 + lv * 5; line(p[0], top, p[0], p[1] - 12, '#c9a25a', 1.4); oval(p[0], p[1] - 10, 3.5, 3.5, '#f3c14b');
    for (let k = 0; k < lv + 1; k++) { const R = r - k * 7, y = p[1] - k * 7; c.strokeStyle = '#f3c14b'; c.lineWidth = 2.2; c.beginPath(); c.ellipse(p[0], y, R, R * 0.36, 0, 0, 7); c.stroke();
      for (let i = 0; i < 10; i++) { const a = i * 0.628, x = p[0] + Math.cos(a) * R, z = y + Math.sin(a) * R * 0.36; poly([[x, z + 1], [x + 1.8, z + 4.5], [x, z + 9], [x - 1.8, z + 4.5]], i % 2 ? '#e6f6fa' : '#b9e0ee'); if (i % 2) { rr(x - 0.9, z - 6, 1.8, 6, 0.6, '#fffaf0'); oval(x, z - 7.5, 1.3, 2, lamp > 0.2 ? '#ffe08a' : '#ffd45e'); } } }
  }

  function lamps(T, s) {
    const out = tables(s).map(([x, y]) => iso(x, y, 92)); out.push(iso(5, 1.6, 88), iso(7.2, 1.6, 88)); return out;
  }

  // ── 9. Frame ───────────────────────────────────────────────
  function step(dt) {
    actors.forEach(a => {
      a.walk = false;
      if (a.path && a.path.length) {
        const [tx, ty] = a.path[0], dx = tx - a.x, dy = ty - a.y, d = Math.hypot(dx, dy), v = (a.state === 'leave' && a.mood < 0 ? 3.6 : 3) * (snap.rush ? 1.5 : 1) * dt;
        a.walk = true; if (Math.abs(dx - dy) > 0.05) a.dir = dx - dy > 0 ? 1 : -1;
        if (d <= v) { a.x = tx; a.y = ty; a.path.shift(); } else { a.x += dx / d * v; a.y += dy / d * v; }
        if (!a.path.length) { if (a.state === 'leave') a.gone = true; else if (a.state === 'visit') { const sl = R.slots[a.slot]; a.dir = sl[0] - a.x - (sl[1] - a.y) > 0 ? 1 : -1; shout('cafe:admire', { item: a.item, id: a.id, price: a.price || 0 }); } else { if (a.state === 'walk') a.state = 'wait'; if (a.due) { a.due = false; deliver(a); } a.dir = a.sx.dir; } }
      } else if (a.state === 'happy' && (a.timer -= dt) <= 0) admire(a); else if (a.state === 'visit' && (a.timer -= dt) <= 0) leave(a);
    });
    const go = (m, v) => { const [tx, ty] = m.path[0], dx = tx - m.x, dy = ty - m.y, d = Math.hypot(dx, dy); if (Math.abs(dx - dy) > 0.05) m.dir = dx - dy > 0 ? 1 : -1; if (d <= v) { m.x = tx; m.y = ty; m.path.shift(); } else { m.x += dx / d * v; m.y += dy / d * v; } };
    runners.forEach(w => { if (w.path.length) return go(w, 5.2 * dt); if (!w.back) { w.back = true; landed(w.to); w.to.timer = Math.min(w.to.timer, 5 + w.to.seed % 4); w.path = walkTo(w.x, w.y, 2.4, 2.45); } else w.gone = true; }); runners = runners.filter(w => !w.gone);
    Object.values(pets).forEach(m => { m.walk = m.path.length > 0; if (m.walk) return go(m, m.v * dt); if ((m.rest -= dt) <= 0) { m.rest = 4 + Math.random() * 9; const q = m.home || 0; for (let i = 0; i < 6 && !m.path.length; i++) { const x = 0.8 + Math.random() * (N - 1.6), y = 3.2 + Math.random() * (N - 4); if (!grid[cell(x, y)]) m.path = walkTo(m.x, m.y, x, y); } } });
    Object.keys(talk).forEach(k => { if ((talk[k].t -= dt) <= 0) delete talk[k]; });
    const e = Math.min(1, dt * 9); cam.z += (cam.tz - cam.z) * e; cam.x += (cam.tx - cam.x) * e; cam.y += (cam.ty - cam.y) * e;
    actors = actors.filter(a => !a.gone);
    fx.forEach(p => { if (p.delay > 0) { p.delay -= dt; return; } p.life -= dt * p.k; if (p.vx !== undefined) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; } if (p.life <= 0 && p.done) p.done(); });
    fx = fx.filter(p => p.life > 0); wipe = Math.max(0, wipe - dt * 1.4);
  }

  function draw() {
    const s = snap, T = THEMES[s.venue], Lt = lightAt(s.t), open = s.venue >= 2;
    // The static layer is repainted only when something in it changes (sky moves in 24 steps a day).
    const key = [s.venue, s.t * 24 | 0, s.eq.decoration, S].join(), Q = K > 1 ? 1.5 : 1.25;      // painted larger than the screen, so zooming stays sharp
    if (key !== themeKey) { themeKey = key; themeCanvas = themeCanvas || document.createElement('canvas'); themeCanvas.width = Math.round(cv.width * Q); themeCanvas.height = Math.round(cv.height * Q); const keep = c; c = themeCanvas.getContext('2d'); c.setTransform(S * Q, 0, 0, S * Q, 0, 0); drawStatic(T, s, Lt); c = keep; }
    c.globalCompositeOperation = 'source-over'; const world = () => c.setTransform(S * cam.z, 0, 0, S * cam.z, -cam.x * S * cam.z, -cam.y * S * cam.z), flat = () => c.setTransform(S * K, 0, 0, S * K, 0, 0);
    world(); c.drawImage(themeCanvas, 0, 0, W, H);

    // things on the walls that move
    if (!open) {
      if (!s.venue) onLeftWall(() => { c.beginPath(); c.rect(s.venue ? 58 : 66, 16, s.venue ? 72 : 92, 50); c.clip(); const cx = 66 + (time * 14) % 130 - 20; rr(cx, 58, 17, 6, 2, '#d9543f'); rr(cx + 3, 54.5, 10, 5, 2, '#d9543f'); oval(cx + 4, 64, 2, 2, '#2a2230'); oval(cx + 13, 64, 2, 2, '#2a2230'); if (s.rain) for (let i = 0; i < 26; i++) { const x = 66 + (i * 37) % 92, y = 16 + (time * 150 + i * 23) % 50; line(x, y, x - 1.5, y + 6, 'rgba(225,240,255,.75)', 0.9); } });
    }
    if (s.rain) outside(open, () => { for (let i = 0; i < 70 * K * K; i++) { const x = (i * 71) % W, y = (time * 260 + i * 47) % H; line(x, y, x - 2, y + 8, 'rgba(225,240,255,.45)', 1); } });

    onRightWall(() => wallGear(T, s, open));

    if (s.city) cityFloor(s.city.fx);

    // depth-sorted world: [key, drawFn]. Bigger x+y is nearer to the viewer.
    const q = [], add = (k, f) => q.push([k, f]);
    for (let i = 0; i < 5; i++) add(4.6 + i, () => counterSeg(T, i));
    add(8.05, () => machine(T, s)); add(5.2, () => pastry(T, s));
    if (!s.eq.smart_pos) add(7.1, () => { box(5.15, 1.35, 27.5, 0.45, 0.4, 3, '#4a3b46'); box(5.2, 1.4, 30.5, 0.35, 0.12, 11, '#6d6478'); });
    Object.keys(EQUIP).forEach(k => { const lv = Math.min(3, s.eq[k] || 0); if (lv) add(EQUIP[k][0], () => EQUIP[k][1](T, s, lv)); });
    if (s.eq.speaker) add(8.9, () => speaker(T, s)); if (s.eq.fridge) add(2.4, () => fridge(T, s));
    const away = new Set(runners.map(w => w.i));
    s.staff.slice(0, 5).forEach((st, i) => { if (away.has(i)) return; const lk = STAFF_LOOKS[st.id] || STAFF_LOOKS.barista, x = 3.55 + i * 1.02 + (calm ? 0 : Math.sin(time * 0.7 + i * 2) * 0.16); add(x + 0.6, () => person(x, 0.72, { skin: SKINS[(i + 1) % 4], look: { shirt: lk[0], pants: '#3c3f52', hair: ['#2a211f', '#7a4a2a', '#a8512e'][i % 3], acc: lk[1] === 'tie' ? 'tie' : '' }, hat: lk[1], dir: i % 2 ? -1 : 1, mood: st.mood < 25 ? -1 : 0, seed: i * 9, apron: true, work: s.orders.length > 0 })); });
    tables(s).forEach(([x, y, n], i) => {
      const d = n > 2 ? 0.95 : 0.78; add(x + y, () => { table(T, x, y, n); });
      add(x - d + y - 0.02, () => chair(T, x - d, y, 1, i)); add(x + d + y - 0.02, () => chair(T, x + d, y, -1, i)); add(x + d + y + 0.05, () => chairBack(T, x + d, y, -1, i));
      if (n > 2) { add(x + y - d - 0.02, () => chair(T, x, y - d, -1, i + 1, 1)); add(x + y + d - 0.02, () => chair(T, x, y + d, 1, i + 1, 1)); }
    });
    R.feat.forEach(f => add(f[1] + f[2], () => FEAT[f[0]](f[1], f[2], T, Lt.lamp)));
    actors.forEach(a => add(a.x + a.y, () => { const sit = !a.walk && a.sx.t >= 0 && a.state !== 'visit' && a.state !== 'leave';
      if (a.friend && !a.walk) { const p = iso(a.x, a.y); c.strokeStyle = '#ffd45e'; c.lineWidth = 2; c.beginPath(); c.ellipse(p[0], p[1], 13, 6.5, 0, 0, 7); c.stroke(); }
      person(a.x, a.y, { skin: a.skin, look: a.look, dir: a.dir, walk: a.walk, sit, mood: a.mood || (a.state === 'wait' && a.left / a.full < 0.3 ? -1 : 0), seed: a.seed }); if (a.state === 'happy' && a.got && !a.walk) { const p = iso(a.x, a.y, a.sx.t >= 0 ? 28 : 20); drawCup(p[0] + a.sx.dir * 10, p[1], a.menu, 0.9); } }));
    runners.forEach(w => add(w.x + w.y, () => { const lk = STAFF_LOOKS[w.kind] || STAFF_LOOKS.barista; person(w.x, w.y, { skin: SKINS[(w.i + 1) % 4], look: { shirt: lk[0], pants: '#3c3f52', hair: ['#2a211f', '#7a4a2a', '#a8512e'][w.i % 3], acc: lk[1] === 'tie' ? 'tie' : '' }, hat: lk[1], dir: w.dir, walk: w.path.length > 0, mood: 0, seed: w.seed, apron: true }); const p = iso(w.x, w.y, 27); oval(p[0] + w.dir * 11, p[1], 8, 3.4, '#8a5a36'); oval(p[0] + w.dir * 11, p[1] - 1.2, 8, 3.4, '#c98a4b'); if (!w.back) drawCup(p[0] + w.dir * 11, p[1] - 6, w.menu, 0.8); }));
    const icon = id => (s.trends.find(t => t.id === id) || {}).icon;
    placed.forEach((id, i) => { if (!id) return; const [x, y] = R.slots[i], A = TREND_ART[id], low = A && /sofa|stage|decks|boardgame/.test(A.draw); add(x + y + (low ? -0.1 : 0), () => A ? ART[A.draw](x, y, T, A.c) : ART.plinth(x, y, T, icon(id))); });
    s.trends.filter(t => TREND_ART[t.id] && TREND_ART[t.id].slot === 'pet').forEach(t => { const A = TREND_ART[t.id], m = pets[t.id] = pets[t.id] || { x: A.at[0], y: A.at[1], path: [], rest: 3 + hash(t.id) % 5, v: A.draw === 'dog' ? 1.5 : 1, dir: 1 }; add(m.x + m.y, () => { const p = iso(m.x, m.y); c.save(); if (m.dir < 0) { c.translate(p[0] * 2, 0); c.scale(-1, 1); } if (m.walk && !calm) c.translate(0, -Math.abs(Math.sin(time * 9)) * 1.6); ART[A.draw](m.x, m.y, T); c.restore(); }); });
    q.sort((a, b) => a[0] - b[0]).forEach(e => e[1]());

    // light: one multiply tint, then additive glows
    c.globalCompositeOperation = 'multiply'; c.fillStyle = s.rush ? mix(Lt.tint, '#ffb070', 0.45) : s.season === 'summer' && Lt.lamp < 0.3 ? mix(Lt.tint, '#fff0b8', 0.5) : Lt.tint; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'lighter';
    if (!open && Lt.lamp < 0.5) { const k = (0.5 - Lt.lamp) * (s.venue ? 0.16 : 0.34); onFloor(() => { const g = c.createLinearGradient(0, 0, 5.5, 0); g.addColorStop(0, `rgba(255,226,160,${k})`); g.addColorStop(1, 'rgba(255,226,160,0)'); c.fillStyle = g; (s.venue ? [[2.6, 2.3], [6.4, 2.6]] : [[2.5, 1.7], [4.4, 1.7]]).forEach(p => { c.beginPath(); c.moveTo(0, p[0]); c.lineTo(5.5, p[0] + 1.6); c.lineTo(5.5, p[0] + 1.6 + p[1]); c.lineTo(0, p[0] + p[1]); c.fill(); }); }); }
    const glow = (x, y, r, col, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); };
    const hang = lamps(T, s);
    if (Lt.lamp > 0.05) { hang.forEach(p => { if (!open) glow(p[0], p[1] + 10, 34, '255,190,96', 0.55 * Lt.lamp); c.save(); c.translate(p[0], p[1] + 82); c.scale(1, 0.5); glow(0, 0, 62, '255,170,90', 0.42 * Lt.lamp); c.restore(); }); }
    if (Lt.lamp > 0.05) R.feat.filter(f => f[0] === 'lantern').forEach(f => { const p = iso(f[1], f[2]); glow(p[0], p[1] - 50, 30, '255,200,110', 0.6 * Lt.lamp); c.save(); c.translate(p[0], p[1]); c.scale(1, 0.5); glow(0, 0, 58, '255,180,100', 0.4 * Lt.lamp); c.restore(); });
    const has = id => s.trends.some(t => t.id === id), neon = has('t_neongirl') || has('t_neon');
    const ny = open ? 48 : -9, top0 = OY - 112;                              // rooftop sign, clear of every actor
    if (neon) glow(OX + 100, top0 + 64 + ny, 74, '255,80,140', 0.12 + 0.45 * Lt.lamp);
    c.globalCompositeOperation = 'source-over';

    // hanging things sit in front of the room and are never darkened
    if (!open) hang.forEach(p => { line(p[0], Math.max(0, p[1] - 60), p[0], p[1], 'rgba(58,35,80,.4)', 1); poly([[p[0] - 3, p[1]], [p[0] + 3, p[1]], [p[0] + 9, p[1] + 8], [p[0] - 9, p[1] + 8]], T.trim); oval(p[0], p[1] + 8, 9, 2.6, Lt.lamp > 0.2 ? '#fff0c0' : light(T.trim, 0.35)); });
    if (open || has('t_fairy')) { const n = Math.round(22 * K); for (let row = 0; row < 2; row++) { let px = 0, py = 0; for (let i = 0; i <= n; i++) { const x = i * W / n, y = top0 + 26 + row * 22 + Math.sin(i / n * Math.PI * 3 + row * 2) * 9 + 8; if (i) line(px, py, x, y, 'rgba(58,35,80,.45)', 1); px = x; py = y; oval(x, y + 3, 2.4, 3, Lt.lamp > 0.3 ? (i + row & 1 ? '#fff0b0' : '#ffd07a') : '#fbe9c4'); } } }
    if (neon) onRightWall(() => { line(66, ny - 2, 66, ny + 12, '#4a3b46', 2); line(136, ny - 2, 136, ny + 12, '#4a3b46', 2); c.font = '700 19px "Brush Script MT","Comic Sans MS",cursive'; c.textAlign = 'center'; c.lineJoin = 'round'; c.strokeStyle = '#e8437f'; c.lineWidth = 4.5; c.strokeText('cà phê đi!', 101, ny); c.fillStyle = '#fff0f6'; c.fillText('cà phê đi!', 101, ny); c.textAlign = 'left'; });
    if (has('t_art') && !open) onRightWall(() => { rr(10, 20, 22, 28, 1, '#c9a25a'); rr(12.5, 22.5, 17, 23, 0.5, '#3a4a86'); oval(24, 29, 3.4, 3.4, '#ffe08a'); rr(12.5, 38, 17, 7.5, 0, '#2f8577'); });
    if (s.eq.chandelier) { const p = iso(...hangAt(), 92); c.globalCompositeOperation = 'lighter'; glow(p[0], p[1], 60, '255,214,130', 0.16 + 0.34 * Lt.lamp); c.globalCompositeOperation = 'source-over'; chandelier(Math.min(2, s.eq.chandelier), Lt.lamp, open ? top0 + 58 : 0); }
    seasonal(s, open); if (s.daily) dailyDecor(s.daily.decor, open);
    // steam
    for (let i = 0; i < 6; i++) { const k = (time * 0.45 + i / 6) % 1, p = iso(6.7, 1.5, 52 + k * 34); oval(p[0] + Math.sin(time * 1.6 + i * 2) * 5 * k, p[1], 2.5 + k * 5, 2 + k * 4, `rgba(255,250,240,${0.34 * (1 - k)})`); }
    if (s.city) cityAir(s.city);
    drawFx();
    const g = c.createRadialGradient(OX, H * 0.52, 150 * K, OX, H * 0.52, 330 * K); g.addColorStop(0, 'rgba(58,35,80,0)'); g.addColorStop(1, 'rgba(58,35,80,.34)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (editing) slotsOverlay();

    // everything below is in HUD units: 480 x 344 whatever the size of the room
    flat(); const u = hudScale();
    if (!editing) {
      const wait = actors.filter(a => a.state === 'wait').sort((a, b) => a.x + a.y - b.x - b.y); wait.forEach(bubble);
      wait.concat(actors.filter(a => a.friend && a.state !== 'wait' && a.state !== 'leave')).forEach(a => { if (!a.tag) return; const p = hudAt(iso(a.x, a.y, a.state === 'wait' ? 45 : 50)); label(p[0], p[1] - (a.state === 'wait' ? 34 * u : 2), a.tag, u * 0.95); });
      actors.forEach(a => { if (a.state === 'visit' && !a.walk) { const z = zoneOf(a.item), p = hudAt(iso(a.x, a.y, 52)); emote(p, z === 'stage' ? 'note' : z === 'show' && a.seed % 2 ? 'camera' : 'heart', u); } });
      tables(s).forEach((_, t) => { const l = actors.filter(a => a.sx.t === t && a.state === 'happy' && a.got && !a.walk); if (l.length > 1 && (time + t * 3) % 7 < 3) { const a = l[(time / 1.5 | 0) % l.length]; emote(hudAt(iso(a.x, a.y, 50)), 'chat', u); } });
      if (s.talk) gossip();
      if (!s.staff.length && s.orders.length) { const p = hudAt(iso(5.6, 1, 60)), y = p[1] + (calm ? 0 : Math.sin(time * 5) * 2); rr(p[0] - 9, y - 9, 18, 18, 9, '#e2503f'); c.fillStyle = '#fff'; c.font = '800 13px sans-serif'; c.textAlign = 'center'; c.fillText('!', p[0], y + 4.5); c.textAlign = 'left'; }
      Object.keys(talk).forEach(k => { const m = talk[k], a = actors.find(q => String(q.id) === k), p = a ? iso(a.x, a.y, 50) : m.at; if (p) speech(hudAt(p), m.text, u); });
      if (s.city && s.city.war) warSign(s.city.war); hud(s);
    }
    if (wipe > 0) { c.fillStyle = `rgba(255,243,214,${wipe})`; c.fillRect(0, 0, VW, VH); }
  }
  /** Run f clipped to what is outdoors, so rain and petals never fall through the roof. */
  function outside(open, f) {
    c.save(); if (!open) { c.beginPath(); c.rect(0, 0, W, H); [iso(0, N, WALL), iso(0, 0, WALL), iso(N, 0, WALL), iso(N, 0, -9), iso(N, N, -9), iso(0, N, -9)].forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.clip('evenodd'); }
    f(); c.restore();
  }
  function seasonal(s, open) {
    const S4 = { spring: ['#ffd45e', '#ffb7c8'], autumn: ['#d9743f', '#e0a830'], winter: ['#ffffff', '#e6f2fb'] }[s.season];
    if (S4) outside(open, () => { for (let i = 0; i < 26 * K; i++) { const v = 12 + i % 5 * 5, y = calm ? (i * 47) % H : (time * v + i * 47) % (H + 10), x = (i * 83 + Math.sin(time * 0.8 + i) * 14 + W) % W; c.save(); c.translate(x, y); c.rotate(calm ? i : time + i); if (s.season === 'winter') oval(0, 0, 1.5, 1.5, S4[i % 2]); else oval(0, 0, s.season === 'autumn' ? 3.6 : 2.6, 1.5, S4[i % 2]); c.restore(); } });
    if (s.season === 'spring') {                            // apricot branch in the top-left corner
      c.save(); c.scale(K, K);
      c.strokeStyle = '#7a4a2a'; c.lineCap = 'round'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-4, 20); c.quadraticCurveTo(40, 18, 84, 42); c.stroke(); c.lineWidth = 2; c.beginPath(); c.moveTo(34, 21); c.quadraticCurveTo(54, 10, 76, 12); c.moveTo(22, 20); c.quadraticCurveTo(34, 36, 50, 44); c.stroke();
      [[18, 18], [40, 20], [58, 12], [76, 12], [62, 30], [84, 42], [36, 34], [50, 44], [6, 22]].forEach((p, i) => { for (let k = 0; k < 5; k++) oval(p[0] + Math.cos(k * 1.257 + i) * 3, p[1] + Math.sin(k * 1.257 + i) * 3, 2.3, 2.3, '#ffd23f'); oval(p[0], p[1], 1.5, 1.5, '#e0782f'); }); c.restore();
    }
    if (s.season === 'winter') [onLeftWall, onRightWall].forEach(on => on(() => { const y = open ? 50 : 6; for (let i = 0; i < N * 2; i++) oval(5 + i * 12.2, y + (i % 2) * 2.4, 2.3, 2.9, (i + (calm ? 0 : time * 2 | 0)) % 4 ? ['#ff6b81', '#ffd45e', '#5ed0b5', '#6aa8ff'][i % 4] : '#fffaf0'); }));
  }
  /** Trouble in the shop (from gameplay_v16): spilled water, dirt, smoke, blackout, and a rival's sale banner. */
  function cityFloor(kind) {
    if (kind === 'puddle') {                               // in front of the tables, with a knocked-over cup and a yellow sign
      const p = iso(N * 0.78, N * 0.9); oval(p[0], p[1], 34, 14, 'rgba(70,150,200,.78)'); oval(p[0] + 24, p[1] + 5, 17, 7, 'rgba(70,150,200,.78)'); oval(p[0] - 24, p[1] + 3, 13, 5, 'rgba(70,150,200,.78)'); oval(p[0] - 8, p[1] - 4, 14, 3.4, 'rgba(255,255,255,.75)');
      rr(p[0] + 8, p[1] - 5, 12, 8, 3, '#fffaf0'); oval(p[0] + 20, p[1] - 1, 2.4, 4, '#8a4b2a'); poly([[p[0] - 30, p[1] - 2], [p[0] - 24, p[1] - 26], [p[0] - 18, p[1] - 26], [p[0] - 12, p[1] - 2]], '#f6c62f'); rr(p[0] - 22.4, p[1] - 21, 3, 9, 1, '#3a2430'); rr(p[0] - 22.4, p[1] - 10, 3, 3, 1, '#3a2430');
    }
    if (kind === 'dirty') [[3.4, 3.6], [6, 5.3], [1.4, 7.4], [5.9, 7.7], [8.2, 5.6], [3.5, 7.4]].forEach((q, i) => { const p = iso(q[0] * N / 9, q[1] * N / 9); oval(p[0], p[1], 15, 6.4, 'rgba(82,52,30,.5)'); rr(p[0] - 5, p[1] - 7, 8, 8, 2, i % 2 ? '#fffaf0' : '#d8c3a0'); line(p[0] + 5, p[1], p[0] + 10, p[1] - 2, '#e2503f', 1.3); });
  }
  function cityAir(city) {
    if (city.fx === 'smoke') for (let i = 0; i < 22; i++) { const k = calm ? i / 22 : (time * 0.4 + i / 22) % 1, p = iso(6.7, 1.5, 34 + k * 110); oval(p[0] + Math.sin(i * 2.4 + time) * 30 * k, p[1], 10 + k * 26, 8 + k * 19, `rgba(${i % 2 ? '96,88,106' : '150,142,156'},${0.75 * (1 - k)})`); }
    if (city.fx === 'dark') { c.fillStyle = 'rgba(16,14,40,.66)'; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'lighter'; tables(snap).forEach(t => { const p = iso(t[0], t[1], 26), r = 46 + (calm ? 0 : Math.sin(time * 9 + t[0]) * 3), g = c.createRadialGradient(p[0], p[1], 0, p[0], p[1], r); g.addColorStop(0, 'rgba(255,178,84,.62)'); g.addColorStop(1, 'rgba(255,178,84,0)'); c.fillStyle = g; c.fillRect(p[0] - r, p[1] - r, 2 * r, 2 * r); }); c.globalCompositeOperation = 'source-over'; }
  }
  function warSign(war) {                                  // the rival across the street, with a sale banner
      const x = 6, y = VH - 96, n = war.name; rr(x, y + 18, 112, 50, 3, dark(war.color, 0.2)); rr(x + 8, y + 34, 26, 34, 2, '#ffe9b0'); rr(x + 42, y + 34, 60, 20, 2, '#bfe3ee'); for (let i = 0; i < 8; i++) rr(x + i * 14, y + 14, 14, 11, [0, 0, 6, 6], i % 2 ? '#fffaf0' : war.color);
      c.font = '800 11px "Baloo 2",sans-serif'; c.textAlign = 'center'; rr(x + 4, y - 3, 104, 17, 4, '#fffaf0'); c.fillStyle = dark(war.color, 0.15); c.fillText(n, x + 56, y + 9.5, 98);
      c.save(); c.translate(x + 92, y + 52); c.rotate(calm ? -0.14 : -0.14 + Math.sin(time * 4) * 0.05); rr(-22, -11, 44, 22, 5, '#e2321f'); c.fillStyle = '#fff'; c.font = '800 13px "Baloo 2",sans-serif'; c.fillText('−50%', 0, 5); c.restore(); c.textAlign = 'left';
    }
  /** Two regulars at the back table swap the news of the day (from gameplay_v17). */
  function gossip() {
    const p = hudAt(iso(R.tables[0][0], R.tables[0][1], 62)), b = calm ? 0 : Math.sin(time * 2.6) * 2, x = p[0], y = p[1] - 10 + b; rr(x - 26, y - 17, 52, 30, 9, '#fffaf0'); poly([[x - 6, y + 11], [x + 6, y + 11], [x - 2, y + 21]], '#fffaf0');
    rr(x - 18, y - 11, 16, 18, 2, '#2f7f95'); for (let i = 0; i < 3; i++) rr(x - 15, y - 7 + i * 4, 10, 1.6, 0.6, '#fffaf0'); for (let i = 0; i < 3; i++) oval(x + 5 + i * 6, y - 2 + (calm ? 0 : Math.sin(time * 5 - i) * 1.6), 2, 2, '#d8452f');
  }
  /** Decoration of the real-world day. `kind` is one of EventRules.DECOR. */
  function dailyDecor(kind, open) {
    const top = open ? 56 : 6, each = (n0, f, n = Math.round(n0 * N / 9)) => [onLeftWall, onRightWall].forEach((on, side) => on(() => { for (let i = 0; i < n; i++) f(6 + i * ((N * HW - 11) / (n - 1)), top + Math.sin(i / (n - 1) * Math.PI) * 7, i + side * n); }));
    const sway = i => calm ? 0 : Math.sin(time * 1.6 + i) * 0.9;
    if (kind === 'lanterns') each(7, (x, y, i) => { const col = ['#e2503f', '#f3a12e', '#d9437a', '#3fae7a'][i % 4], X = x + sway(i); line(x, y - 4, X, y + 4, '#4a3b46', 0.9); rr(X - 2.5, y + 3, 5, 2, 0.5, '#4a3b46'); oval(X, y + 10, 6, 6.4, col); oval(X, y + 10, 2.6, 6.4, light(col, 0.35)); rr(X - 2.5, y + 15.4, 5, 2, 0.5, '#4a3b46'); line(X, y + 17, X, y + 22, '#f3c14b', 1.2); });
    else if (kind === 'vnflags' || kind === 'football') each(8, (x, y, i) => { const red = kind === 'vnflags' || i % 2 === 0, w = 15, h = 10, X = x - 6; rr(X, y + 1 + sway(i) * 0.4, w, h, 0.5, red ? '#d9322f' : '#ffd23f'); if (red) { const cx = X + w / 2, cy = y + 6 + sway(i) * 0.4, p = []; for (let k = 0; k < 10; k++) { const a = -1.5708 + k * 0.6283, q = k % 2 ? 1.5 : 3.7; p.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q]); } poly(p, '#ffe14a'); } });
    else if (kind === 'hearts') each(8, (x, y, i) => { const X = x + sway(i), Y = y + 6, col = i % 2 ? '#ff8fb0' : '#e8437f'; line(x, y - 4, X, Y, 'rgba(74,59,70,.6)', 0.8); oval(X - 2.3, Y + 2, 3, 3, col); oval(X + 2.3, Y + 2, 3, 3, col); poly([[X - 5, Y + 3.2], [X + 5, Y + 3.2], [X, Y + 9.4]], col); });
    else if (kind === 'balloons') each(7, (x, y, i) => { const X = x + sway(i) * 1.6, col = ['#ff6b81', '#ffd45e', '#5ed0b5', '#6aa8ff'][i % 4]; line(X, y + 8, x, y + 24, 'rgba(74,59,70,.55)', 0.8); oval(X, y + 3, 5.6, 6.8, col); oval(X - 1.8, y + 0.6, 1.5, 2, 'rgba(255,255,255,.65)'); });
    else if (kind === 'noel') each(18, (x, y, i) => oval(x, y + 3 + (i % 2) * 2.4, 2.3, 2.9, (i + (calm ? 0 : time * 2 | 0)) % 4 ? ['#ff6b81', '#ffd45e', '#5ed0b5', '#6aa8ff'][i % 4] : '#fffaf0'));
    else if (kind === 'tet') {
      each(6, (x, y, i) => { const X = x + sway(i); line(x, y - 4, X, y + 4, '#f3c14b', 0.9); rr(X - 4.5, y + 3, 9, 14, 1, '#d9322f'); rr(X - 4.5, y + 3, 9, 4, 1, '#b02424'); oval(X, y + 11, 2.5, 2.5, '#ffd45e'); });
      c.save(); c.scale(K, K);
      c.strokeStyle = '#7a4a2a'; c.lineCap = 'round'; c.lineVWidth = 3.2; c.beginPath(); c.moveTo(VW + 4, 24); c.quadraticCurveTo(VW - 42, 20, VW - 88, 44); c.stroke();
      [[18, 21], [36, 22], [54, 27], [70, 34], [88, 44], [28, 32], [60, 42]].forEach((p, i) => { for (let k = 0; k < 5; k++) oval(VW - p[0] + Math.cos(k * 1.257 + i) * 3.2, p[1] + Math.sin(k * 1.257 + i) * 3.2, 2.4, 2.4, '#ffb0c6'); oval(VW - p[0], p[1], 1.4, 1.4, '#d9437a'); });
      c.restore();
    } else if (kind === 'cold') outside(open, () => { for (let i = 0; i < 16; i++) { const k = calm ? i / 16 : (time * (0.09 + i % 4 * 0.02) + i / 16) % 1, x = -60 + k * (W + 120), y = (i * 67) % (H - 30) + Math.sin(k * 9 + i) * 8; c.strokeStyle = `rgba(235,246,255,${0.55 * Math.sin(k * Math.PI)})`; c.lineWidth = 1.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + 14, y - 5, x + 24, y + 5, x + 42, y - 1); c.stroke(); } });
    else if (kind === 'sun') outside(open, () => { const x = W - 52, y = 44, a = calm ? 0 : time * 0.25; for (let i = 0; i < 10; i++) { const q = a + i * 0.6283; line(x + Math.cos(q) * 20, y + Math.sin(q) * 20, x + Math.cos(q) * 27, y + Math.sin(q) * 27, '#ffd45e', 3); } oval(x, y, 15, 15, '#ffc83d'); oval(x - 3, y - 3, 9, 9, '#ffe08a'); });
  }
  function pill(x, y, text, bg, fg) { c.font = '800 12px "Baloo 2",sans-serif'; const w = c.measureText(text).width + 18; rr(x, y, w, 22, 11, bg); c.fillStyle = fg; c.fillText(text, x + 9, y + 15.3); return w; }
  function hud(s) {
    const extra = s.orders.length - actors.filter(a => s.orders.some(o => o.id === a.id)).length;
    if (extra > 0) { const p = hudAt(iso(DOOR[0], DOOR[1], 84)); pill(Math.max(6, Math.min(VW - 50, p[0] - 14)), Math.max(6, p[1]), '+' + extra, '#e2503f', '#fff'); }
    if (s.rush) pill(10, VH - 32, 'Giờ cao điểm', '#e2503f', '#fff');
    if (s.daily) { c.font = '800 12px "Baloo 2",sans-serif'; const w = c.measureText(s.daily.label).width + 18; pill(VW - w - 10, VH - 32, s.daily.label, '#fff6e2', '#3a2430'); }
  }
  function drawFx() {
    fx.forEach(p => {
      if (p.delay > 0) return; const k = 1 - p.life;
      if (p.kind === 'confetti') { c.save(); c.globalAlpha = Math.min(1, p.life * 2); c.translate(p.x, p.y); c.rotate(p.r + time * 6); c.fillStyle = p.col; c.fillRect(-2.5, -1.5, 5, 3); c.restore(); }
      else if (p.kind === 'spark') { c.globalAlpha = p.life; const r = 3.4 * p.life; poly([[p.x, p.y - r], [p.x + r / 3, p.y - r / 3], [p.x + r, p.y], [p.x + r / 3, p.y + r / 3], [p.x, p.y + r], [p.x - r / 3, p.y + r / 3], [p.x - r, p.y], [p.x - r / 3, p.y - r / 3]], p.col); c.globalAlpha = 1; }
      else if (p.kind === 'heart') { c.globalAlpha = Math.min(1, p.life * 2); heart(p.x + Math.sin(k * 7 + p.x) * 3, p.y - k * 26, 5, '#e8437f'); c.globalAlpha = 1; }
      else if (p.kind === 'cup') { const x = p.from[0] + (p.to[0] - p.from[0]) * k, y = p.from[1] + (p.to[1] - p.from[1]) * k - Math.sin(k * Math.PI) * 46; drawCup(x, y, p.menu, 1.15); }
      else if (p.kind === 'coin') { const e = k * k, x = p.x + (p.tx - p.x) * e, y = p.y + (p.ty - p.y) * e - Math.sin(k * 3.14) * 22, w = Math.abs(Math.cos(time * 9 + p.x)) * 3.4 + 1.2; oval(x, y, w, 4.6, '#e09a20'); oval(x - 0.5, y, w * 0.72, 3.4, '#ffd45e'); }
      else if (p.kind === 'combo') { const z = k < 0.2 ? 0.5 + k * 3.5 : 1.2 - Math.min(0.2, (k - 0.2)); c.save(); c.globalAlpha = Math.min(1, p.life * 3); c.translate(OX, OY - 20); c.scale(z * K, z * K); c.font = '800 30px "Baloo 2",sans-serif'; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 8; c.strokeStyle = '#4a2a3a'; c.strokeText(p.text, 0, 0); c.fillStyle = '#ffd45e'; c.fillText(p.text, 0, 0); c.restore(); }
      else if (p.kind === 'text') { c.globalAlpha = Math.min(1, p.life * 2); const fs = Math.max(13, 13 * K / cam.z); c.font = `800 ${fs}px "Baloo 2",sans-serif`; c.textAlign = 'center'; c.lineWidth = fs * 0.26; c.lineJoin = 'round'; c.strokeStyle = '#4a2a3a'; c.strokeText(p.text, p.x, p.y - k * 24); c.fillStyle = '#ffe08a'; c.fillText(p.text, p.x, p.y - k * 24); c.textAlign = 'left'; c.globalAlpha = 1; }
    });
  }

  function resize() {
    const w = cv.clientWidth || W, k = Math.min(2, window.devicePixelRatio || 1), px = Math.round(w * k);
    if (cv.width !== px) { cv.width = px; cv.height = Math.round(px * VH / VW); themeKey = ''; } S = cv.width / W;
  }
  function frame(ts) {
    if (!running) return; requestAnimationFrame(frame);
    const dt = Math.min(0.05, (ts - last) / 1000 || 0); last = ts; time += dt; resize();
    if (window.weatherSystem && window.weatherSystem.update) window.weatherSystem.update(dt);   // v11 used to drive this
    const s = snapshot(); if (!s) return; diff(s); step(dt); draw();
  }
  function mount(canvas, stateFn) {
    cv = canvas; c = cv.getContext('2d'); if (stateFn) getState = stateFn;
    cv.style.width = '100%'; cv.style.height = 'auto'; cv.style.aspectRatio = VW + '/' + VH; cv.style.imageRendering = 'auto';
    gestures();
    if (!running) { running = true; requestAnimationFrame(frame); }
  }

  /** Test hook: stop the loop and paint one repeatable frame. sec = animation clock, t = time of day 0..1. */
  function still(sec = 10, t = 0.25) {
    running = false; const s = snapshot(); s.t = t; s.rain = false; cam.z = cam.tz = 1; cam.x = cam.y = cam.tx = cam.ty = 0; talk = {}; runners = []; pets = {};
    actors = []; snap = null; resize(); diff(s); resize(); actors = []; fx = []; wipe = 0; time = sec; draw();
  }
  function play() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } }

  /** Picture of one item for the shop cards. Returns false when the item has no drawing. */
  function thumb(ctx, id, w, h) {
    const T = THEMES[snap ? snap.venue : 0], keep = c, k0 = w / 48; let f = null, at = null, k = 1;
    const A = TREND_ART[id], eq = { eq: { [id]: 1 } };
    if (DRINK[id]) { f = () => drawCup(0, 0, id, 1); at = [0, -1]; k = 2; }
    else if (A && ART[A.draw]) { f = () => ART[A.draw](4, 4, T, A.c); at = iso(4, 4, { books: 32, arcade: 22, mirror: 20, cart: 19, plant: 20, piano: 20, screen: 18, jersey: 18, trophy: 18 }[A.draw] || 12); k = { books: 0.62, piano: 0.8, cat: 1.5, dog: 1.25, sofa: 0.95, stage: 0.9 }[A.draw] || 0.98; }
    else if (id === 'espresso_mach') { f = () => machine(T, eq); at = iso(6.68, 1.6, 39); k = 1.05; }
    else if (id === 'speaker') { f = () => speaker(T, eq); at = iso(8.6, 0.65, 19); k = 0.9; }
    else if (id === 'fridge') { f = () => fridge(T, eq); at = iso(2.05, 0.6, 31); k = 0.58; }
    else if (id === 'bakery') { f = () => pastry(T, eq); at = iso(3.9, 1.6, 39); k = 0.78; }
    else if (id === 'seating') { f = () => { chair(T, 3.3, 4, 1, 0); table(T, 4, 4); chair(T, 4.7, 4, -1, 1); }; at = iso(4, 4, 10); k = 0.72; }
    else if (id === 'chandelier') { f = () => chandelier(1, 1); at = iso(...hangAt(), 93); k = 0.95; }
    else if (id === 'outdoor_tent') { f = () => EQUIP.outdoor_tent[1](T, eq, 1); at = iso(...tentAt(0), 29); k = 0.6; }
    else if (EQUIP[id]) { f = () => EQUIP[id][1](T, eq, 1); const v = { bar_counter: [8.5, 1.5, 20], auto_espresso: [5.9, 1.6, 41], premium_store: [2.87, 0.45, 8], smart_pos: [5.37, 1.55, 39] }[id]; at = iso(v[0], v[1], v[2]); k = { bar_counter: 0.78, premium_store: 1.5 }[id] || 1.25; }
    else if (id === 'wifi' || id === 'cooling_sys') { f = () => onRightWall(() => wallGear(T, eq, false)); const o = iso(0, 0, WALL), u = id === 'wifi' ? [206, 30] : [122, 13]; at = [o[0] + u[0], o[1] + u[0] / 2 + u[1]]; k = id === 'wifi' ? 1.6 : 0.85; }
    else if (id === 'decoration') { f = () => { rr(-15, -12, 13, 18, 1, T.wood); rr(-13, -10, 9, 14, 0.5, '#fff3d6'); oval(-8.5, -4, 3, 3, '#d9743f'); rr(1, -8, 14, 18, 1, T.wood); rr(3, -6, 10, 14, 0.5, '#d9efe6'); oval(8, 0, 3.4, 3.4, '#2f7f79'); }; at = [0, 0]; k = 1.15; }
    if (!f) return false;
    c = ctx; c.save(); c.translate(w / 2, h / 2); c.scale(k * k0, k * k0); c.translate(-at[0], -at[1]);
    try { f(); } finally { c.restore(); c = keep; } return true;
  }

  // ── 10. Camera, taps and the arranging mode ────────────────
  const cam = { z: 1, x: 0, y: 0, tz: 1, tx: 0, ty: 0 };
  function aim(z, x, y) { cam.tz = Math.max(1, Math.min(2.6, z)); cam.tx = Math.max(0, Math.min(W - W / cam.tz, x)); cam.ty = Math.max(0, Math.min(H - H / cam.tz, y)); cv.style.touchAction = cam.tz > 1.02 ? 'none' : 'pan-y'; shout('cafe:zoom', { z: cam.tz }); }
  /** Zoom to z around a world point (centre of the room by default). */
  function zoom(z, wx = OX, wy = OY + N * HH * 0.9) { aim(z, wx - W / z / 2, wy - H / z / 2); }
  /** Bring one guest to the upper half of the picture, or go back to where the camera was. */
  let before = null;
  function focus(id) {
    const a = id != null && actors.find(q => q.id === id); if (!a) { if (before) { aim(...before); before = null; } return; }
    if (!before) before = [cam.tz, cam.tx, cam.ty]; const z = Math.max(1.3, K * 1.15), p = iso(a.x, a.y, 28); aim(z, p[0] - W / z * 0.5, p[1] - H / z * 0.36);
  }
  const toWorld = e => { const b = cv.getBoundingClientRect(); return [cam.x + (e.clientX - b.left) / b.width * W / cam.z, cam.y + (e.clientY - b.top) / b.height * H / cam.z]; };
  function gestures() {
    cv.addEventListener('mousedown', e => e.preventDefault());      // no text selection while dragging
    const P = new Map(); let moved = 0, gap = 0, z0 = 1; cv.style.touchAction = 'pan-y';
    cv.addEventListener('pointerdown', e => { P.set(e.pointerId, e); moved = P.size > 1 ? 99 : 0; if (P.size === 2) { const [a, b] = [...P.values()]; gap = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); z0 = cam.tz; } });
    cv.addEventListener('pointermove', e => {
      const o = P.get(e.pointerId); if (!o) return; const b = cv.getBoundingClientRect(), dx = e.clientX - o.clientX, dy = e.clientY - o.clientY; P.set(e.pointerId, e); moved += Math.abs(dx) + Math.abs(dy);
      if (P.size === 2) { const [a, q] = [...P.values()], d = Math.hypot(a.clientX - q.clientX, a.clientY - q.clientY), m = toWorld({ clientX: (a.clientX + q.clientX) / 2, clientY: (a.clientY + q.clientY) / 2 }); if (gap > 20) { zoom(z0 * d / gap, m[0], m[1]); } return; }
      if (cam.tz > 1.02 && moved > 6) { if (cv.setPointerCapture) try { cv.setPointerCapture(e.pointerId); } catch (x) { /* pointer already gone */ } aim(cam.tz, cam.tx - dx / b.width * W / cam.z, cam.ty - dy / b.height * H / cam.z); cam.x = cam.tx; cam.y = cam.ty; }
    });
    const up = e => { if (!P.has(e.pointerId)) return; P.delete(e.pointerId); if (e.type === 'pointerup' && moved < 9) tap(e); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  }
  let editing = false, picked = -1;
  function slotsOverlay() {
    c.fillStyle = 'rgba(23,40,38,.42)'; c.fillRect(0, 0, W, H);
    R.slots.forEach((sl, i) => { const p = iso(sl[0], sl[1]), col = ZONE_COL[sl[2]], id = placed[i], b = calm ? 0 : Math.sin(time * 3 + i) * 1.2; c.globalAlpha = 0.9; poly([[p[0] - 19, p[1]], [p[0], p[1] - 9.5], [p[0] + 19, p[1]], [p[0], p[1] + 9.5]], col); c.globalAlpha = 1; if (i === picked) { c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(p[0] - 21, p[1]); c.lineTo(p[0], p[1] - 10.5); c.lineTo(p[0] + 21, p[1]); c.lineTo(p[0], p[1] + 10.5); c.closePath(); c.stroke(); }
      if (id) { const A = TREND_ART[id]; A ? ART[A.draw](sl[0], sl[1], THEMES[snap.venue], A.c) : ART.plinth(sl[0], sl[1], THEMES[snap.venue], (snap.trends.find(t => t.id === id) || {}).icon); if (zoneOf(id) === sl[2]) { oval(p[0] + 15, p[1] - 4, 5.5, 5.5, '#3fae7a'); line(p[0] + 12.5, p[1] - 4, p[0] + 14.5, p[1] - 2, '#fff', 1.6); line(p[0] + 14.5, p[1] - 2, p[0] + 18, p[1] - 6.5, '#fff', 1.6); } }
      else { rr(p[0] - 1.8, p[1] - 15 + b, 3.6, 13, 1.5, '#fff'); rr(p[0] - 6.5, p[1] - 10.3 + b, 13, 3.6, 1.5, '#fff'); } });
  }
  /** Order of a tap: free slot while arranging, then bubble (serve), guest, staff, pet, decoration. The scene only announces it. */
  function tap(e) {
    if (!snap) return; const [x, y] = toWorld(e), b = cv.getBoundingClientRect(), hx = (e.clientX - b.left) / b.width * VW, hy = (e.clientY - b.top) / b.height * VH, near = (p, dx = 0, dy = 0) => Math.hypot(p[0] + dx - x, p[1] + dy - y); let best = null, d;
    if (editing) { d = 34 * K / cam.z; R.slots.forEach((sl, i) => { const q = Math.min(near(iso(sl[0], sl[1])), near(iso(sl[0], sl[1], 16))); if (q < d) { d = q; best = i; } }); if (best !== null) { picked = best; shout('cafe:slot', { slot: best, item: placed[best], zone: R.slots[best][2] }); } return; }
    const serve = a => { const g = getState(), i = g ? g.orders.findIndex(o => o.id === a.id) : -1; if (i >= 0) shout('cafe:serve', { customerIdx: i, id: a.id }); };
    d = 19; actors.forEach(a => { if (a.state !== 'wait') return; const q = bubbleAt(a), r = Math.hypot(q[0] - hx, q[1] - hy); if (r < d) { d = r; best = a; } }); const tip = best, lim = 24 * Math.max(1, K / cam.z), share = tip ? d / 19 : 1;      // crowded table: whichever is nearer wins, the bubble or the body
    best = null; d = lim * share; actors.forEach(a => { const q = Math.min(near(iso(a.x, a.y, 12)), near(iso(a.x, a.y, 30))); if (q < d) { d = q; best = a; } });
    if (!best && tip) return serve(tip);
    if (best) { const det = { id: best.id, state: best.state, friend: best.friend }; if (!window.TrendyRoom && best.state === 'wait') serve(best); else shout('cafe:guest', det); return; }
    snap.staff.slice(0, 5).forEach((st, i) => { const q = near(iso(3.55 + i * 1.02, 0.72, 24)); if (q < 24) { d = q; best = i; } }); if (best !== null) return shout('cafe:staff', { i: best });
    Object.keys(pets).forEach(id => { if (near(iso(pets[id].x, pets[id].y, 8)) < 24 * Math.max(1, K / cam.z * 0.8)) best = id; }); if (best) { const m = pets[best], p = iso(m.x, m.y, 20); m.path = []; m.rest = 4; for (let i = 0; i < 4; i++) fx.push({ kind: 'heart', x: p[0] + (i - 1.5) * 7, y: p[1] - i % 2 * 5, life: 1, k: 0.8, delay: i * 0.1 }); return shout('cafe:pet', { item: best }); }
    d = 26 * Math.max(1, K / cam.z * 0.8); placed.forEach((id, i) => { if (!id) return; const q = near(iso(R.slots[i][0], R.slots[i][1], 14)); if (q < d) { d = q; best = i; } }); if (best !== null) { const p = iso(R.slots[best][0], R.slots[best][1], 22); burst(p[0], p[1], 10, 'spark'); shout('cafe:item', { item: placed[best], slot: best }); }
  }
  /** Say something over a guest (order id), a staff member ('staff:0'), an item or a pet (item id). */
  function say(who, text, sec = 3.4) {
    let at = null; if (String(who).startsWith('staff:')) at = iso(3.55 + +String(who).slice(6) * 1.02, 0.72, 48); else { const i = placed.indexOf(who); if (i >= 0) at = iso(R.slots[i][0], R.slots[i][1], 40); else if (pets[who]) at = iso(pets[who].x, pets[who].y, 30); } talk = {}; talk[who] = { text, t: sec, at };
  }
  function float(who, text) { const a = actors.find(q => q.id === who); if (!a) return; const p = iso(a.x, a.y, 46); fx.push({ kind: 'text', x: p[0], y: p[1], text, life: 1, k: 0.7 }); for (let i = 0; i < 3; i++) fx.push({ kind: 'heart', x: p[0] + (i - 1) * 9, y: p[1] + 6, life: 1, k: 0.9, delay: i * 0.12 }); }
  /** Picture of a whole cafe for the "Mở quán" cards. */
  function preview(v, w = 480, items = []) {
    const keep = [cv, c, S, snap, actors, fx, time, themeCanvas, themeKey, venueNow, { ...cam }, placed, placedKey, runners, pets, talk, editing, wipe]; let url = '';
    try {
      cv = document.createElement('canvas'); cv.width = w; cv.height = Math.round(w * VH / VW); c = cv.getContext('2d'); themeCanvas = null; themeKey = ''; placedKey = ''; gridKey = ''; setRoom(v); S = w / W; Object.assign(cam, { z: 1, x: 0, y: 0 }); actors = []; fx = []; runners = []; pets = {}; talk = {}; editing = false; wipe = 0; time = 10;
      snap = { venue: v, lv: 20, coins: 0, eq: { seating: 3, espresso_mach: 2, bakery: 1 }, staff: [{ id: 'barista', mood: 90 }, { id: 'chef', mood: 90 }], orders: [], trends: items.map(id => ({ id, icon: '' })), t: 0.25, season: '', rush: false, rain: false, daily: null, city: null, talk: false }; placed = arrange(items, {}); draw(); url = cv.toDataURL('image/jpeg', 0.86);
    } finally { const back = keep[9]; [cv, c, S, snap, actors, fx, time, themeCanvas, themeKey] = keep; setRoom(back); themeKey = ''; Object.assign(cam, keep[10]); [placed, placedKey, runners, pets, talk, editing, wipe] = keep.slice(11); gridKey = ''; if (cv) S = cv.width / W; if (snap) syncRoom(snap); } return url;
  }
  const combo = n => { fx.push({ kind: 'combo', text: 'COMBO ×' + n, life: 1, k: 0.75 }); burst(OX, OY - 22, 34, 'confetti'); };

  /** Can every seat be reached from the door with every slot full? Used by scene_check.js. */
  function reach(v) { const back = venueNow; setRoom(v); const keep = placed, s = { eq: { seating: 9 } }; placed = R.slots.map(() => 'x'); grid = makeGrid(s); routes = {}; const bad = seatList(s).filter(q => { const p = route(DOOR[0], DOOR[1], q.x, q.y), G2 = N * 2, k = nearFree(q.x, q.y); return !p || Math.hypot((k % G2) / 2 + 0.25 - q.x, (k / G2 | 0) / 2 + 0.25 - q.y) > 0.9; }).map(q => [q.x, q.y]); const seats = seatList(s).length; placed = keep; setRoom(back); gridKey = ''; if (snap) syncRoom(snap); return { seats, bad }; }
  window.cafeScene = { mount, still, play, pause() { running = false; }, thumb, combo, say, float, focus, moving: id => actors.some(a => a.id === id && a.walk), zoom, preview, reach, zoneOf, ZONE_COL,
    edit(on) { editing = !!on; picked = -1; if (on) zoom(1); }, camera: () => cam.tz, room: () => ({ n: N, slots: R.slots, placed: placed.slice(), stored: snap ? snap.trends.map(t => t.id).filter(id => standing(id) && !placed.includes(id)) : [] }),
    guests: () => actors.map(a => ({ id: a.id, state: a.state, friend: a.friend, x: a.x, y: a.y, walk: !!a.walk })), where: (x, y, z) => hudAt(iso(x, y, z)), debug: () => ({ blocked: (x, y) => !!grid[cell(x, y)], actors: actors.map(a => a.state), fx: fx.length, runners: runners.length, pets, snap }), THEMES, TREND_ART, EQUIP, ROOMS };
  // Same calls that index.html already makes to the V13 scene. Serving, angry guests, level-ups,
  // rush hour and venue changes are read from the game state, so those hooks have nothing to do.
  const nothing = () => {};
  window.cafeSceneV13 = { mount, play, still() { running = false; }, drawItemThumb: thumb, triggerComboEffect: combo, setSeason(v) { hookSeason = v; }, triggerServeEffect: nothing, triggerAngryEffect: nothing, triggerLevelUpConfetti: nothing, startRushHourVisual: nothing, endRushHourVisual: nothing, setVenue: nothing };
  const auto = () => { const el = document.getElementById('cafe-canvas'); if (el && !running) mount(el); };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', auto) : auto();
})();
