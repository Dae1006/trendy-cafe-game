/* gameplay_v16.js: khu phố cạnh tranh.
   Đối thủ biết học, sự cố, chi nhánh, nâng cấp theo mùa và tình huống, sao thương hiệu, hành trình.
   Nạp SAU gameplay_v15.js và TRƯỚC ui_v16.js. Trạng thái nằm trong G.v16 nên được lưu cùng game. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id), D = window.TrendyDaily, V = G.v15;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = n => Math.round(n).toLocaleString('vi-VN'), vnd = n => num(n) + '₫';
  const clampN = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), any = l => l[Math.random() * l.length | 0];

  // ── 1. CHỈNH SỐ Ở ĐÂY ──────────────────────────────────────
  const TUNE = {
    // power: sức đối thủ so với quán bạn; gap: số ngày game giữa hai đòn; hurt: mức thiệt hại; risk: tỉ lệ sự cố
    levels: { easy: { label: 'Dễ', power: 0.55, gap: 5, hurt: 0.7, risk: 0.6 }, normal: { label: 'Vừa', power: 0.72, gap: 3, hurt: 1, risk: 1 }, hard: { label: 'Khó', power: 0.9, gap: 2, hurt: 1.35, risk: 1.5 } },
    startLv: 3, branchLv: [8, 12, 17, 23],
    attackSeconds: 45, accidentSeconds: 40, dealSeconds: 50,
    seasonDays: 20, weekDays: 7,
    hygienePerGuest: 0.0035, wearPerGuest: 0.0025,
    safetyBase: 500, perkMax: 10
  };

  // ── 2. Đường cong cấp độ, mùa và chu kỳ thị trường ─────────
  for (let L = 11; L < 100; L++) { const k = L - 10, need = Math.round((10000 + 5500 * k + 450 * k * k) / 500) * 500; CONFIG.xpPerLevel[L] = Math.min(CONFIG.xpPerLevel[L] || Infinity, need); }
  const SEASONS = ['spring', 'summer', 'autumn', 'winter'], SEASON_VN = { spring: 'Xuân', summer: 'Hè', autumn: 'Thu', winter: 'Đông' };
  window.getCurrentSeason = day => SEASONS[Math.floor(day / TUNE.seasonDays) % 4];
  const season = () => window.getCurrentSeason(G.gameDay || 1), seasonLeft = () => TUNE.seasonDays - (G.gameDay || 1) % TUNE.seasonDays;
  // Bản cũ: từ ngày 76 lời chỉ còn 30% mãi mãi. Nay thị trường lên xuống theo chu kỳ 10 ngày.
  const MARKET = [
    { id: 'calm', name: 'Thị trường êm', profitMult: 0.92, inflation: 1.2, staffSalaryMult: 1, orderMult: 1, note: 'Mọi thứ bình thường, dễ làm ăn.' },
    { id: 'bean', name: 'Bão giá cà phê', profitMult: 0.92, inflation: 1.6, staffSalaryMult: 1, orderMult: 1, note: 'Nguyên liệu đắt. Món giá cao lời hơn món rẻ.' },
    { id: 'boom', name: 'Mùa chi tiêu', profitMult: 1.05, inflation: 1.15, staffSalaryMult: 1, orderMult: 1, note: 'Khách rộng tay. Lúc tốt nhất để đầu tư.' },
    { id: 'labor', name: 'Khát nhân viên', profitMult: 0.95, inflation: 1.2, staffSalaryMult: 1.7, orderMult: 1, note: 'Lương tăng, đối thủ săn người gắt hơn.' },
    { id: 'tight', name: 'Thắt lưng buộc bụng', profitMult: 0.8, inflation: 1.2, staffSalaryMult: 1, orderMult: 1, note: 'Khách so giá từng ly.' }
  ].map(m => Object.assign(m, { startDay: 1, warning: `${m.name}: ${m.note}` }));
  window.getDifficultyPhase = day => { const k = Math.floor((day - 1) / 10); return k <= 0 ? MARKET[0] : MARKET[(k * 7 + (k * k) % 3) % 5]; };
  const market = () => window.getDifficultyPhase(G.gameDay || 1);

  // ── 3. Dữ liệu ─────────────────────────────────────────────
  const CAST = [
    { name: 'Phin Phố', boss: 'Bà Tám', icon: '🫖', color: '#8a4b2a', style: 'Giá rẻ, khách ruột đông', bias: { price: 1.7, copy: 1.2, poach: 0.8, smear: 0.7, blitz: 0.7, branch: 0.9 } },
    { name: 'Mây Lounge', boss: 'Anh Khang', icon: '☁️', color: '#4f6296', style: 'Sang, nhiều vốn, thích săn người giỏi', bias: { poach: 1.8, branch: 1.3, price: 0.6, smear: 0.8, copy: 0.9, blitz: 0.9 } },
    { name: 'Tiệm Nước Hype', boss: 'Bé Na', icon: '📣', color: '#b83a74', style: 'Sống bằng trào lưu và mạng xã hội', bias: { blitz: 1.7, smear: 1.5, copy: 1.1, price: 0.7, poach: 0.8, branch: 0.7 } },
    { name: 'Rang Mộc', boss: 'Chú Bảy', icon: '🪵', color: '#5f4630', style: 'Tự rang hạt, rất lì đòn', bias: { copy: 1.7, price: 1.1, poach: 1, smear: 0.6, blitz: 0.8, branch: 1 } },
    { name: 'Trạm Ủ Lạnh', boss: 'Chị Vy', icon: '🧊', color: '#2f7f95', style: 'Đi trước xu hướng, tính toán kỹ', bias: { blitz: 1.3, poach: 1.3, copy: 1.2, price: 0.9, smear: 0.9, branch: 1.1 } },
    { name: 'Góc Phố Xưa', boss: 'Ông Tư', icon: '📻', color: '#7a6a2f', style: 'Hoài cổ, được lòng cả phường', bias: { smear: 1.3, price: 1.3, branch: 1, copy: 1, poach: 0.8, blitz: 0.8 } },
    { name: 'Nhà Hạt Dẻ', boss: 'Cô Linh', icon: '🌰', color: '#94502f', style: 'Ấm cúng nhưng ra tay không nương', bias: { poach: 1.4, smear: 1.2, copy: 1.1, blitz: 1, price: 1, branch: 1.1 } },
    { name: 'Tầng Chín', boss: 'Anh Huy', icon: '🌆', color: '#5a4590', style: 'Quán tầng thượng, chơi lớn', bias: { branch: 1.6, blitz: 1.3, poach: 1.2, price: 0.7, smear: 0.9, copy: 0.9 } }
  ];
  const RUMOR = { poach: 'đang dò hỏi lương nhân viên của bạn', price: 'vừa in cả xấp tờ rơi giảm giá', smear: 'đang lập thêm mấy tài khoản mạng', copy: 'cứ cử người sang gọi đúng món tủ của bạn', blitz: 'vừa thuê ê-kíp quay phim', branch: 'đang lảng vảng quanh chi nhánh của bạn' };
  const BRANCH = [
    { id: 'hanoi', name: 'Hà Nội, phố cổ', cost: 18000, best: 'autumn', weak: 'summer', note: 'Mùa thu đông nhất', drink: 'cà phê trứng' },
    { id: 'hoian', name: 'Hội An, bên sông', cost: 48000, best: 'spring', weak: 'autumn', note: 'Mùa xuân khách du lịch kín chỗ', drink: 'trà sen vàng' },
    { id: 'dalat', name: 'Đà Lạt, đồi thông', cost: 120000, best: 'winter', weak: 'summer', note: 'Mùa đông săn mây', drink: 'cà phê muối' },
    { id: 'phuquoc', name: 'Phú Quốc, bãi biển', cost: 280000, best: 'summer', weak: 'winter', note: 'Mùa hè cháy chỗ', drink: 'dừa tắc' }
  ];
  const PERKS = [
    { id: 'brand', name: 'Nhận diện thương hiệu', note: '+6 sức hút mỗi cấp' }, { id: 'team', name: 'Gắn kết đội ngũ', note: 'Dễ giữ người hơn 6% mỗi cấp' },
    { id: 'roast', name: 'Hạt rang riêng', note: '+3% giá mỗi cấp' }, { id: 'care', name: 'Dịch vụ tận tâm', note: 'Khách kiên nhẫn hơn 5% mỗi cấp' },
    { id: 'press', name: 'Quan hệ báo chí', note: 'Mất uy tín ít hơn 6% mỗi cấp' }, { id: 'supply', name: 'Mua chung nguyên liệu', note: 'Vốn rẻ hơn 3% mỗi cấp' },
    { id: 'chain', name: 'Cẩm nang nhượng quyền', note: 'Chi nhánh +10% lời mỗi cấp' }, { id: 'night', name: 'Ca đêm', note: 'Thêm 1 giờ tiền vắng mặt mỗi cấp' }
  ];
  const SAFETY = [
    { id: 'hygiene', name: 'Bộ vệ sinh chuẩn', icon: '🧽', note: 'Quán lâu bẩn hơn' }, { id: 'machine', name: 'Hợp đồng bảo trì', icon: '🔧', note: 'Máy lâu hỏng hơn' },
    { id: 'power', name: 'Máy phát điện', icon: '🔋', note: 'Cúp điện bớt thiệt hại' }, { id: 'camera', name: 'Camera an ninh', icon: '📹', note: 'Dễ cãi lại tin bịa, chống trộm' },
    { id: 'floor', name: 'Sàn chống trượt', icon: '🧱', note: 'Ít tai nạn trong quán' }, { id: 'training', name: 'Huấn luyện ứng xử', icon: '🎓', note: 'Xử lý khéo, ít mất uy tín' }
  ];
  const SEASONAL = {
    spring: [['mai', 'Góc chụp mai đào', 'guests', '🌸'], ['gift', 'Giỏ quà đầu năm', 'price', '🧧'], ['bloom', 'Trà hoa ủ lạnh', 'tip', '🌼']],
    summer: [['mist', 'Quạt phun sương', 'patience', '💦'], ['cart', 'Xe nước mía lưu động', 'guests', '🎋'], ['ice', 'Kem dừa trái', 'price', '🍨']],
    autumn: [['lantern', 'Ngõ đèn lồng', 'guests', '🏮'], ['cake', 'Set trà bánh chiều thu', 'price', '🥮'], ['read', 'Góc đọc sách', 'patience', '📚']],
    winter: [['heater', 'Lò sưởi và chăn len', 'patience', '🔥'], ['hot', 'Thực đơn đồ nóng', 'price', '♨️'], ['tree', 'Cây thông lấp lánh', 'guests', '🎄']]
  };
  const THEMES = [['vn', 'Tuần Món Việt', 'Bán nhiều món Việt'], ['service', 'Tuần Phục Vụ', 'Đừng để khách bỏ về'], ['hand', 'Tuần Tay Nghề', 'Tự tay phục vụ nhiều khách'], ['buzz', 'Tuần Danh Tiếng', 'Giữ uy tín thật cao']];

  // ── 4. Trạng thái ──────────────────────────────────────────
  const C = G.v16 = Object.assign({ level: 'normal', hyg: 1, mach: 1, rivals: [], cast: 3, learn: {}, mods: [], branches: [], perks: {}, safety: {}, seasonal: {}, off: {}, stars: 0, week: null, day: 0, lastHit: 0, lastAcc: 0, lastDeal: 0, lastDuel: -9, acts: {}, chapter: 0, stat: { won: 0, bought: 0, weeks: 0, top: 0, acc: 0 }, today: null, guard: 0, alert: null, log: [] }, G.v16 && typeof G.v16 === 'object' ? G.v16 : {});
  const diff = () => TUNE.levels[C.level] || TUNE.levels.normal, day = () => G.gameDay || 1, perk = id => C.perks[id] || 0, safe = id => C.safety[id] || 0;
  const open = () => G.lv >= TUNE.startLv;
  const freshDay = () => ({ served: 0, lost: 0, vn: 0, hand: 0, coins: 0 }); if (!C.today) C.today = freshDay();
  const sum = o => Object.values(o || {}).reduce((a, b) => a + (+b || 0), 0);
  let dirty = true, notifyQ = (m, t) => notify(m, t || 3500);
  const log = m => { C.log.unshift({ d: day(), m }); C.log.length = Math.min(C.log.length, 12); };

  // ── 5. Hiệu ứng ────────────────────────────────────────────
  function addMod(id, label, days, e) { C.mods = C.mods.filter(m => m.id !== id); C.mods.push(Object.assign({ id, label, until: day() + days }, e)); dirty = true; }
  function effects() {
    const t = { guests: 1, price: 1, patience: 1, tip: 0 }, take = (k, v) => { if (k === 'tip') t.tip += v; else t[k] *= v; };
    C.mods.forEach(m => ['guests', 'price', 'patience', 'tip'].forEach(k => { if (m[k]) take(k, m[k]); }));
    SEASONS.forEach(s => SEASONAL[s].forEach(([id, , kind]) => { const lv = C.seasonal[id] || 0; if (!lv) return; const on = s === season(); take(kind, kind === 'tip' ? (on ? 4 + lv * 2 : lv) : 1 + (on ? 0.08 + lv * 0.04 : lv * 0.015)); }));
    t.price *= 1 + perk('roast') * 0.03; t.patience *= 1 + perk('care') * 0.05; t.guests *= 1 + C.stat.bought * 0.03;
    if (C.mach < 0.3) t.patience *= 0.85; if (C.hyg < 0.3) t.guests *= 0.9;
    return t;
  }
  const score = () => 40 + G.rep * 0.25 + Math.min(45, sum(G.equipment) * 1.2) + Math.min(50, G.trendItems.length * 1.5) + (G.venueLevel || 0) * 12 + perk('brand') * 6 + (C.service == null ? 0 : (C.service - 0.9) * 60);
  const PAR = () => 1 / (1 + 3 * diff().power);
  function share() { const me = score(); return me / (me + sum(C.rivals.map(r => r.power * (r.boost > day() ? 1.15 : 1)))); }
  const pull = () => open() && C.rivals.length ? clampN(share() / PAR(), 0.5, 1.6) : 1;

  const prevGuests = window.getFanCustomerModifier;
  window.getFanCustomerModifier = () => prevGuests() * effects().guests * pull();
  const prevOrder = window.generateOrder;
  window.generateOrder = function () {
    const o = prevOrder(), e = effects(); o.price = Math.round(o.price * e.price); o.tip += Math.round(e.tip * rnd(0.5, 1.5)); o.patience = o.timeLeft = Math.round(o.patience * e.patience); return o;
  };
  /** Khách mỗi phút: theo cấp, uy tín, sự kiện và thị phần. Bản cũ luôn chạm trần nên uy tín không có tác dụng. */
  const rate = () => clampN((14 + Math.min(31, G.lv)) * (0.55 + 0.8 * G.rep / 300) * window.getFanCustomerModifier() * (isRushHour() ? 1.8 : 1) * (G.staff.length ? 1 : 0.7), 3, 110);
  let owed = 0;
  window.autoGenerateOrder = function () {
    owed = Math.min(4, owed + rate() / 60); let made = false;
    while (owed >= 1) { owed--; if (G.orders.length >= calculateMaxOrders()) { C.today.lost++; continue; } /* hết chỗ, khách bỏ đi */ G.orders.push(window.generateOrder()); G.lastOrderTime = Date.now(); made = true; }
    if (made) { AudioEngine.orderNew(); updateUI(); }
  };
  const baseCost = MENU.map(m => m.cost); let costLv = -1;
  function syncCost() { const lv = perk('supply'); if (lv === costLv) return; costLv = lv; MENU.forEach((m, i) => { m.cost = Math.max(1, Math.round(baseCost[i] * (1 - lv * 0.03))); }); }
  const prevFixed = window.calculateFixedCharges; window.calculateFixedCharges = () => Math.round(prevFixed() * (1 + (G.lv - 1) * 0.06));

  /** Thu nhập ước tính mỗi phút. Mọi chi phí đối phó tính theo con số này nên luôn đáng cân nhắc. */
  function income() {
    const p = market(), menu = MENU.filter(m => G.unlockedMenu.includes(m.id)), n = Math.max(1, menu.length), e = effects();
    const price = menu.reduce((a, m) => a + (m.price[0] + m.price[1]) / 2, 0) / n * e.price, cost = menu.reduce((a, m) => a + m.cost, 0) / n;
    const bonus = 1 + sum(G.trendItems.map(t => t.revenueBonus)) + (G.equipment.espresso_mach || 0) * 0.05 + (G.equipment.chandelier || 0) * 0.05;
    return Math.max(120, Math.min(rate(), 8 + sum(G.staff.map(s => 5 + 12 * s.skill * s.mood / 100))) * Math.max(4, price * p.profitMult * bonus - cost * p.inflation * (1 - (G.equipment.premium_store || 0) * 0.1)));
  }
  const nice = n => { const k = Math.pow(10, Math.max(1, Math.floor(Math.log10(n)) - 1)); return Math.round(n / k) * k; };
  const mins = m => nice(income() * m);
  const pay = c => { if (G.coins < c) { notifyQ('Không đủ tiền!'); return false; } G.coins -= c; G.totalExpenses += c; return true; };
  function rep(n) { if (n < 0) n *= diff().hurt * (1 - perk('press') * 0.06) * (1 - safe('training') * 0.06); G.rep = Math.round(clampN(G.rep + n, 0, CONFIG.maxRep)); return Math.round(n); }

  // ── 6. Đối thủ ─────────────────────────────────────────────
  const newRival = (c, gen) => ({ c, gen, id: c + '-' + gen, power: score() * diff().power * rnd(0.85, 1) * (1 + gen * 0.08), plan: null, boost: 0, pts: 0, mem: {} });
  const who = r => CAST[r.c], find = id => C.rivals.find(r => r.id === id);
  function setupRivals() { if (!C.rivals.length && open()) { C.rivals = [0, 1, 2].map(c => newRival(c, 0)); C.lastHit = day(); newWeek(); log('Ba quán mới mở cùng khu phố'); dirty = true; } }
  const bestStaff = () => G.staff.slice().sort((a, b) => b.skill * (1.5 - b.mood / 100) - a.skill * (1.5 - a.mood / 100))[0];

  /** Đối thủ chấm điểm từng đòn theo điểm yếu hiện tại của bạn và theo đòn nào từng hiệu quả. */
  function plan(r) {
    const b = who(r).bias, m = r.mem, s = bestStaff(), sh = share(), u = {};
    u.poach = G.staff.length >= 2 && s ? 0.5 + s.skill * (1.6 - s.mood / 100) + (market().id === 'labor' ? 0.5 : 0) + (G.staff.length <= 3 ? 0.3 : 0) : 0;
    u.price = 0.7 + (sh > PAR() ? 0.5 : 0) + (market().id === 'tight' ? 0.6 : 0) + (G.coins < income() * 2 ? 0.5 : 0);
    u.smear = 0.5 + (G.rep > 150 ? 0.7 : 0.1) + (C.service < 0.85 ? 0.4 : 0) - safe('camera') * 0.15;
    u.copy = V.sig ? 0.7 + Math.min(0.6, (V.sold[V.sig] || 0) / 300) : 0;
    u.blitz = 0.7 + (sh > PAR() * 1.15 ? 0.4 : 0);
    u.branch = C.branches.length ? 0.6 + C.branches.length * 0.15 + (C.branches.some(x => !x.mgr) ? 0.4 : 0) : 0;
    const last = r.last; let best = null, top = -1;
    Object.keys(u).forEach(k => { const v = Math.max(0, u[k]) * (b[k] || 1) * (m[k] || 1) * (k === last ? 0.55 : 1) * rnd(0.75, 1.25); if (v > top) { top = v; best = k; } });
    r.plan = { kind: best, day: day() + 1 }; r.last = best; C.guard = 0;
  }
  function learn(r, kind, hurt) { r.mem[kind] = clampN((r.mem[kind] || 1) * (hurt ? 1.35 : 0.72), 0.35, 2.6); r.power *= hurt ? 1.04 : 0.95; }

  const chance = p => clampN(p + (C.guard ? 0.25 : 0), 0.05, 0.97);
  // mỗi lựa chọn: {t: nhãn, c: chi phí, p: cơ hội, ok: [mô tả, việc], bad: [mô tả, việc], off: lý do không chọn được}
  const ATTACK = {
    poach(r, x) {
      const s = G.staff.find(q => q.hired === x.hired && q.id === x.sid); if (!s) return null;
      const go = () => { G.staff = G.staff.filter(q => q !== s); markDirty('staff'); }, n = s.name, w = who(r), bond = perk('team') * 0.06;
      return { icon: '🤝', title: `${w.name} lôi kéo ${n}`, story: `${w.boss} hẹn ${n} đi ăn trưa và đặt sẵn hợp đồng lương gấp rưỡi trên bàn.`, options: [
        { t: 'Tăng lương giữ chân', c: mins(1.2), p: 0.88 + bond, ok: [`${n} ở lại, làm hăng hơn hẳn.`, () => { s.mood = 100; }], bad: [`${n} áy náy, nhưng vẫn đi.`, go] },
        { t: 'Nói chuyện chân tình', p: 0.2 + s.mood / 180 + bond, ok: [`${n} từ chối lời mời. Cả đội vỗ tay.`, () => { s.mood = Math.min(100, s.mood + 20); }], bad: [`${n} dọn đồ ngay chiều nay.`, go] },
        { t: 'Chúc bạn ấy thành công', p: 1, hurt: 1, ok: [`${n} ra đi vui vẻ, kể tốt về quán.`, () => { go(); rep(6); }] }
      ], late: [`Không ai giữ, ${n} đã sang ${w.name}.`, go] };
    },
    price(r) {
      const w = who(r), m = V.sig ? D.TUNE.masterySteps.filter(q => (V.sold[V.sig] || 0) >= q).length : 0;
      return { icon: '🏷️', title: `${w.name} giảm nửa giá`, story: `Băng rôn đỏ treo kín mặt tiền. Khách của bạn bắt đầu liếc sang bên kia đường.`, war: 1, options: [
        { t: 'Tung combo món tủ', c: mins(0.8), p: 0.42 + m * 0.1, ok: ['Khách xếp hàng mua combo, bên kia vắng hoe.', () => addMod('war', 'Combo món tủ', 3, { guests: 1.12 })], bad: ['Combo không đủ hút, khách vẫn ham rẻ.', () => addMod('war', 'Bị phá giá', 3, { guests: 1 - 0.22 * diff().hurt })] },
        { t: 'Giảm giá theo', p: 1, ok: ['Giữ được khách, nhưng lời mỏng hẳn.', () => addMod('war', 'Đua giảm giá', 3, { price: 0.86 })] },
        { t: 'Giữ giá, tăng chất lượng', p: 1, ok: ['Mất ít khách, người ở lại khen quán có tâm.', () => { addMod('war', 'Giữ giá', 3, { guests: 0.88, patience: 1.15 }); rep(8); }] }
      ], late: ['Bạn chưa kịp phản ứng, khách kéo hết sang bên kia.', () => addMod('war', 'Bị phá giá', 3, { guests: 1 - 0.3 * diff().hurt })] };
    },
    smear(r) {
      return { icon: '🗯️', title: 'Bài bóc phốt quán lan nhanh', story: 'Mấy tài khoản mới lập chê quán bẩn, nhân viên thô lỗ. Giọng văn nghe quen quen.', options: [
        { t: 'Đăng camera đối chất', p: 0.3 + safe('camera') * 0.13 + (C.hyg > 0.7 ? 0.1 : -0.1), ok: ['Hình ảnh rõ mồn một. Dân mạng quay xe xin lỗi.', () => rep(12)], bad: ['Clip mờ quá, bị chế thành ảnh vui.', () => rep(-20)] },
        { t: 'Nhờ khách quen lên tiếng', c: mins(0.6), p: 0.45 + G.rep / 550, ok: ['Khách ruột vào bênh quán từng bình luận.', () => rep(-2)], bad: ['Có người nói quán thuê người khen.', () => rep(-16)] },
        { t: 'Kệ, cây ngay không sợ', p: 0.35, ok: ['Hai hôm sau chẳng ai nhớ nữa.', () => {}], bad: ['Tin xấu lan sang cả nhóm phường.', () => rep(-28)] }
      ], late: ['Im lặng quá lâu, nhiều người tưởng là thật.', () => { rep(-34); addMod('smear', 'Tin xấu', 2, { guests: 0.85 }); }] };
    },
    copy(r) {
      if (!V.sig) return null; const d = MENU.find(m => m.id === V.sig), w = who(r);
      return { icon: '🧪', title: `${w.name} nhái ${d.name}`, story: `Giống từ ly tới tên, chỉ rẻ hơn vài đồng. ${w.boss} còn ghi "bản gốc" trên bảng.`, options: [
        { t: 'Thách đấu pha chế', p: null, duel: 1, ok: ['Cả phố chứng kiến ai mới là bản gốc.', () => { rep(14); addMod('copy', 'Bản gốc', 3, { guests: 1.12 }); }], bad: ['Hôm nay tay hơi run. Khách tiếc cho bạn.', () => { rep(-12); addMod('copy', 'Bị nhái món', 3, { guests: 0.85 }); }] },
        { t: 'Nâng công thức', c: mins(1), p: 0.72, ok: ['Bản mới ngon hơn hẳn, nhái không kịp.', () => { V.sold[V.sig] = (V.sold[V.sig] || 0) + 40; addMod('copy', 'Công thức mới', 3, { price: 1.06 }); }], bad: ['Khách không thấy khác mấy.', () => addMod('copy', 'Bị nhái món', 3, { guests: 0.88 })] },
        { t: 'Đổi món tủ khác', p: 1, ok: ['Bạn né đòn. Nhớ chọn món tủ mới trong thực đơn.', () => { V.sig = ''; }] }
      ], late: ['Khách mới tưởng bạn mới là người nhái.', () => { addMod('copy', 'Bị nhái món', 3, { guests: 1 - 0.18 * diff().hurt }); rep(-8); }] };
    },
    blitz(r) {
      const w = who(r);
      return { icon: '🎬', title: `${w.name} phủ sóng mạng`, story: `Clip của ${w.boss} lên xu hướng. Lướt ba cái là thấy ly nước của họ một lần.`, options: [
        { t: 'Quay clip đáp trả', c: mins(0.7), p: 0.5 + Math.min(0.2, G.trendItems.length * 0.015), ok: ['Clip của bạn hài hơn, lượt xem gấp đôi.', () => addMod('blitz', 'Clip lên xu hướng', 2, { guests: 1.22 })], bad: ['Clip hơi sượng, chỉ người nhà thả tim.', () => addMod('blitz', 'Bị lu mờ', 2, { guests: 0.84 })] },
        { t: 'Tặng nước dùng thử', c: mins(1.3), p: 1, ok: ['Khách đi ngang đều ghé. Ai cũng khen.', () => { addMod('blitz', 'Dùng thử', 2, { guests: 1.06 }); rep(8); }] },
        { t: 'Chờ trào lưu qua', p: 1, hurt: 1, ok: ['Hai hôm ế một chút, đỡ tốn tiền.', () => addMod('blitz', 'Bị lu mờ', 2, { guests: 1 - 0.18 * diff().hurt })] }
      ], late: ['Cả phố đổ sang bên kia chụp hình.', () => addMod('blitz', 'Bị lu mờ', 3, { guests: 1 - 0.24 * diff().hurt })] };
    },
    branch(r, x) {
      const b = C.branches.find(q => q.id === x.b); if (!b) return null; const d = BRANCH.find(q => q.id === b.id), w = who(r);
      const hit = () => { b.till = Math.round(b.till * 0.4); b.off = day() + 3; };
      return { icon: '📍', title: `${w.name} mở ngay cạnh chi nhánh ${d.name.split(',')[0]}`, story: 'Họ thuê mặt bằng sát vách và phát phiếu giảm giá từ sáng sớm.', options: [
        { t: 'Quản lý chi nhánh xử lý', p: b.mgr ? 0.55 + b.mgr.skill * 0.3 : null, off: b.mgr ? '' : 'Chưa có quản lý', ok: [`${b.mgr ? b.mgr.name : ''} giữ trọn khách ruột.`, () => { b.till += Math.round(income() * 0.3); }], bad: ['Cố hết sức nhưng vẫn mất khách.', hit] },
        { t: 'Khuyến mãi tại chỗ', c: mins(0.9), p: 1, ok: ['Chi nhánh vẫn đông như thường.', () => {}] },
        { t: 'Để sau tính', p: 1, hurt: 1, ok: ['Chi nhánh vắng khách ba ngày.', hit] }
      ], late: ['Không ai chỉ đạo, chi nhánh mất khách.', hit] };
    }
  };

  // ── 7. Sự cố: quán càng bẩn, máy càng cũ thì càng dễ xảy ra ─
  const ACCIDENT = {
    belly: () => ({ icon: '🤢', title: 'Khách than đau bụng', story: 'Một bàn bốn người gọi lại, nói uống xong về ôm bụng cả đêm.', options: [
      { t: 'Xin lỗi, lo viện phí', c: mins(1.4), p: 1, ok: ['Gia đình khách cảm động, kể là quán có trách nhiệm.', () => rep(-5)] },
      { t: 'Kiểm tra kho, bỏ đồ cũ', c: mins(0.6), p: 0.7, ok: ['Tìm ra hộp sữa hỏng, xử lý công khai.', () => { rep(-10); C.hyg = Math.min(1, C.hyg + 0.4); }], bad: ['Không tìm ra nguyên nhân, khách chưa hài lòng.', () => rep(-22)] },
      { t: 'Nói chắc không phải do quán', p: 0.25, ok: ['Hóa ra là do món ốc tối qua.', () => rep(3)], bad: ['Khách đăng ảnh hóa đơn lên mạng.', () => { rep(-42); addMod('belly', 'Mất niềm tin', 3, { guests: 0.78 }); }] }
    ], late: ['Im lặng làm khách càng giận.', () => { rep(-45); addMod('belly', 'Mất niềm tin', 3, { guests: 0.78 }); }] }),
    inspect: () => { const ok = C.hyg >= 0.6; return { icon: '📋', title: 'Đoàn kiểm tra vệ sinh tới', story: `Ba cán bộ mang găng tay trắng đi thẳng vào bếp. Độ sạch hiện tại ${Math.round(C.hyg * 100)}%.`, options: [
      { t: 'Mời kiểm tra thoải mái', p: clampN((C.hyg - 0.35) * 1.8, 0.05, 0.97), ok: ['Đạt chuẩn! Giấy khen treo ngay quầy.', () => { rep(18); addMod('cert', 'Giấy khen vệ sinh', 4, { guests: 1.12 }); }], bad: ['Bị phạt và nhắc tên trên bảng tin phường.', () => { G.coins -= Math.min(Math.max(0, G.coins), mins(1.5)); rep(-26); }] },
      { t: 'Xin 10 phút dọn gấp', c: mins(0.5), p: clampN(C.hyg + 0.2, 0.1, 0.95), ok: ['Vừa kịp lau xong. Đạt!', () => { C.hyg = Math.min(1, C.hyg + 0.3); rep(8); }], bad: ['Họ thấy hết dưới gầm tủ rồi.', () => { rep(-20); C.hyg = Math.min(1, C.hyg + 0.3); }] }
    ], late: ['Không ai tiếp đoàn, quán bị lập biên bản.', () => { rep(ok ? -12 : -30); }] }; },
    boom: () => ({ icon: '💥', title: 'Máy pha nổ van', story: 'Tiếng xì một phát, hơi nước mù quầy. May không ai bị phỏng.', fx: 'smoke', options: [
      { t: 'Gọi thợ giỏi tới ngay', c: mins(1.2), p: 1, ok: ['Máy chạy êm như mới.', () => { C.mach = 1; }] },
      { t: 'Tự sửa', c: mins(0.3), p: 0.5 + safe('machine') * 0.07, ok: ['Xem ba clip hướng dẫn, sửa được thật!', () => { C.mach = Math.min(1, C.mach + 0.5); }], bad: ['Dư ra hai con ốc. Máy chạy chậm hẳn.', () => addMod('boom', 'Máy ì ạch', 3, { patience: 0.72 })] },
      { t: 'Pha phin thay thế', p: 1, ok: ['Chậm mà thơm. Khách sành rất thích.', () => { addMod('boom', 'Pha phin tạm', 2, { patience: 0.85, price: 1.08 }); C.mach = Math.min(1, C.mach + 0.15); }] }
    ], late: ['Khách chờ lâu quá nên bỏ về gần hết.', () => { rep(-14); addMod('boom', 'Máy hỏng', 3, { patience: 0.65 }); }] }),
    slip: () => ({ icon: '🩹', title: 'Khách trượt ngã', story: 'Sàn còn ướt, một cô ngã ngay lối vào. Cả quán im bặt.', fx: 'puddle', options: [
      { t: 'Đưa đi khám ngay', c: mins(1.1), p: 1, ok: ['Chỉ trầy nhẹ. Cô khen chủ quán tử tế.', () => rep(2)] },
      { t: 'Đỡ dậy, mời nước', p: 0.55 + safe('training') * 0.06, ok: ['Cô cười, nói tại guốc cao quá.', () => rep(-2)], bad: ['Người nhà cô tới nói chuyện phải trái.', () => rep(-20)] },
      { t: 'Đặt biển sàn ướt', p: 1, hurt: 1, ok: ['Biển thì có, lời xin lỗi thì chưa.', () => rep(-15)] }
    ], late: ['Có người quay lại cảnh không ai đỡ khách.', () => rep(-34)] }),
    dark: () => ({ icon: '🕯️', title: 'Cả phố mất điện', story: 'Đèn tắt phụt, máy im lặng. Đối thủ bên kia đường vẫn sáng trưng.', fx: 'dark', options: [
      { t: safe('power') ? 'Bật máy phát của quán' : 'Thuê máy phát gấp', c: safe('power') ? 0 : mins(1.1), p: 1, ok: ['Quán sáng nhất phố, khách kéo vào tránh nóng.', () => addMod('dark', 'Sáng nhất phố', 1, { guests: 1.2 + safe('power') * 0.04 })] },
      { t: 'Thắp nến, hát mộc', p: 0.6, ok: ['Đêm nhạc bất ngờ, ai cũng quay clip.', () => { rep(14); addMod('dark', 'Đêm nhạc nến', 1, { tip: 10 }); }], bad: ['Tối quá, khách va vào nhau rồi về.', () => { rep(-10); addMod('dark', 'Mất điện', 1, { guests: 0.7 }); }] }
    ], late: ['Khách ngồi trong bóng tối mười phút rồi đứng dậy.', () => { rep(-14); addMod('dark', 'Mất điện', 2, { guests: 0.65 }); }] }),
    thief: () => ({ icon: '🏍️', title: 'Khách mất xe trước quán', story: 'Anh khách quay ra thì chỗ để xe trống trơn. Ai cũng nhìn bạn.', options: [
      { t: 'Cho xem camera', p: 0.25 + safe('camera') * 0.14, ok: ['Thấy rõ biển số, tìm lại được xe trong ngày.', () => rep(16)], bad: ['Góc quay đúng chỗ khuất.', () => rep(-22)] },
      { t: 'Hỗ trợ một phần tiền', c: mins(1.8), p: 1, ok: ['Anh khách bất ngờ, hứa làm khách ruột.', () => rep(6)] },
      { t: 'Chỉ vào biển tự giữ xe', p: 1, hurt: 1, ok: ['Đúng lý nhưng mất tình.', () => rep(-20)] }
    ], late: ['Chuyện mất xe lan khắp nhóm cư dân.', () => { rep(-30); addMod('thief', 'Ngại gửi xe', 2, { guests: 0.86 }); }] }),
    spill: () => { const s = G.staff.length ? any(G.staff) : null, n = s ? s.name : 'Bạn'; return { icon: '☕', title: `${n} làm đổ nước lên khách`, story: 'Nguyên ly cà phê lên áo trắng, mà khách đang chuẩn bị đi phỏng vấn.', fx: 'puddle', options: [
      { t: 'Tặng áo mới và ly nước', c: mins(0.7), p: 1, ok: ['Khách đậu phỏng vấn, quay lại cảm ơn.', () => rep(9)] },
      { t: 'Để nhân viên tự xin lỗi', p: 0.45 + safe('training') * 0.08, ok: ['Lời xin lỗi thật lòng, khách bỏ qua.', () => { rep(1); if (s) s.mood = Math.min(100, s.mood + 10); }], bad: ['Bạn ấy lúng túng, khách bực bỏ đi.', () => { rep(-15); if (s) s.mood = Math.max(5, s.mood - 30); }] },
      { t: 'Mắng nhân viên trước mặt', p: 1, hurt: 1, ok: ['Khách nguôi, nhưng cả đội buồn.', () => { rep(-4); G.staff.forEach(q => { q.mood = Math.max(5, q.mood - 25); }); }] }
    ], late: ['Không ai nói gì, khách đăng ảnh chiếc áo.', () => rep(-26)] }; }
  };
  const risk = () => clampN((0.03 + 0.3 * Math.pow(1 - C.hyg, 1.3) + 0.22 * Math.pow(1 - C.mach, 1.3)) * diff().risk, 0, 0.6);
  function pickAccident() {
    const d = 1 - C.hyg, w = 1 - C.mach, rain = /rain|storm/i.test(String((window.weatherSystem && (weatherSystem.getWeather() || {}).type) || ''));
    const table = { belly: 0.1 + d * 2, inspect: 0.5, boom: 0.05 + w * 2.2, slip: (0.3 + d * 0.5 + (rain ? 0.7 : 0)) * (1 - safe('floor') * 0.16), dark: 0.3, thief: 0.3 * (1 - safe('camera') * 0.1), spill: G.staff.length ? 0.2 + (100 - Math.min(...G.staff.map(s => s.mood))) / 120 : 0 };
    let r = Math.random() * sum(table); for (const k in table) { if ((r -= table[k]) <= 0) return k; } return 'inspect';
  }
  const SAVES = { belly: 'hygiene', inspect: 'hygiene', boom: 'machine', slip: 'floor', dark: 'power', thief: 'camera', spill: 'training', smear: 'camera' };

  // ── 8. Cơ hội theo tình huống ──────────────────────────────
  const DEAL = {
    trust: { when: () => G.rep < 110, make: () => ({ icon: '🫶', title: 'Chiến dịch lấy lại niềm tin', story: 'Uy tín đang thấp. Báo phường đề nghị viết bài về quán nếu bạn mở bếp cho xem.', options: [{ t: 'Mở bếp mời khách xem', c: mins(1.2), p: 1, ok: ['Bài viết dễ thương, khách cũ quay lại.', () => { rep(35); C.hyg = 1; }] }, { t: 'Để dịp khác', p: 1, skip: 1, ok: ['Cơ hội trôi qua.', () => {}] }] }) },
    team: { when: () => G.staff.length > 1 && sum(G.staff.map(s => s.mood)) / G.staff.length < 60, make: () => ({ icon: '🏕️', title: 'Cả đội thèm đi chơi', story: 'Nhân viên mệt thấy rõ. Chú Bảy có căn nhà vườn cho thuê giá mềm.', options: [{ t: 'Dẫn cả đội đi', c: mins(1.5), p: 1, ok: ['Cả đội về lại tươi rói, khó ai lôi kéo nổi.', () => { G.staff.forEach(s => { s.mood = 100; s.skill = Math.min(1.5, s.skill + 0.03); }); }] }, { t: 'Hẹn cuối tháng', p: 1, skip: 1, ok: ['Cả đội gật đầu, hơi buồn.', () => {}] }] }) },
    yard: { when: () => G.orders.length >= calculateMaxOrders() * 0.7, make: () => ({ icon: '🪑', title: 'Hàng xóm cho mượn sân', story: 'Quán kín chỗ. Cô Sáu bên cạnh cho thuê khoảng sân năm ngày.', options: [{ t: 'Thuê sân năm ngày', c: mins(1.5), p: 1, ok: ['Kê thêm bàn, khách khỏi phải đứng chờ.', () => addMod('yard', 'Sân nhà cô Sáu', 5, { guests: 1.18, patience: 1.25 })] }, { t: 'Cảm ơn cô', p: 1, skip: 1, ok: ['Cô Sáu cười, mời lại ly trà.', () => {}] }] }) },
    bean: { when: () => market().id === 'bean', make: () => ({ icon: '🌱', title: 'Nhà vườn bán thẳng', story: 'Giá cà phê đang bão. Một nhà vườn Đắk Lắk bán tận gốc nếu bạn mua sỉ.', options: [{ t: 'Mua sỉ trữ kho', c: mins(2), p: 1, ok: ['Hạt ngon, giá mềm cho cả chu kỳ.', () => addMod('bean', 'Hạt nhà vườn', 6, { price: 1.16 })] }, { t: 'Mua lẻ như cũ', p: 1, skip: 1, ok: ['Vẫn ổn, lời ít hơn chút.', () => {}] }] }) },
    fest: { when: () => seasonLeft() <= 6, make: () => ({ icon: '🎪', title: `Lễ hội cuối mùa ${SEASON_VN[season()]}`, story: 'Ban tổ chức còn một gian hàng. Đối thủ cũng đang hỏi thuê.', options: [{ t: 'Thuê gian hàng', c: mins(1.8), p: 0.75 + Math.min(0.2, sum(SEASONAL[season()].map(u => C.seasonal[u[0]])) * 0.04), ok: ['Gian hàng đông nhất hội!', () => { addMod('fest', 'Nổi tiếng ở lễ hội', 3, { guests: 1.3 }); rep(16); C.stars++; }], bad: ['Mưa cả ngày, bán được lưa thưa.', () => rep(4)] }, { t: 'Nhường đối thủ', p: 1, skip: 1, ok: ['Bên kia chiếm gian hàng đẹp nhất.', () => { any(C.rivals).power *= 1.05; }] }] }) },
    star: { when: () => share() < PAR() * 0.9, make: () => ({ icon: '🌟', title: 'Ca sĩ trẻ muốn ghé quán', story: 'Thị phần đang tụt. Một ca sĩ đang lên đồng ý hát tối nay, cát-xê không rẻ.', options: [{ t: 'Mời về hát', c: mins(2.2), p: 0.8, ok: ['Phố kẹt xe vì fan. Cả khu nói về quán bạn.', () => { addMod('star', 'Đêm nhạc', 3, { guests: 1.4 }); rep(12); }], bad: ['Ca sĩ tới trễ, khách đợi mệt.', () => addMod('star', 'Đêm nhạc trễ', 1, { guests: 1.1 })] }, { t: 'Không hợp quán', p: 1, skip: 1, ok: ['Giữ phong cách riêng.', () => {}] }] }) },
    critic: { when: () => G.rep > 200, make: () => ({ icon: '🎩', title: 'Nhà phê bình đặt bàn', story: 'Người này từng cho một quán năm sao và khiến quán khác đóng cửa.', options: [{ t: 'Tự tay pha mời', p: null, duel: 1, ok: ['Ông gật đầu, viết trọn một trang khen.', () => { rep(20); C.stars++; addMod('critic', 'Được khen trên báo', 4, { price: 1.12 }); }], bad: ['Bài viết chỉ ba chữ: còn cần tập.', () => rep(-18)] }, { t: 'Phục vụ như mọi người', p: 1, skip: 1, ok: ['Ông thích sự bình thường ấy.', () => rep(3)] }] }) }
  };

  // ── 9. Thẻ cảnh báo ────────────────────────────────────────
  let card = null;
  function build(a) {
    let d = null; try { d = a.type === 'attack' ? (find(a.r) && ATTACK[a.key](find(a.r), a.x || {})) : a.type === 'accident' ? ACCIDENT[a.key]() : DEAL[a.key].make(); } catch (e) { console.warn('alert', e); }
    return d;
  }
  function raise(a, sec) { card = build(a); if (!card) { C.alert = null; return false; } C.alert = Object.assign(a, { left: sec, full: sec }); drawAlert(); try { a.type === 'deal' ? AudioEngine.buy() : AudioEngine.error(); } catch (e) { /* tắt tiếng */ } return true; }
  function settle(i) {
    const a = C.alert; if (!a || !card || a.done) return; const o = card.options[i]; if (!o || o.off) return;
    if (o.c && !pay(o.c)) return;
    if (o.duel) { a.hold = true; return duel(a.type === 'attack' ? who(find(a.r)).name : 'Nhà phê bình', a.type === 'attack' ? clampN(find(a.r).power / Math.max(1, score()), 0.5, 1.3) : 1, win => finish(win ? o.ok : o.bad, !win)); }
    const win = Math.random() < (o.p === 1 ? 1 : chance(o.p)); finish(win ? o.ok : o.bad, o.hurt ? true : !win);
  }
  function finish(res, hurt, late) {
    const a = C.alert; if (!a) return; const before = G.rep; res[1](); const d = Math.round(G.rep - before);
    if (a.type === 'attack') { const r = find(a.r); if (r) { learn(r, a.key, hurt); if (!hurt) C.stat.won++; } }
    if (a.type === 'accident') C.stat.acc++;
    if (a.type !== 'deal' && SAVES[a.key]) C.off[SAVES[a.key]] = day() + 3;              // nâng cấp phòng ngừa liên quan giảm 40%
    log(`${card.title}: ${res[0]}`);
    C.alert = { done: true, left: 9, full: 9, text: res[0], bad: !!hurt, rep: d, icon: card.icon, title: card.title, tip: a.type !== 'deal' && hurt && SAVES[a.key] ? SAFETY.find(s => s.id === SAVES[a.key]).name : '', late: !!late };
    C.guard = 0; dirty = true; drawAlert(); updateUI(); saveGame();
  }
  const el = Object.assign(document.createElement('section'), { id: 'alert16' }); el.setAttribute('aria-live', 'assertive'); $('moment15').before(el);
  function drawAlert() {
    const a = C.alert; el.hidden = !a; el.className = ''; if (!a) return;
    if (a.done) { el.className = a.bad ? 'bad' : 'good'; el.innerHTML = `<div class="ic">${esc(a.icon)}</div><div class="tx"><strong>${esc(a.title)}</strong><p>${esc(a.text)}</p><div class="chips">${a.rep ? `<span class="chip">${a.rep > 0 ? '+' : '−'}${Math.abs(a.rep)} uy tín</span>` : ''}${a.tip ? `<span class="chip">${esc(a.tip)} đang giảm 40%</span>` : ''}</div></div>`; return; }
    el.className = a.type; const label = { attack: 'Đối thủ ra đòn', accident: 'Sự cố', deal: 'Cơ hội' }[a.type];
    el.innerHTML = `<div class="ic">${esc(card.icon)}</div><div class="tx"><small>${label}</small><strong>${esc(card.title)}</strong><p>${esc(card.story)}</p><div class="opts">${card.options.map((o, i) => `<button data-i="${i}" ${o.off || (o.c && G.coins < o.c) ? 'disabled' : ''}><b>${esc(o.t)}</b><span>${[o.c ? vnd(o.c) : o.off ? esc(o.off) : o.skip ? '' : 'Miễn phí', o.duel ? 'Thi tay nghề' : o.p === 1 || o.p == null ? '' : 'Cơ hội ' + Math.round(chance(o.p) * 100) + '%'].filter(Boolean).join('<br>')}</span></button>`).join('')}</div><div class="time"><i style="width:${a.left / a.full * 100}%"></i></div></div>`;
  }
  el.addEventListener('click', e => { const b = e.target.closest('button'); if (b) settle(+b.dataset.i); });

  // ── 10. Đấu pha chế: dừng kim đúng vùng xanh, thắng 2 trên 3 ─
  const dlg = document.createElement('dialog'); dlg.id = 'duel16'; document.body.append(dlg);
  function duel(name, power, cb) {
    const wasPaused = gamePaused; gamePaused = true; let round = 0, wins = 0, x = 0, raf = 0, t0 = 0, live = false, zone = [0, 0];
    const step = ['Xay hạt', 'Rót nước', 'Tạo bọt'];
    dlg.innerHTML = `<h2>Đấu pha chế</h2><p class="vs">Bạn gặp ${esc(name)}</p><p id="dstep"></p><div class="track"><i class="zone"></i><i class="pin"></i></div><div class="dots">${step.map(() => '<i></i>').join('')}</div><button class="btn" id="dgo">Dừng!</button>`;
    const pin = dlg.querySelector('.pin'), z = dlg.querySelector('.zone'), go = dlg.querySelector('#dgo'), lab = dlg.querySelector('#dstep');
    const run = t => { if (!live) return; if (!t0) t0 = t; const k = (t - t0) / (1500 - round * 220 - Math.min(250, power * 180)) % 2; x = k < 1 ? k : 2 - k; pin.style.left = x * 100 + '%'; raf = requestAnimationFrame(run); };
    const next = () => { const w = clampN(0.27 - round * 0.04 - (power - 0.7) * 0.1 + perk('roast') * 0.008, 0.12, 0.36), s = rnd(0.08, 0.92 - w); zone = [s, s + w]; z.style.left = s * 100 + '%'; z.style.width = w * 100 + '%'; lab.textContent = `Bước ${round + 1}: ${step[round]}. Dừng kim trong vùng xanh.`; go.textContent = 'Dừng!'; live = true; t0 = 0; raf = requestAnimationFrame(run); };
    const end = () => { const win = wins >= 2; dlg.querySelector('.vs').textContent = win ? 'Bạn thắng!' : 'Lần này chưa tới.'; lab.textContent = `Đúng ${wins} trên 3 bước.`; go.textContent = 'Xong'; go.onclick = () => { dlg.close(); gamePaused = wasPaused; C.lastDuel = day(); cb(win); }; };
    go.onclick = () => { if (!live) return; live = false; cancelAnimationFrame(raf); const hit = x >= zone[0] && x <= zone[1]; if (hit) wins++; dlg.querySelectorAll('.dots i')[round].className = hit ? 'on' : 'off'; lab.textContent = hit ? 'Chuẩn vị!' : 'Lệch tay một chút.'; round++; setTimeout(() => round < 3 && wins < 2 && round - wins < 2 ? next() : end(), 650); };
    dlg.oncancel = e => e.preventDefault(); dlg.showModal(); next();
  }

  // ── 11. Tuần thi đua và sao thương hiệu ────────────────────
  function newWeek() { const t = THEMES[Math.floor(day() / TUNE.weekDays) % THEMES.length]; C.week = { start: day(), theme: t[0], pts: 0 }; C.rivals.forEach(r => { r.pts = 0; }); }
  const theme = () => THEMES.find(t => t[0] === (C.week && C.week.theme)) || THEMES[0];
  const table = () => [{ me: 1, name: 'Quán của bạn', icon: '☕', pts: C.week ? C.week.pts : 0 }].concat(C.rivals.map(r => ({ name: who(r).name, icon: who(r).icon, pts: r.pts }))).sort((a, b) => b.pts - a.pts);
  function closeWeek() {
    const t = table(), rank = t.findIndex(x => x.me), stars = [3, 2, 1, 0][rank]; C.stars += stars; C.stat.weeks++; if (!rank) C.stat.top++;
    const coins = mins([3, 2, 1, 0.5][rank]); G.coins += coins; log(`${theme()[1]}: hạng ${rank + 1}`);
    if (!C.alert) { C.alert = { done: true, left: 12, full: 12, icon: ['🥇', '🥈', '🥉', '☕'][rank], title: `${theme()[1]}: hạng ${rank + 1}`, text: `Thưởng ${vnd(coins)}${stars ? ` và ${stars} sao thương hiệu` : ''}. ${rank ? t[0].name + ' dẫn đầu tuần này.' : 'Cả phố công nhận quán bạn số một.'}`, bad: rank > 1, rep: 0, tip: '' }; drawAlert(); } else notifyQ(`${theme()[1]}: hạng ${rank + 1}, +${stars} sao`);
    newWeek();
  }

  // ── 12. Chi nhánh ──────────────────────────────────────────
  const bInfo = b => BRANCH.find(d => d.id === b.id), bCap = 30;
  const bRate = b => { const d = bInfo(b), s = season(); return income() * (0.13 + 0.06 * b.lv) * (s === d.best ? 1.6 : s === d.weak ? 0.65 : 1) * (b.mgr ? 0.9 + b.mgr.skill * 0.4 : 0.55) * (1 + perk('chain') * 0.1) * (b.off > day() ? 0.3 : 1); };
  const bUp = b => nice(bInfo(b).cost * 0.45 * Math.pow(1.75, b.lv - 1));

  // ── 13. Hành trình: luôn có mục tiêu kế tiếp ───────────────
  const ROAD = [
    ['Quán có người phụ', 'Thuê 1 nhân viên', () => G.staff.length + C.branches.filter(b => b.mgr).length, 1, 2, 0], ['Khách đầu tiên của phố', 'Phục vụ 80 khách', () => G.totalServed, 80, 3, 1], ['Giữ quán sạch', 'Mua 1 nâng cấp an toàn', () => sum(C.safety), 1, 2, 1],
    ['Đứng vững trước đối thủ', 'Hóa giải 2 đòn', () => C.stat.won, 2, 3, 2], ['Có chỗ đứng', 'Đạt 150 uy tín', () => G.rep, 150, 3, 2], ['Theo nhịp mùa', 'Mua 2 nâng cấp mùa', () => sum(C.seasonal), 2, 4, 2], ['Mở chi nhánh đầu tiên', 'Có 1 chi nhánh', () => C.branches.length, 1, 5, 3],
    ['Quán số một tuần', 'Đứng hạng nhất 1 tuần', () => C.stat.top, 1, 5, 3], ['Thương hiệu riêng', 'Nâng 5 cấp thương hiệu', () => sum(C.perks), 5, 6, 3], ['Lão làng', 'Hóa giải 15 đòn', () => C.stat.won, 15, 6, 4], ['Mua lại đối thủ', 'Mua lại 1 đối thủ', () => C.stat.bought, 1, 8, 5],
    ['Chuỗi Bắc Trung Nam', 'Có 3 chi nhánh', () => C.branches.length, 3, 10, 5], ['Phủ bốn vùng', '4 chi nhánh từ cấp 3', () => C.branches.filter(b => b.lv >= 3).length, 4, 12, 8], ['Huyền thoại khu phố', 'Mua lại 4 đối thủ', () => C.stat.bought, 4, 15, 10]
  ];
  function road() {
    if (C.chapter < ROAD.length) { const r = ROAD[C.chapter]; return { n: C.chapter + 1, title: r[0], text: r[1], now: r[2](), goal: r[3], coins: r[4], stars: r[5] }; }
    const k = C.chapter - ROAD.length, kinds = [['Tuần vàng', 'Hạng nhất # tuần', C.stat.top, 5 + k * 3], ['Thành trì', 'Hóa giải # đòn', C.stat.won, 30 + k * 12], ['Triệu ly', 'Phục vụ # khách', G.totalServed, 20000 + k * 9000], ['Thâu tóm', 'Mua lại # đối thủ', C.stat.bought, 5 + k]], q = kinds[k % 4];
    return { n: C.chapter + 1, title: q[0], text: q[1].replace('#', num(q[3])), now: q[2], goal: q[3], coins: 8, stars: 5 };
  }

  // ── 14. Sang ngày mới trong game ───────────────────────────
  function closeDay() {
    const t = C.today, all = t.served + t.lost; if (all >= 5) C.service = C.service == null ? t.served / all : C.service * 0.6 + t.served / all * 0.4;
    C.today = freshDay(); C.mods = C.mods.filter(m => m.until > day()); if (G.rep > 120) G.rep = Math.round(G.rep - (G.rep - 120) * 0.09);
    C.branches.forEach(b => { b.till = Math.min(bRate(b) * bCap, b.till + bRate(b)); });
    setupRivals(); if (!open() || !C.rivals.length) { dirty = true; return; }
    const me = score(), f = diff().power;
    C.rivals.forEach(r => { const goal = me * f * (1 + r.gen * 0.08) * (who(r).name === CAST[1].name ? 1.05 : 1); r.power += (goal - r.power) * 0.05 + rnd(-0.6, 0.6); });
    if (C.week && all) { const perf = { vn: t.served ? t.vn / t.served / 0.35 : 0, service: (t.served / Math.max(1, all) - 0.5) * 2.6, hand: t.hand / 12, buzz: G.rep / 190 }[C.week.theme]; C.week.pts += Math.round(100 * clampN(share() / PAR(), 0.5, 1.6) * clampN(perf, 0.4, 1.5)); C.rivals.forEach(r => { r.pts += Math.round(100 * r.power / (me * f) * rnd(0.85, 1.2)); }); }
    if (C.week && day() - C.week.start >= TUNE.weekDays) closeWeek();
    const due = C.rivals.find(r => r.plan && r.plan.day <= day());
    if (due && !busy()) { const k = due.plan.kind, s = bestStaff(), b = any(C.branches.filter(x => !(x.off > day()))) || C.branches[0]; due.plan = null; C.lastHit = day(); raise({ type: 'attack', key: k, r: due.id, x: k === 'poach' && s ? { hired: s.hired, sid: s.id } : k === 'branch' && b ? { b: b.id } : {} }, TUNE.attackSeconds); }
    else if (!busy() && day() - C.lastAcc >= 2 && Math.random() < risk()) { C.lastAcc = day(); raise({ type: 'accident', key: pickAccident() }, TUNE.accidentSeconds); }
    else if (!busy() && day() - C.lastDeal >= 5) { const l = Object.keys(DEAL).filter(k => DEAL[k].when() && k !== C.prevDeal); if (l.length) { C.lastDeal = day(); C.prevDeal = any(l); raise({ type: 'deal', key: C.prevDeal }, TUNE.dealSeconds); } }
    if (!C.rivals.some(r => r.plan) && day() - C.lastHit >= diff().gap - 1) { const l = C.rivals.slice().sort((a, b) => b.power * rnd(0.7, 1.3) - a.power * rnd(0.7, 1.3)); plan(l[0]); }
    dirty = true;
  }
  const busy = () => !!C.alert;

  // theo dõi đơn: lấy từ bộ theo dõi của V15
  D.onSettle = (kind, o) => {
    if (kind === 'lost') { C.today.lost++; return; }
    const t = C.today; t.served++; if (o.byHand) t.hand++; if (D.VN.some(d => d.id === o.menuId)) t.vn++;
    C.frac = (C.frac || 0) + (o.byHand ? 0.5 : 0.25) * (1 - G.rep / 330); const up = Math.floor(C.frac); C.frac -= up;
    G.rep = clampN(G.rep + up, 0, CONFIG.maxRep);   // uy tín tăng chậm dần khi đã cao
    const help = 1 - Math.min(2, G.staff.filter(s => s.id === 'intern').length) * 0.2;
    C.hyg = Math.max(0, C.hyg - TUNE.hygienePerGuest * help * (1 - safe('hygiene') * 0.12)); C.mach = Math.max(0, C.mach - TUNE.wearPerGuest * (1 - safe('machine') * 0.12));
  };

  // ── 15. Hành động của người chơi ───────────────────────────
  const ready = (k, gap) => day() - (C.acts[k] == null ? -99 : C.acts[k]) >= gap;
  const ACT = {
    clean: { cost: () => mins(0.35), ok: () => C.hyg < 0.95, run: () => { C.hyg = 1; notifyQ('🧽 Quán sạch bong!'); } },
    fix: { cost: () => mins(0.5), ok: () => C.mach < 0.95, run: () => { C.mach = 1; notifyQ('🔧 Máy móc chạy êm.'); } },
    guard: { cost: () => mins(0.35), ok: () => !C.guard && C.rivals.some(r => r.plan), run: () => { C.guard = 1; notifyQ('🛡️ Đã chuẩn bị trước, khả năng hóa giải +25%.'); } },
    flyer: { gap: 4, cost: () => mins(1), ok: () => true, run: () => { addMod('flyer', 'Phát tờ rơi', 2, { guests: 1.2 }); notifyQ('📰 Khách mới đang tới.'); } },
    taste: { gap: 6, cost: () => mins(1.6), ok: () => C.rivals.length, run: () => { const r = C.rivals.slice().sort((a, b) => b.power - a.power)[0]; r.power *= 0.92; rep(14); notifyQ(`🥤 Ngày hội dùng thử hút khách của ${who(r).name}.`); } },
    scout: { gap: 6, cost: () => mins(2), ok: () => C.rivals.length && G.staff.length < CONFIG.maxStaff, run: () => { const r = C.rivals.slice().sort((a, b) => b.power - a.power)[0]; if (Math.random() < 0.5 + G.rep / 700) { const def = STAFF[G.lv >= 15 ? 4 : G.lv >= 8 ? 3 : 2]; G.staff.push({ id: def.id, name: def.name, skill: def.sk[1], mood: 90, hired: Date.now() }); r.power *= 0.94; markDirty('staff'); notifyQ(`🎯 ${def.name} từ ${who(r).name} về với bạn!`); } else notifyQ(`${who(r).boss} đã kịp giữ người.`); } }
  };
  function act(k) { const a = ACT[k]; if (!a || !a.ok() || (a.gap && !ready(k, a.gap))) return; if (!pay(a.cost())) return; if (a.gap) C.acts[k] = day(); a.run(); after(); }
  function after() { dirty = true; render(true); updateUI(); saveGame(); }
  const safetyCost = id => { const base = nice(TUNE.safetyBase * Math.pow(2.3, safe(id))); return C.off[id] >= day() ? nice(base * 0.6) : base; };
  const seasonalCost = id => nice((900 + G.lv * 220) * Math.pow(1.9, C.seasonal[id] || 0));
  const seasonYear = () => Math.floor(day() / (TUNE.seasonDays * 4));
  const buyout = r => mins(22 * (1 + r.gen * 0.25)), canBuy = r => r.power < score() * 0.5;
  function click(d) {
    const [k, v] = d.split(':');
    if (k === 'act') return act(v);
    if (k === 'perk') { const c = perk(v) + 1; if (perk(v) >= TUNE.perkMax || C.stars < c) return; C.stars -= c; C.perks[v] = c; syncCost(); }
    else if (k === 'safe') { if (safe(v) >= 5 || !pay(safetyCost(v))) return; C.safety[v] = safe(v) + 1; }
    else if (k === 'season') { const id = v, lv = C.seasonal[id] || 0; if (lv >= 5 || (C.sy && C.sy[id] === seasonYear()) || !pay(seasonalCost(id))) return; C.seasonal[id] = lv + 1; (C.sy = C.sy || {})[id] = seasonYear(); }
    else if (k === 'open') { const i = BRANCH.findIndex(b => b.id === v), d2 = BRANCH[i]; if (G.lv < TUNE.branchLv[i] || C.branches.some(b => b.id === v) || !pay(d2.cost)) return; C.branches.push({ id: v, lv: 1, mgr: null, till: 0, off: 0 }); log(`Khai trương ${d2.name}`); notifyQ(`🎉 Khai trương ${d2.name}!`); rep(15); }
    else if (k === 'up') { const b = C.branches.find(x => x.id === v); if (!b || b.lv >= 10 || !pay(bUp(b))) return; b.lv++; }
    else if (k === 'take') { const b = C.branches.find(x => x.id === v); if (!b || b.till < 1) return; G.coins += Math.round(b.till); G.totalRevenue += Math.round(b.till); b.till = 0; try { AudioEngine.buy(); } catch (e) { /* tắt tiếng */ } }
    else if (k === 'all') { C.branches.forEach(b => { G.coins += Math.round(b.till); G.totalRevenue += Math.round(b.till); b.till = 0; }); }
    else if (k === 'mgr') { const b = C.branches.find(x => x.id === v); if (!b) return; if (b.mgr) { if (G.staff.length < CONFIG.maxStaff) { G.staff.push(b.mgr); b.mgr = null; } } else { const s = G.staff.slice().sort((p, q) => q.skill - p.skill)[0]; if (!s) return; G.staff = G.staff.filter(q => q !== s); b.mgr = s; } markDirty('staff'); }
    else if (k === 'buy') { const r = find(v); if (!r || !canBuy(r) || !pay(buyout(r))) return; const old = who(r), gen = r.gen + 1; C.stat.bought++; C.stars += 4; const used = C.rivals.map(x => x.c); let c = C.cast % CAST.length; while (used.includes(c)) c = (c + 1) % CAST.length; C.cast = c + 1; C.rivals = C.rivals.map(x => x === r ? Object.assign(newRival(c, gen), { pts: 0 }) : x); log(`Mua lại ${old.name}. ${CAST[c].name} tới thay`); notifyQ(`🏆 Đã mua lại ${old.name}! Khách quen của họ về với bạn.`, 5000); }
    else if (k === 'level') { C.level = v; }
    else if (k === 'road') { const r = road(); if (r.now < r.goal) return; C.chapter++; G.coins += mins(r.coins); C.stars += r.stars; notifyQ(`🏁 ${r.title}! +${r.stars} sao thương hiệu`, 4000); try { AudioEngine.levelUp(); } catch (e) { /* tắt tiếng */ } }
    else if (k === 'duel') { if (day() - C.lastDuel < 5) return; const r = find(v); if (!r) return; return duel(who(r).name, clampN(r.power / score(), 0.5, 1.3), win => { if (win) { r.power *= 0.86; C.stars++; C.stat.won++; rep(8); notifyQ(`🏆 Thắng ${who(r).name}! +1 sao`); } else { rep(-8); r.power *= 1.03; notifyQ('Thua keo này, bày keo khác.'); } after(); }); }
    after();
  }

  // ── 16. Giao diện ──────────────────────────────────────────
  ['city', 'chain', 'brand', 'safety', 'seasonal'].forEach(id => { const p = Object.assign(document.createElement('div'), { id: 'panel-' + id, className: 'p16' }); p.style.display = 'none'; $('content').append(p); p.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b && !b.disabled) click(b.dataset.do); }); });
  Object.assign(TAB_TO_GROUP, { city: 'city', chain: 'city', brand: 'city', safety: 'equip', seasonal: 'equip' });
  const btn = (d, t, sub, dis, cls) => `<button class="btn ${cls || ''}" data-do="${d}" ${dis ? 'disabled' : ''}>${t}${sub ? `<small>${sub}</small>` : ''}</button>`;
  const meter = (v, t) => `<div class="meter ${v < 0.3 ? 'low' : v < 0.6 ? 'mid' : ''}"><span>${t}</span><b>${Math.round(v * 100)}%</b><div><i style="width:${v * 100}%"></i></div></div>`;
  const ART = {
    hanoi: '<rect width="160" height="90" fill="#f0c27a"/><path d="M0 90V38l18-14 18 14v-10h26v62zM74 90V20h24v70zM98 90V34l16-10 16 10v56zM136 90V26h24v64z" fill="#c9713d"/><path d="M8 52h9v14H8zM44 40h9v12h-9zM80 32h11v12H80zM80 54h11v12H80zM108 46h11v14h-11zM142 38h11v14h-11z" fill="#fbe7b6"/><path d="M0 74h160v5H0z" fill="#2f6e63"/>',
    hoian: '<rect width="160" height="90" fill="#33406f"/><path d="M0 62h160v28H0z" fill="#27325c"/><path d="M10 62V36l22-12 22 12v26zM96 62V34l26-12 26 12v28z" fill="#e0a63c"/><g><circle cx="30" cy="16" r="7" fill="#e2503f"/><circle cx="62" cy="24" r="8" fill="#f3a12e"/><circle cx="86" cy="14" r="7" fill="#d9437a"/><circle cx="118" cy="12" r="6" fill="#3fae7a"/></g><path d="M58 74q20 10 40 0l-4 8H62z" fill="#8a4b2a"/><path d="M20 72h16M108 76h22M70 86h20" stroke="#f3c14b" stroke-width="2"/>',
    dalat: '<rect width="160" height="90" fill="#bcd9e6"/><path d="M0 58q40-30 80-6t80-10v48H0z" fill="#7fae7a"/><path d="M0 74q50-22 90-4t70-8v28H0z" fill="#4f8a5a"/><path d="M22 70l10-30 10 30zM46 74l8-24 8 24zM122 70l11-34 11 34z" fill="#2c6344"/><path d="M78 70V52l12-9 12 9v18z" fill="#c94f4a"/><path d="M0 46q30-10 60 0t100-4v8q-50 8-100 2T0 54z" fill="#fff" opacity=".7"/>',
    phuquoc: '<rect width="160" height="90" fill="#ffd08a"/><circle cx="112" cy="40" r="14" fill="#ff8a5c"/><path d="M0 44h160v24H0z" fill="#3aa3ad"/><path d="M0 66q40-8 80 0t80-2v26H0z" fill="#f2dca6"/><path d="M36 78q-4-26 6-44" stroke="#8a5a36" stroke-width="4" fill="none"/><path d="M42 34q-20-6-26 6 14-6 26-6zM42 34q18-10 28 2-16-4-28-2zM42 34q-6-16-20-14 14 4 20 14z" fill="#2f8a57"/><path d="M92 82l14-18 14 18z" fill="#e2503f"/>'
  };
  function render(force) {
    const t = G.tab; if (!['city', 'chain', 'brand', 'safety', 'seasonal'].includes(t) || !(dirty || force)) return; dirty = false; const p = $('panel-' + t), r = road();
    if (t === 'city') {
      if (!C.rivals.length) { p.innerHTML = `<h3>Khu phố</h3><div class="card"><div><strong>Phố còn yên ắng</strong><small>Đối thủ xuất hiện khi bạn đạt Lv${TUNE.startLv}. Trước lúc đó, lo thuê người và giữ quán sạch.</small></div></div>${roadCard(r)}`; return; }
      const me = score(), tot = me + sum(C.rivals.map(x => x.power)), T = table(), plans = C.rivals.find(x => x.plan);
      p.innerHTML = `<section class="hero16"><h3>Bạn giữ ${Math.round(me / tot * 100)}% khách khu phố</h3><div class="sharebar"><i style="width:${me / tot * 100}%;background:#f0b94e"></i>${C.rivals.map(x => `<i style="width:${x.power / tot * 100}%;background:${who(x).color}"></i>`).join('')}</div>
        <p>${pull() >= 1 ? 'Khách tới nhiều hơn' : 'Khách tới ít hơn'} ${Math.abs(Math.round((pull() - 1) * 100))}% so với bình thường. ${esc(market().name)}: ${esc(market().note)}</p>
        ${C.mods.length ? `<div class="chips">${C.mods.map(m => `<span class="chip">${esc(m.label)}, còn ${Math.max(1, m.until - day())} ngày</span>`).join('')}</div>` : ''}</section>
        ${plans ? `<div class="card rumor"><div><strong>Tin vỉa hè</strong><small>${esc(who(plans).name)} ${RUMOR[plans.plan.kind]}.</small></div>${C.guard ? '<span class="ok">Đã đề phòng</span>' : btn('act:guard', 'Đề phòng', vnd(ACT.guard.cost()), G.coins < ACT.guard.cost())}</div>` : ''}
        ${roadCard(r)}
        <h3>Đối thủ</h3>${C.rivals.map(x => { const w = who(x), q = x.power / me; return `<div class="card rival"><div class="av" style="background:${w.color}">${w.icon}</div><div><strong>${esc(w.name)}</strong><small>${esc(w.boss)}. ${esc(w.style)}.</small><div class="bar15"><i style="width:${clampN(q * 80, 4, 100)}%;background:${w.color}"></i></div><small>Sức mạnh bằng ${Math.round(q * 100)}% quán bạn${canBuy(x) ? '' : '. Xuống dưới 50% là mua lại được'}</small></div><div class="col">${canBuy(x) ? btn('buy:' + x.id, 'Mua lại', vnd(buyout(x)), G.coins < buyout(x)) : ''}${btn('duel:' + x.id, 'Thách đấu', day() - C.lastDuel < 5 ? `chờ ${5 - day() + C.lastDuel} ngày` : 'thắng +1 sao', day() - C.lastDuel < 5, 'purple')}</div></div>`; }).join('')}
        <h3>Chủ động ra chiêu</h3><div class="grid2">${[['flyer', 'Phát tờ rơi', 'Khách +20% trong 2 ngày'], ['taste', 'Ngày hội dùng thử', 'Uy tín +14, kéo khách đối thủ mạnh nhất'], ['scout', 'Chiêu mộ người giỏi', 'Rủ nhân viên đối thủ về'], ].map(a => { const q = ACT[a[0]], wait = ready(a[0], q.gap) ? 0 : q.gap - (day() - C.acts[a[0]]); return `<div class="card tile"><strong>${a[1]}</strong><small>${a[2]}</small>${btn('act:' + a[0], wait ? `Chờ ${wait} ngày` : vnd(q.cost()), '', wait || !q.ok() || G.coins < q.cost())}</div>`; }).join('')}</div>
        <h3>${esc(theme()[1])}</h3><div class="card board"><small>${esc(theme()[2])}. Còn ${Math.max(0, TUNE.weekDays - (day() - C.week.start))} ngày. Hạng nhất 3 sao, nhì 2, ba 1.</small>${T.map((x, i) => `<div class="${x.me ? 'me' : ''}"><b>${i + 1}</b><span>${x.icon} ${esc(x.name)}</span><b>${num(x.pts)}</b></div>`).join('')}</div>
        <h3>Độ khó</h3><div class="seg16">${Object.keys(TUNE.levels).map(k => `<button data-do="level:${k}" aria-pressed="${C.level === k}">${TUNE.levels[k].label}</button>`).join('')}</div>
        ${C.log.length ? `<h3>Chuyện đã qua</h3><div class="card logs">${C.log.slice(0, 6).map(l => `<div><b>Ngày ${l.d}</b><span>${esc(l.m)}</span></div>`).join('')}</div>` : ''}`;
    } else if (t === 'chain') {
      const till = sum(C.branches.map(b => b.till));
      p.innerHTML = `<h3>Chi nhánh (${C.branches.length}/${BRANCH.length})</h3>${C.branches.length ? `<div class="card"><div><strong>Két các chi nhánh: ${vnd(till)}</strong><small>Két đầy sau ${bCap} ngày trong game. Đang là mùa ${SEASON_VN[season()]}, còn ${seasonLeft()} ngày.</small></div>${btn('all:1', 'Thu hết', '', till < 1)}</div>` : ''}` + BRANCH.map((d, i) => { const b = C.branches.find(x => x.id === d.id), lock = G.lv < TUNE.branchLv[i]; return `<div class="card branch ${b ? '' : 'off'}"><svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${ART[d.id]}</svg><div class="bd"><strong>${esc(d.name)}${b ? `, cấp ${b.lv}` : ''}</strong><small>${esc(d.note)}. Món ruột: ${esc(d.drink)}.</small>${b ? `<small>Lời ${vnd(bRate(b))} mỗi ngày${b.off > day() ? ', đang gặp chuyện' : season() === d.best ? ', đúng mùa đông khách' : season() === d.weak ? ', đang mùa vắng' : ''}. Quản lý: ${b.mgr ? esc(b.mgr.name) : 'chưa có, lời bị giảm'}.</small><div class="row">${btn('take:' + b.id, 'Thu ' + vnd(b.till), '', b.till < 1)}${btn('up:' + b.id, b.lv >= 10 ? 'Tối đa' : 'Nâng cấp', b.lv >= 10 ? '' : vnd(bUp(b)), b.lv >= 10 || G.coins < bUp(b), 'purple')}${btn('mgr:' + b.id, b.mgr ? 'Gọi về' : 'Cử người giỏi nhất', '', !b.mgr && !G.staff.length, 'purple')}</div>` : `<div class="row">${lock ? `<span class="ok">Mở ở Lv${TUNE.branchLv[i]}</span>` : btn('open:' + d.id, 'Khai trương', vnd(d.cost), G.coins < d.cost)}</div>`}</div></div>`; }).join('');
    } else if (t === 'brand') {
      p.innerHTML = `<section class="hero16 star"><h3>${C.stars} sao thương hiệu</h3><p>Kiếm sao từ tuần thi đua, đấu pha chế, hành trình và mua lại đối thủ. Sao mua sức mạnh vĩnh viễn.</p></section>${PERKS.map(q => { const lv = perk(q.id), c = lv + 1; return `<div class="card"><div><strong>${q.name}</strong><small>${q.note}</small><div class="pips">${Array.from({ length: TUNE.perkMax }, (_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</div></div>${lv >= TUNE.perkMax ? '<span class="ok">Tối đa</span>' : btn('perk:' + q.id, 'Nâng', c + ' sao', C.stars < c)}</div>`; }).join('')}`;
    } else if (t === 'safety') {
      p.innerHTML = `<h3>An toàn</h3><div class="card care"><div class="two">${meter(C.hyg, 'Độ sạch')}${meter(C.mach, 'Máy móc')}</div><small>Khả năng có sự cố mỗi ngày: ${Math.round(risk() * 100)}%. Mỗi bạn Intern giúp quán lâu bẩn hơn 20%.</small><div class="row">${btn('act:clean', 'Tổng vệ sinh', vnd(ACT.clean.cost()), !ACT.clean.ok() || G.coins < ACT.clean.cost())}${btn('act:fix', 'Bảo trì máy', vnd(ACT.fix.cost()), !ACT.fix.ok() || G.coins < ACT.fix.cost(), 'purple')}</div></div>${SAFETY.map(s => { const lv = safe(s.id), c = safetyCost(s.id), sale = C.off[s.id] >= day() && lv < 5; return `<div class="card ${sale ? 'sale' : ''}"><div class="av">${s.icon}</div><div><strong>${s.name}</strong><small>${s.note}${sale ? '. Giảm 40% sau sự cố vừa rồi!' : ''}</small><div class="pips">${[0, 1, 2, 3, 4].map(i => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</div></div>${lv >= 5 ? '<span class="ok">Tối đa</span>' : btn('safe:' + s.id, 'Nâng', vnd(c), G.coins < c)}</div>`; }).join('')}`;
    } else {
      const s = season(), K = { guests: 'Khách', price: 'Giá', patience: 'Kiên nhẫn', tip: 'Tip' };
      p.innerHTML = `<section class="hero16 s-${s}"><h3>Mùa ${SEASON_VN[s]}, còn ${seasonLeft()} ngày</h3><p>Mỗi mùa chỉ nâng được một cấp cho từng món. Đúng mùa thì mạnh nhất, hết mùa vẫn giữ một phần.</p></section>${SEASONAL[s].map(([id, name, kind, icon]) => { const lv = C.seasonal[id] || 0, done = C.sy && C.sy[id] === seasonYear(), c = seasonalCost(id), on = l => kind === 'tip' ? '+' + (4 + l * 2) + '₫' : '+' + Math.round((0.08 + l * 0.04) * 100) + '%', off = l => kind === 'tip' ? '+' + l + '₫' : '+' + (l * 1.5).toFixed(1).replace('.', ',') + '%'; const n = Math.min(5, done ? lv : lv + 1); return `<div class="card"><div class="av">${icon}</div><div><strong>${name}${lv ? `, cấp ${lv}` : ''}</strong><small>${K[kind]} ${on(n)} trong mùa, ${off(n)} quanh năm</small></div>${lv >= 5 ? '<span class="ok">Tối đa</span>' : done ? '<span class="ok">Chờ năm sau</span>' : btn('season:' + id, lv ? 'Nâng' : 'Mua', vnd(c), G.coins < c)}</div>`; }).join('')}
        <h3>Các mùa khác</h3><div class="card logs">${SEASONS.filter(x => x !== s).map(x => `<div><b>${SEASON_VN[x]}</b><span>${SEASONAL[x].map(u => u[1] + (C.seasonal[u[0]] ? ` (cấp ${C.seasonal[u[0]]})` : '')).join(', ')}</span></div>`).join('')}</div>`;
    }
  }
  function roadCard(r) { const ok = r.now >= r.goal; return `<div class="card road"><div><small>Hành trình, chương ${r.n}</small><strong>${esc(r.title)}</strong><small>${esc(r.text)} (${num(Math.min(r.now, r.goal))}/${num(r.goal)})</small><div class="bar15"><i style="width:${clampN(r.now / r.goal * 100, 0, 100)}%"></i></div></div>${btn('road:1', 'Nhận', r.stars + ' sao', !ok)}</div>`; }
  const baseUI = window.updateUI; let lastTab = '';
  window.updateUI = function () { baseUI.apply(this, arguments); if (G.tab !== lastTab) { lastTab = G.tab; render(true); } };
  const todo = () => { const r = road(); return (r.now >= r.goal ? 1 : 0) + (C.branches.some(b => b.till >= bRate(b) * bCap * 0.95) ? 1 : 0) + (C.rivals.some(x => canBuy(x) && G.coins >= buyout(x)) ? 1 : 0) + (PERKS.some(q => perk(q.id) < TUNE.perkMax && C.stars >= perk(q.id) + 1) ? 1 : 0); };

  // ── 17. Vòng lặp ───────────────────────────────────────────
  if (typeof AI !== 'undefined') { AI.rival.think = () => {}; const old = $('ai-rival-panel'); if (old) old.remove(); }
  syncCost(); if (!C.day) C.day = day(); setupRivals();
  if (C.alert) { if (C.alert.done) C.alert = null; else { C.alert.hold = false; card = build(C.alert); if (!card) C.alert = null; } } drawAlert();
  // chi nhánh vẫn bán khi bạn vắng mặt: 1 phút thật bằng 1 ngày trong game, tối đa đầy két
  if (C.seen && C.branches.length) { const gone = clampN((Date.now() - C.seen) / 60000, 0, bCap); if (gone >= 2) C.branches.forEach(b => { b.till = Math.min(bRate(b) * bCap, b.till + bRate(b) * gone); }); }
  let ticks = 0;
  setInterval(() => {
    C.seen = Date.now(); if (gamePaused) return; ticks++;
    if (day() !== C.day) { C.day = day(); closeDay(); }
    const a = C.alert;
    if (a && !a.hold) { a.left -= 0.5; if (a.left <= 0) { if (a.done) { C.alert = null; drawAlert(); } else finish(card.late || card.options[card.options.length - 1].ok, a.type !== 'deal', true); } else { const i = el.querySelector('.time i'); if (i) i.style.width = a.left / a.full * 100 + '%'; if (ticks % 6 === 0 && !a.done) el.querySelectorAll('button').forEach((b, k) => { const o = card.options[k]; b.disabled = !!(o.off || (o.c && G.coins < o.c)); }); } }
    if (window.syncCityBadge) window.syncCityBadge(todo(), C.hyg < 0.35 || C.mach < 0.35);
    if (ticks % 20 === 0) dirty = true; if (!document.querySelector('.p16:active')) render();
  }, 500);

  window.TrendyCity = { state: C, busy, rate, income, share, score, risk, effects, raise, settle, click, closeDay, road, TUNE, MARKET, CAST, ATTACK, ACCIDENT, DEAL, nightHours: () => perk('night'),
    scene: () => { const a = C.alert, w = C.mods.find(m => m.id === 'war' && m.guests < 1); const r = w || (a && !a.done && card && card.war) ? C.rivals.find(x => x.last === 'price') || C.rivals[0] : null; return { fx: a && !a.done && card ? card.fx || '' : C.hyg < 0.3 ? 'dirty' : '', war: r ? { name: who(r).name, color: who(r).color } : null }; } };
})();
