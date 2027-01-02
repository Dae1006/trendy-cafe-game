/* gameplay_v15.js: tiền khi vắng mặt, nhiệm vụ mỗi ngày, món Việt, sự kiện hằng ngày.
   Nạp SAU script chính và events/*.js, TRƯỚC ui_v15.js. Toàn bộ trạng thái nằm trong G.v15 nên được lưu cùng game. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const vnd = n => Math.round(n).toLocaleString('vi-VN') + '₫';
  const clampN = (v, a, b) => Math.max(a, Math.min(b, v));
  /** Ngày theo giờ Việt Nam, dạng YYYY-MM-DD: nhiệm vụ và sự kiện đổi lúc 0 giờ. */
  const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const dayGap = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);

  // ── 1. Chỉnh số ở đây ──────────────────────────────────────
  const TUNE = {
    offlineMinMinutes: 3,        // vắng ít hơn thì không tính
    offlineBaseHours: 4,         // giờ tối đa khi chưa nâng cấp
    offlineRate: 0.2,            // vắng mặt kiếm được 20% so với lúc đang chơi
    missionXp: 0.04, eventXp: 0.08, chestXp: 0.10,      // phần trăm của thanh XP cấp hiện tại
    signatureWeight: 2, signaturePrice: 1.25,           // món tủ: khách gọi gấp đôi, giá +25%
    masterySteps: [25, 100, 300, 1000], masteryBonus: 0.08
  };

  // ── 2. Món Việt ────────────────────────────────────────────
  // recipe: cần 1 công thức (mở rương nhiệm vụ). lv: mở miễn phí khi đạt cấp.
  const VN = [
    { id: 'bac_xiu', name: 'Bạc xỉu', icon: '🥛', price: [24, 32], cost: 11, rarity: 2, lv: 1, note: 'Nhiều sữa, ít cà phê, chuẩn vị Sài Gòn' },
    { id: 'tra_tac', name: 'Trà tắc', icon: '🍋', price: [18, 26], cost: 7, rarity: 1, lv: 2, note: 'Ly trà vỉa hè mát lạnh' },
    { id: 'ca_phe_muoi', name: 'Cà phê muối', icon: '🧂', price: [34, 46], cost: 15, rarity: 3, recipe: 1, note: 'Lớp kem mặn béo, gốc Huế' },
    { id: 'ca_phe_trung', name: 'Cà phê trứng', icon: '🥚', price: [38, 50], cost: 17, rarity: 3, recipe: 1, note: 'Kem trứng đánh bông, gốc Hà Nội' },
    { id: 'ca_phe_dua', name: 'Cà phê cốt dừa', icon: '🥥', price: [38, 52], cost: 18, rarity: 3, recipe: 1, note: 'Đá tuyết cốt dừa thơm béo' },
    { id: 'tra_dao', name: 'Trà đào cam sả', icon: '🍑', price: [34, 46], cost: 15, rarity: 3, recipe: 1, note: 'Món quốc dân của dân văn phòng' },
    { id: 'tra_sen', name: 'Trà sen vàng', icon: '🪷', price: [36, 48], cost: 16, rarity: 3, recipe: 1, note: 'Trà ướp sen, hạt sen bùi' },
    { id: 'nuoc_mia', name: 'Nước mía tắc', icon: '🎋', price: [20, 30], cost: 7, rarity: 2, recipe: 1, note: 'Ép tại chỗ, thêm tắc cho thơm' },
    { id: 'rau_ma', name: 'Rau má đậu xanh', icon: '🌿', price: [26, 36], cost: 10, rarity: 2, recipe: 1, note: 'Mát gan, xanh mướt' },
    { id: 'sinh_to_bo', name: 'Sinh tố bơ', icon: '🥑', price: [40, 54], cost: 20, rarity: 3, recipe: 1, note: 'Bơ sáp Đắk Lắk xay sữa' },
    { id: 'tra_mang_cau', name: 'Trà mãng cầu', icon: '🍈', price: [38, 52], cost: 17, rarity: 4, recipe: 1, note: 'Chua ngọt, từng gây sốt mạng' },
    { id: 'dua_tac', name: 'Dừa tắc', icon: '🌴', price: [30, 42], cost: 13, rarity: 2, recipe: 1, note: 'Nước dừa tươi vắt tắc, uống nguyên trái' }
  ];
  const isVN = id => VN.some(d => d.id === id);
  VN.forEach(d => { if (!MENU.some(m => m.id === d.id)) MENU.push({ id: d.id, name: d.name, icon: d.icon, price: d.price, cost: d.cost, rarity: d.rarity }); });
  const NAMES = { coffee: 'Cà phê đen đá', milk_coffee: 'Cà phê sữa đá', espresso: 'Espresso', latte: 'Latte caramel', matcha: 'Trà matcha', bubble_tea: 'Trà sữa trân châu', smoothie: 'Sinh tố dâu', mocha: 'Mocha đá xay', cheesecake: 'Bánh phô mai', croissant: 'Bánh sừng bò', waffle: 'Waffle dâu', tiramisu: 'Tiramisu', special: 'Món đặc biệt' };
  MENU.forEach(m => { if (NAMES[m.id]) m.name = NAMES[m.id]; });
  const drink = id => MENU.find(m => m.id === id) || MENU[0];
  const GUESTS = { 'Tourist': 'Khách du lịch', 'Student': 'Sinh viên', 'Office Worker': 'Dân văn phòng', 'Girlfriend Date': 'Cặp đôi hẹn hò', 'Regular Customer': 'Khách quen', 'Food Blogger': 'Hội review', 'Business Person': 'Doanh nhân', 'Artist': 'Họa sĩ' };

  // Cảnh quán đã diễn tả việc phục vụ, nên bỏ các thông báo lặp lại mỗi vài giây.
  const baseNotify = window.notify;
  window.notify = (msg, ms) => { if (/^✅ Served|^🤖 .*phục vụ/.test(msg)) return; baseNotify(msg, ms); };

  // ── 3. Trạng thái ──────────────────────────────────────────
  const fresh = () => ({ lastSeen: 0, day: '', missions: [], chest: false, streak: 0, lastChestDay: '', recipes: 0, sig: '', sold: {}, ev: { done: 0, claimed: false }, recent: [], moment: null, avg: 0, seenDay: '' });
  const V = G.v15 = Object.assign(fresh(), G.v15 && typeof G.v15 === 'object' ? G.v15 : {});
  const xpNeed = () => CONFIG.xpPerLevel[G.lv] || 0;
  function reward(coins, xpShare) {
    G.coins += Math.round(coins); G.xp += Math.round(xpNeed() * xpShare); checkLevelUp();
    try { AudioEngine.levelUp(); } catch (e) { /* chưa bật âm thanh */ }
  }
  const coinUnit = () => 1 + (G.lv - 1) * 0.25;      // thưởng/phạt tiền lớn dần theo cấp

  // ── 4. Gói sự kiện của ngày ────────────────────────────────
  let pack = null, source = 'builtin';
  const feedKey = 'trendyCafeEvents';
  function usePack(raw, from) {
    const r = window.EventRules.check(from === 'feed' ? window.EventRules.repair(raw, window.EventBuiltin.forDate(today())) : raw); if (!r.ok) { console.warn('Sự kiện bị từ chối:', r.errors.slice(0, 5)); return false; }
    pack = r.data; source = from; return true;
  }
  function loadPack() {
    const d = today(); usePack(window.EventBuiltin.forDate(d), 'builtin');
    try { const c = JSON.parse(localStorage.getItem(feedKey) || 'null'); if (c && c.date === d) usePack(c, 'feed'); } catch (e) { /* bỏ qua */ }
    fetch('events/today.json?d=' + d + '&h=' + new Date().getHours(), { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(raw => {
      if (!raw || typeof raw !== 'object') return;
      if (raw.date === today()) { if (usePack(raw, 'feed')) { try { localStorage.setItem(feedKey, JSON.stringify(raw)); } catch (e) { /* đầy bộ nhớ */ } refresh(); } }
      else if (raw.date < today() && dayGap(raw.date, today()) <= 3) {          // bản cũ: vẫn trộn chuyện mới vào kho
        const r = window.EventRules.check(window.EventRules.repair(raw, window.EventBuiltin.forDate(raw.date))); if (r.ok) { const have = new Set(pack.moments.map(m => m.id)); pack.moments = r.data.moments.filter(m => !have.has(m.id)).concat(pack.moments); }
      }
    }).catch(() => { /* ngoại tuyến: dùng kho có sẵn */ });
  }

  // ── 5. Hiệu ứng đang chạy ──────────────────────────────────
  let now = { guests: 1, tip: 0, patience: 1, price: 1, demand: {} };
  function recompute() {
    if (pack && V.ev.id !== pack.main.id) { if (!V.ev.claimed) V.ev.done = 0; V.ev.id = pack.main.id; }   // sự kiện vừa đổi: đếm lại
    const list = [pack && pack.main.effects, V.moment && V.moment.effects, V.moment && V.moment.picked];
    now = { guests: 1, tip: 0, patience: 1, price: 1, demand: {} };
    list.filter(Boolean).forEach(e => { ['guests', 'patience', 'price'].forEach(k => { if (e[k]) now[k] *= e[k]; }); now.tip += e.tip || 0; for (const id in e.demand || {}) now.demand[id] = (now.demand[id] || 1) * e.demand[id]; });
    now.guests = clampN(now.guests, 0.5, 2.2); now.patience = clampN(now.patience, 0.65, 1.8); now.price = clampN(now.price, 0.7, 1.6);
  }
  const mastery = id => TUNE.masterySteps.filter(s => (V.sold[id] || 0) >= s).length;

  const baseGuests = window.getFanCustomerModifier;
  window.getFanCustomerModifier = () => baseGuests() * now.guests;

  /** Món của sự kiện được bán thử trong ngày dù chưa học. */
  const trial = () => !pack ? [] : Object.keys(pack.main.effects.demand || {}).filter(id => isVN(id) && pack.main.effects.demand[id] >= 1.8).concat(pack.main.mission.item || []);

  const watching = new Map();                          // đơn đang chờ, để biết đơn nào xong hoặc bị bỏ
  const baseOrder = window.generateOrder;
  window.generateOrder = function () {
    const o = baseOrder();
    // chọn món theo nhu cầu: mùa, sự kiện, món tủ
    const tryOut = trial(), menu = MENU.filter(m => G.unlockedMenu.includes(m.id) || tryOut.includes(m.id));
    const w = menu.map(m => (getSeasonalDemand(m.id) || 1) * (now.demand[m.id] || 1) * (V.sig === m.id ? TUNE.signatureWeight : 1));
    let r = Math.random() * w.reduce((a, b) => a + b, 0), k = 0; while (k < menu.length - 1 && (r -= w[k]) > 0) k++;
    const m = menu[k];
    o.name = m.name; o.icon = m.icon; o.menuId = m.id; o.cost = m.cost;
    o.price = Math.round(rand(m.price[0], m.price[1]) * now.price * (V.sig === m.id ? TUNE.signaturePrice : 1) * (1 + mastery(m.id) * TUNE.masteryBonus));
    o.tip += Math.round(now.tip * (0.5 + Math.random()));
    o.patience = o.timeLeft = Math.round(o.patience * now.patience);
    // khách của sự kiện thỉnh thoảng ghé
    const special = [V.moment && V.moment.guest, ...(pack ? pack.main.guests : [])].filter(Boolean);
    if (special.length && Math.random() < 0.22) { const g = special[Math.random() * special.length | 0]; o.customer = { name: g.name, icon: g.icon, look: g.look }; }
    else o.customer = Object.assign({}, o.customer, { look: o.customer.name, name: GUESTS[o.customer.name] || (o.customer.fanType ? 'Khách ruột' : o.customer.name) });
    watching.set(o.id, o); return o;
  };
  const baseServe = window.serveOrder;
  window.serveOrder = function (i) { const o = G.orders[i]; if (o) o.byHand = true; return baseServe(i); };

  function settleOrders() {
    if (!watching.size) return; const live = new Set(G.orders.map(o => o.id));
    watching.forEach((o, id) => {
      if (live.has(id)) return; watching.delete(id);
      if (o.timeLeft <= 0) { track('lost'); if (window.TrendyDaily.onSettle) window.TrendyDaily.onSettle('lost', o); return; }
      V.sold[o.menuId] = (V.sold[o.menuId] || 0) + 1;
      const step = TUNE.masterySteps.indexOf(V.sold[o.menuId]);
      if (step >= 0 && isVN(o.menuId)) notify(`${'⭐'.repeat(step + 1)} ${o.name} lên tay! Giá +${Math.round(TUNE.masteryBonus * 100)}%`, 3500);
      V.avg = V.avg ? V.avg * 0.97 + (o.price - o.cost) * 0.03 : o.price - o.cost;
      track('served', o); if (window.TrendyDaily.onSettle) window.TrendyDaily.onSettle('served', o);
    });
  }

  // ── 6. Nhiệm vụ mỗi ngày ───────────────────────────────────
  const tier = () => G.lv < 5 ? 0 : G.lv < 9 ? 1 : 2;
  function missionPool() {
    const t = tier(), vn = VN.filter(d => G.unlockedMenu.includes(d.id)), pool = [
      { type: 'serve', goal: [80, 200, 600][t], text: 'Phục vụ # khách' },
      { type: 'serve_hand', goal: [25, 40, 60][t], text: 'Tự tay phục vụ # khách' },
      { type: 'earn', goal: [2000, 6000, 25000][t], text: 'Đạt #₫ doanh thu' },
      { type: 'happy_streak', goal: [30, 60, 150][t], text: 'Phục vụ # khách liền không ai bỏ về' },
      { type: 'choices', goal: [3, 4, 5][t], text: 'Xử lý # chuyện trong quán' },
      { type: 'vn', goal: [30, 70, 200][t], text: 'Bán # ly món Việt' }
    ];
    if (vn.length) { const d = vn[seed(today() + 'vn') % vn.length]; pool.push({ type: 'serve_item', item: d.id, goal: [15, 25, 60][t], text: 'Bán # ly ' + d.name }); }
    return pool;
  }
  const seed = s => { let n = 2166136261; for (const ch of String(s)) n = Math.imul(n ^ ch.charCodeAt(0), 16777619) >>> 0; return n; };
  function newDay() {
    const d = today(); if (V.day === d) return;
    V.day = d; V.chest = false; V.ev = { done: 0, claimed: false, tier: tier() };
    const pool = missionPool().map(m => [seed(d + m.type), m]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    V.missions = pool.slice(0, 3).map(m => ({ type: m.type, item: m.item || null, goal: m.goal, text: m.text.replace('#', m.goal.toLocaleString('vi-VN')), done: 0, claimed: false }));
    if (V.lastChestDay && dayGap(V.lastChestDay, d) > 2) V.streak = 0;       // nghỉ 1 ngày vẫn giữ chuỗi
    loadPack(); recompute(); dirty();
  }
  // Mốc trong file sự kiện dành cho quán mới. Quán lớn hơn được nhân lên, cố định theo cấp lúc đầu ngày.
  const SCALE = { serve: [1, 2, 4], serve_item: [1, 1.5, 3], earn: [1, 2.5, 6], serve_hand: [1, 1.5, 2], happy_streak: [1, 1.5, 2.5], choices: [1, 1, 1] };
  function eventMission() {
    const q = pack && pack.main.mission; if (!q) return null; const goal = Math.round(q.goal * SCALE[q.type][V.ev.tier || 0]);
    return { type: q.type, item: q.item, goal, text: q.text.replace('#', goal.toLocaleString('vi-VN')) };
  }
  function bump(m, kind, o) {
    const before = m.done;
    if (kind === 'served') {
      if (m.type === 'serve' || m.type === 'happy_streak') m.done++;
      else if (m.type === 'serve_hand' && o.byHand) m.done++;
      else if (m.type === 'earn') m.done += o.price + o.tip;
      else if (m.type === 'serve_item' && o.menuId === m.item) m.done++;
      else if (m.type === 'vn' && isVN(o.menuId)) m.done++;
    } else if (kind === 'lost' && m.type === 'happy_streak') m.done = 0;
    else if (kind === 'choice' && m.type === 'choices') m.done++;
    return m.done !== before;
  }
  function track(kind, o) {
    let hit = false;
    V.missions.forEach(m => { if (m.claimed || m.done >= m.goal) return; if (bump(m, kind, o)) { hit = true; if (m.done >= m.goal) { m.done = m.goal; notify('🎯 Xong nhiệm vụ: ' + m.text, 3500); } } });
    const q = eventMission();
    if (q && !V.ev.claimed && V.ev.done < q.goal) { const m = Object.assign({}, q, { done: V.ev.done }); if (bump(m, kind, o)) { V.ev.done = Math.min(m.done, q.goal); hit = true; if (V.ev.done >= q.goal) notify('🎉 Xong nhiệm vụ sự kiện!', 3500); } }
    if (hit) dirty();
  }
  const ready = () => V.missions.filter(m => m.done >= m.goal && !m.claimed).length + (eventMission() && V.ev.done >= eventMission().goal && !V.ev.claimed ? 1 : 0) + (!V.chest && V.missions.length && V.missions.every(m => m.claimed) ? 1 : 0);

  // ── 7. Chuyện mỗi ngày trong game ──────────────────────────
  let lastGameDay = null;
  function newMoment() {
    if (!pack) return;
    let list = pack.moments.filter(m => !V.recent.includes(m.id)); if (!list.length) { V.recent = []; list = pack.moments; }
    // ưu tiên chuyện mới của ngày hôm nay rồi mới tới kho có sẵn
    const m = list[Math.random() * Math.min(4, list.length) | 0];
    V.recent = V.recent.concat(m.id).slice(-Math.max(3, pack.moments.length - 2));
    V.moment = { id: m.id, icon: m.icon, title: m.title, story: m.story, effects: m.effects, guest: m.guest, choices: m.choices || null, picked: null, result: '', until: (G.gameDay || 1) + 2 };
    recompute(); dirty(); drawMoment();
  }
  function choose(i) {
    const m = V.moment, c = m && m.choices && !m.result && m.choices[i]; if (!c) return;
    m.result = c.result; m.picked = c.effects;
    const coins = Math.round((c.effects.coins || 0) * coinUnit());
    if (coins) { G.coins = coins < 0 ? Math.max(Math.min(G.coins, 50), G.coins + coins) : G.coins + coins; }
    if (c.effects.rep) G.rep = clampN(G.rep + c.effects.rep, 0, CONFIG.maxRep);
    m.gain = [coins ? (coins > 0 ? '+' : '−') + vnd(Math.abs(coins)) : '', c.effects.rep ? (c.effects.rep > 0 ? '+' : '−') + Math.abs(c.effects.rep) + ' uy tín' : ''].filter(Boolean).join(', ');
    track('choice'); recompute(); drawMoment(); updateUI();
  }

  // ── 8. Tiền kiếm khi vắng mặt ──────────────────────────────
  const offlineHours = () => TUNE.offlineBaseHours + (window.TrendyCity ? window.TrendyCity.nightHours() : 0) + (G.equipment.fridge || 0) + (G.equipment.auto_espresso || 0);
  function offlineRate() {                              // số khách mỗi phút và lời mỗi khách khi vắng mặt
    const staff = G.staff.reduce((n, s) => n + (s.skill || 0.5) * 8, 0), orders = window.TrendyCity ? window.TrendyCity.rate() : 20;
    const menu = MENU.filter(m => G.unlockedMenu.includes(m.id)), avg = V.avg || menu.reduce((n, m) => n + (m.price[0] + m.price[1]) / 2 - m.cost, 0) / Math.max(1, menu.length);
    return { perMin: Math.min(staff, orders) * TUNE.offlineRate, profit: Math.max(3, avg * 0.8) };
  }
  function welcomeBack(awayMs) {
    const min = Math.floor(awayMs / 60000); if (min < TUNE.offlineMinMinutes || !(G.totalServed > 0)) return;
    const cap = offlineHours() * 60, used = Math.min(min, cap), r = offlineRate(), served = Math.floor(r.perMin * used), coins = Math.round(served * r.profit);
    if (min >= 60) G.staff.forEach(s => s.mood = 100);
    const dur = m => m >= 60 ? Math.floor(m / 60) + ' giờ' + (m % 60 ? ' ' + m % 60 + ' phút' : '') : m + ' phút';
    if (!G.staff.length) return sheet('Quán đã đóng cửa', `<p>Bạn vắng mặt ${dur(min)}. Chưa có nhân viên nên quán không bán được gì, nhưng cũng không mất tiền nhà.</p><p>Thuê một bạn Intern là quán tự kiếm tiền khi vắng mặt.</p>`, [['Thuê nhân viên', () => { G.tab = 'staff'; updateUI(); }]]);
    if (!coins) return;
    sheet('Quán vẫn đông khách!', `<p>Vắng mặt ${dur(min)}, cả đội đã phục vụ ${served.toLocaleString('vi-VN')} khách. Lương và tiền nhà đã trừ.</p><p class="big">+${vnd(coins)}</p>${min > cap ? `<p class="soft">Két chỉ giữ được ${dur(cap)}. Nâng tủ lạnh hoặc máy pha tự động để giữ lâu hơn.</p>` : ''}`, [['Nhận tiền', () => { G.coins += coins; G.totalRevenue += coins; saveNow(); updateUI(); }]]);
  }
  function saveNow() { V.lastSeen = Date.now(); saveGame(); }
  let autoPaused = false;
  function leave() { if (!gamePaused) { autoPaused = true; gamePaused = true; } saveNow(); }
  function comeBack() {
    const away = V.lastSeen ? Date.now() - V.lastSeen : 0;
    if (autoPaused) { autoPaused = false; gamePaused = false; G.lastDayChange += Math.max(0, away); G.lastSalaryPaid += Math.max(0, away); G.lastChargesPaid += Math.max(0, away); G.lastOrderTime = Date.now(); }
    V.lastSeen = Date.now(); newDay(); welcomeBack(away);
  }
  document.addEventListener('visibilitychange', () => document.hidden ? leave() : comeBack());
  window.addEventListener('pagehide', saveNow);

  // Phá sản không còn xoá save: bác chủ nhà cho vay để làm lại
  window.gameOver = function () {
    G.coins = 500; G.rep = Math.floor(G.rep * 0.7); G.bankruptcyStartTime = null; G.orders = []; watching.clear(); G.lastChargesPaid = G.lastSalaryPaid = Date.now(); saveNow(); updateUI();
    sheet('Hết tiền mất rồi!', '<p>Bác chủ nhà thương tình cho quán vay 500₫ để làm lại. Đồ đạc và nhân viên vẫn còn nguyên, chỉ mất một ít uy tín.</p>', [['Cảm ơn bác!', () => {}]]);
  };

  // ── 9. Giao diện ───────────────────────────────────────────
  const shown = new Set(); let dirtyFlag = false;
  const dirty = () => { dirtyFlag = true; };
  const sheetEl = document.createElement('dialog'); sheetEl.id = 'sheet15'; document.body.append(sheetEl);
  const queue = [];
  function sheet(title, body, buttons) { queue.push([title, body, buttons]); if (!sheetEl.open) nextSheet(); }
  let held = false;
  function nextSheet() {
    const q = queue.shift(); if (!q) return;
    sheetEl.innerHTML = `<h2>${esc(q[0])}</h2>${q[1]}<div class="row">${q[2].map((b, i) => `<button class="btn" data-i="${i}">${esc(b[0])}</button>`).join('')}</div>`;
    if (!sheetEl.open && !gamePaused) { held = true; gamePaused = true; }      // đang đọc bảng thì khách không bỏ về
    sheetEl.onclick = e => { const b = e.target.closest('button'); if (!b) return; sheetEl.close(); if (held) { held = false; gamePaused = false; } q[2][+b.dataset.i][1](); nextSheet(); };
    sheetEl.oncancel = e => e.preventDefault();
    try { sheetEl.showModal(); } catch (e) { sheetEl.setAttribute('open', ''); }
  }

  const content = $('content');
  const momentEl = Object.assign(document.createElement('div'), { id: 'moment15' }); momentEl.setAttribute('aria-live', 'polite'); content.before(momentEl);
  ['today', 'vn'].forEach(id => { const p = Object.assign(document.createElement('div'), { id: 'panel-' + id }); p.style.display = 'none'; content.append(p); });
  TAB_TO_GROUP.today = 'orders'; TAB_TO_GROUP.vn = 'menu';

  const EFFECT = e => {
    const out = []; if (!e) return out; const pct = v => (v >= 1 ? '+' : '−') + Math.round(Math.abs(v - 1) * 100) + '%';
    if (e.guests) out.push('Khách ' + pct(e.guests)); if (e.price) out.push('Giá ' + pct(e.price)); if (e.tip) out.push('Tip +' + e.tip + '₫'); if (e.patience) out.push('Kiên nhẫn ' + pct(e.patience));
    Object.keys(e.demand || {}).sort((a, b) => e.demand[b] - e.demand[a]).slice(0, 3).forEach(id => out.push((e.demand[id] >= 1 ? 'Hot: ' : 'Ế: ') + drink(id).name)); return out;
  };
  const chips = e => EFFECT(e).map(t => `<span class="chip">${esc(t)}</span>`).join('');
  function drawMoment() {
    const m = V.moment; momentEl.style.display = m && G.tab === 'orders' ? '' : 'none'; if (!m) return;
    momentEl.innerHTML = `<div class="ic">${esc(m.icon)}</div><div class="tx"><strong>${esc(m.title)}</strong><p>${esc(m.result || m.story)}</p>${m.result ? `<div class="chips">${m.gain ? `<span class="chip gain">${esc(m.gain)}</span>` : ''}${chips(m.picked)}</div>` : m.choices ? `<div class="row">${m.choices.map((c, i) => `<button class="btn ${i ? 'purple' : ''}" data-i="${i}">${esc(c.label)}</button>`).join('')}</div>` : `<div class="chips">${chips(m.effects)}</div>`}</div>`;
  }
  momentEl.addEventListener('click', e => { const b = e.target.closest('button'); if (b) choose(+b.dataset.i); });

  const bar = (v, max) => `<div class="bar15" role="progressbar" aria-valuenow="${Math.floor(v)}" aria-valuemax="${max}"><i style="width:${Math.min(100, v / max * 100)}%"></i></div>`;
  const missionCoins = () => 200 + 120 * G.lv;
  function renderToday() {
    const el = $('panel-today'); if (!el || !pack) return; const q = pack.main, em = eventMission(), done = V.ev.done >= em.goal;
    const all = V.missions.every(m => m.claimed), mult = 1 + Math.min(7, V.streak) * 0.1;
    const act = (ok, claimed, key, label) => claimed ? '<span class="ok">Đã nhận</span>' : `<button class="btn" data-claim="${key}" ${ok ? '' : 'disabled'}>${label}</button>`;
    el.innerHTML = `<section class="event15 d-${esc(q.decor)}"><div class="ic">${esc(q.icon)}</div><h3>${esc(q.title)}</h3><p>${esc(q.story)}</p><div class="chips">${chips(q.effects)}</div>
      <div class="goal"><div><strong>${esc(em.text)}</strong>${bar(V.ev.done, em.goal)}<small>${Math.floor(V.ev.done).toLocaleString('vi-VN')} / ${em.goal.toLocaleString('vi-VN')}, thưởng ${vnd(missionCoins() * 1.5)}</small></div>${act(done, V.ev.claimed, 'ev', 'Nhận')}</div></section>
      <h3>Nhiệm vụ hôm nay</h3>
      ${V.missions.map((m, i) => `<div class="card goal"><div><strong>${esc(m.text)}</strong>${bar(m.done, m.goal)}<small>${Math.floor(m.done).toLocaleString('vi-VN')} / ${m.goal.toLocaleString('vi-VN')}, thưởng ${vnd(missionCoins())}</small></div>${act(m.done >= m.goal, m.claimed, i, 'Nhận')}</div>`).join('')}
      <div class="card goal chest"><div><strong>Rương cuối ngày</strong><small>Nhận đủ 3 nhiệm vụ để mở: ${vnd(missionCoins() * 3 * mult)} và 1 công thức món Việt.</small><div class="week">${[1, 2, 3, 4, 5, 6, 7].map(i => `<i class="${i <= V.streak ? 'on' : ''}"></i>`).join('')}</div><small>Chuỗi ${V.streak} ngày. Mỗi ngày liền nhau, tiền rương thêm 10%, tối đa 70%. Nghỉ 1 ngày không mất chuỗi.</small></div>${act(all, V.chest, 'chest', 'Mở rương')}</div>
      <p class="soft">Nhiệm vụ và sự kiện đổi lúc 0 giờ. ${source === 'feed' ? 'Sự kiện cập nhật ngày ' + pack.date.split('-').reverse().join('/') + '.' : ''}</p>`;
  }
  function claim(key) {
    if (key === 'ev') { const q = eventMission(); if (V.ev.claimed || V.ev.done < q.goal) return; V.ev.claimed = true; reward(missionCoins() * 1.5, TUNE.eventXp); notify('🎉 Nhận thưởng sự kiện!', 3000); }
    else if (key === 'chest') {
      if (V.chest || !V.missions.every(m => m.claimed)) return; const mult = 1 + Math.min(7, V.streak) * 0.1, coins = missionCoins() * 3 * mult;
      V.chest = true; V.streak++; V.lastChestDay = today(); V.recipes++; reward(coins, TUNE.chestXp);
      const left = VN.some(d => !G.unlockedMenu.includes(d.id));
      if (!left) { V.recipes--; G.coins += Math.round(coins * 0.5); }
      sheet('Mở rương!', `<p class="big">+${vnd(left ? coins : coins * 1.5)}</p><p>${left ? 'Kèm 1 công thức món Việt. Chọn món muốn học trong thực đơn.' : 'Quán đã biết mọi món Việt nên công thức được đổi thành tiền.'}</p>`, left ? [['Chọn món', () => { G.tab = 'vn'; updateUI(); }], ['Để sau', () => {}]] : [['Tuyệt', () => {}]]);
    } else { const m = V.missions[+key]; if (!m || m.claimed || m.done < m.goal) return; m.claimed = true; reward(missionCoins(), TUNE.missionXp); }
    saveNow(); dirty(); refresh();
  }
  $('panel-today').addEventListener('click', e => { const b = e.target.closest('[data-claim]'); if (b) claim(b.dataset.claim); });

  function renderVN() {
    const el = $('panel-vn'); if (!el) return;
    el.innerHTML = `<h3>Món Việt (${VN.filter(d => G.unlockedMenu.includes(d.id)).length}/${VN.length})</h3><p class="soft">${V.recipes ? `Đang có ${V.recipes} công thức. Chọn món muốn học.` : 'Mở rương nhiệm vụ mỗi ngày để nhận công thức.'} Món tủ được gọi nhiều gấp đôi và giá +25%.</p>` +
      VN.map(d => { const on = G.unlockedMenu.includes(d.id), sold = V.sold[d.id] || 0, st = mastery(d.id), next = TUNE.masterySteps[st];
        return `<div class="card vn ${on ? '' : 'off'}"><img class="item-thumb" src="${getThumbDataURL(d.id)}" alt=""><div><strong>${esc(d.name)}</strong><small>${esc(d.note)}</small>${on ? `<small>${'★'.repeat(st)}${'☆'.repeat(TUNE.masterySteps.length - st)} ${next ? `${sold}/${next} ly` : sold.toLocaleString('vi-VN') + ' ly'}</small>` : ''}</div>` +
          (on ? V.sig === d.id ? '<span class="ok">Món tủ</span>' : `<button class="btn purple" data-sig="${d.id}">Làm món tủ</button>` : d.lv ? `<span class="ok">Mở ở Lv${d.lv}</span>` : trial().includes(d.id) && !V.recipes ? '<span class="ok">Bán thử hôm nay</span>' : `<button class="btn" data-learn="${d.id}" ${V.recipes ? '' : 'disabled'}>Học món</button>`) + '</div>'; }).join('');
  }
  $('panel-vn').addEventListener('click', e => {
    const a = e.target.closest('[data-sig]'), b = e.target.closest('[data-learn]');
    if (a) { V.sig = a.dataset.sig; notify(`${drink(V.sig).name} là món tủ của quán!`, 2500); }
    else if (b && V.recipes > 0 && !G.unlockedMenu.includes(b.dataset.learn)) { V.recipes--; G.unlockedMenu.push(b.dataset.learn); if (!V.sig) V.sig = b.dataset.learn; notify(`📜 Đã học ${drink(b.dataset.learn).name}!`, 3000); try { AudioEngine.levelUp(); } catch (x) { /* im lặng */ } }
    else return; saveNow(); markDirty('menu'); renderVN(); updateUI();
  });

  const baseUI = window.updateUI;
  window.updateUI = function () {
    const own = G.tab === 'today' || G.tab === 'vn', changed = shown.tab !== G.tab; baseUI.apply(this, arguments);
    if (own && changed) (G.tab === 'today' ? renderToday : renderVN)(); shown.tab = G.tab;
    momentEl.style.display = V.moment && G.tab === 'orders' ? '' : 'none'; if (window.syncBadge) window.syncBadge(ready());
  };
  function refresh() { dirtyFlag = false; recompute(); if (G.tab === 'today') renderToday(); if (window.syncBadge) window.syncBadge(ready()); }

  // ── 10. Vòng lặp ───────────────────────────────────────────
  function freeDrinks() { VN.forEach(d => { if (d.lv && G.lv >= d.lv && !G.unlockedMenu.includes(d.id)) G.unlockedMenu.push(d.id); }); }
  setInterval(() => {
    settleOrders(); freeDrinks(); if (V.day !== today()) newDay();
    if (!gamePaused && G.gameDay !== lastGameDay) { if (V.moment && V.moment.until != null && G.gameDay >= V.moment.until) { V.moment = null; momentEl.style.display = 'none'; recompute(); } const city = window.TrendyCity; if (!V.moment || (!(city && city.busy()) && G.gameDay % 2 === 0)) newMoment(); lastGameDay = G.gameDay; }
    if (dirtyFlag) refresh();
  }, 500);

  // Dữ liệu cho cảnh quán: biển sự kiện và đồ trang trí theo ngày
  window.TrendyDaily = { scene: () => pack ? { decor: pack.main.decor, label: pack.main.icon + ' ' + pack.main.short } : null, state: () => ({ pack, source, now, ready: ready(), V }), choose, claim, newMoment, welcomeBack, offlineRate, VN, TUNE };

  const away = V.lastSeen ? Date.now() - V.lastSeen : 0;
  freeDrinks(); newDay(); if (!pack) loadPack(); recompute(); if (V.moment) drawMoment();
  if (away > 60000) { G.orders = []; watching.clear(); }      // khách của lần chơi trước đã về từ lâu, đừng trừ uy tín
  setTimeout(() => welcomeBack(away), 1600); V.lastSeen = Date.now();
  setInterval(() => { if (!document.hidden) V.lastSeen = Date.now(); }, 5000);
})();
