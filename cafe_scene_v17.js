/**
 * cafe_scene_v17.js: isometric cafe scene driven by the game state.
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
 * One floor tile = 1 unit. The room is N x N tiles.
 */
(function () {
  'use strict';

  // ── 1. World constants ─────────────────────────────────────
  const W = 480, H = 344;            // logical canvas size
  const N = 9;                       // room size in tiles
  const HW = 24, HH = 12;            // half tile: 2:1 isometric
  const WALL = 98;                   // wall height in px
  const OX = W / 2, OY = 112;        // screen position of world (0,0,0)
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

  // Where furniture stands. Tables open up with equipment.seating.
  const TABLES = [[2.2, 4.1], [4.8, 6.6], [7.2, 4.1], [2.2, 6.6], [4.8, 4.1], [7.2, 6.6]];
  const AISLES = [0.6, 3.5, 6.0, 8.6];
  const DOOR = [0.5, 8.35];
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
    t_doge: { slot: 'floor', at: [1.0, 7.5], draw: 'dog' }, t_cat: { slot: 'floor', at: [1.1, 5.4], draw: 'cat' },
    t_plant: { slot: 'floor', at: [0.55, 0.6], draw: 'plant' }, t_miniplant: { slot: 'floor', at: [8.6, 3.5], draw: 'plant' },
    t_neongirl: { slot: 'wall' }, t_neon: { slot: 'wall' }, t_art: { slot: 'wall' }, t_fairy: { slot: 'air' },
    t_book: { slot: 'floor', at: [0.5, 2.0], draw: 'books' }, t_piano: { slot: 'floor', at: [8.05, 8.6], draw: 'piano' }
  };
  // Items that share a drawing and differ by colour. They fill the PLINTHS slots, newest first.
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
  const PLINTHS = [[6.0, 8.75], [3.8, 8.75], [1.6, 8.75], [4.9, 8.75], [2.7, 8.75], [7.1, 8.75]];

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
      orders: (g.orders || []).map(o => ({ id: o.id, menu: o.menuId, who: (o.customer && (o.customer.look || o.customer.name)) || '', left: o.timeLeft, full: o.patience, price: o.price })),
      daily: peek(() => window.TrendyDaily.scene()) || null, city: peek(() => window.TrendyCity.scene()) || null, talk: !!peek(() => window.TrendyNews.talking()),
      season: peek(() => currentSeason) || hookSeason || '', rush: !!peek(() => isRushHour()),
      trends: (g.trendItems || []).map(t => ({ id: t.id, icon: t.icon })),
      t: ((Date.now() - (g.lastDayChange || 0)) % DAY_MS) / DAY_MS,
      rain: !!(window.weatherSystem && /rain/i.test(String((window.weatherSystem.getWeather() || {}).type || window.weatherSystem.getWeather())))
    };
    if (day.daily && day.daily.decor === 'rain') day.rain = true;
    return day;
  }

  const tableCount = s => Math.min(TABLES.length, 3 + (s.eq.seating || 0));
  function seatList(s) {
    const out = [];
    TABLES.slice(0, tableCount(s)).forEach(([x, y], t) => out.push({ x: x - 0.78, y, t, dir: 1 }, { x: x + 0.78, y, t, dir: -1 }));
    for (let i = 0; i < 5; i++) out.push({ x: 4.2 + i * 0.95, y: 2.75, t: -1, dir: 1 });   // standing queue
    return out;
  }
  function pathTo(seat, fromX, fromY, leaving) {
    const ax = AISLES.reduce((a, b) => Math.abs(b - seat.x) < Math.abs(a - seat.x) ? b : a);
    const p = [[ax, seat.y], [ax, DOOR[1]], [DOOR[0], DOOR[1]], [DOOR[0], DOOR[1] + 1.4]];
    return leaving ? p : p.reverse().slice(1).concat([[seat.x, seat.y]]);
  }

  function diff(s) {
    const old = snap; snap = s;
    if (!old) { wipe = 0; } else {
      if (old.venue !== s.venue) { wipe = 1; burst(OX, OY + 60, 60, 'confetti'); }
      if (s.lv > old.lv) burst(OX, 90, 50, 'confetti');
      for (const k in s.eq) if ((s.eq[k] || 0) > (old.eq[k] || 0)) { const v = EQUIP_AT[k] || [6.4, 1.5, 45], p = iso(v[0], v[1], v[2]); burst(p[0], p[1], 22, 'spark'); }
      if (s.staff.length > old.staff.length) { const p = iso(3.6 + (s.staff.length - 1) * 1.05, 0.7, 25); burst(p[0], p[1], 18, 'spark'); }
      if (s.trends.length > old.trends.length) {
        const t = s.trends[s.trends.length - 1], at = (TREND_ART[t.id] && TREND_ART[t.id].at) || PLINTHS[0], p = iso(at[0], at[1], 20);
        burst(p[0], p[1], 22, 'spark');
      }
    }
    const live = new Set(s.orders.map(o => o.id));
    // Orders that vanished: patience left means served, none left means the guest gave up.
    actors.forEach(a => {
      if (a.state === 'leave' || a.state === 'happy' || live.has(a.id)) return;
      if (a.left > 1000) { a.state = 'happy'; a.timer = 3.6; a.mood = 1; if (a.path && a.path.length) a.due = true; else serveFx(a); }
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
        a = { id: o.id, seat: i, sx: seats[i], x: DOOR[0], y: DOOR[1] + 1.4, path: pathTo(seats[i]), state: 'walk', mood: 0, timer: 0,
          look: LOOKS[o.who] || { shirt: ['#d9743f', '#3f8f86', '#7a68b8', '#d65a6f'][h % 4], pants: '#454056', hair: ['#2a211f', '#7a4a2a', '#c98a4b'][h % 3], acc: '' },
          skin: SKINS[h % 4], seed: h % 100, dir: 1 };
        actors.push(a);
      }
      a.left = o.left; a.full = o.full; a.menu = o.menu; a.price = o.price;
    });
  }
  function leave(a) { a.state = 'leave'; a.path = pathTo(a.sx, 0, 0, true); }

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
    fx.push({ kind: 'cup', from, to, life: 1, k: 2, menu: a.menu, done: () => {
      for (let i = 0; i < 5; i++) fx.push({ kind: 'coin', x: to[0], y: to[1] - 14, tx: 34, ty: -6, delay: i * 0.07, life: 1, k: 1.3 });
      fx.push({ kind: 'text', x: to[0], y: to[1] - 34, text: '+' + (a.price || '') + '₫', life: 1, k: 0.9 });
    } });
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

  function bubble(a) {
    const [sx, sy] = iso(a.x, a.y), y = sy - (a.sx.t >= 0 ? 58 : 52), k = Math.max(0, a.left / a.full);
    const col = k > 0.6 ? '#3fae7a' : k > 0.3 ? '#f0a92e' : '#e2503f', sh = k < 0.3 && !calm ? Math.sin(time * 30) * 1.1 : 0;
    c.save(); c.translate(sx + sh, y);
    poly([[-3, 10], [3, 10], [0, 15]], '#fffaf0'); oval(0, 0, 12, 12, '#fffaf0');
    c.strokeStyle = 'rgba(58,35,80,.14)'; c.lineWidth = 2.4; c.beginPath(); c.arc(0, 0, 10.6, 0, 7); c.stroke();
    c.strokeStyle = col; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, 10.6, -1.57, -1.57 + 6.283 * k); c.stroke();
    drawCup(0, 1.5, a.menu, 0.95); c.restore();
  }

  // ── 7. Static layer: sky, ground, floor, walls (cached) ────
  function drawStatic(T, s, Lt) {
    // sky + skyline
    const g = c.createLinearGradient(0, 0, 0, 170); g.addColorStop(0, Lt.top); g.addColorStop(1, Lt.bot); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const far = mix(Lt.bot, '#5a4a7a', 0.35);
    if (s.venue < 2) for (let i = 0; i < 17; i++) { const h = 40 + hash('b' + i) % 62; c.fillStyle = i % 2 ? far : mix(far, Lt.bot, 0.35); c.fillRect(i * 30 - 8, 176 - h, 27, h + 40); if (Lt.lamp > 0.5) for (let k = 0; k < 8; k++) if (hash(i + '-' + k) % 3) { c.fillStyle = 'rgba(255,214,120,.8)'; c.fillRect(i * 30 - 3 + (k % 3) * 7, 182 - h + (k / 3 | 0) * 11, 3, 4); } }
    else for (let i = 0; i < 15; i++) { const x = i * 36 - 10, r = 24 + hash('t' + i) % 14; oval(x, 172, r, r * 1.2, i % 2 ? mix(far, '#3f7d4a', 0.55) : mix(far, '#5c9a52', 0.55)); }
    // ground around the shop
    c.fillStyle = T.ground; c.beginPath(); c.moveTo(0, 176); c.lineTo(W, 176); c.lineTo(W, H); c.lineTo(0, H); c.fill();
    if (s.venue === 0) for (let i = -6; i < 14; i++) { line(i * 40, 344, i * 40 + 336, 176, 'rgba(58,35,80,.07)', 1); line(i * 40 + 336, 344, i * 40, 176, 'rgba(58,35,80,.07)', 1); }
    if (s.venue >= 2) for (let i = 0; i < 90; i++) { const x = hash('g' + i) % W, y = 180 + hash('h' + i) % 164; line(x, y, x + 1, y - 4, i % 3 ? dark(T.ground, 0.18) : light(T.ground, 0.3), 1.2); if (i % 11 === 0) oval(x, y - 5, 1.7, 1.7, ['#fff', '#ffd45e', '#ff9ab0'][i % 3]); }
    // slab
    const a = iso(0, N), b = iso(N, N), d = iso(N, 0);
    poly([a, b, [b[0], b[1] + 9], [a[0], a[1] + 9]], dark(T.skirt, 0.15)); poly([b, d, [d[0], d[1] + 9], [b[0], b[1] + 9]], dark(T.skirt, 0.38));
    onFloor(() => floor(T));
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
        for (let i = 0; i < 26; i++) oval(4 + i * 8.3, off + 6 + (i % 2) * 3, 10, 10, i % 2 ? base : light(base, 0.12));
        c.fillStyle = base; c.fillRect(0, off + 8, len, wh - 8);
        for (let i = 0; i < 60; i++) { const x = hash('l' + i + left) % len, y = off + 6 + hash('m' + i) % (wh - 10); oval(x, y, 3, 2, i % 2 ? light(base, 0.18) : dark(base, 0.18)); if (i % 8 === 0) oval(x, y - 2, 2.3, 2.3, ['#ff9ab0', '#fff', '#ffd45e'][i % 3]); }
      } else if (s.venue === 3) {                            // white railing in front of a lake
        c.fillStyle = base; c.fillRect(0, off - 26, len, wh + 26); for (let i = 0; i < 26; i++) line(hash('w' + i + left) % (len - 16), off - 20 + hash('v' + i) % 50, 14 + hash('w' + i + left) % (len - 16), off - 20 + hash('v' + i) % 50, 'rgba(255,255,255,.35)', 1.3);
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
      if (!open) { doorway(T, Lt); windowPane(T, s, Lt, 66, 16, 92, 50); }
      else { rr(6, off - 6, 28, wh + 6, 0, T.ground); rr(2, off - 34, 5, wh + 34, 1, T.wood); rr(34, off - 34, 5, wh + 34, 1, T.wood); rr(-2, off - 38, 45, 7, 3, T.trim); }
      const pics = Math.min(3, s.eq.decoration || 0);
      if (!open) for (let i = 0; i < pics; i++) { const x = 168 + (i % 2) * 22, y = 14 + (i >> 1) * 28 + (i % 2) * 6; rr(x, y, 17, 22, 1, T.wood); rr(x + 2, y + 2, 13, 18, 0.5, ['#fff3d6', '#d9efe6', '#fbdcd2'][i]); oval(x + 8.5, y + 9, 4, 4, ['#d9743f', '#2f7f79', '#e2503f'][i]); rr(x + 4, y + 14, 9, 3, 1, '#4a2a3a'); }
    });
    onRightWall(() => { paint(false); if (!open) backShelf(T, s); });
    if (open) [onLeftWall, onRightWall].forEach(on => on(() => { for (let k = 0; k < (s.eq.decoration || 0); k++) for (let i = 0; i < 9; i++) { const x = (on === onLeftWall ? 44 : 4) + i * (on === onLeftWall ? 19 : 23.5), y = off - 4 + k * 12 + Math.sin(i * 1.1) * 2; poly([[x, y], [x + 11, y], [x + 5.5, y + 10]], ['#e2503f', '#f3c14b', '#3fae7a', '#f08aa4', '#fffaf0'][(i + k) % 5]); } }));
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
  function chair(T, x, y, dir, i) {
    const col = i % 2 ? T.chair2 : T.chair; shadow(x, y, 0.42, 0.18);
    if (T.id === 'street') { box(x - 0.24, y - 0.24, 0, 0.48, 0.48, 9, dark(col, 0.12), light(col, 0.15)); }   // low plastic stool
    else { box(x - 0.07, y - 0.07, 0, 0.14, 0.14, 7, T.wood); box(x - 0.27, y - 0.27, 7, 0.54, 0.54, 3, col); if (dir > 0) box(x - 0.31, y - 0.27, 8, 0.1, 0.54, 15, col); }
  }
  function chairBack(T, x, y, dir, i) { if (T.id !== 'street' && dir < 0) box(x + 0.22, y - 0.27, 8, 0.1, 0.54, 13, i % 2 ? T.chair2 : T.chair); }
  function table(T, x, y) {
    const p = iso(x, y); shadow(x, y, 0.6); line(p[0], p[1] - 2, p[0], p[1] - 17, dark(T.wood, 0.25), 4); oval(p[0], p[1] - 1, 7, 3.5, dark(T.wood, 0.3));
    oval(p[0], p[1] - 17, 16.5, 8.3, dark(T.wood, 0.22)); oval(p[0], p[1] - 20, 16.5, 8.3, light(T.wood, 0.28)); oval(p[0] - 2, p[1] - 20.8, 12.5, 5.6, light(T.wood, 0.36));
    rr(p[0] - 1.6, p[1] - 27, 3.4, 5.5, 1, '#fffaf0'); oval(p[0], p[1] - 29, 2.4, 2.4, '#ff8a9c'); oval(p[0], p[1] - 29, 0.9, 0.9, '#ffd45e');
  }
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
      [[3.3, 11.1], [11.1, 3.3]].slice(0, lv).forEach(([x, y], n) => { const p = iso(x, y), cols = n ? ['#2f8577', '#fffaf0'] : ['#e2503f', '#fffaf0'];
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
    const p = iso(4.6, 4.8, 92), r = 15 + lv * 5; line(p[0], top, p[0], p[1] - 12, '#c9a25a', 1.4); oval(p[0], p[1] - 10, 3.5, 3.5, '#f3c14b');
    for (let k = 0; k < lv + 1; k++) { const R = r - k * 7, y = p[1] - k * 7; c.strokeStyle = '#f3c14b'; c.lineWidth = 2.2; c.beginPath(); c.ellipse(p[0], y, R, R * 0.36, 0, 0, 7); c.stroke();
      for (let i = 0; i < 10; i++) { const a = i * 0.628, x = p[0] + Math.cos(a) * R, z = y + Math.sin(a) * R * 0.36; poly([[x, z + 1], [x + 1.8, z + 4.5], [x, z + 9], [x - 1.8, z + 4.5]], i % 2 ? '#e6f6fa' : '#b9e0ee'); if (i % 2) { rr(x - 0.9, z - 6, 1.8, 6, 0.6, '#fffaf0'); oval(x, z - 7.5, 1.3, 2, lamp > 0.2 ? '#ffe08a' : '#ffd45e'); } } }
  }

  function lamps(T, s) {
    const out = TABLES.slice(0, tableCount(s)).map(([x, y]) => iso(x, y, 92)); out.push(iso(5, 1.6, 88), iso(7.2, 1.6, 88)); return out;
  }

  // ── 9. Frame ───────────────────────────────────────────────
  function step(dt) {
    actors.forEach(a => {
      a.walk = false;
      if (a.path && a.path.length) {
        const [tx, ty] = a.path[0], dx = tx - a.x, dy = ty - a.y, d = Math.hypot(dx, dy), v = (a.state === 'leave' && a.mood < 0 ? 3.6 : 3) * (snap.rush ? 1.5 : 1) * dt;
        a.walk = true; if (Math.abs(dx - dy) > 0.05) a.dir = dx - dy > 0 ? 1 : -1;
        if (d <= v) { a.x = tx; a.y = ty; a.path.shift(); } else { a.x += dx / d * v; a.y += dy / d * v; }
        if (!a.path.length) { if (a.state === 'leave') a.gone = true; else { if (a.state === 'walk') a.state = 'wait'; if (a.due) { a.due = false; serveFx(a); } a.dir = a.sx.dir; } }
      } else if (a.state === 'happy' && (a.timer -= dt) <= 0) leave(a);
    });
    actors = actors.filter(a => !a.gone);
    fx.forEach(p => { if (p.delay > 0) { p.delay -= dt; return; } p.life -= dt * p.k; if (p.vx !== undefined) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; } if (p.life <= 0 && p.done) p.done(); });
    fx = fx.filter(p => p.life > 0); wipe = Math.max(0, wipe - dt * 1.4);
  }

  function draw() {
    const s = snap, T = THEMES[s.venue], Lt = lightAt(s.t), open = s.venue >= 2;
    // The static layer is repainted only when something in it changes (sky moves in 24 steps a day).
    const key = [s.venue, s.t * 24 | 0, s.eq.decoration, S].join();
    if (key !== themeKey) { themeKey = key; themeCanvas = themeCanvas || document.createElement('canvas'); themeCanvas.width = cv.width; themeCanvas.height = cv.height; const keep = c; c = themeCanvas.getContext('2d'); c.setTransform(S, 0, 0, S, 0, 0); drawStatic(T, s, Lt); c = keep; }
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.drawImage(themeCanvas, 0, 0); c.setTransform(S, 0, 0, S, 0, 0);

    // things on the walls that move
    if (!open) {
      onLeftWall(() => { c.beginPath(); c.rect(66, 16, 92, 50); c.clip(); const cx = 66 + (time * 14) % 130 - 20; rr(cx, 58, 17, 6, 2, '#d9543f'); rr(cx + 3, 54.5, 10, 5, 2, '#d9543f'); oval(cx + 4, 64, 2, 2, '#2a2230'); oval(cx + 13, 64, 2, 2, '#2a2230'); if (s.rain) for (let i = 0; i < 26; i++) { const x = 66 + (i * 37) % 92, y = 16 + (time * 150 + i * 23) % 50; line(x, y, x - 1.5, y + 6, 'rgba(225,240,255,.75)', 0.9); } });
    }
    if (s.rain) outside(open, () => { for (let i = 0; i < 70; i++) { const x = (i * 71) % W, y = (time * 260 + i * 47) % H; line(x, y, x - 2, y + 8, 'rgba(225,240,255,.45)', 1); } });

    onRightWall(() => wallGear(T, s, open));

    if (s.city) cityFloor(s.city.fx);

    // depth-sorted world: [key, drawFn]. Bigger x+y is nearer to the viewer.
    const q = [], add = (k, f) => q.push([k, f]);
    for (let i = 0; i < 5; i++) add(4.6 + i, () => counterSeg(T, i));
    add(8.05, () => machine(T, s)); add(5.2, () => pastry(T, s));
    if (!s.eq.smart_pos) add(7.1, () => { box(5.15, 1.35, 27.5, 0.45, 0.4, 3, '#4a3b46'); box(5.2, 1.4, 30.5, 0.35, 0.12, 11, '#6d6478'); });
    Object.keys(EQUIP).forEach(k => { const lv = Math.min(3, s.eq[k] || 0); if (lv) add(EQUIP[k][0], () => EQUIP[k][1](T, s, lv)); });
    if (s.eq.speaker) add(8.9, () => speaker(T, s)); if (s.eq.fridge) add(2.4, () => fridge(T, s));
    s.staff.slice(0, 5).forEach((st, i) => { const lk = STAFF_LOOKS[st.id] || STAFF_LOOKS.barista, x = 3.55 + i * 1.02 + (calm ? 0 : Math.sin(time * 0.7 + i * 2) * 0.16); add(x + 0.6, () => person(x, 0.72, { skin: SKINS[(i + 1) % 4], look: { shirt: lk[0], pants: '#3c3f52', hair: ['#2a211f', '#7a4a2a', '#a8512e'][i % 3], acc: lk[1] === 'tie' ? 'tie' : '' }, hat: lk[1], dir: i % 2 ? -1 : 1, mood: st.mood < 25 ? -1 : 0, seed: i * 9, apron: true, work: s.orders.length > 0 })); });
    TABLES.slice(0, tableCount(s)).forEach(([x, y], i) => {
      add(x + y, () => { table(T, x, y); });
      add(x - 0.78 + y - 0.02, () => chair(T, x - 0.78, y, 1, i)); add(x + 0.78 + y - 0.02, () => chair(T, x + 0.78, y, -1, i)); add(x + 0.78 + y + 0.05, () => chairBack(T, x + 0.78, y, -1, i));
    });
    actors.forEach(a => add(a.x + a.y, () => { person(a.x, a.y, { skin: a.skin, look: a.look, dir: a.dir, walk: a.walk, sit: !a.walk && a.sx.t >= 0, mood: a.mood || (a.state === 'wait' && a.left / a.full < 0.3 ? -1 : 0), seed: a.seed }); if (a.state === 'happy' && a.timer < 3.1) { const p = iso(a.x, a.y, a.sx.t >= 0 ? 28 : 20); drawCup(p[0] + a.sx.dir * 10, p[1], a.menu, 0.9); } }));
    let pl = 0; const fixed = t => TREND_ART[t.id] && TREND_ART[t.id].slot !== 'auto', custom = s.trends.filter(fixed), rest = s.trends.filter(t => !fixed(t)).slice(-PLINTHS.length);
    custom.forEach(t => { const A = TREND_ART[t.id]; if (A.slot === 'floor') add(A.at[0] + A.at[1] + (A.at[1] > 8.5 ? 0.6 : 0), () => ART[A.draw](A.at[0], A.at[1], T)); });
    rest.forEach(t => { const p = PLINTHS[pl++]; const A = TREND_ART[t.id]; add(p[0] + p[1] + 0.6, () => A ? ART[A.draw](p[0], p[1], T, A.c) : ART.plinth(p[0], p[1], T, t.icon)); });
    q.sort((a, b) => a[0] - b[0]).forEach(e => e[1]());

    // light: one multiply tint, then additive glows
    c.globalCompositeOperation = 'multiply'; c.fillStyle = s.rush ? mix(Lt.tint, '#ffb070', 0.45) : s.season === 'summer' && Lt.lamp < 0.3 ? mix(Lt.tint, '#fff0b8', 0.5) : Lt.tint; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'lighter';
    if (!open && Lt.lamp < 0.5) { const k = (0.5 - Lt.lamp) * 0.34; onFloor(() => { const g = c.createLinearGradient(0, 0, 5.5, 0); g.addColorStop(0, `rgba(255,226,160,${k})`); g.addColorStop(1, 'rgba(255,226,160,0)'); c.fillStyle = g; [[2.5, 1.7], [4.4, 1.7]].forEach(p => { c.beginPath(); c.moveTo(0, p[0]); c.lineTo(5.5, p[0] + 1.6); c.lineTo(5.5, p[0] + 1.6 + p[1]); c.lineTo(0, p[0] + p[1]); c.fill(); }); }); }
    const glow = (x, y, r, col, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); };
    const hang = lamps(T, s);
    if (Lt.lamp > 0.05) { hang.forEach(p => { if (!open) glow(p[0], p[1] + 10, 34, '255,190,96', 0.55 * Lt.lamp); c.save(); c.translate(p[0], p[1] + 82); c.scale(1, 0.5); glow(0, 0, 62, '255,170,90', 0.42 * Lt.lamp); c.restore(); }); }
    const has = id => s.trends.some(t => t.id === id), neon = has('t_neongirl') || has('t_neon');
    const ny = open ? 48 : -9;                              // rooftop sign, clear of every actor
    if (neon) glow(OX + 100, 14 + 50 + ny, 74, '255,80,140', 0.12 + 0.45 * Lt.lamp);
    c.globalCompositeOperation = 'source-over';

    // hanging things sit in front of the room and are never darkened
    if (!open) hang.forEach(p => { line(p[0], Math.max(0, p[1] - 60), p[0], p[1], 'rgba(58,35,80,.55)', 1); poly([[p[0] - 3, p[1]], [p[0] + 3, p[1]], [p[0] + 9, p[1] + 8], [p[0] - 9, p[1] + 8]], T.trim); oval(p[0], p[1] + 8, 9, 2.6, Lt.lamp > 0.2 ? '#fff0c0' : light(T.trim, 0.35)); });
    if (open || has('t_fairy')) { const n = 22; for (let row = 0; row < 2; row++) { let px = 0, py = 0; for (let i = 0; i <= n; i++) { const x = i * W / n, y = 26 + row * 22 + Math.sin(i / n * Math.PI * 3 + row * 2) * 9 + 8; if (i) line(px, py, x, y, 'rgba(58,35,80,.45)', 1); px = x; py = y; oval(x, y + 3, 2.4, 3, Lt.lamp > 0.3 ? (i + row & 1 ? '#fff0b0' : '#ffd07a') : '#fbe9c4'); } } }
    if (neon) onRightWall(() => { line(66, ny - 2, 66, ny + 12, '#4a3b46', 2); line(136, ny - 2, 136, ny + 12, '#4a3b46', 2); c.font = '700 19px "Brush Script MT","Comic Sans MS",cursive'; c.textAlign = 'center'; c.lineJoin = 'round'; c.strokeStyle = '#e8437f'; c.lineWidth = 4.5; c.strokeText('cà phê đi!', 101, ny); c.fillStyle = '#fff0f6'; c.fillText('cà phê đi!', 101, ny); c.textAlign = 'left'; });
    if (has('t_art') && !open) onRightWall(() => { rr(10, 20, 22, 28, 1, '#c9a25a'); rr(12.5, 22.5, 17, 23, 0.5, '#3a4a86'); oval(24, 29, 3.4, 3.4, '#ffe08a'); rr(12.5, 38, 17, 7.5, 0, '#2f8577'); });
    if (s.eq.chandelier) { const p = iso(4.6, 4.8, 92); c.globalCompositeOperation = 'lighter'; glow(p[0], p[1], 60, '255,214,130', 0.16 + 0.34 * Lt.lamp); c.globalCompositeOperation = 'source-over'; chandelier(Math.min(2, s.eq.chandelier), Lt.lamp, open ? 58 : 0); }
    seasonal(s, open); if (s.daily) dailyDecor(s.daily.decor, open);
    // steam
    for (let i = 0; i < 6; i++) { const k = (time * 0.45 + i / 6) % 1, p = iso(6.7, 1.5, 52 + k * 34); oval(p[0] + Math.sin(time * 1.6 + i * 2) * 5 * k, p[1], 2.5 + k * 5, 2 + k * 4, `rgba(255,250,240,${0.34 * (1 - k)})`); }
    actors.filter(a => a.state === 'wait').sort((a, b) => a.x + a.y - b.x - b.y).forEach(bubble);
    if (!s.staff.length && s.orders.length) { const p = iso(5.6, 1, 60); rr(p[0] - 9, p[1] - 9 + Math.sin(time * 5) * 2, 18, 18, 9, '#e2503f'); c.fillStyle = '#fff'; c.font = '800 13px sans-serif'; c.textAlign = 'center'; c.fillText('!', p[0], p[1] + 4.5 + Math.sin(time * 5) * 2); c.textAlign = 'left'; }
    if (s.city) cityAir(s.city);
    if (s.talk) gossip();
    hud(s);
    drawFx();
    const g = c.createRadialGradient(OX, H * 0.52, 150, OX, H * 0.52, 330); g.addColorStop(0, 'rgba(58,35,80,0)'); g.addColorStop(1, 'rgba(58,35,80,.34)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (wipe > 0) { c.fillStyle = `rgba(255,243,214,${wipe})`; c.fillRect(0, 0, W, H); }
  }
  /** Run f clipped to what is outdoors, so rain and petals never fall through the roof. */
  function outside(open, f) {
    c.save(); if (!open) { c.beginPath(); c.rect(0, 0, W, H); [iso(0, N, WALL), iso(0, 0, WALL), iso(N, 0, WALL), iso(N, 0, -9), iso(N, N, -9), iso(0, N, -9)].forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.clip('evenodd'); }
    f(); c.restore();
  }
  function seasonal(s, open) {
    const S4 = { spring: ['#ffd45e', '#ffb7c8'], autumn: ['#d9743f', '#e0a830'], winter: ['#ffffff', '#e6f2fb'] }[s.season];
    if (S4) outside(open, () => { for (let i = 0; i < 26; i++) { const v = 12 + i % 5 * 5, y = calm ? (i * 47) % H : (time * v + i * 47) % (H + 10), x = (i * 83 + Math.sin(time * 0.8 + i) * 14 + W) % W; c.save(); c.translate(x, y); c.rotate(calm ? i : time + i); if (s.season === 'winter') oval(0, 0, 1.5, 1.5, S4[i % 2]); else oval(0, 0, s.season === 'autumn' ? 3.6 : 2.6, 1.5, S4[i % 2]); c.restore(); } });
    if (s.season === 'spring') {                            // apricot branch in the top-left corner
      c.strokeStyle = '#7a4a2a'; c.lineCap = 'round'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-4, 20); c.quadraticCurveTo(40, 18, 84, 42); c.stroke(); c.lineWidth = 2; c.beginPath(); c.moveTo(34, 21); c.quadraticCurveTo(54, 10, 76, 12); c.moveTo(22, 20); c.quadraticCurveTo(34, 36, 50, 44); c.stroke();
      [[18, 18], [40, 20], [58, 12], [76, 12], [62, 30], [84, 42], [36, 34], [50, 44], [6, 22]].forEach((p, i) => { for (let k = 0; k < 5; k++) oval(p[0] + Math.cos(k * 1.257 + i) * 3, p[1] + Math.sin(k * 1.257 + i) * 3, 2.3, 2.3, '#ffd23f'); oval(p[0], p[1], 1.5, 1.5, '#e0782f'); });
    }
    if (s.season === 'winter') [onLeftWall, onRightWall].forEach(on => on(() => { const y = open ? 50 : 6; for (let i = 0; i < 18; i++) oval(5 + i * 12.2, y + (i % 2) * 2.4, 2.3, 2.9, (i + (calm ? 0 : time * 2 | 0)) % 4 ? ['#ff6b81', '#ffd45e', '#5ed0b5', '#6aa8ff'][i % 4] : '#fffaf0'); }));
  }
  /** Trouble in the shop (from gameplay_v16): spilled water, dirt, smoke, blackout, and a rival's sale banner. */
  function cityFloor(kind) {
    if (kind === 'puddle') {                               // in front of the tables, with a knocked-over cup and a yellow sign
      const p = iso(7.0, 8.1); oval(p[0], p[1], 34, 14, 'rgba(70,150,200,.78)'); oval(p[0] + 24, p[1] + 5, 17, 7, 'rgba(70,150,200,.78)'); oval(p[0] - 24, p[1] + 3, 13, 5, 'rgba(70,150,200,.78)'); oval(p[0] - 8, p[1] - 4, 14, 3.4, 'rgba(255,255,255,.75)');
      rr(p[0] + 8, p[1] - 5, 12, 8, 3, '#fffaf0'); oval(p[0] + 20, p[1] - 1, 2.4, 4, '#8a4b2a'); poly([[p[0] - 30, p[1] - 2], [p[0] - 24, p[1] - 26], [p[0] - 18, p[1] - 26], [p[0] - 12, p[1] - 2]], '#f6c62f'); rr(p[0] - 22.4, p[1] - 21, 3, 9, 1, '#3a2430'); rr(p[0] - 22.4, p[1] - 10, 3, 3, 1, '#3a2430');
    }
    if (kind === 'dirty') [[3.4, 3.6], [6, 5.3], [1.4, 7.4], [5.9, 7.7], [8.2, 5.6], [3.5, 7.4]].forEach((q, i) => { const p = iso(q[0], q[1]); oval(p[0], p[1], 15, 6.4, 'rgba(82,52,30,.5)'); rr(p[0] - 5, p[1] - 7, 8, 8, 2, i % 2 ? '#fffaf0' : '#d8c3a0'); line(p[0] + 5, p[1], p[0] + 10, p[1] - 2, '#e2503f', 1.3); });
  }
  function cityAir(city) {
    if (city.fx === 'smoke') for (let i = 0; i < 22; i++) { const k = calm ? i / 22 : (time * 0.4 + i / 22) % 1, p = iso(6.7, 1.5, 34 + k * 110); oval(p[0] + Math.sin(i * 2.4 + time) * 30 * k, p[1], 10 + k * 26, 8 + k * 19, `rgba(${i % 2 ? '96,88,106' : '150,142,156'},${0.75 * (1 - k)})`); }
    if (city.fx === 'dark') { c.fillStyle = 'rgba(16,14,40,.66)'; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'lighter'; TABLES.slice(0, tableCount(snap)).forEach(t => { const p = iso(t[0], t[1], 26), r = 46 + (calm ? 0 : Math.sin(time * 9 + t[0]) * 3), g = c.createRadialGradient(p[0], p[1], 0, p[0], p[1], r); g.addColorStop(0, 'rgba(255,178,84,.62)'); g.addColorStop(1, 'rgba(255,178,84,0)'); c.fillStyle = g; c.fillRect(p[0] - r, p[1] - r, 2 * r, 2 * r); }); c.globalCompositeOperation = 'source-over'; }
    if (city.war) {                                        // the rival across the street, with a sale banner
      const x = 6, y = H - 96, n = city.war.name; rr(x, y + 18, 112, 50, 3, dark(city.war.color, 0.2)); rr(x + 8, y + 34, 26, 34, 2, '#ffe9b0'); rr(x + 42, y + 34, 60, 20, 2, '#bfe3ee'); for (let i = 0; i < 8; i++) rr(x + i * 14, y + 14, 14, 11, [0, 0, 6, 6], i % 2 ? '#fffaf0' : city.war.color);
      c.font = '800 11px "Baloo 2",sans-serif'; c.textAlign = 'center'; rr(x + 4, y - 3, 104, 17, 4, '#fffaf0'); c.fillStyle = dark(city.war.color, 0.15); c.fillText(n, x + 56, y + 9.5, 98);
      c.save(); c.translate(x + 92, y + 52); c.rotate(calm ? -0.14 : -0.14 + Math.sin(time * 4) * 0.05); rr(-22, -11, 44, 22, 5, '#e2321f'); c.fillStyle = '#fff'; c.font = '800 13px "Baloo 2",sans-serif'; c.fillText('−50%', 0, 5); c.restore(); c.textAlign = 'left';
    }
  }
  /** Two regulars at the back table swap the news of the day (from gameplay_v17). */
  function gossip() {
    const p = iso(2.2, 4.1, 74), b = calm ? 0 : Math.sin(time * 2.6) * 2, x = p[0], y = p[1] + b; rr(x - 26, y - 17, 52, 30, 9, '#fffaf0'); poly([[x - 6, y + 11], [x + 6, y + 11], [x - 2, y + 21]], '#fffaf0');
    rr(x - 18, y - 11, 16, 18, 2, '#2f7f95'); for (let i = 0; i < 3; i++) rr(x - 15, y - 7 + i * 4, 10, 1.6, 0.6, '#fffaf0'); for (let i = 0; i < 3; i++) oval(x + 5 + i * 6, y - 2 + (calm ? 0 : Math.sin(time * 5 - i) * 1.6), 2, 2, '#d8452f');
  }
  /** Decoration of the real-world day. `kind` is one of EventRules.DECOR. */
  function dailyDecor(kind, open) {
    const top = open ? 56 : 6, each = (n, f) => [onLeftWall, onRightWall].forEach((on, side) => on(() => { for (let i = 0; i < n; i++) f(6 + i * (205 / (n - 1)), top + Math.sin(i / (n - 1) * Math.PI) * 7, i + side * n); }));
    const sway = i => calm ? 0 : Math.sin(time * 1.6 + i) * 0.9;
    if (kind === 'lanterns') each(7, (x, y, i) => { const col = ['#e2503f', '#f3a12e', '#d9437a', '#3fae7a'][i % 4], X = x + sway(i); line(x, y - 4, X, y + 4, '#4a3b46', 0.9); rr(X - 2.5, y + 3, 5, 2, 0.5, '#4a3b46'); oval(X, y + 10, 6, 6.4, col); oval(X, y + 10, 2.6, 6.4, light(col, 0.35)); rr(X - 2.5, y + 15.4, 5, 2, 0.5, '#4a3b46'); line(X, y + 17, X, y + 22, '#f3c14b', 1.2); });
    else if (kind === 'vnflags' || kind === 'football') each(8, (x, y, i) => { const red = kind === 'vnflags' || i % 2 === 0, w = 15, h = 10, X = x - 6; rr(X, y + 1 + sway(i) * 0.4, w, h, 0.5, red ? '#d9322f' : '#ffd23f'); if (red) { const cx = X + w / 2, cy = y + 6 + sway(i) * 0.4, p = []; for (let k = 0; k < 10; k++) { const a = -1.5708 + k * 0.6283, q = k % 2 ? 1.5 : 3.7; p.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q]); } poly(p, '#ffe14a'); } });
    else if (kind === 'hearts') each(8, (x, y, i) => { const X = x + sway(i), Y = y + 6, col = i % 2 ? '#ff8fb0' : '#e8437f'; line(x, y - 4, X, Y, 'rgba(74,59,70,.6)', 0.8); oval(X - 2.3, Y + 2, 3, 3, col); oval(X + 2.3, Y + 2, 3, 3, col); poly([[X - 5, Y + 3.2], [X + 5, Y + 3.2], [X, Y + 9.4]], col); });
    else if (kind === 'balloons') each(7, (x, y, i) => { const X = x + sway(i) * 1.6, col = ['#ff6b81', '#ffd45e', '#5ed0b5', '#6aa8ff'][i % 4]; line(X, y + 8, x, y + 24, 'rgba(74,59,70,.55)', 0.8); oval(X, y + 3, 5.6, 6.8, col); oval(X - 1.8, y + 0.6, 1.5, 2, 'rgba(255,255,255,.65)'); });
    else if (kind === 'noel') each(18, (x, y, i) => oval(x, y + 3 + (i % 2) * 2.4, 2.3, 2.9, (i + (calm ? 0 : time * 2 | 0)) % 4 ? ['#ff6b81', '#ffd45e', '#5ed0b5', '#6aa8ff'][i % 4] : '#fffaf0'));
    else if (kind === 'tet') {
      each(6, (x, y, i) => { const X = x + sway(i); line(x, y - 4, X, y + 4, '#f3c14b', 0.9); rr(X - 4.5, y + 3, 9, 14, 1, '#d9322f'); rr(X - 4.5, y + 3, 9, 4, 1, '#b02424'); oval(X, y + 11, 2.5, 2.5, '#ffd45e'); });
      c.strokeStyle = '#7a4a2a'; c.lineCap = 'round'; c.lineWidth = 3.2; c.beginPath(); c.moveTo(W + 4, 24); c.quadraticCurveTo(W - 42, 20, W - 88, 44); c.stroke();
      [[18, 21], [36, 22], [54, 27], [70, 34], [88, 44], [28, 32], [60, 42]].forEach((p, i) => { for (let k = 0; k < 5; k++) oval(W - p[0] + Math.cos(k * 1.257 + i) * 3.2, p[1] + Math.sin(k * 1.257 + i) * 3.2, 2.4, 2.4, '#ffb0c6'); oval(W - p[0], p[1], 1.4, 1.4, '#d9437a'); });
    } else if (kind === 'cold') outside(open, () => { for (let i = 0; i < 16; i++) { const k = calm ? i / 16 : (time * (0.09 + i % 4 * 0.02) + i / 16) % 1, x = -60 + k * (W + 120), y = (i * 67) % (H - 30) + Math.sin(k * 9 + i) * 8; c.strokeStyle = `rgba(235,246,255,${0.55 * Math.sin(k * Math.PI)})`; c.lineWidth = 1.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + 14, y - 5, x + 24, y + 5, x + 42, y - 1); c.stroke(); } });
    else if (kind === 'sun') outside(open, () => { const x = W - 52, y = 44, a = calm ? 0 : time * 0.25; for (let i = 0; i < 10; i++) { const q = a + i * 0.6283; line(x + Math.cos(q) * 20, y + Math.sin(q) * 20, x + Math.cos(q) * 27, y + Math.sin(q) * 27, '#ffd45e', 3); } oval(x, y, 15, 15, '#ffc83d'); oval(x - 3, y - 3, 9, 9, '#ffe08a'); });
  }
  function pill(x, y, text, bg, fg) { c.font = '800 12px "Baloo 2",sans-serif'; const w = c.measureText(text).width + 18; rr(x, y, w, 22, 11, bg); c.fillStyle = fg; c.fillText(text, x + 9, y + 15.3); return w; }
  function hud(s) {
    const extra = s.orders.length - actors.filter(a => s.orders.some(o => o.id === a.id)).length;
    if (extra > 0) { const p = iso(DOOR[0], DOOR[1], 84); pill(p[0] - 14, p[1], '+' + extra, '#e2503f', '#fff'); }
    if (s.rush) pill(10, H - 32, 'Giờ cao điểm', '#e2503f', '#fff');
    if (s.daily) { c.font = '800 12px "Baloo 2",sans-serif'; const w = c.measureText(s.daily.label).width + 18; pill(W - w - 10, H - 32, s.daily.label, '#fff6e2', '#3a2430'); }
  }
  function drawFx() {
    fx.forEach(p => {
      if (p.delay > 0) return; const k = 1 - p.life;
      if (p.kind === 'confetti') { c.save(); c.globalAlpha = Math.min(1, p.life * 2); c.translate(p.x, p.y); c.rotate(p.r + time * 6); c.fillStyle = p.col; c.fillRect(-2.5, -1.5, 5, 3); c.restore(); }
      else if (p.kind === 'spark') { c.globalAlpha = p.life; const r = 3.4 * p.life; poly([[p.x, p.y - r], [p.x + r / 3, p.y - r / 3], [p.x + r, p.y], [p.x + r / 3, p.y + r / 3], [p.x, p.y + r], [p.x - r / 3, p.y + r / 3], [p.x - r, p.y], [p.x - r / 3, p.y - r / 3]], p.col); c.globalAlpha = 1; }
      else if (p.kind === 'cup') { const x = p.from[0] + (p.to[0] - p.from[0]) * k, y = p.from[1] + (p.to[1] - p.from[1]) * k - Math.sin(k * Math.PI) * 46; drawCup(x, y, p.menu, 1.15); }
      else if (p.kind === 'coin') { const e = k * k, x = p.x + (p.tx - p.x) * e, y = p.y + (p.ty - p.y) * e - Math.sin(k * 3.14) * 22, w = Math.abs(Math.cos(time * 9 + p.x)) * 3.4 + 1.2; oval(x, y, w, 4.6, '#e09a20'); oval(x - 0.5, y, w * 0.72, 3.4, '#ffd45e'); }
      else if (p.kind === 'combo') { const z = k < 0.2 ? 0.5 + k * 3.5 : 1.2 - Math.min(0.2, (k - 0.2)); c.save(); c.globalAlpha = Math.min(1, p.life * 3); c.translate(OX, 92); c.scale(z, z); c.font = '800 30px "Baloo 2",sans-serif'; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 8; c.strokeStyle = '#4a2a3a'; c.strokeText(p.text, 0, 0); c.fillStyle = '#ffd45e'; c.fillText(p.text, 0, 0); c.restore(); }
      else if (p.kind === 'text') { c.globalAlpha = Math.min(1, p.life * 2); c.font = '800 13px sans-serif'; c.textAlign = 'center'; c.lineWidth = 3.4; c.lineJoin = 'round'; c.strokeStyle = '#4a2a3a'; c.strokeText(p.text, p.x, p.y - k * 24); c.fillStyle = '#ffe08a'; c.fillText(p.text, p.x, p.y - k * 24); c.textAlign = 'left'; c.globalAlpha = 1; }
    });
  }

  function resize() {
    const w = cv.clientWidth || W, k = Math.min(2, window.devicePixelRatio || 1), px = Math.round(w * k);
    if (cv.width !== px) { cv.width = px; cv.height = Math.round(px * H / W); S = px / W; themeKey = ''; }
  }
  function frame(ts) {
    if (!running) return; requestAnimationFrame(frame);
    const dt = Math.min(0.05, (ts - last) / 1000 || 0); last = ts; time += dt; resize();
    if (window.weatherSystem && window.weatherSystem.update) window.weatherSystem.update(dt);   // v11 used to drive this
    const s = snapshot(); if (!s) return; diff(s); step(dt); draw();
  }
  function mount(canvas, stateFn) {
    cv = canvas; c = cv.getContext('2d'); if (stateFn) getState = stateFn;
    cv.style.width = '100%'; cv.style.height = 'auto'; cv.style.aspectRatio = W + '/' + H; cv.style.imageRendering = 'auto';
    cv.addEventListener('pointerdown', tap);
    if (!running) { running = true; requestAnimationFrame(frame); }
  }

  /** Test hook: stop the loop and paint one repeatable frame. sec = animation clock, t = time of day 0..1. */
  function still(sec = 10, t = 0.25) {
    running = false; resize(); const s = snapshot(); s.t = t; s.rain = false;
    actors = []; snap = null; diff(s); actors = []; fx = []; wipe = 0; time = sec; draw();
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
    else if (id === 'chandelier') { f = () => chandelier(1, 1); at = iso(4.6, 4.8, 93); k = 0.95; }
    else if (id === 'outdoor_tent') { f = () => EQUIP.outdoor_tent[1](T, eq, 1); at = iso(3.3, 11.1, 29); k = 0.6; }
    else if (EQUIP[id]) { f = () => EQUIP[id][1](T, eq, 1); const v = { bar_counter: [8.5, 1.5, 20], auto_espresso: [5.9, 1.6, 41], premium_store: [2.87, 0.45, 8], smart_pos: [5.37, 1.55, 39] }[id]; at = iso(v[0], v[1], v[2]); k = { bar_counter: 0.78, premium_store: 1.5 }[id] || 1.25; }
    else if (id === 'wifi' || id === 'cooling_sys') { f = () => onRightWall(() => wallGear(T, eq, false)); const o = iso(0, 0, WALL), u = id === 'wifi' ? [206, 30] : [122, 13]; at = [o[0] + u[0], o[1] + u[0] / 2 + u[1]]; k = id === 'wifi' ? 1.6 : 0.85; }
    else if (id === 'decoration') { f = () => { rr(-15, -12, 13, 18, 1, T.wood); rr(-13, -10, 9, 14, 0.5, '#fff3d6'); oval(-8.5, -4, 3, 3, '#d9743f'); rr(1, -8, 14, 18, 1, T.wood); rr(3, -6, 10, 14, 0.5, '#d9efe6'); oval(8, 0, 3.4, 3.4, '#2f7f79'); }; at = [0, 0]; k = 1.15; }
    if (!f) return false;
    c = ctx; c.save(); c.translate(w / 2, h / 2); c.scale(k * k0, k * k0); c.translate(-at[0], -at[1]);
    try { f(); } finally { c.restore(); c = keep; } return true;
  }

  /** Tap a guest: the scene only announces it, index.html decides what to do. */
  function tap(e) {
    if (!snap) return; const b = cv.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * W, y = (e.clientY - b.top) / b.height * H; let best = null, d = 30;
    actors.forEach(a => { if (a.state !== 'wait' && a.state !== 'walk') return; const p = iso(a.x, a.y); [18, 55].forEach(z => { const q = Math.hypot(p[0] - x, p[1] - z - y); if (q < d) { d = q; best = a; } }); });
    const g = getState(), i = best && g ? g.orders.findIndex(o => o.id === best.id) : -1;
    if (i >= 0) { cv.dispatchEvent(new CustomEvent('cafe:serve', { bubbles: true, detail: { customerIdx: i, id: best.id } })); e.preventDefault(); }
  }
  const combo = n => { fx.push({ kind: 'combo', text: 'COMBO ×' + n, life: 1, k: 0.75 }); burst(OX, 90, 34, 'confetti'); };

  window.cafeScene = { mount, still, play, pause() { running = false; }, thumb, combo, debug: () => ({ actors: actors.map(a => a.state), fx: fx.length, snap }), THEMES, TREND_ART, EQUIP };
  // Same calls that index.html already makes to the V13 scene. Serving, angry guests, level-ups,
  // rush hour and venue changes are read from the game state, so those hooks have nothing to do.
  const nothing = () => {};
  window.cafeSceneV13 = { mount, play, still() { running = false; }, drawItemThumb: thumb, triggerComboEffect: combo, setSeason(v) { hookSeason = v; }, triggerServeEffect: nothing, triggerAngryEffect: nothing, triggerLevelUpConfetti: nothing, startRushHourVisual: nothing, endRushHourVisual: nothing, setVenue: nothing };
  const auto = () => { const el = document.getElementById('cafe-canvas'); if (el && !running) mount(el); };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', auto) : auto();
})();
