
/* gameplay_v17.js: "Chuyện bàn bên" và dải lối tắt trên trang đầu. Nạp SAU gameplay_v16.js, TRƯỚC ui_v17.js.
   Tin nằm ở events/news.json, kiểm tra bằng events/news_rules.js. Trạng thái nằm trong G.v17. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id), R = window.NewsRules, D = window.TrendyDaily;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = n => Math.round(n).toLocaleString('vi-VN'), today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const TUNE = { firstWait: 25, gap: 50, quizWait: 35, cardSeconds: 45, keepDays: 3 };      // giây; tin cũ quá keepDays ngày thì cất đi
  const S = G.v17 = Object.assign({ date: '', heard: [], asked: {}, streak: 0, lastFull: '', total: 0, right: 0, hi: false }, G.v17 && typeof G.v17 === 'object' ? G.v17 : {});
  let pack = null, card = null, wait = TUNE.firstWait, dirty = true;
  const age = d => Math.round((Date.parse(today()) - Date.parse(d)) / 864e5), dm = d => d.slice(8, 10) + '/' + d.slice(5, 7);
  const list = () => (pack ? pack.stories : []), find = id => list().find(s => s.id === id), heard = id => S.heard.includes(id), score = () => list().filter(s => S.asked[s.id] === 1).length;
  const coins = () => TrendyCity.income() * 0.5;

  async function load() {
    let raw = null; try { const r = await fetch('events/news.json?d=' + today() + '&h=' + new Date().getHours(), { cache: 'no-cache' }); if (r.ok) raw = JSON.parse((await r.text()).replace(/^\uFEFF/, '')); } catch (e) { /* mở bằng file:// hoặc mất mạng */ }
    use(raw || window.TRENDY_NEWS);
  }
  function use(raw) {
    const r = raw && R ? R.check(raw) : { ok: false }; if (raw && r.errors && r.errors.length) console.warn('events/news.json', r.errors);
    if (!r.ok || age(r.data.date) > TUNE.keepDays || age(r.data.date) < -1) { pack = null; dirty = true; hub(); return false; }
    const same = pack && pack.updated === r.data.updated; pack = r.data; if (S.date !== pack.date) { S.date = pack.date; S.heard = []; S.asked = {}; S.paid = false; } if (!same) { dirty = true; hub(); } return true;
  }

  // ── Khách kể, khách hỏi ──
  const el = Object.assign(document.createElement('section'), { id: 'news17' }); el.hidden = true; el.setAttribute('aria-live', 'polite'); $('moment15').before(el);
  const src = s => `<a href="${esc(s.source.url)}" target="_blank" rel="noopener noreferrer">Đọc trên ${esc(s.source.name)}, ${dm(new Date(Date.parse(s.source.time) + 7 * 36e5).toISOString())}</a>`;
  function face(look) { const h = { Tourist: '#b98a4a', Student: '#3a2430', 'Office Worker': '#20181f', 'Girlfriend Date': '#6b3f2a', 'Food Blogger': '#5b2f4f', 'Business Person': '#4b4450', Artist: '#a93a2f' }[look] || '#3a2430', c = { Tourist: '#e0a63c', Student: '#5b57c9', 'Office Worker': '#2f7f95', 'Girlfriend Date': '#e8638a', 'Food Blogger': '#b83a74', 'Business Person': '#3a3550', Artist: '#d8452f' }[look] || '#3fae7a';
    return `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="32" fill="#cfe3da"/><path d="M8 64q2-20 24-20t24 20z" fill="${c}"/><circle cx="32" cy="29" r="14" fill="#edc096"/><path d="M17 30q-1-18 15-18t15 18q-5-10-15-10T17 30z" fill="${h}"/><circle cx="27" cy="31" r="1.8" fill="#3a2430"/><circle cx="37" cy="31" r="1.8" fill="#3a2430"/><path d="M27 36q5 4 10 0" stroke="#3a2430" stroke-width="1.8" fill="none" stroke-linecap="round"/>${look === 'Tourist' ? '<path d="M12 22L32 7l20 15z" fill="#f0d9a0"/>' : ''}</svg>`; }
  function show() {
    el.hidden = !card || !['orders', 'news'].includes(G.tab) || (G.tab === 'news' && !card.own); if (el.hidden) { el.innerHTML = ''; return; } const s = find(card.id); if (!s) { card = null; el.hidden = true; return; }
    if (card.kind === 'tell') el.innerHTML = `<div class="fc">${face(s.guest.look)}</div><div class="tx"><small>${esc(s.guest.name)} kể</small><strong>${esc(s.icon)} ${esc(s.title)}</strong><p>${esc(s.tell)}</p>${src(s)}<div class="row"><button class="btn" data-n="ok">Hay đó!</button></div></div>`;
    else if (card.pick == null) el.innerHTML = `<div class="fc">${face('Student')}</div><div class="tx"><small>Bàn kế bên hỏi</small><strong>${esc(s.quiz.q)}</strong><div class="opts">${s.quiz.options.map((o, i) => `<button data-n="${i}">${esc(o)}</button>`).join('')}</div></div>`;
    else { const ok = card.pick === s.quiz.answer; el.innerHTML = `<div class="fc">${face('Student')}</div><div class="tx"><small>${ok ? 'Bắt sóng chuẩn!' : 'Suýt nữa thôi'}</small><strong>${ok ? esc(s.quiz.options[s.quiz.answer]) + ' là đúng rồi.' : 'Đáp án là ' + esc(s.quiz.options[s.quiz.answer]) + '.'}</strong><p>${ok ? `Khách tip ${num(card.gain)}₫ vì bạn biết nhiều chuyện.` : esc(s.tell)}</p>${src(s)}<div class="row"><button class="btn" data-n="ok">Tiếp</button></div></div>`; }
  }
  function hear(id, own) { if (!heard(id)) S.heard.push(id); card = { kind: 'tell', id, own, left: TUNE.cardSeconds }; dirty = true; show(); hub(); }
  function quiz(id, own) { card = { kind: 'quiz', id, own, left: TUNE.cardSeconds, pick: null }; show(); }
  function answer(i) {
    const s = find(card.id); if (!s || card.pick != null || S.asked[s.id] != null) return; const ok = i === s.quiz.answer; card.pick = i; card.left = 20; S.asked[s.id] = ok ? 1 : 0; S.total++;
    if (ok) { S.right++; card.gain = Math.round(coins()); G.coins += card.gain; G.totalTips += card.gain; G.rep = Math.min(CONFIG.maxRep, G.rep + 2); try { AudioEngine.buy(); } catch (e) { /* tắt tiếng */ } }
    if (list().every(x => S.asked[x.id] != null) && !S.paid) { S.paid = true; if (S.lastFull !== pack.date) { S.streak = S.lastFull && Math.round((Date.parse(pack.date) - Date.parse(S.lastFull)) / 864e5) === 1 ? S.streak + 1 : 1; S.lastFull = pack.date; } const c = Math.round(coins() * (2 + Math.min(7, S.streak) * 0.3) * (1 + score() / list().length)); G.coins += c; TrendyCity.state.stars += score() === list().length ? 1 : 0; notify(`📣 Bắt sóng ${score()}/${list().length}! +${num(c)}₫${score() === list().length ? ' và 1 sao thương hiệu' : ''}`, 5000); }
    dirty = true; show(); hub(); saveGame(); updateUI();
  }
  function done() { const c = card; card = null; wait = c.kind === 'tell' ? TUNE.quizWait : TUNE.gap; if (c.own) { const s = next(); if (c.kind === 'tell') return quiz(c.id, true); if (s) return hear(s.id, true); } show(); dirty = true; render(); }
  el.addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (!b) return; b.dataset.n === 'ok' ? done() : answer(+b.dataset.n); });
  const next = () => list().find(s => S.asked[s.id] == null);
  function step() {                                                // xen kẽ: kể một chuyện, lát sau bàn khác hỏi lại
    const s = next(); if (!s || TrendyCity.busy() || G.tab !== 'orders') return; heard(s.id) ? quiz(s.id) : hear(s.id);
  }

  // ── Tab "Chuyện" ──
  const panel = Object.assign(document.createElement('div'), { id: 'panel-news' }); panel.style.display = 'none'; $('content').append(panel); TAB_TO_GROUP.news = 'orders';
  function render() {
    if (G.tab !== 'news') return; dirty = false; const l = list();
    if (!l.length) { panel.innerHTML = '<div class="card n17"><div><strong>Hôm nay bàn bên im ắng quá</strong><small>Chuyện mới sẽ có khi AI của quán cập nhật. Ghé lại sau nhé.</small></div></div>'; return; }
    const todo = next(), n = score(), all = !todo;
    panel.innerHTML = `<section class="hero17"><h3>${all ? `Bắt sóng ${n}/${l.length}!` : `${l.length} chuyện, khoảng 3 phút`}</h3><p>${all ? (n === l.length ? 'Mai lên công ty bạn là người kể chuyện.' : 'Vậy là đủ để không ai nói bạn tối cổ.') : 'Nghe khách kể, lát nữa bàn khác hỏi thì trả lời được liền.'}</p><div class="dots17">${l.map(s => `<i class="${S.asked[s.id] === 1 ? 'on' : S.asked[s.id] === 0 ? 'off' : heard(s.id) ? 'mid' : ''}"></i>`).join('')}</div>${all ? '<button class="btn" data-go="share">Rủ bạn bắt sóng</button>' : `<button class="btn" data-go="run">${S.heard.length ? 'Nghe tiếp' : 'Nghe luôn'}</button>`}</section>
      <p class="soft17">Tin ngày ${dm(pack.date)}${age(pack.date) > 0 ? ', chưa có bộ mới' : ''}. Chuỗi ${S.streak} ngày. Trả lời đúng ${S.right}/${S.total}.</p>
      ${Object.keys(R.GROUPS).map(g => { const x = l.filter(s => s.group === g); return x.length ? `<h3>${R.GROUPS[g]}</h3>${x.map(s => `<div class="card n17">${heard(s.id) ? `<div><strong>${esc(s.icon)} ${esc(s.title)}</strong><p>${esc(s.tell)}</p>${src(s)}</div>` : `<div><strong>${esc(s.icon)} ${esc(s.title)}</strong><small>Chưa nghe</small></div><button class="btn" data-go="hear:${esc(s.id)}">Nghe</button>`}</div>`).join('')}` : ''; }).join('')}
      <p class="soft17">AI tóm tắt từ bài báo, có thể thiếu chi tiết. Bấm link để đọc bài gốc.</p>`;
  }
  const top = () => { el.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); };
  function copyText(t) { const ok = () => notify('Đã chép lời mời, dán vào chat là xong', 3000); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).catch(() => { const a = Object.assign(document.createElement('textarea'), { value: t }); document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); }).then(ok, () => notify('Không chép được')); }
  panel.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (!b) return; const g = b.dataset.go;
    if (g === 'run') { const s = next(); if (s) { heard(s.id) ? quiz(s.id, true) : hear(s.id, true); render(); top(); } } else if (g.startsWith('hear:')) { const id = g.slice(5); hear(id, true); render(); top(); }
    else { const t = `Hôm nay mình bắt sóng ${score()}/${list().length} ở Trendy Cafe. Bạn được mấy? https://dae1006.github.io/trendy-cafe-game/`; if (navigator.share) navigator.share({ text: t }).catch(x => { if (!x || x.name !== 'AbortError') copyText(t); }); else copyText(t); } });

  // ── Lối tắt trên trang đầu ──
  const strip = Object.assign(document.createElement('div'), { id: 'hub17' }); $('content').before(strip);
  function hub() {
    strip.style.display = G.tab === 'orders' ? '' : 'none'; const l = list(), life = window.TrendyLife ? window.TrendyLife.info() : null, left = l.filter(s => S.asked[s.id] == null).length;
    const h = `<button data-h="news"><b>Chuyện bàn bên</b><small>${!l.length ? 'Chưa có chuyện mới' : left ? `${left} chuyện đang chờ` : `Bắt sóng ${score()}/${l.length}`}</small></button>${life ? `<button data-h="life"><b>30 ngày sống sót</b><small>${life.day ? `Đang ở ngày ${life.day}` : life.plays ? `Kỷ lục ${life.best} ngày` : 'Mở quán thật có dễ?'}</small></button>` : ''}`; if (strip.dataset.h !== h) { strip.dataset.h = h; strip.innerHTML = h; }
  }
  window.syncHub17 = hub;
  strip.addEventListener('click', e => { const b = e.target.closest('[data-h]'); if (!b) return; if (b.dataset.h === 'life') window.TrendyLife.open(); else { G.tab = 'news'; updateUI(); } });

  const note = window.notify; window.notify = function (m) { if (G.tab === 'news' && !/^(📣|Đã chép|Không chép)/.test(String(m))) return; return note.apply(this, arguments); };      // đang nghe chuyện thì đừng chen ngang
  const before = window.updateUI; let tab = '';
  window.updateUI = function () { before.apply(this, arguments); if (tab !== G.tab) { tab = G.tab; if (card && card.own && tab !== 'news') card = null; show(); hub(); render(); } };
  // Lời chào một lần cho bản mới
  function hello() { if (S.hi || document.querySelector('dialog[open]') || TrendyCity.busy()) return; S.hi = true; saveGame(); const d = Object.assign(document.createElement('dialog'), { id: 'hello17' }); d.innerHTML = `<h2>Hôm nay bạn muốn gì?</h2><button data-x="news"><b>Nghe chuyện hôm nay</b><small>${list().length ? list().length + ' chuyện, khoảng 3 phút' : 'Tin thật, khách kể lại'}</small></button><button data-x="life"><b>Thử mở quán thật</b><small>180 triệu, 30 ngày, bạn trụ nổi không?</small></button><button data-x="cafe"><b>Chơi quán của tôi</b><small>Thong thả xây quán mơ ước</small></button>`; document.body.append(d); d.onclick = e => { const b = e.target.closest('[data-x]'); if (!b) return; d.close(); d.remove(); if (b.dataset.x === 'life') window.TrendyLife.open(); else { G.tab = b.dataset.x === 'news' ? 'news' : 'orders'; updateUI(); } }; d.addEventListener('close', () => d.remove()); d.showModal(); }
  let n = 0;
  setInterval(() => {
    n++; if (n === 5 || (n > 5 && n % 4 === 0 && !S.hi)) hello(); if (n % 1200 === 0) load();      // 20 phút hỏi lại một lần, để máy mở qua đêm cũng có tin mới
    if (!gamePaused && !document.hidden) { if (card && !card.own) { card.left -= 1; if (card.left <= 0) { if (card.kind === 'quiz' && card.pick == null) { card = null; wait = TUNE.gap; show(); } else done(); } } else if (!card && !document.querySelector('dialog[open]')) { wait -= 1; if (wait <= 0) { wait = 8; step(); } } }
    if (dirty) { hub(); if (!card || !card.own) render(); }
  }, 1000);
  window.TrendyNews = { state: () => ({ pack, S, card }), use, load, hear, quiz, answer, done, TUNE, talking: () => !!(card && !card.own) || !!(next() && G.tab === 'orders' && wait < 12) };
  load(); hub();
})();

