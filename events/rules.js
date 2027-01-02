
/* events/rules.js: luật dữ liệu cho sự kiện hằng ngày.
   Dùng chung cho game (trình duyệt) và cho công cụ cập nhật (Node). AI agent chỉ được ghi DỮ LIỆU đúng luật này. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.EventRules = make(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const ITEMS = ['coffee', 'milk_coffee', 'espresso', 'latte', 'matcha', 'bubble_tea', 'smoothie', 'mocha', 'cheesecake', 'croissant', 'waffle', 'tiramisu', 'special',
    'bac_xiu', 'tra_tac', 'ca_phe_muoi', 'ca_phe_trung', 'ca_phe_dua', 'tra_dao', 'tra_sen', 'nuoc_mia', 'rau_ma', 'sinh_to_bo', 'tra_mang_cau', 'dua_tac'];
  const DECOR = ['none', 'lanterns', 'vnflags', 'football', 'hearts', 'balloons', 'tet', 'noel', 'rain', 'sun', 'cold'];
  const LOOKS = ['Tourist', 'Student', 'Office Worker', 'Girlfriend Date', 'Regular Customer', 'Food Blogger', 'Business Person', 'Artist'];
  const MISSIONS = ['serve', 'serve_item', 'serve_hand', 'earn', 'happy_streak', 'choices'];
  // Chủ đề không đưa vào game vui: chết chóc, tội phạm, chính trị, cờ bạc, bệnh dịch, người lớn.
  const BANNED = ['tử vong', 'thiệt mạng', 'qua đời', 'chết', 'tang lễ', 'tự tử', 'tai nạn', 'cháy nhà', 'hỏa hoạn', 'giết', 'án mạng', 'khởi tố', 'bắt giữ', 'bị bắt', 'truy nã', 'lừa đảo', 'ma túy', 'mại dâm', 'hiếp', 'xâm hại', 'bạo lực', 'khủng bố', 'chiến tranh', 'tên lửa',
    'chính trị', 'đảng', 'bầu cử', 'biểu tình', 'chủ tịch nước', 'thủ tướng', 'tổng bí thư', 'quốc hội', 'bộ trưởng', 'tổng thống', 'biển đông', 'xổ số', 'cá cược', 'cá độ', 'lô đề', 'casino', 'dịch bệnh', 'ung thư', 'sex', '18+', 'http://', 'https://', 'www.'];
  const LIMIT = { guests: [0.6, 1.8], tip: [0, 20], patience: [0.7, 1.5], price: [0.8, 1.4], demand: [0.5, 2.5], coins: [-200, 500], rep: [-10, 10] };

  const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
  const hasBanned = s => { const t = ' ' + String(s).toLowerCase().normalize('NFC').replace(/[.,!?:;"'()\n]/g, ' ') + ' '; return BANNED.find(w => /[./+]/.test(w) ? String(s).toLowerCase().includes(w) : t.includes(' ' + w + ' ')); };

  function text(err, at, v, max, need = true) {
    if (v == null || v === '') { if (need) err.push(`${at}: thiếu chữ`); return ''; }
    if (typeof v !== 'string') { err.push(`${at}: phải là chuỗi`); return ''; }
    const s = v.normalize('NFC').trim();
    if ([...s].length > max) err.push(`${at}: dài ${[...s].length} ký tự, tối đa ${max}`);
    if (/[<>{}`]/.test(s)) err.push(`${at}: có ký tự cấm < > { } \``);
    const b = hasBanned(s); if (b) err.push(`${at}: có từ không phù hợp "${b}"`);
    return s;
  }
  function effects(err, at, v) {
    const out = {}; if (v == null) return out; if (!isObj(v)) { err.push(`${at}: phải là object`); return out; }
    for (const k of Object.keys(v)) {
      if (k === 'demand') { if (!isObj(v.demand)) { err.push(`${at}.demand: phải là object`); continue; } out.demand = {};
        for (const id of Object.keys(v.demand)) { const n = v.demand[id]; if (!ITEMS.includes(id)) err.push(`${at}.demand: món lạ "${id}"`); else if (typeof n !== 'number' || n < LIMIT.demand[0] || n > LIMIT.demand[1]) err.push(`${at}.demand.${id}: phải từ ${LIMIT.demand.join(' đến ')}`); else out.demand[id] = n; }
      } else if (LIMIT[k]) { const n = v[k]; if (typeof n !== 'number' || !isFinite(n) || n < LIMIT[k][0] || n > LIMIT[k][1]) err.push(`${at}.${k}: phải từ ${LIMIT[k].join(' đến ')}`); else out[k] = n; }
      else err.push(`${at}: hiệu ứng lạ "${k}"`);
    }
    return out;
  }
  function guest(err, at, v) {
    if (v == null) return null; if (!isObj(v)) { err.push(`${at}: phải là object`); return null; }
    if (!LOOKS.includes(v.look)) err.push(`${at}.look: phải là một trong ${LOOKS.join(', ')}`);
    return { name: text(err, at + '.name', v.name, 24), look: v.look, icon: text(err, at + '.icon', v.icon, 6) };
  }
  function moment(err, at, v) {
    if (!isObj(v)) { err.push(`${at}: phải là object`); return null; }
    const m = { id: text(err, at + '.id', v.id, 40), icon: text(err, at + '.icon', v.icon, 6), title: text(err, at + '.title', v.title, 44), story: text(err, at + '.story', v.story, 170), effects: effects(err, at + '.effects', v.effects), guest: guest(err, at + '.guest', v.guest) };
    if (m.id && !/^[a-z0-9_-]+$/.test(m.id)) err.push(`${at}.id: chỉ dùng a-z 0-9 _ -`);
    if (v.choices != null) {
      if (!Array.isArray(v.choices) || v.choices.length !== 2) err.push(`${at}.choices: phải có đúng 2 lựa chọn`);
      else m.choices = v.choices.map((c, i) => { const p = `${at}.choices[${i}]`; if (!isObj(c)) { err.push(p + ': phải là object'); return {}; } return { label: text(err, p + '.label', c.label, 26), result: text(err, p + '.result', c.result, 110), effects: effects(err, p + '.effects', c.effects) }; });
    }
    return m;
  }
  /** Trả về {ok, errors, data}. data chỉ chứa các trường được phép. */
  function check(raw) {
    const err = []; if (!isObj(raw)) return { ok: false, errors: ['File phải là một object JSON'], data: null };
    const d = { schema: 1, date: raw.date, main: null, moments: [] };
    if (raw.schema !== 1) err.push('schema: phải là 1');
    if (typeof raw.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(raw.date) || isNaN(Date.parse(raw.date))) err.push('date: phải dạng YYYY-MM-DD');
    const M = raw.main; if (!isObj(M)) err.push('main: thiếu sự kiện chính');
    else {
      d.main = { id: text(err, 'main.id', M.id, 40), icon: text(err, 'main.icon', M.icon, 6), title: text(err, 'main.title', M.title, 44), short: text(err, 'main.short', M.short, 18), story: text(err, 'main.story', M.story, 220), decor: M.decor || 'none', effects: effects(err, 'main.effects', M.effects), guests: [], mission: null };
      if (!DECOR.includes(d.main.decor)) err.push(`main.decor: phải là một trong ${DECOR.join(', ')}`);
      if (M.guests != null) { if (!Array.isArray(M.guests) || M.guests.length > 4) err.push('main.guests: mảng tối đa 4 khách'); else d.main.guests = M.guests.map((g, i) => guest(err, `main.guests[${i}]`, g)).filter(Boolean); }
      const q = M.mission; if (!isObj(q)) err.push('main.mission: thiếu nhiệm vụ');
      else { if (!MISSIONS.includes(q.type)) err.push(`main.mission.type: phải là một trong ${MISSIONS.join(', ')}`);
        if (!Number.isInteger(q.goal) || q.goal < 1 || q.goal > 5000) err.push('main.mission.goal: số nguyên 1 đến 5000');
        if (q.type === 'serve_item' && !ITEMS.includes(q.item)) err.push('main.mission.item: món lạ');
        d.main.mission = { type: q.type, goal: q.goal, item: q.item || null, text: text(err, 'main.mission.text', q.text, 64) };
        if ((String(q.text).match(/#/g) || []).length !== 1) err.push('main.mission.text: phải có đúng một dấu # ở chỗ con số, ví dụ "Phục vụ # khách"'); }
    }
    if (!Array.isArray(raw.moments) || raw.moments.length < 4 || raw.moments.length > 16) err.push('moments: cần 4 đến 16 chuyện');
    else { d.moments = raw.moments.map((m, i) => moment(err, `moments[${i}]`, m)).filter(Boolean); const ids = d.moments.map(m => m.id); if (new Set(ids).size !== ids.length) err.push('moments: id bị trùng'); if (d.moments.filter(m => m.choices).length < 2) err.push('moments: cần ít nhất 2 chuyện có lựa chọn'); }
    return { ok: !err.length, errors: err, data: d };
  }
  /** Vá các lỗi nhỏ của file do AI viết (thiếu schema, thiếu short, look lạ, ít chuyện...). Phần hỏng thì bỏ, lấy kho có sẵn bù vào. */
  const LOOK_ALIAS = { nonla: 'Tourist', bag: 'Student', tie: 'Office Worker', long: 'Girlfriend Date', phone: 'Food Blogger', beret: 'Artist' };
  function repair(raw, base) {
    if (!isObj(raw) || !isObj(base)) return raw; const d = JSON.parse(JSON.stringify(raw)), cut = (s, n) => [...String(s)].slice(0, n).join('').trim();
    const people = g => { if (!isObj(g)) return null; if (!LOOKS.includes(g.look)) g.look = LOOK_ALIAS[g.look] || 'Regular Customer'; g.name = cut(g.name || 'Khách lạ', 24); g.icon = g.icon || '🙂'; return g; };
    const fx = e => { const o = {}; if (isObj(e)) for (const k in e) { if (k === 'demand' && isObj(e.demand)) { o.demand = {}; for (const i in e.demand) if (ITEMS.includes(i) && typeof e.demand[i] === 'number') o.demand[i] = Math.max(LIMIT.demand[0], Math.min(LIMIT.demand[1], e.demand[i])); } else if (LIMIT[k] && typeof e[k] === 'number' && isFinite(e[k])) o[k] = Math.max(LIMIT[k][0], Math.min(LIMIT[k][1], e[k])); } return o; };
    d.schema = 1; const M = d.main;
    if (isObj(M)) { M.id = String(M.id || 'main').toLowerCase().replace(/[^a-z0-9_-]+/g, '-'); M.title = cut(M.title || '', 44); M.short = cut(M.short || M.title, 18); M.story = cut(M.story || '', 220); M.icon = M.icon || '📅'; if (!DECOR.includes(M.decor)) M.decor = 'none'; M.effects = fx(M.effects); M.guests = (Array.isArray(M.guests) ? M.guests : []).slice(0, 4).map(people).filter(Boolean); if (!isObj(M.mission) || !String(M.mission.text || '').includes('#')) M.mission = base.main.mission; }
    if (!isObj(M) || check({ schema: 1, date: d.date, main: M, moments: base.moments }).ok === false) d.main = base.main;
    const good = (Array.isArray(d.moments) ? d.moments : []).map((m, i) => { if (!isObj(m)) return null; m.id = d.date + '-' + String(m.id || i).toLowerCase().replace(/[^a-z0-9_-]+/g, '-'); m.title = cut(m.title || '', 44); m.story = cut(m.story || '', 170); m.icon = m.icon || '💬'; m.effects = fx(m.effects); delete m.effects.coins; delete m.effects.rep; m.guest = people(m.guest); if (Array.isArray(m.choices) && m.choices.length === 2 && m.choices.every(isObj)) m.choices.forEach(c => { c.label = cut(c.label || '', 26); c.result = cut(c.result || '', 110); c.effects = fx(c.effects); }); else delete m.choices; return check({ schema: 1, date: d.date, main: base.main, moments: [m, ...base.moments.slice(0, 6)] }).ok ? m : null; }).filter(Boolean).slice(0, 12);
    d.moments = good.length >= 8 ? good : good.concat(base.moments.slice(0, 10 - good.length)); return d;
  }
  return { check, repair, ITEMS, DECOR, LOOKS, MISSIONS, BANNED, LIMIT, hasBanned };
});

