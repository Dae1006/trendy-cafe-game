/* gameplay_v18.js: bấm vào khách để trò chuyện, khách quen có chuyện riêng, sắp xếp đồ trang trí.
   Nạp SAU gameplay_v17.js, TRƯỚC ui_v18.js. Cảnh chỉ báo "người chơi vừa bấm gì", mọi luật chơi nằm ở đây. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id), S = window.cafeScene, D = window.TrendyDaily, C = window.TrendyCity;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])), num = n => Math.round(n).toLocaleString('vi-VN');
  const any = l => l[Math.random() * l.length | 0], day = () => G.gameDay || 1, sfx = k => { try { AudioEngine[k](); } catch (e) { /* tắt tiếng */ } };
  const V = G.v18 = Object.assign({ place: {}, friends: {}, admired: 0, praise: {}, tips: 0 }, G.v18 && typeof G.v18 === 'object' ? G.v18 : {});

  // ── 1. CHỈNH SỐ Ở ĐÂY ──────────────────────────────────────
  const TUNE = { friendChance: 0.1, friendGapDays: 2, hearts: [2, 5, 9, 14], talkPatience: 0.3, treatMinutes: 0.03, admireTip: 0.35, harmonyMax: 0.12, praiseMood: 12, petGap: 20 };
  const TALK = {
    'Tourist': ['Ly này uống sao cho đúng kiểu Sài Gòn vậy bạn?', 'Tôi vừa băng qua đường. Tôi cần một ly thật mạnh!', 'Quán bạn dễ thương hơn trong ảnh nữa.'],
    'Student': ['Mai em thi mà giờ mới mở sách…', 'Có wifi là có niềm tin!', 'Nhóm em năm đứa, bốn đứa chưa làm phần của mình.'],
    'Office Worker': ['Họp bốn tiếng, kết luận là họp tiếp.', 'Cho em xin 15 phút không ai gọi.', 'Sếp bảo "việc nhỏ thôi", là em biết mình về trễ.'],
    'Girlfriend Date': ['Ảnh hẹn 7 giờ, giờ là 7 giờ 40.', 'Chụp giúp tụi em tấm hình nha!', 'Ngồi đây mát ghê, khỏi về nhà luôn.'],
    'Regular Customer': ['Như cũ nha chủ quán!', 'Một ngày không ghé là thấy thiếu thiếu.', 'Dạo này quán đông, mừng cho bạn đó.'],
    'Food Blogger': ['Khoan uống, để mình quay cái đã!', 'Ánh sáng góc này đẹp xỉu.', 'Món này lên hình là bao triệu view.'],
    'Business Person': ['Chốt được hợp đồng nhờ ly cà phê này đấy.', 'Cho tôi ngồi gần ổ cắm nhé.', 'Quán có tính nhượng quyền chưa?'],
    'Artist': ['Màu gạch này… tôi phải vẽ lại.', 'Ý tưởng hay tới sau ly thứ hai.', 'Yên lặng vừa đủ. Tuyệt.']
  };
  const ANY = ['Thơm từ ngoài cửa luôn á!', 'Quán mở tới mấy giờ vậy bạn?', 'Trời này ngồi quán là nhất.', 'Nhạc hay ghê, bài gì vậy?'];
  // Khách quen: mỗi người một món ruột và bốn mẩu chuyện, mở dần theo số tim
  const F = [
    { id: 'ngoai', name: 'Bà Ngoại Sáu', icon: '👵', fav: 'coffee', art: { shirt: '#8a6fb0', pants: '#3a3550', hair: '#d9d4dc', acc: '' }, say: 'Con ơi, cho ngoại ly như hôm qua.', beats: ['Ngoại bán bánh mì ở góc này ba mươi năm, quen mặt từng viên gạch.', 'Ngoại kể hồi trẻ cũng mơ mở quán, mà lo cho sáu đứa con nên thôi.', 'Hôm nay ngoại dẫn cháu tới khoe: "Quán này của bạn ngoại đó!"', 'Ngoại tặng quán cái phin nhôm cũ. Ngoại nói để nó được làm việc tiếp.'] },
    { id: 'tuan', name: 'Tuấn giao hàng', icon: '🛵', fav: 'milk_coffee', art: { shirt: '#3fae7a', pants: '#2f3a4a', hair: '#2a211f', acc: 'bag' }, say: 'Cho em ly mang đi, khách đang hối!', beats: ['Tuấn chạy 60 đơn một ngày, nhớ hết số nhà trong quận.', 'Tuấn học lớp nấu ăn buổi tối, sợ bạn bè cười nên giấu.', 'Tuấn đem tới mẻ bánh đầu tay. Hơi cháy, mà cả quán ăn sạch.', 'Tuấn đậu vào bếp một nhà hàng. Ngày cuối chạy xe, cậu ấy ghé quán đầu tiên.'] },
    { id: 'linh', name: 'Linh kế toán', icon: '🧾', fav: 'latte', art: { shirt: '#dfe8f2', pants: '#3c3f52', hair: '#33261f', acc: 'long' }, say: 'Cuối tháng rồi, pha giúp em đậm đậm.', beats: ['Linh làm kế toán, mỗi cuối tháng uống gấp đôi.', 'Linh vẽ truyện tranh mỗi trưa, nhân vật chính giống sếp y hệt.', 'Truyện của Linh được 40 nghìn lượt đọc. Sếp cũng đọc, chưa nhận ra mình.', 'Linh in tập truyện đầu tiên. Quán của bạn nằm ở trang mở đầu.'] },
    { id: 'chutu', name: 'Chú Tư xe ôm', icon: '🧢', fav: 'bac_xiu', art: { shirt: '#5b7fa6', pants: '#5a4632', hair: '#6a6470', acc: '' }, say: 'Bạc xỉu nhiều sữa, chú đang vui.', beats: ['Chú Tư đậu xe trước quán, kiêm luôn bảo vệ miễn phí.', 'Chú biết mọi con hẻm, và mọi chuyện trong hẻm.', 'Chú chở một bà bầu đi sinh lúc nửa đêm. Em bé được đặt tên Tư.', 'Chú dán số điện thoại quán lên xe: "Uống xong gọi, chú chở về."'] },
    { id: 'my', name: 'Bé My lớp 5', icon: '🎀', fav: 'smoothie', art: { shirt: '#ffb7c8', pants: '#5b57c9', hair: '#2a211f', acc: 'bag' }, say: 'Cô chú ơi, con chờ mẹ ở đây được không?', beats: ['My ngồi làm bài chờ mẹ tan ca, luôn chọn bàn gần cửa.', 'My chấm điểm từng món nước vào sổ. Nước lọc được 3 điểm.', 'My vẽ tặng quán một bức tranh. Con mèo trong tranh to hơn cả quán.', 'My được giải kể chuyện cấp quận. Chuyện kể về quán của bạn.'] },
    { id: 'kien', name: 'Kiên lập trình', icon: '💻', fav: 'espresso', art: { shirt: '#3a3550', pants: '#2a2733', hair: '#1f1b24', acc: 'phone' }, say: 'Còn đúng một lỗi nữa là em về.', beats: ['Kiên nói "còn một lỗi nữa" từ hôm thứ Hai.', 'Kiên đang làm ứng dụng nhắc ba mẹ uống thuốc.', 'Ba Kiên là người dùng đầu tiên, và cũng là người chê nhiều nhất.', 'Ứng dụng có 10 nghìn người dùng. Kiên vẫn nói còn đúng một lỗi.'] },
    { id: 'colan', name: 'Cô Lan dạy nhạc', icon: '🎼', fav: 'tra_sen', art: { shirt: '#b8374a', pants: '#f0e6d8', hair: '#4a2f28', acc: 'beret' }, say: 'Trà sen nhé, cô giữ giọng.', beats: ['Cô Lan nghe tiếng máy pha mà đoán được nốt.', 'Cô từng đi hát phòng trà, có lần quên lời và cả khán phòng hát giùm.', 'Cô dạy cả quán hát một bài bè. Chú Tư hát lạc tông rất tự tin.', 'Cô mở đêm nhạc nhỏ ở quán, mời lại những người năm xưa.'] },
    { id: 'bao', name: 'Bảo và Vy', icon: '💑', fav: 'matcha', art: { shirt: '#f08aa4', pants: '#fbe4ea', hair: '#5a2f28', acc: 'long' }, say: 'Hai đứa em một ly, hai ống hút.', beats: ['Hai bạn gặp nhau ở quán này vì lấy nhầm ly của nhau.', 'Hai bạn cãi nhau vì một người thích ít đá. Ngồi hai bàn, uống cùng món.', 'Bảo nhờ quán giấu chiếc nhẫn dưới đế ly. Cả quán nín thở.', 'Vy gật đầu! Thiệp cưới in hình ly nước của quán.'] },
    { id: 'john', name: 'John dạy Anh văn', icon: '🎒', fav: 'ca_phe_trung', art: { shirt: '#f2a541', pants: '#5d7ea6', hair: '#d9a04b', acc: '' }, say: 'Một cà phê trứng. Tôi nói đúng không?', beats: ['John học tiếng Việt qua thực đơn của quán.', 'John gọi "một con cà phê". Không ai nỡ sửa.', 'John thắng cô bán rau khi trả giá, rồi áy náy quay lại trả thêm.', 'John ở lại thêm một năm. Anh nói lý do là cà phê trứng, và cô bán rau.'] },
    { id: 'hai', name: 'Ông Hải cờ tướng', icon: '♟️', fav: 'tra_tac', art: { shirt: '#e6dcc4', pants: '#4a5a4a', hair: '#c9c4cc', acc: '' }, say: 'Trà tắc, ít đường. Ván này ông phải thắng.', beats: ['Ông Hải chơi cờ một mình, bên nào thắng ông cũng vui.', 'Ông chờ người bạn cũ hẹn đánh nốt ván cờ bỏ dở năm 1989.', 'Một cụ ông lạ bước vào, nhìn bàn cờ và đi một nước. Ông Hải bật khóc.', 'Ván cờ hòa. Hai ông hẹn mai đánh ván khác, ở đúng bàn này.'] }
  ];
  const friend = id => F.find(f => f.id === id), hearts = id => (V.friends[id] || {}).h || 0, level = id => TUNE.hearts.filter(n => hearts(id) >= n).length;

  // Tên tiếng Việt cho đồ trang trí
  const NAME = { doge: 'Chó Shiba vàng', cat: 'Mèo đi lạc', plant: 'Chậu cây xanh', neongirl: 'Bảng neon hồng', fairy: 'Dây đèn đom đóm', miniplant: 'Bộ cây mini', girl: 'Góc hồng', art: 'Tranh treo tường', neon: 'Bảng neon', book: 'Kệ sách', mirror: 'Gương soi', aesthetic: 'Góc tối giản be', minimalist: 'Góc trắng tinh', boho: 'Góc bohemian', kencoffe: 'Xe cà phê trứng', saltcoffee: 'Xe cà phê muối', duriant: 'Xe cà phê sầu riêng', kpop: 'Sân khấu K-Pop', piano: 'Đàn piano', sky: 'Góc ngắm trời', rooftop: 'Quầy bar sân thượng', artwall: 'Tường tranh cà phê', privroom: 'Phòng riêng', petzone: 'Nhà thú cưng', gaming: 'Máy game thùng', japanese: 'Góc Nhật', industrial: 'Góc công xưởng', karaoke: 'Góc karaoke', boardgame: 'Bàn cờ', cowork: 'Góc làm việc', date: 'Ghế hẹn hò', yoga: 'Góc yoga', anime: 'Góc anime', lofig: 'Góc lo-fi', genshin: 'Máy game phiêu lưu', mlbb: 'Máy game đấu đội', instawall: 'Tường chụp ảnh', tiktok: 'Sàn nhảy trend', duriancoffee: 'Xe latte sầu riêng', coconutcoffee: 'Xe cà phê dừa', yuzucoffee: 'Xe cà phê yuzu', rose: 'Xe latte hoa hồng', avocado: 'Xe bánh mì bơ', chef: 'Tượng đầu bếp', livemusic: 'Sân khấu nhạc sống', aromatherapy: 'Quầy tinh dầu', rooftopgarden: 'Vườn sân thượng', smartorder: 'Máy gọi món', secretmenu: 'Thực đơn bí mật', goldespresso: 'Xe espresso vàng', diamondseating: 'Ghế kim cương', privatevip: 'Ghế VIP', michelin: 'Cúp ẩm thực', inter: 'Áo đấu xanh đen', real: 'Áo đấu trắng vàng', barca: 'Áo đấu xanh đỏ', psg: 'Áo đấu xanh than', vnm: 'Áo đội tuyển Việt Nam', ucl: 'Cúp bạc châu Âu', worldcup: 'Cúp vàng thế giới', taylor: 'Sân khấu acoustic', netflix: 'Góc xem phim', helipad: 'Bãi đáp trực thăng', infinity: 'Hồ bơi vô cực', smarthome: 'Bảng điều khiển thông minh', jazz: 'Sân khấu jazz', dj: 'Bàn DJ' };
  TRENDS.concat(G.trendItems).forEach(t => { const n = NAME[String(t.id).replace(/^t_/, '')]; if (n) t.name = n; });

  // ── 2. Khách quen ghé quán ─────────────────────────────────
  const makeOrder = window.generateOrder;
  window.generateOrder = function () {
    const o = makeOrder(); if (G.lv < 2 || Math.random() > TUNE.friendChance) return o;
    const l = F.filter(f => !G.orders.some(q => q.customer && q.customer.friend === f.id) && day() - ((V.friends[f.id] || {}).day == null ? -99 : V.friends[f.id].day) >= TUNE.friendGapDays); if (!l.length) return o;
    const f = any(l), m = G.unlockedMenu.includes(f.fav) && MENU.find(q => q.id === f.fav); V.friends[f.id] = Object.assign({ h: 0, beat: 0 }, V.friends[f.id], { day: day() });
    if (m && m.id !== o.menuId) { const old = MENU.find(q => q.id === o.menuId), ratio = old ? o.price / Math.max(1, (old.price[0] + old.price[1]) / 2) : 1; Object.assign(o, { menuId: m.id, name: m.name, icon: m.icon, cost: m.cost, price: Math.round((m.price[0] + m.price[1]) / 2 * ratio) }); }
    o.customer = { name: f.name, icon: f.icon, look: 'Regular Customer', friend: f.id, art: f.art }; o.patience = o.timeLeft = Math.round(o.patience * 1.25); return o;
  };
  function love(id, n, oid) {
    const f = friend(id), q = V.friends[id] = Object.assign({ h: 0, beat: 0, day: day() }, V.friends[id]), was = level(id); q.h += n; if (oid) S.float(oid, '+' + n + ' tim');
    const now = level(id); if (now <= was) return; q.beat = now; const gift = Math.round(C.income() * (0.5 + now * 0.5)); G.coins += gift; if (now === TUNE.hearts.length) C.state.stars += 2;
    sfx('levelUp'); setTimeout(() => story(f, now, gift), 900);
  }
  function story(f, n, gift) { open(`<div class="fr">${face(f)}<div><h2>${esc(f.name)}</h2><p class="hs">${hs(f.id)}</p></div></div><p class="bt">${esc(f.beats[n - 1])}</p><p class="soft">+${num(gift)}₫${n === TUNE.hearts.length ? ' và 2 sao thương hiệu' : ''}</p>`, [['Thương quá!', () => {}]]); }
  const hs = id => { const l = level(id); return TUNE.hearts.map((n, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('') + `<span>${l < TUNE.hearts.length ? hearts(id) + '/' + TUNE.hearts[l] + ' tim' : 'Tri kỷ'}</span>`; };
  function face(f) { const a = f.art; return `<svg class="fc" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="32" fill="#cfe3da"/>${a.acc === 'long' ? `<path d="M15 26q0-16 17-16t17 16v24H15z" fill="${a.hair}"/>` : ''}<path d="M8 64q2-20 24-20t24 20z" fill="${a.shirt}"/><circle cx="32" cy="29" r="14" fill="#edc096"/><path d="M17 30q-1-18 15-18t15 18q-5-10-15-10T17 30z" fill="${a.hair}"/>${a.acc === 'beret' ? '<ellipse cx="30" cy="14" rx="17" ry="6" fill="#b8374a"/>' : ''}<circle cx="27" cy="31" r="1.8" fill="#3a2430"/><circle cx="37" cy="31" r="1.8" fill="#3a2430"/><path d="M27 36q5 4 10 0" stroke="#3a2430" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>`; }

  // ── 3. Thẻ khách: phục vụ, hỏi thăm, mời bánh ──────────────
  const cv = $('cafe-canvas'), stage = Object.assign(document.createElement('div'), { id: 'stage18' }); cv.before(stage); stage.append(cv);
  const tools = Object.assign(document.createElement('div'), { id: 'tools18' }); stage.append(tools);
  const card = Object.assign(document.createElement('section'), { id: 'guest18' }); card.hidden = true; card.setAttribute('aria-live', 'polite'); stage.append(card);
  let who = null, drawn = '';
  const order = id => G.orders.find(o => o.id === id), treatCost = () => Math.max(6, Math.round(C.income() * TUNE.treatMinutes));
  const kind = o => { const raw = o.customer.look || o.customer.name; return TALK[raw] ? raw : 'Regular Customer'; };
  let seen = null;
  function show() {
    const o = who != null && order(who); if ((o ? who : null) !== seen) { seen = o ? who : null; S.focus(seen); } else if (o && S.moving(who)) S.focus(who);   /* khách còn đang đi thì máy quay đi theo */
    if (!o) { if (who != null || !card.hidden) { who = null; card.hidden = true; drawn = ''; } return; }
    const f = o.customer.friend && friend(o.customer.friend), k = Math.max(0, o.timeLeft / o.patience), h = `<div class="tp"><b>${esc(o.customer.icon)} ${esc(o.customer.name)}</b><span>${esc(o.name)}, ${num(o.price)}₫</span><button data-g="x" aria-label="Đóng">×</button></div>${f ? `<p class="hs">${hs(f.id)}</p>` : ''}<div class="pt"><i></i></div><div class="bs"><button data-g="serve">Phục vụ</button><button data-g="talk" ${o.talked ? 'disabled' : ''}>${o.talked ? 'Đã hỏi thăm' : 'Hỏi thăm'}</button><button data-g="treat" ${o.treated || G.coins < treatCost() ? 'disabled' : ''}>${o.treated ? 'Đã mời bánh' : 'Mời bánh ' + num(treatCost()) + '₫'}</button></div>`;
    card.hidden = false; if (h !== drawn) { drawn = h; card.innerHTML = h; } const bar = card.querySelector('.pt i'); bar.style.width = k * 100 + '%'; bar.className = k < 0.3 ? 'low' : k < 0.6 ? 'mid' : '';
  }
  const calm = (o, k) => { o.timeLeft = Math.min(o.patience, o.timeLeft + o.patience * k); };
  function talkTo(o) {
    if (o.talked) return; o.talked = true; const f = o.customer.friend && friend(o.customer.friend); calm(o, TUNE.talkPatience); S.say(o.id, f ? (o.menuId === f.fav && !o.customer.greeted ? f.say : level(f.id) ? f.beats[level(f.id) - 1] : any(ANY)) : Math.random() < 0.8 ? any(TALK[kind(o)]) : any(ANY), 4); sfx('click'); if (f) love(f.id, 1, o.id); show();
  }
  function treat(o) { const c = treatCost(); if (o.treated || G.coins < c) return; G.coins -= c; G.totalExpenses += c; o.treated = true; calm(o, 1); o.tip = Math.round(o.tip + c * 0.7 + 4); G.rep = Math.min(CONFIG.maxRep, G.rep + 1); S.float(o.id, 'Cảm ơn!'); sfx('buy'); const f = o.customer.friend; if (f) love(f, 1, o.id); show(); updateUI(); }
  card.addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (!b) return; const g = b.dataset.g, o = order(who); if (g === 'x' || !o) { who = null; return show(); } if (g === 'talk') talkTo(o); else if (g === 'treat') treat(o); else { who = null; show(); serveOrder(G.orders.indexOf(o)); } });
  // tự tay pha cho khách quen thì được thêm tim
  const serve = window.serveOrder;
  window.serveOrder = function (i) { const o = G.orders[i]; const r = serve.apply(this, arguments); if (o && o.customer && o.customer.friend && !G.orders.includes(o)) love(o.customer.friend, o.menuId === friend(o.customer.friend).fav ? 2 : 1, o.id); return r; };

  // ── 4. Những thứ khác bấm được trong quán ──────────────────
  let petAt = 0; const STAFFTALK = ['Dạ, em làm liền!', 'Hôm nay khách dễ thương ghê.', 'Anh chị khen là em pha ngon gấp đôi!', 'Xong ca này em xin ly trà đá nha.'];
  const on = (n, f) => document.addEventListener(n, e => { if (e.detail) f(e.detail); });
  on('cafe:guest', d => { const o = order(d.id); if (o) { who = who === d.id ? null : d.id; sfx('click'); show(); } else if (d.state === 'happy' || d.state === 'visit') S.say(d.id, any(['Ngon quá trời!', 'Mai mình rủ bạn tới nữa.', 'Uống xong tỉnh cả người.', 'Chỗ này chill ghê.', 'Cho mình xin công thức được không?'])); });
  on('cafe:staff', d => { const s = G.staff[d.i]; if (!s) return; const k = s.id + s.hired; if (V.praise[k] === day()) return S.say('staff:' + d.i, 'Dạ em nhận lời khen hôm nay rồi!'); V.praise = Object.fromEntries(Object.entries(V.praise).filter(e => e[1] === day())); V.praise[k] = day(); s.mood = Math.min(100, s.mood + TUNE.praiseMood); S.say('staff:' + d.i, any(STAFFTALK)); sfx('click'); });
  on('cafe:pet', d => { S.say(d.item, d.item === 't_cat' ? 'Meo… (cho gãi cằm thêm chút)' : 'Gâu! (đuôi quay như chong chóng)'); if (Date.now() - petAt > TUNE.petGap * 1000) { petAt = Date.now(); G.orders.forEach(o => calm(o, 0.08)); } });
  on('cafe:item', d => { const t = trend(d.item); if (t) S.say(d.item, t.name); });
  let admireAt = 0;
  on('cafe:admire', d => { V.admired++; if (Date.now() - admireAt < 1500) return; admireAt = Date.now(); const t = Math.max(1, Math.round(d.price * TUNE.admireTip * (1 + harmony() * 2))); G.coins += t; G.totalTips += t; V.tips += t; S.float(d.id, '+' + num(t) + '₫'); });

  // ── 5. Sắp xếp đồ ──────────────────────────────────────────
  const ZONES = { show: 'Mặt tiền', lounge: 'Góc ngồi chơi', stage: 'Sân khấu', play: 'Góc giải trí', trophy: 'Góc thành tích', green: 'Góc xanh' }, trend = id => TRENDS.find(t => t.id === id);
  const saved = v => V.place[v] || {};
  /** Độ hài hòa 0..1: bao nhiêu phần đồ đứng đúng khu. Khách kiên nhẫn hơn và tip nhiều hơn khi ngắm đồ. */
  function harmony() { const r = S.room(), on2 = r.placed.map((id, i) => id && [id, r.slots[i][2]]).filter(Boolean); if (!on2.length) return 0; return on2.filter(x => S.zoneOf(x[0]) === x[1]).length / on2.length * Math.min(1, on2.length / 6); }
  const orderNow = window.generateOrder; window.generateOrder = function () { const o = orderNow(), k = 1 + harmony() * TUNE.harmonyMax; o.patience = o.timeLeft = Math.round(o.patience * k); return o; };
  let editing = false, was = false;
  const bar = Object.assign(document.createElement('div'), { id: 'edit18' }); bar.hidden = true; stage.after(bar);
  const dlg = Object.assign(document.createElement('dialog'), { id: 'room18' }); document.body.append(dlg);
  function open(html, buttons) { dlg.innerHTML = html + `<div class="row">${buttons.map((b, i) => `<button class="btn" data-b="${i}">${esc(b[0])}</button>`).join('')}</div>`; dlg.onclick = e => { const b = e.target.closest('[data-b]'); if (!b) return; dlg.close(); buttons[+b.dataset.b][1](); }; if (!dlg.open) dlg.showModal(); }
  function edit(v) { if (v === editing) return; editing = v; if (v) { was = gamePaused; gamePaused = true; who = null; show(); S.play(); } else gamePaused = was; S.edit(v); document.body.classList.toggle('editing18', v); tool(); paint(); }
  function paint() { bar.hidden = !editing; if (!editing) return; const r = S.room(), n = r.placed.filter(Boolean).length; bar.innerHTML = `<div class="hm"><b>Hài hòa ${Math.round(harmony() * 100)}%</b><div><i style="width:${harmony() * 100}%"></i></div><small>Đặt đồ đúng khu, khách kiên nhẫn hơn và tip thêm khi ghé ngắm. Đang bày ${n}/${r.slots.length}, trong kho ${r.stored.length}.</small></div><div class="lg">${Object.keys(ZONES).map(z => `<span><i style="background:${S.ZONE_COL[z]}"></i>${ZONES[z]}</span>`).join('')}</div><div class="row"><button class="btn purple" data-e="auto">Tự sắp xếp</button><button class="btn" data-e="done">Xong</button></div>`; }
  bar.addEventListener('click', e => { const b = e.target.closest('[data-e]'); if (!b) return; if (b.dataset.e === 'auto') { delete V.place[G.venueLevel || 0]; setTimeout(paint, 80); } else { edit(false); saveGame(); } });
  const pics = {}; function pic(id) { if (!pics[id]) { const c = document.createElement('canvas'); c.width = c.height = 112; let ok = false; try { ok = S.thumb(c.getContext('2d'), id, 112, 112); } catch (e) { /* không có hình riêng */ } pics[id] = ok ? c.toDataURL() : 'none'; } const t = trend(id); return pics[id] === 'none' ? `<em>${esc(t ? t.icon : '✨')}</em>` : `<img alt="" src="${pics[id]}">`; }
  on('cafe:slot', d => {
    const r = S.room(), ids = G.trendItems.map(t => t.id).filter(id => r.placed.includes(id) || r.stored.includes(id)), fit = ids.filter(id => S.zoneOf(id) === d.zone), rest = ids.filter(id => !fit.includes(id));
    const cell = id => `<button class="it" data-it="${esc(id)}" aria-pressed="${id === d.item}">${pic(id)}<span>${esc((trend(id) || {}).name || id)}</span>${r.placed.includes(id) && id !== d.item ? '<small>đang bày</small>' : ''}</button>`;
    dlg.innerHTML = `<h2>${ZONES[d.zone]}</h2>${ids.length ? '' : '<p>Bạn chưa có món nào để bày. Ghé Nâng cấp, mục Trang trí để sắm đồ.</p>'}${fit.length ? `<h3>Hợp chỗ này</h3><div class="its">${fit.map(cell).join('')}</div>` : ''}${rest.length ? `<h3>Món khác</h3><div class="its">${rest.map(cell).join('')}</div>` : ''}<div class="row">${d.item ? '<button class="btn purple" data-it="">Cất vào kho</button>' : ''}<button class="btn" data-it="!">Thôi</button></div>`;
    dlg.onclick = e => { const b = e.target.closest('[data-it]'); if (!b) return; dlg.close(); const id = b.dataset.it; if (id === '!' || id === d.item) return; const now = S.room(), p = V.place[G.venueLevel || 0] = {}; now.placed.forEach((q, i) => { p[i] = q || ''; }); const from = now.placed.indexOf(id); if (id && from >= 0) p[from] = now.placed[d.slot] || ''; p[d.slot] = id; sfx('buy'); setTimeout(paint, 80); };
    dlg.showModal();
  });
  // món mới mua: nếu đã tự xếp mà còn chỗ trống thì nhường chỗ trống đầu tiên
  let owned = G.trendItems.length;
  function newItems() { if (G.trendItems.length === owned) return; const more = G.trendItems.length > owned; owned = G.trendItems.length; const p = V.place[G.venueLevel || 0]; if (!more || !p) return; const id = G.trendItems[owned - 1].id, slots = S.room().slots, k = slots.findIndex((s, i) => p[i] === '' && s[2] === S.zoneOf(id)), j = k >= 0 ? k : slots.findIndex((s, i) => p[i] === ''); if (j >= 0) delete p[j]; }

  function tool() { const z = S.camera() > 1.05, h = editing ? '' : `<button data-t="zoom" aria-label="${z ? 'Thu nhỏ' : 'Phóng to'}"><svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21M7.5 10.5h6${z ? '' : 'M10.5 7.5v6'}"/></svg></button><button data-t="edit" aria-label="Sắp xếp đồ"><svg viewBox="0 0 24 24"><path d="M4 11V7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4M3 12a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v5H3zM6 17v2M18 17v2"/></svg></button>`; if (tools.dataset.h !== h) { tools.dataset.h = h; tools.innerHTML = h; } }
  tools.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; if (b.dataset.t === 'edit') edit(true); else S.zoom(S.camera() > 1.05 ? 1 : 1.35 + 0.22 * (G.venueLevel || 0)); setTimeout(tool, 30); });
  on('cafe:zoom', () => tool());

  // ── 6. Sổ khách quen và thẻ "Mở quán" có hình ──────────────
  const panel = Object.assign(document.createElement('div'), { id: 'panel-friends' }); panel.style.display = 'none'; $('content').append(panel); TAB_TO_GROUP.friends = 'orders';
  function book() { const met = F.filter(f => V.friends[f.id]); panel.innerHTML = `<section class="hero18"><h3>${met.length ? `Quen ${met.length}/${F.length} người` : 'Chưa quen ai'}</h3><p>Bấm vào khách có vòng vàng để hỏi thăm, mời bánh, hoặc tự tay pha món họ thích. Đủ tim là nghe được chuyện của họ.</p></section>${F.map(f => { const m = V.friends[f.id], l = level(f.id), d = MENU.find(q => q.id === f.fav); return m ? `<div class="card f18">${face(f)}<div><strong>${esc(f.name)}</strong><p class="hs">${hs(f.id)}</p><small>Thích ${esc(d ? d.name : '')}${G.unlockedMenu.includes(f.fav) ? '' : ' (chưa có trong thực đơn)'}</small>${f.beats.slice(0, l).map(b => `<p class="bt">${esc(b)}</p>`).join('')}</div></div>` : ''; }).join('')}${met.length < F.length ? `<p class="soft17">Còn ${F.length - met.length} người chưa ghé quán.</p>` : ''}`; }
  const shots = {}; const shot = v => shots[v] || (shots[v] = S.preview(v, 560, ['t_cat', 't_date', 't_boardgame', 't_jazz', 't_kencoffe', 't_rose', 't_instawall', 't_japanese', 't_gaming', 't_plant', 't_worldcup', 't_book', 't_avocado']));
  const SELL = ['Quán nhỏ ven đường, gạch bông, ghế nhựa', 'Sàn đá, thêm góc sofa và hai khung kính', 'Đài phun nước, tường cây, bàn bốn người', 'Sàn gỗ bên hồ, cây cổ thụ giữa quán'];
  window.renderExpand = function () { const el = $('panel-expand'); if (!el) return; const now = G.venueLevel || 0; el.innerHTML = '<h3>Mở rộng quán</h3>' + VENUE_TYPES.map((v, i) => { const r = S.ROOMS[i], seats = r.tables.reduce((a, t) => a + t[2], 0); return `<div class="card v18 ${i === now ? 'on' : ''}"><img alt="${esc(v.name)}" src="${shot(i)}"><div class="bd"><strong>${esc(v.name)}</strong><small>${SELL[i]}</small><p>${r.n * r.n} ô sàn, ${seats} ghế, ${r.slots.length} chỗ bày đồ, nhận ${v.maxOrders} khách</p><small>Doanh thu +${Math.round((v.bonusRevenue - 1) * 100)}%, tiền nhà thêm ${num(v.bonusRent)}₫ mỗi 90 giây</small>${i === now ? '<span class="ok">Quán hiện tại</span>' : i < now ? '<span class="ok">Đã qua</span>' : i === now + 1 ? `<button class="btn" onclick="upgradeVenue()" ${G.coins < v.cost ? 'disabled' : ''}>Mở với ${num(v.cost)}₫</button>` : '<span class="ok">Mở quán trước đó đã</span>'}</div></div>`; }).join(''); };

  // ── 7. Nối vào game ────────────────────────────────────────
  const ui = window.updateUI; let tab = '', key = '';
  window.updateUI = function () { ui.apply(this, arguments); show(); newItems(); if (G.tab !== tab) { if (editing) edit(false); tab = G.tab; key = ''; } const k = G.tab === 'friends' ? JSON.stringify(V.friends) : G.tab === 'expand' ? [G.venueLevel, G.coins >= (VENUE_TYPES[(G.venueLevel || 0) + 1] || { cost: 9e9 }).cost].join() : ''; if (k !== key) { key = k; if (G.tab === 'friends') book(); if (G.tab === 'expand') window.renderExpand(); } };
  setInterval(() => { if (!gamePaused) { const o = who != null && order(who); if (o) o.timeLeft = Math.min(o.patience, o.timeLeft + 250); show(); } tool(); }, 250);      // đang nói chuyện thì khách không sốt ruột
  window.TrendyRoom = { keep: o => o.id === who || !!(o.customer && o.customer.friend && o.timeLeft > o.patience * 0.45), saved, harmony, edit, state: V, F, TUNE, love, open: id => { who = id; show(); } }; tool();
})();
