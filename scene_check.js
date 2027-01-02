// Dán vào console của trang game (cần cafe_scene_v18.js).
// Mỗi mục đổi một thứ trong G, vẽ lại một khung cố định rồi đo % pixel thay đổi.
{ const r = (() => {
  const cv = document.querySelector('#cafe-canvas'), out = {};
  const shot = () => { cafeScene.still(10, 0.25); return cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; };
  const changed = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 24) n++; return n * 400 / a.length; };
  const keep = JSON.stringify(G);
  const put = (name, a, b, min) => { const p = changed(a, b); out[name] = (p >= min ? 'PASS ' : 'FAIL ') + p.toFixed(2) + '%'; };
  Object.assign(G, { staff: [], orders: [], trendItems: [] });
  const empty = {}; EQUIPMENT.forEach(e => empty[e.id] = 0);
  let street; VENUE_TYPES.forEach((v, i) => {
    G.venueLevel = i; G.equipment = { ...empty }; const base = shot(); if (!i) street = base; else put('quán:' + v.id, street, base, 20);
    EQUIPMENT.forEach(e => { let prev = base; for (let lv = 1; lv <= e.maxLv; lv++) { G.equipment = { ...empty, [e.id]: lv }; const now = shot(); put(`${v.id}/${e.id} lv${lv}`, prev, now, i ? 0.02 : 0.04); prev = now; } });
    G.equipment = { ...empty };
    if (i === 0) { STAFF.forEach(s => { G.staff = [{ ...s, skill: 1, mood: 90 }]; put('nhân viên:' + s.id, base, shot(), 0.15); }); G.staff = [];
      TRENDS.forEach(t => { G.trendItems = [{ ...t }]; put('trang trí:' + t.id, base, shot(), 0.15); }); G.trendItems = []; }
  });
  VENUE_TYPES.forEach((v, i) => { const q = cafeScene.reach(i); out['lối đi:' + v.id] = q.bad.length ? 'FAIL ghế không tới được ' + JSON.stringify(q.bad) : 'PASS ' + q.seats + ' ghế'; });
  Object.assign(G, JSON.parse(keep)); cafeScene.play();
  return { total: Object.keys(out).length, fails: Object.entries(out).filter(e => e[1].startsWith('FAIL')) };
})(); console.log(`${r.total - r.fails.length}/${r.total} đạt`); console.table(r.fails); window.sceneCheck = r; }
