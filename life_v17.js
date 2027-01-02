/* life_v17.js: giao diện chế độ "30 ngày sống sót". Phép tính nằm ở life_rules_v17.js.
   Chạy riêng, không đụng tới quán chính. Lưu ở localStorage 'trendyCafeLife'. */
(function () {
  'use strict';
  const L = window.LifeRules, KEY = 'trendyCafeLife'; if (!L) return;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const k = n => Math.round(n).toLocaleString('vi-VN') + 'k', tr = n => { const v = n / 1000; return (Math.abs(v) >= 100 ? Math.round(v) : Math.round(v * 10) / 10).toLocaleString('vi-VN') + ' triệu'; };
  let D = { run: null, best: 0, plays: 0, wins: 0, name: '' }, step = 'pick', draft = { loc: '', decor: '', gear: '', loan: false }, last = null, said = '', wasPaused = false, auto = false;
  try { D = Object.assign(D, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* chế độ riêng tư: chỉ chơi, không lưu */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) { /* bỏ qua */ } };
  const el = document.createElement('dialog'); el.id = 'life17'; el.setAttribute('aria-label', '30 ngày sống sót'); document.body.append(el);

  // ── Hình mặt tiền quán, đổi theo mặt bằng, trang trí, thời tiết và lượng khách ──
  const PAL = { hem: ['#e7c26a', '#3d7a5b', '#c98f4e'], truong: ['#8cc3c9', '#d8452f', '#4d8f97'], vp: ['#c9ced9', '#2f4f86', '#7e8aa3'], tt: ['#f2b7a0', '#8a2f4f', '#c97a63'] };
  const COATS = ['#d8452f', '#2f7f95', '#e0a63c', '#5b57c9', '#3fae7a', '#b83a74', '#f2e3c4', '#7a5f62', '#4f6296'], SKIN = ['#f3c9a0', '#d9a273', '#a9714b'], HAIR = ['#3a2430', '#20181f', '#6b3f2a'];
  function person(x, y, i, flip) { const c = COATS[i % 9], s = SKIN[i % 3], h = HAIR[(i * 2) % 3]; return `<g transform="translate(${x} ${y}) scale(${flip ? -1 : 1} 1)"><ellipse cy="1" rx="9" ry="2.6" fill="#000" opacity=".16"/><path d="M-5-10h4V0h-4zM1-10h4V0H1z" fill="#3a3550"/><path d="M-8-26q8-6 16 0l1 18h-18z" fill="${c}"/><circle cy="-33" r="7.5" fill="${s}"/><path d="M-8-33q0-9 8-9t8 9q-4-5-8-4t-8 4z" fill="${h}"/>${i % 2 ? '<path d="M7-20h5v8H8z" fill="#fff6e2"/><path d="M7-21h6v2H7z" fill="#8a4b2a"/>' : ''}</g>`; }
  function art(s, o = {}) {
    const P = PAL[s.loc] || PAL.hem, sky = o.sky || s.sky || 'nang', rain = sky === 'mua', dusk = o.dusk, dead = o.dead, n = dead ? 0 : Math.min(9, Math.round((o.cups == null ? 20 : o.cups) / 15));
    const top = dusk ? '#3d3a6b' : rain ? '#7f93a8' : sky === 'nong' ? '#ffcf7a' : sky === 'may' ? '#b9d3df' : '#8fd0e4', low = dusk ? '#e08a6a' : rain ? '#b7c3cc' : '#fdeec9', lit = dusk ? '#ffe08a' : '#dff0ee';
    const tall = s.loc === 'tt' ? [60, 96, 78, 110] : s.loc === 'vp' ? [104, 72, 118, 84] : s.loc === 'truong' ? [50, 44, 64, 40] : [34, 46, 30, 40];
    let g = `<defs><linearGradient id="sk" x2="0" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${low}"/></linearGradient></defs><rect width="390" height="200" fill="url(#sk)"/>`;
    if (!rain) g += dusk ? '<circle cx="334" cy="34" r="12" fill="#fff3cf"/>' : sky === 'may' ? '' : `<circle cx="334" cy="36" r="${sky === 'nong' ? 21 : 15}" fill="#fff0b8"/>`;
    if (rain || sky === 'may') g += `<g fill="#fff" opacity="${rain ? 0.55 : 0.85}"><ellipse cx="70" cy="28" rx="34" ry="11"/><ellipse cx="94" cy="21" rx="22" ry="11"/><ellipse cx="316" cy="36" rx="38" ry="12"/></g>`;
    [[0, 62], [58, 50], [286, 54], [336, 56]].forEach(([x, w], i) => { const h = tall[i]; g += `<rect x="${x}" y="${164 - h}" width="${w}" height="${h}" fill="${dusk ? '#4b4470' : P[2]}" opacity=".6"/>`; for (let a = 0; a < Math.floor(h / 20); a++) for (let b = 0; b < 3; b++) g += `<rect x="${x + 8 + b * (w - 14) / 3}" y="${172 - h + a * 19}" width="8" height="9" rx="1" fill="${dusk && (a + b + i) % 2 ? '#ffd98a' : '#fff'}" opacity="${dusk ? 0.9 : 0.35}"/>`; });
    g += `<rect y="162" width="390" height="38" fill="${dusk ? '#6c5c74' : '#cdb89a'}"/><path d="M0 162h390v5H0z" fill="#fff" opacity=".25"/>`;
    g += `<rect x="98" y="48" width="194" height="116" rx="3" fill="${P[0]}"/><rect x="98" y="48" width="194" height="7" fill="${P[1]}"/>`;
    if (dead) { g += '<rect x="110" y="88" width="170" height="76" fill="#8d8f98"/>'; for (let y = 94; y < 164; y += 7) g += `<path d="M110 ${y}h170" stroke="#747680" stroke-width="1.5"/>`; g += '<g transform="rotate(-4 195 122)"><rect x="134" y="102" width="122" height="38" rx="3" fill="#fff6e2"/><text x="195" y="121" text-anchor="middle" font-family="\'Baloo 2\',Arial,sans-serif" font-weight="800" font-size="17" fill="#d8452f">SANG QUÁN</text><text x="195" y="134" text-anchor="middle" font-family="\'Baloo 2\',Arial,sans-serif" font-weight="700" font-size="9.5" fill="#3a2430">còn nguyên máy pha</text></g>'; }
    else {
      g += `<rect x="112" y="96" width="98" height="52" rx="2" fill="${lit}"/><path d="M161 96v52M112 122h98" stroke="${P[1]}" stroke-width="3"/><rect x="112" y="96" width="98" height="52" rx="2" fill="none" stroke="${P[1]}" stroke-width="4"/><rect x="224" y="92" width="48" height="72" rx="2" fill="${P[1]}"/><rect x="230" y="98" width="36" height="42" fill="${lit}"/><circle cx="262" cy="148" r="2.5" fill="#f0b94e"/><path d="M122 148h80v-8h-80z" fill="#8a5a36"/><path d="M130 140h7v-8h-7zM146 140h7v-11h-7zM166 140h7v-9h-7z" fill="#fff6e2"/>`;
      for (let i = 0; i < 10; i++) g += `<path d="M${102 + i * 18.6} 78h18.6v13q-9.3 8-18.6 0z" fill="${i % 2 ? '#fff6e2' : P[1]}"/>`; g += '<rect x="99" y="75" width="192" height="5" fill="#000" opacity=".14"/>';
      if (s.decor !== 'gon') { for (let i = 0; i < 9; i++) g += `<circle cx="${108 + i * 22}" cy="${62 + (i % 2) * 5 + 34}" r="2.6" fill="${['#ffd45e', '#ff8a5c', '#7fd6c2'][i % 3]}"/>`; g += `<path d="M84 164v-16h16v16z" fill="#c9713d"/><path d="M92 150q-16-12-10-24 9 6 10 16 1-12 11-15 3 13-11 23z" fill="#2f8a57"/>`; }
      if (s.decor === 'ao') g += '<path d="M292 164v-18h17v18z" fill="#c9713d"/><g fill="#f08aa4"><circle cx="294" cy="130" r="10"/><circle cx="308" cy="124" r="11"/><circle cx="302" cy="138" r="10"/></g><path d="M104 54q20-22 46-8t44-4 48 6 46 4l-2 8H104z" fill="#f7a8bb"/><path d="M112 52q24-14 44-4t48-4 76 6" stroke="#5f9b5a" stroke-width="3" fill="none"/>';
    }
    const nm = [...(s.name || 'Quán Nhỏ')].slice(0, 16).join(''); g += `<rect x="122" y="55" width="146" height="21" rx="4" fill="${dead ? '#a99f96' : '#fff6e2'}"/><text x="195" y="71" text-anchor="middle" font-family="\'Baloo 2\',Arial,sans-serif" font-weight="800" font-size="15" fill="${P[1]}">${esc(nm)}</text>`;
    const XS = [60, 318, 42, 340, 82, 296, 24, 362, 104]; for (let i = 0; i < n; i++) g += person(XS[i], 178 + (i % 3) * 6, i + (s.day || 0), i % 2);
    if (rain) { for (let i = 0; i < 46; i++) { const x = (i * 53) % 400, y = (i * 37) % 190; g += `<path d="M${x} ${y}l-4 12" stroke="#eaf4fa" stroke-width="1.4" opacity=".7"/>`; } g += '<ellipse cx="200" cy="188" rx="60" ry="5" fill="#a9c6d6" opacity=".6"/>'; }
    return `<svg viewBox="0 0 390 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Mặt tiền quán">${g}</svg>`.replace(/(\.\d)00\b/g, '$1');
  }
  function line(h, w = 330, H = 54) { const max = Math.max(...h, 1), min = Math.min(0, ...h), X = i => 4 + i / L.DAYS * (w - 8), Y = v => 4 + (max - v) / (max - min) * (H - 8), pts = h.map((v, i) => `${X(i).toFixed(1)} ${Y(v).toFixed(1)}`); return `<svg class="ln" viewBox="0 0 ${w} ${H}" aria-hidden="true"><path d="M4 ${Y(0)}H${w - 4}" stroke="#d8452f" stroke-width="1.5" stroke-dasharray="4 4"/><path d="M${pts.join('L')}" fill="none" stroke="#1f5a52" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${X(h.length - 1)}" cy="${Y(h[h.length - 1])}" r="5" fill="#1f5a52"/></svg>`; }

  const btn = (d, t, cls, off) => `<button class="lb ${cls || ''}" data-l="${d}" ${off ? 'disabled' : ''}>${t}</button>`;
  const stepper = (key, label, val, hint) => `<div class="stp"><div><b>${label}</b>${hint ? `<small>${hint}</small>` : ''}</div><div class="ct">${btn(key + ':-1', '−', 'sq')}<output>${val}</output>${btn(key + ':1', '+', 'sq')}</div></div>`;
  const seg = (key, list, on) => `<div class="sg">${list.map((t, i) => `<button data-l="${key}:${i}" aria-pressed="${i === on}">${t}</button>`).join('')}</div>`;
  const head = (t, sub) => `<div class="lt"><div><h2>${t}</h2>${sub ? `<p>${sub}</p>` : ''}</div>${btn('close', 'Đóng', 'ghost')}</div>`;
  const wrap = (pic, body, foot) => { el.innerHTML = `<div class="pic">${pic}</div><div class="bd">${body}</div>${foot ? `<div class="ft">${foot}</div>` : ''}`; el.scrollTop = 0; };

  function draw() {
    const s = D.run;
    if (!s) return step === 'pick' ? pickView() : introView();
    if (last) return nightView(s, last);
    if (s.done) return endView(s);
    const e = L.event(s); if (e || said) return eventView(s, e);
    morning(s);
  }
  function introView() {
    wrap(art({ loc: 'hem', decor: 'xinh', name: D.name || 'Quán Của Bạn' }, { cups: 90 }), `${head('30 ngày sống sót')}<p class="big">Bạn nghỉ việc, cầm ${tr(L.CAPITAL)} tiền dành dụm đi mở quán cà phê. Trụ được bao lâu?</p><ul class="how"><li>Chọn mặt bằng, trang trí, máy pha. Mỗi thứ đều ăn vào vốn.</li><li>Mỗi sáng đặt giá, chuẩn bị nguyên liệu, gọi người làm.</li><li>Mỗi tối xem tiền vào, tiền ra. Hết tiền là đóng cửa.</li></ul>${D.plays ? `<p class="rec">Kỷ lục ${D.best} ngày. Đã mở ${D.plays} quán, trụ được ${D.wins}.</p>` : ''}<p class="note">Số liệu là mô phỏng để chơi cho vui, không phải lời khuyên kinh doanh.</p>`, btn('begin', 'Mở quán'));
  }
  function pickView() {
    const o = draft, fund = L.CAPITAL + (o.loan ? L.LOAN : 0), cost = (o.loc ? L.by(L.LOC, o.loc).rent * 4 : 0) + (o.decor ? L.by(L.DECOR, o.decor).cost : 0) + (o.gear ? L.by(L.GEAR, o.gear).cost : 0) + L.KIT, left = fund - cost, ok = o.loc && o.decor && o.gear && left > 0;
    const row = (key, list, sub) => list.map(x => `<button class="op" data-l="set:${key}:${x.id}" aria-pressed="${o[key] === x.id}"><b>${x.name}</b><span>${sub(x)}</span><small>${x.note}</small></button>`).join('');
    wrap(art({ loc: o.loc || 'hem', decor: o.decor || 'gon', name: D.name || 'Quán Của Bạn' }, { cups: 0 }), `${head('Chọn cho kỹ nhé')}
      <label class="nm">Tên quán<input id="lname" maxlength="16" value="${esc(D.name)}" placeholder="Quán Của Bạn" autocomplete="off"></label>
      <h3>Mặt bằng</h3><div class="ops">${row('loc', L.LOC, x => tr(x.rent) + '/tháng')}</div><p class="note">Ký hợp đồng phải cọc 3 tháng và trả trước 1 tháng.</p>
      <h3>Trang trí</h3><div class="ops">${row('decor', L.DECOR, x => tr(x.cost))}</div><h3>Đồ pha chế</h3><div class="ops">${row('gear', L.GEAR, x => tr(x.cost))}</div>
      <h3>Tiền</h3><button class="op wide" data-l="loan" aria-pressed="${o.loan}"><b>Vay thêm ${tr(L.LOAN)}</b><span>${o.loan ? 'Đang vay' : 'Không vay'}</span><small>Trả góp 3,2 triệu mỗi tuần, quán ế cũng phải trả</small></button>`,
      `<div class="sumr"><span>${ok && left < 25000 ? 'Còn hơi mỏng. Khách quen cần vài tuần mới có.' : 'Đã tính bàn ghế, ly tách, giấy tờ: ' + tr(L.KIT)}</span><b class="${left <= 0 ? 'neg' : ''}">${left <= 0 ? 'Thiếu ' + tr(-left) : 'Còn lại ' + tr(left)}</b></div>${btn('start', 'Ký hợp đồng', '', !ok)}`);
  }
  const bar = s => `<div class="bar"><div><small>Ngày</small><b>${s.day}/${L.DAYS}</b></div><div><small>Tiền mặt</small><b class="${s.cash < 8000 ? 'neg' : ''}">${tr(s.cash)}</b></div><div><small>Tiếng tăm</small><b>${Math.round(s.rep)}/100</b></div>${btn('close', 'Nghỉ', 'ghost')}</div>`;
  function bills(s) { const out = []; for (let d = s.day; d <= Math.min(L.DAYS, s.day + 7); d++) L.billOn(s, d).forEach(b => { const left = b[0] === 'Lương tuần' ? s.owe + s.plan.staff * L.WAGE * (d - s.day + 1) : b[1]; if (left > 0) out.push(`${d === s.day ? 'Tối nay' : 'Ngày ' + d}: ${b[0].toLowerCase()} ${tr(left)}`); }); return out.slice(0, 3); }
  function morning(s) {
    const p = s.plan, f = L.forecast(s), b = bills(s), cap = L.capacity(s);
    wrap(art(s, { cups: 12 }), `${bar(s)}<div class="wx"><b>${L.DOW[s.day % 7]}, ${L.SKY[s.sky].name.toLowerCase()}</b><span>Đoán có ${f[0]} đến ${f[1]} khách. Mai: ${L.SKY[s.next].name.toLowerCase()}.</span></div>
      ${stepper('price', 'Giá một ly', p.price + 'k', 'Nguyên liệu ' + (L.QUALITY[p.quality].cost + (s.cost || 0)) + 'k một ly')}${stepper('prep', 'Chuẩn bị nguyên liệu', p.prep + ' ly', 'Dư thì phải bỏ gần một nửa')}${stepper('staff', 'Người làm', p.staff + ' người', `Cả quán pha được ${cap} ly. Lương ${L.WAGE}k một người`)}
      <div class="stp col"><b>Nguyên liệu</b>${seg('quality', L.QUALITY.map(q => q.name), p.quality)}</div><div class="stp col"><b>Quảng cáo</b>${seg('ads', ['Không', 'Tờ rơi 300k', 'Chạy mạng 900k'], p.ads)}</div><div class="stp col"><b>App giao hàng, thu 30% mỗi đơn</b>${seg('app', ['Tắt', 'Bật'], +p.app)}</div>
      ${s.mods.length ? `<div class="chips">${s.mods.map(m => `<span class="chip">${esc(m.label)}</span>`).join('')}</div>` : ''}${b.length ? `<div class="due"><b>Sắp phải trả</b>${b.map(x => `<span>${x}</span>`).join('')}</div>` : ''}`, `${btn('open', 'Mở cửa')}${btn('auto', 'Chạy tiếp đến khi có chuyện', 'sec')}`);
  }
  function eventView(s, e) { wrap(art(s, { cups: 50 }), e ? `${bar(s)}<div class="ev"><div class="ic">${e.icon}</div><h2>${esc(e.t)}</h2><p>${esc(e.d)}</p></div>` : `${bar(s)}<div class="ev"><p class="big">${esc(said)}</p></div>`, e ? e.o.map((o, i) => btn('ev:' + i, `${esc(o[0])}<small>${o[1] ? 'Tốn ' + k(o[1]) : 'Không tốn tiền'}</small>`, i ? 'sec' : '')).join('') : btn('ok', 'Tiếp tục')); }
  function nightView(s, r) {
    const rows = [['Bán ' + r.cups + ' ly', r.rev], ['Nguyên liệu', -r.mat], ['Đổ bỏ', -r.waste], ['Điện, đá, lặt vặt', -(r.power + r.misc)], ['App và quảng cáo', -(r.app + r.ads)], ['Cơm áo của bạn', -r.live], ...r.bills.map(b => [b[0], -b[1]])].filter(x => x[1]);
    wrap(art({ ...s, day: r.day }, { sky: r.sky, dusk: true, cups: r.cups }), `<div class="lt"><h2>Tối ngày ${r.day}</h2></div>${said ? `<p class="said">${esc(said)}</p>` : ''}<div class="led">${rows.map(x => `<div><span>${x[0]}</span><b class="${x[1] < 0 ? 'neg' : 'pos'}">${x[1] > 0 ? '+' : '−'}${k(Math.abs(x[1]))}</b></div>`).join('')}<div class="tot"><span>Tiền mặt</span><b>${tr(r.cash)}</b></div></div>
      <p class="real ${r.real < 0 ? 'neg' : 'pos'}">Tính cả lương và tiền nhà chia theo ngày, hôm nay ${r.real < 0 ? 'lỗ' : 'lời'} ${k(Math.abs(r.real))}.</p>${r.lost > 5 ? `<p class="note">${r.lost} khách bỏ về vì ${r.why}.</p>` : ''}${line(s.hist)}`, btn('next', s.done ? 'Xem kết quả' : 'Sáng hôm sau'));
  }
  function endView(s) {
    const d = s.done, u = s.sum, out = [['Nguyên liệu', u.mat + u.waste], ['Lương', u.wage], ['Tiền nhà', L.by(L.LOC, s.loc).rent / 30 * d.day], ['Điện, app, quảng cáo', u.fee], ['Sự cố, lặt vặt', u.other], ['Cơm áo của bạn', u.live]], max = Math.max(u.rev, ...out.map(x => x[1]));
    wrap(art(s, { dead: !d.win, dusk: !d.win, cups: 110 }), `<div class="end ${d.win ? 'win' : ''}"><h2>${d.win ? 'Quán bạn trụ đủ 30 ngày!' : `Quán bạn trụ được ${d.day} ngày`}</h2><p class="cause">${d.win ? '' : 'Gục vì: '}${esc(d.cause)}</p><p>${esc(d.text)}</p></div>${line(s.hist)}
      <h3>Tiền đi đâu hết?</h3><div class="led"><div><span>Bán được ${u.cups.toLocaleString('vi-VN')} ly</span><b class="pos">${tr(u.rev)}</b></div><i class="br pos" style="width:${u.rev / max * 100}%"></i>${out.filter(x => x[1] > 0).map(x => `<div><span>${x[0]}</span><b class="neg">${tr(x[1])}</b></div><i class="br" style="width:${x[1] / max * 100}%"></i>`).join('')}<div class="tot"><span>Bỏ vào lúc mở quán</span><b>${tr(s.capex)}</b></div></div>
      <p class="fact">Ngoài đời: nửa đầu 2025, cả nước có hơn 50.0 quán ăn uống đóng cửa, theo <a href="https://vietstock.vn/2026/04/gap-nhieu-ap-luc-ve-chi-phi-hon-60-hang-quan-buoc-tang-gia-ban-4265-1429713.htm" target="_blank" rel="noopener">báo cáo iPOS</a>. Lần tới ghé quán quen, nhớ gọi thêm cái bánh nhé.</p>`, `${btn('share', 'Khoe với bạn bè')}${btn('again', 'Mở quán khác', 'sec')}`);
  }

  // ── Thẻ khoe: vẽ ra ảnh 1080×1350 ──
  async function card(s) {
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const x = c.getContext('2d'), F = '"Baloo 2",system-ui,sans-serif', d = s.done; x.fillStyle = d.win ? '#1f5a52' : '#3a2430'; x.fillRect(0, 0, 1080, 1350);
    const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(art(s, { dead: !d.win, dusk: !d.win, cups: 110 }).replace('<svg ', '<svg width="1080" height="554" ')); await im.decode(); x.drawImage(im, 0, 0, 1080, 554);
    const fit = (t, size, w, y, color, wt = 800) => { x.fillStyle = color; do { x.font = `${wt} ${size}px ${F}`; size -= 2; } while (x.measureText(t).width > w && size > 24); x.fillText(t, 70, y); };
    const para = (t, size, y, color) => { x.font = `600 ${size}px ${F}`; x.fillStyle = color; let l = ''; t.split(' ').forEach(w => { if (x.measureText(l + w).width > 940) { x.fillText(l, 70, y); y += size * 1.35; l = ''; } l += w + ' '; }); x.fillText(l, 70, y); return y + size * 1.35; };
    fit(s.name, 54, 940, 650, '#f0b94e', 700); fit(d.win ? 'Trụ đủ 30 ngày!' : `Trụ được ${d.day} ngày`, 128, 940, 775, '#fff6e2'); let y = para((d.win ? '' : 'Gục vì: ') + d.cause, 50, 860, '#ffb59f'); y = para(d.text, 38, y + 8, '#fff6e2');
    const h = s.hist, top = Math.min(1150, Math.max(1030, y + 6)), H = 1230 - top, mx = Math.max(...h), mn = Math.min(0, ...h); x.strokeStyle = '#f0b94e'; x.lineWidth = 9; x.lineJoin = x.lineCap = 'round'; x.beginPath(); h.forEach((v, i) => x.lineTo(74 + i / L.DAYS * 930, top + (mx - v) / (mx - mn) * H)); x.stroke();
    fit('Bạn mở quán thì trụ được bao lâu?', 42, 940, 1305, '#fff6e2', 700); return c;
  }
  const LINK = 'https://dae1006.github.io/trendy-cafe-game/';
  async function share() {
    const s = D.run, d = s.done, t = d.win ? `"${s.name}" của mình trụ đủ 30 ngày trong Trendy Cafe! Bạn thử xem?` : `"${s.name}" của mình trụ được ${d.day} ngày, gục vì ${d.cause.toLowerCase()}. Bạn mở quán thì trụ được bao lâu?`;
    const c = await card(s), blob = await new Promise(r => c.toBlob(r, 'image/png')), f = new File([blob], 'quan-cua-toi.png', { type: 'image/png' });
    try { if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], text: t + ' ' + LINK }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    const box = document.createElement('div'); box.className = 'shr'; box.innerHTML = `<img alt="Thẻ kết quả" src="${c.toDataURL('image/png')}"><p>Nhấn giữ ảnh để lưu rồi gửi cho bạn bè.</p><div class="ft">${btn('copy', 'Chép lời mời')}${btn('unshare', 'Xong', 'sec')}</div>`; box.dataset.t = t + ' ' + LINK; el.append(box);
  }

  // ── Điều khiển ──
  function openDay() { const s = D.run; last = L.open(s); save(); }
  function finish() { const s = D.run; if (s.done && !s.counted) { s.counted = true; D.plays++; if (s.done.win) D.wins++; D.best = Math.max(D.best, s.done.day); save(); if (window.syncHub17) window.syncHub17(); } }
  function act(a) {
    const [c, v, w] = a.split(':'), s = D.run, p = s && s.plan;
    if (c === 'close') return close();
    if (c === 'begin') step = 'pick';
    else if (c === 'set') draft[v] = w; else if (c === 'loan') draft.loan = !draft.loan;
    else if (c === 'start') { D.name = ($('lname') || {}).value ? $('lname').value.trim().replace(/[<>&"]/g, '') : D.name; D.run = L.start({ ...draft, name: D.name || 'Quán Của Bạn' }); last = null; said = ''; save(); }
    else if (c === 'price') p.price = Math.max(8, Math.min(90, p.price + +v)); else if (c === 'prep') p.prep = Math.max(10, Math.min(500, p.prep + v * 10)); else if (c === 'staff') p.staff = Math.max(0, Math.min(5, p.staff + +v));
    else if (c === 'quality' || c === 'ads') p[c] = +v; else if (c === 'app') p.app = v === '1';
    else if (c === 'open') { said = ''; openDay(); }
    else if (c === 'auto') { const d0 = s.day; let guard = 0; do { openDay(); } while (!s.done && !L.event(s) && s.cash > 6000 && !L.billOn(s, s.day).some(b => b[1] > 0) && ++guard < 6); said = s.day - d0 > 1 ? `Đã qua ${s.done ? s.day - d0 + 1 : s.day - d0} ngày với cùng kế hoạch.` : ''; }
    else if (c === 'ev') { said = L.choose(s, +v); save(); }
    else if (c === 'ok') said = '';
    else if (c === 'next') { last = null; said = ''; }
    else if (c === 'again') { D.run = null; last = null; said = ''; step = 'pick'; save(); }
    else if (c === 'share') return share().catch(e => console.warn('share', e));
    else if (c === 'unshare') return el.querySelector('.shr').remove();
    else if (c === 'copy') { const t = el.querySelector('.shr').dataset.t, b = el.querySelector('[data-l=copy]'); const ok = () => { b.textContent = 'Đã chép'; }; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(ok, () => { const a2 = Object.assign(document.createElement('textarea'), { value: t }); el.append(a2); a2.select(); try { document.execCommand('copy'); ok(); } catch (e) { b.textContent = 'Không chép được'; } a2.remove(); }); return; }
    if (D.run && D.run.done && !last) finish();
    const y = el.scrollTop, keep = ['price', 'prep', 'staff', 'quality', 'ads', 'app', 'set', 'loan'].includes(c); if (keep && $('lname')) D.name = $('lname').value.trim().replace(/[<>&"]/g, ''); draw(); if (keep) { el.scrollTop = y; const f = el.querySelector(`[data-l="${CSS.escape(a)}"]`); if (f) f.focus({ preventScroll: true }); }
  }
  const $ = id => document.getElementById(id);
  el.addEventListener('click', e => { const b = e.target.closest('[data-l]'); if (!b || b.disabled) return; try { AudioEngine.click(); } catch (x) { /* tắt tiếng */ } act(b.dataset.l); });
  function open() { if (el.open) return; wasPaused = gamePaused; gamePaused = true; step = D.plays ? 'pick' : 'intro'; draw(); el.showModal(); }
  function close() { el.close(); gamePaused = wasPaused; save(); if (window.syncHub17) window.syncHub17(); }
  el.addEventListener('cancel', e => { e.preventDefault(); const b = el.querySelector('.shr'); if (b) b.remove(); else close(); });
  window.TrendyLife = { open, close, act, art, card, info: () => ({ best: D.best, plays: D.plays, day: D.run && !D.run.done ? D.run.day : 0 }), state: () => D };
})();
