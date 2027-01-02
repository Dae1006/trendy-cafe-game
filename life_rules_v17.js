/* life_rules_v17.js: phép tính của chế độ "30 ngày sống sót". Không đụng tới giao diện nên chạy thử bằng Node được.
   Đơn vị tiền: nghìn đồng. Các con số là mô phỏng để chơi, không phải tư vấn kinh doanh. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.LifeRules = make(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const DAYS = 30, CAPITAL = 180000, LOAN = 80000, KIT = 38000, WAGE = 270, LIVING = 300;
  // flow: số ly tiềm năng mỗi ngày; ref: giá khách thấy vừa; wk: hệ số cuối tuần
  const LOC = [
    { id: 'hem', name: 'Trong hẻm', rent: 8000, flow: 92, ref: 23, wk: 1.1, note: 'Rẻ, yên, chỉ có hàng xóm' },
    { id: 'truong', name: 'Gần trường đại học', rent: 15000, flow: 165, ref: 24, wk: 0.6, note: 'Đông nhưng sinh viên soi giá' },
    { id: 'vp', name: 'Gần văn phòng', rent: 21000, flow: 160, ref: 36, wk: 0.5, note: 'Khách chịu chi, cuối tuần vắng tanh' },
    { id: 'tt', name: 'Mặt tiền trung tâm', rent: 42000, flow: 255, ref: 44, wk: 1.25, note: 'Đẹp mê, tiền nhà cũng mê' }
  ];
  const DECOR = [{ id: 'gon', name: 'Gọn gàng', cost: 20000, hype: 1, ref: 0, note: 'Sơn lại, bàn ghế cũ' }, { id: 'xinh', name: 'Xinh xắn', cost: 50000, hype: 1.25, ref: 4, note: 'Có góc chụp hình' }, { id: 'ao', name: 'Sống ảo tới nóc', cost: 95000, hype: 1.6, ref: 8, note: 'Lên mạng là khoe được' }];
  const GEAR = [{ id: 'phin', name: 'Pha phin', cost: 6000, cap: 0.72, brk: 0, ref: 0, note: 'Rẻ, thơm, chậm' }, { id: 'cu', name: 'Máy cũ thanh lý', cost: 25000, cap: 1, brk: 0.07, ref: 1, note: 'Được giá, hay dỗi' }, { id: 'moi', name: 'Máy mới', cost: 62000, cap: 1.25, brk: 0.008, ref: 3, note: 'Nhanh, đều tay' }];
  const QUALITY = [{ name: 'Rẻ', cost: 7, rep: -0.5, ref: -4 }, { name: 'Vừa', cost: 10, rep: 0.25, ref: 0 }, { name: 'Ngon', cost: 15, rep: 0.8, ref: 5 }];
  const SKY = { nang: { name: 'Nắng đẹp', k: 1.08 }, nong: { name: 'Nóng như đổ lửa', k: 1.2 }, may: { name: 'Mây mát', k: 1 }, mua: { name: 'Mưa dầm', k: 0.6 } };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), by = (l, id) => l.find(x => x.id === id);

  const setup = (loc, decor, gear) => by(LOC, loc).rent * 4 + by(DECOR, decor).cost + by(GEAR, gear).cost + KIT;      // cọc 3 tháng + tháng đầu
  const rnd = s => { s.seed = (s.seed * 1664525 + 1013904223) >>> 0; return s.seed / 4294967296; };
  const sky = s => { const r = rnd(s); return r < 0.3 ? 'nang' : r < 0.5 ? 'nong' : r < 0.75 ? 'may' : 'mua'; };
  function start(o) {
    const s = { v: 1, seed: (o.seed || Date.now()) >>> 0, name: o.name || 'Quán Nhỏ', loc: o.loc, decor: o.decor, gear: o.gear, loan: !!o.loan, day: 1, cash: CAPITAL + (o.loan ? LOAN : 0), rep: 26, hype: by(DECOR, o.decor).hype, rival: 1, owe: 0, mods: [], hist: [], sum: { rev: 0, mat: 0, waste: 0, wage: 0, fee: 0, other: 0, live: 0, bank: 0, cups: 0, lost: 0 }, plan: { price: by(LOC, o.loc).ref + 2, prep: 80, staff: 1, quality: 1, ads: 0, app: false }, seen: [], event: null, done: null };
    s.cash -= setup(o.loc, o.decor, o.gear); s.capex = setup(o.loc, o.decor, o.gear); s.sky = sky(s); s.next = sky(s); s.hist.push(s.cash); roll(s); return s;
  }
  const weekend = d => d % 7 === 6 || d % 7 === 0, DOW = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  const mod = (s, k) => s.mods.reduce((n, m) => n * (m[k] || 1), 1);
  /** Số khách muốn uống hôm nay, chưa tính may rủi. */
  function demand(s, p = s.plan) {
    const L = by(LOC, s.loc), ref = (L.ref + by(DECOR, s.decor).ref + by(GEAR, s.gear).ref + QUALITY[p.quality].ref) * (0.86 + s.rep / 360), pf = clamp(Math.exp(-(p.price - ref) / (ref * 0.38)), 0.05, 1.6);
    return L.flow * (weekend(s.day) ? L.wk : 1) * SKY[s.sky].k * pf * (0.2 + s.rep * 0.0105) * (1 + (s.hype - 1)) * s.rival * [1, 1.15, 1.35][p.ads] * (p.app ? 1.22 : 1) * mod(s, 'guests');
  }
  const capacity = (s, p = s.plan) => Math.round((65 + p.staff * 58) * by(GEAR, s.gear).cap * mod(s, 'cap'));
  const forecast = s => { const d = demand(s); return [Math.max(5, Math.round(d * 0.82 / 5) * 5), Math.max(10, Math.round(d * 1.18 / 5) * 5)]; };
  const billOn = (s, d) => (d % 7 === 0 || d === DAYS ? [['Lương tuần', s.owe]] : []).concat(s.loan && d % 7 === 0 ? [['Trả góp', 3200]] : [], d === 15 ? [['Điện nước, wifi, rác, thuế khoán', 2600]] : [], d === DAYS ? [['Tiền nhà tháng 2', by(LOC, s.loc).rent]] : []);

  // ── Chuyện trong ngày. do(s) trả về câu kết quả. m: chi phí hiện trên nút ──
  const add = (s, label, days, e) => s.mods.push(Object.assign({ label, until: s.day + days }, e)), pay = (s, n) => { s.cash -= n; s.sum.other += n; };
  const EVENTS = [
    { id: 'rival', at: [9, 13], icon: '🧋', t: 'Quán bên cạnh bán trà chanh 12 nghìn', d: 'Khai trương, loa kẹo kéo, mua một tặng một. Khách của bạn đứng xếp hàng bên đó.', o: [['Làm thẻ tích điểm', 900, s => { pay(s, 900); s.rival *= 0.88; s.rep += 3; return 'Khách quen ở lại, khách vãng lai đi mất.'; }], ['Kệ, mình chất lượng', 0, s => { s.rival *= s.rep > 60 ? 0.86 : 0.76; return s.rep > 60 ? 'May mà quán có tiếng ngon.' : 'Chất lượng thì có, mà khách chưa kịp biết.'; }]] },
    { id: 'quit', if: s => s.plan.staff > 0, icon: '🏃', t: 'Nhân viên nhắn: "Em xin nghỉ luôn ạ"', d: 'Tin nhắn gửi lúc 6 giờ 40. Quán mở lúc 7 giờ.', o: [['Tự làm thay hai ngày', 0, s => { add(s, 'Thiếu người', 2, { cap: 0.72 }); return 'Bạn đứng quầy 14 tiếng, chân không còn là của mình.'; }], ['Thuê gấp người mới', 1200, s => { pay(s, 1200); add(s, 'Người mới', 1, { cap: 0.88 }); return 'Bạn mới dễ thương, nhưng làm vỡ ba cái ly.'; }]] },
    { id: 'broke', if: s => s.gear !== 'phin', w: s => by(GEAR, s.gear).brk * 30, icon: '🔧', t: 'Máy pha kêu một tiếng rồi im', d: 'Ngay giờ cao điểm. Thợ nói: "Con này thay bo là vừa."', o: [['Sửa ngay', 3800, s => { pay(s, 3800); return 'Máy chạy lại. Ví thì chưa.'; }], ['Pha phin chữa cháy', 0, s => { add(s, 'Máy hỏng', 3, { cap: 0.6 }); s.rep -= 4; return 'Khách chờ lâu, vài người bỏ về.'; }]] },
    { id: 'tiktok', if: s => s.day > 2, icon: '🤳', t: 'Có bạn xin quay clip review', d: 'Bạn ấy có 80 nghìn người theo dõi, xin miễn phí bốn ly và một cái bánh.', o: [['Mời luôn', 250, s => { pay(s, 250); if (rnd(s) < 0.5 + (s.decor !== 'gon' ? 0.2 : 0)) { add(s, 'Lên xu hướng', 3, { guests: 1.45 }); return 'Clip lên xu hướng! Ba ngày tới chuẩn bị thêm đồ.'; } return 'Clip được 312 lượt xem, trong đó có mẹ bạn.'; }], ['Xin lỗi, quán không mời', 0, s => 'Bạn ấy cười, trả tiền rồi uống hết ly.']] },
    { id: 'bulk', if: s => s.day > 3, icon: '📦', t: 'Công ty đặt 70 ly cho chiều nay', d: 'Họ trả 22 nghìn một ly, lấy lúc 3 giờ, chuyển khoản sau.', o: [['Nhận đơn', 0, s => { if (rnd(s) < 0.75) { s.cash += 70 * 22 - 700; s.sum.rev += 1540; s.sum.mat += 700; return 'Giao kịp, lời 840 nghìn. Tay mỏi nhừ.'; } pay(s, 700); s.rep += 2; return 'Giao xong, họ hẹn "đầu tháng sau thanh toán".'; }], ['Từ chối, sợ quá tải', 0, () => 'Bạn ngủ ngon, ví thì không.']] },
    { id: 'flood', if: s => s.sky === 'mua', w: () => 2.5, icon: '🌧️', t: 'Mưa lớn, nước mấp mé bậc cửa', d: 'Xe khách chết máy trước quán. Ai cũng ướt như chuột.', o: [['Kê bao cát, mời trà gừng', 450, s => { pay(s, 450); s.rep += 6; return 'Khách trú mưa thành khách quen.'; }], ['Đóng cửa sớm', 0, s => { add(s, 'Đóng sớm', 0, { guests: 0.5 }); return 'Cả buổi chiều nghe tiếng mưa và tiếng tiền rơi.'; }]] },
    { id: 'camp', if: s => s.loc !== 'hem', icon: '💻', t: 'Hội ngồi đồng chiếm hết bàn', d: 'Sáu bạn, một ly cà phê đen, hai ổ cắm nối dài, từ 8 giờ sáng.', o: [['Nhắc khéo giờ cao điểm', 0, s => { s.rep -= 2; add(s, 'Xoay bàn nhanh', 2, { guests: 1.05 }); return 'Hai bạn gọi thêm nước, bốn bạn đánh giá 3 sao.'; }], ['Để các bạn ngồi', 0, s => { s.rep += 3; add(s, 'Hết bàn', 2, { guests: 0.88 }); return 'Các bạn thương quán. Khách mới thì hết chỗ.'; }]] },
    { id: 'star1', if: s => s.day > 4, icon: '⭐', t: 'Đánh giá 1 sao: "Nước ngon nhưng chủ không cười"', d: 'Hôm đó bạn đứng quầy giờ thứ mười hai.', o: [['Trả lời dễ thương, tặng nước', 60, s => { pay(s, 60); s.rep += 4; return 'Khách sửa thành 5 sao: "Chủ quán biết cười rồi."'; }], ['Cãi lại', 0, s => { s.rep -= 9; return 'Cả nhóm "Ăn gì hôm nay" vào đọc bình luận.'; }]] },
    { id: 'price', if: s => s.day > 5, icon: '📈', t: 'Sữa và cà phê hạt lên giá', d: 'Anh giao hàng gãi đầu: "Ai cũng tăng, em cũng khổ lắm."', o: [['Chịu giá mới', 0, s => { s.cost = (s.cost || 0) + 1.5; return 'Mỗi ly từ nay tốn thêm 1.500 đồng.'; }], ['Mua trữ một lô lớn', 4500, s => { pay(s, 4500); s.cost = (s.cost || 0) - 1; return 'Giá vốn giảm, nhưng tiền mặt vơi đi một mảng.'; }]] },
    { id: 'inspect', if: s => s.day > 4, icon: '📋', t: 'Đoàn kiểm tra phòng cháy ghé', d: 'Quán có một bình cứu hỏa, hết hạn từ thời chủ trước.', o: [['Mua mới, làm đủ giấy', 2800, s => { pay(s, 2800); s.rep += 1; return 'Xong một việc đáng ra phải làm từ đầu.'; }], ['Xin hẹn vài hôm', 0, s => { if (rnd(s) < 0.55) { pay(s, 5500); return 'Họ quay lại sớm hơn hẹn. Phạt 5,5 triệu.'; } return 'May mắn lần này, nhớ mua bình mới.'; }]] },
    { id: 'friend', icon: '🍻', t: 'Hội bạn thân ghé ủng hộ', d: 'Mười hai đứa, gọi món đắt nhất, rồi hỏi: "Tính sao mày?"', o: [['Mời hết', 420, s => { pay(s, 420); s.rep += 3; return 'Tụi nó đăng 12 bài khen. Ủng hộ bằng tinh thần.'; }], ['Tính tiền đủ', 0, s => { s.cash += 260; s.sum.rev += 260; return rnd(s) < 0.5 ? 'Tụi nó cười, trả đủ, hẹn tuần sau.' : 'Có đứa dỗi. Mấy hôm sau cũng hết.'; }]] },
    { id: 'mom', icon: '📞', t: 'Mẹ gọi: "Dạo này quán được không con?"', d: 'Bạn nhìn sổ thu chi, rồi nhìn trần nhà.', o: [['"Dạ cũng ổn mẹ"', 0, s => { s.rep += 1; return 'Mẹ bảo ăn uống đàng hoàng vào. Bạn pha cho mình một ly.'; }], ['Kể thật', 0, s => { s.cash += 3000; s.sum.gift = (s.sum.gift || 0) + 3000; return 'Mẹ chuyển 3 triệu, ghi chú: "Trả lúc nào cũng được."'; }]] },
    { id: 'noise', if: s => s.loc === 'hem' || s.loc === 'truong', icon: '🔊', t: 'Hàng xóm than nhạc ồn', d: 'Bác Tư đứng trước cửa, tay cầm dép.', o: [['Xin lỗi, lắp rèm cách âm', 1100, s => { pay(s, 1100); s.rep += 4; return 'Bác Tư thành khách quen, ngày nào cũng cà phê đen.'; }], ['Vặn nhỏ hơn một chút', 0, s => { s.rep -= 4; return 'Bác Tư kể chuyện này với cả hẻm.'; }]] },
    { id: 'rat', if: s => s.day > 6, icon: '🧊', t: 'Tủ lạnh ngưng chạy lúc nửa đêm', d: 'Sáng ra, cả thùng sữa ấm như nước tắm em bé.', o: [['Bỏ hết, mua mới', 1900, s => { pay(s, 1900); return 'Xót, nhưng đúng.'; }], ['Ngửi thấy còn thơm, dùng tiếp', 0, s => { if (rnd(s) < 0.6) { s.rep -= 14; return 'Ba khách đau bụng. Tin lan nhanh hơn clip quảng cáo.'; } return 'Không ai sao cả. Bạn mất ngủ hai đêm.'; }]] },
    { id: 'land', at: [17, 24], icon: '🏠', t: 'Chủ nhà muốn nói chuyện', d: '"Thấy quán đông quá, tháng sau cô lên tiền nhà chút nha."', o: [['Thương lượng, ký dài hạn', 2000, s => { pay(s, 2000); return 'Cô giữ giá, đổi lại bạn đặt thêm 2 triệu.'; }], ['Dạ để con tính', 0, s => { s.up = Math.round(by(LOC, s.loc).rent * 0.12); return `Tháng sau tiền nhà thêm ${(s.up / 1000).toLocaleString('vi-VN')} triệu.`; }]] }
  ];
  function roll(s) {
    s.event = null; const fixed = EVENTS.find(e => e.at && !s.seen.includes(e.id) && s.day >= e.at[0] && (s.day >= e.at[1] || rnd(s) < 0.3)); if (fixed) { s.event = fixed.id; return; }
    if (s.day === 1 || rnd(s) > 0.5) return; const l = EVENTS.filter(e => !e.at && !s.seen.includes(e.id) && (!e.if || e.if(s))), W = l.map(e => e.w ? e.w(s) : 1); let r = rnd(s) * W.reduce((a, b) => a + b, 0); for (let i = 0; i < l.length; i++) if ((r -= W[i]) <= 0) { s.event = l[i].id; return; }
  }
  const event = s => EVENTS.find(e => e.id === s.event) || null;
  function choose(s, i) { const e = event(s); if (!e) return ''; s.seen.push(e.id); s.event = null; const t = e.o[i][2](s); s.rep = clamp(s.rep, 0, 100); return t; }

  /** Mở cửa một ngày theo kế hoạch s.plan. Trả về sổ thu chi buổi tối. */
  function open(s) {
    const p = s.plan, Q = QUALITY[p.quality], want = Math.round(demand(s) * (0.82 + rnd(s) * 0.36)), cap = capacity(s), cups = Math.max(0, Math.min(want, cap, p.prep)), lost = Math.max(0, want - cups), unit = Q.cost + (s.cost || 0), left = p.prep - cups;
    const rev = cups * p.price, mat = Math.round(cups * unit), waste = Math.round(left * unit * 0.45), wage = p.staff * WAGE, app = p.app ? Math.round(rev * 0.18 * 0.3) : 0, ads = [0, 300, 900][p.ads], power = Math.round(140 + cups * 0.7), misc = Math.round(60 + rnd(s) * 260);
    const out = mat + waste + app + ads + power + misc + LIVING; s.cash += rev - out; s.owe += wage;
    const bills = billOn(s, s.day).filter(b => b[1] > 0); bills.forEach(b => { s.cash -= b[1]; if (b[0] === 'Lương tuần') s.owe = 0; if (b[0] === 'Trả góp') s.sum.bank += b[1]; });
    const u = s.sum; u.rev += rev; u.mat += mat; u.waste += waste; u.wage += wage; u.fee += app + ads + power; u.other += misc; u.live += LIVING; u.cups += cups; u.lost += lost;
    const short = want ? lost / want : 0; s.rep = clamp(s.rep + Q.rep + (short > 0.25 ? -2.2 : short > 0.08 ? -0.6 : 0.35) - Math.max(0, s.rep - 70) * 0.03, 0, 100); s.hype = 1 + (s.hype - 1) * 0.93;
    const rentDay = by(LOC, s.loc).rent / 30, real = rev - out - wage - rentDay, r = { day: s.day, sky: s.sky, want, cups, lost, why: cups === want ? '' : p.prep <= cap ? 'hết nguyên liệu' : 'làm không kịp', rev, mat, waste, app, ads, power, misc, live: LIVING, wage, bills, real: Math.round(real), cash: Math.round(s.cash) };
    s.hist.push(Math.round(s.cash)); (s.reals = s.reals || []).push(r.real);
    if (s.cash < 0) s.done = Object.assign({ win: false, day: s.day }, why(s)); else if (s.day >= DAYS) s.done = Object.assign({ win: true, day: s.day }, verdict(s));
    else { s.day++; s.mods = s.mods.filter(m => m.until >= s.day); s.sky = s.next; s.next = sky(s); roll(s); } return r;
  }
  function why(s) {
    const u = s.sum, L = by(LOC, s.loc), n = s.day, fund = CAPITAL + (s.loan ? LOAN : 0), rentShare = L.rent / 30 * n / Math.max(1, u.rev);
    const c = s.capex / fund > 0.82 ? ['Vốn nằm hết trong mặt bằng và đồ đạc', `Mở cửa ngày đầu, bạn đã tiêu ${Math.round(s.capex / fund * 100)}% vốn. Phần còn lại không đủ chờ khách quen quay lại.`] : rentShare > 0.32 ? ['Tiền nhà', `Tiền nhà ăn ${Math.round(rentShare * 100)}% doanh thu. Pha bao nhiêu ly cũng là pha cho chủ nhà.`] : u.wage / Math.max(1, u.rev) > 0.3 ? ['Lương nhân viên', `Lương chiếm ${Math.round(u.wage / u.rev * 100)}% doanh thu. Có lúc người đứng quầy đông hơn khách.`] : u.waste / Math.max(1, u.rev) > 0.1 ? ['Đổ bỏ nguyên liệu', `${Math.round(u.waste / 1000).toLocaleString('vi-VN')} triệu tiền sữa và trà đã vào thùng rác.`] : u.mat / Math.max(1, u.rev) > 0.5 ? ['Bán quá rẻ', `Nguyên liệu chiếm ${Math.round(u.mat / u.rev * 100)}% giá bán. Càng đông càng mệt.`] : ['Vắng khách', `Trung bình ${Math.round(u.cups / n)} ly một ngày, không đủ nuôi quán và nuôi bạn.`];
    return { cause: c[0], text: c[1] };
  }
  function verdict(s) {
    const fund = CAPITAL + (s.loan ? LOAN : 0), l = s.reals.slice(-10), avg = l.reduce((a, b) => a + b, 0) / l.length, dep = by(LOC, s.loc).rent * 3, sunk = Math.max(0, fund - s.cash - dep - (s.loan ? 0 : 0));
    return avg <= 0 ? { cause: 'Trụ được, nhưng vẫn lỗ', text: `Mười ngày cuối, mỗi ngày quán lỗ ${Math.round(-avg).toLocaleString('vi-VN')} nghìn. Cứ thế này thì khoảng ${Math.max(1, Math.round(s.cash / -avg))} ngày nữa hết tiền.`, avg } : { cause: 'Trụ được và có lời', text: `Mỗi ngày quán dư ${Math.round(avg).toLocaleString('vi-VN')} nghìn sau khi trả hết. Muốn lấy lại ${Math.round(sunk / 1000).toLocaleString('vi-VN')} triệu đã bỏ ra, bạn cần thêm khoảng ${Math.ceil(sunk / avg / 30)} tháng đều đặn như vậy.`, avg };
  }
  return { DAYS, CAPITAL, LOAN, KIT, WAGE, LIVING, LOC, DECOR, GEAR, QUALITY, SKY, DOW, EVENTS, setup, start, demand, capacity, forecast, billOn, event, choose, open, weekend, by };
});
