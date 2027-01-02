/* events/news_rules.js: luật cho "Chuyện bàn bên" (events/news.json).
   Dùng chung cho game và cho công cụ. Tin sai luật thì bị bỏ, không lên game. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.NewsRules = make(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const GROUPS = { world: 'Thế giới', vn: 'Việt Nam', social: 'Mạng xã hội' };
  const LOOKS = ['Tourist', 'Student', 'Office Worker', 'Girlfriend Date', 'Regular Customer', 'Food Blogger', 'Business Person', 'Artist'];
  // Chỉ nhận link của các báo này. Muốn thêm báo thì thêm tên miền vào đây.
  const HOSTS = { 'vnexpress.net': 'VnExpress', 'tuoitre.vn': 'Tuổi Trẻ', 'thanhnien.vn': 'Thanh Niên', 'dantri.com.vn': 'Dân trí', 'vietnamnet.vn': 'VietNamNet', 'znews.vn': 'Znews', 'vietnamplus.vn': 'VietnamPlus', 'nhandan.vn': 'Nhân Dân', 'vtv.vn': 'VTV', 'laodong.vn': 'Lao Động', 'tienphong.vn': 'Tiền Phong', 'baotintuc.vn': 'Báo Tin tức', 'vov.vn': 'VOV', 'nld.com.vn': 'Người Lao Động', 'sggp.org.vn': 'Sài Gòn Giải Phóng', 'voh.com.vn': 'VOH', '1thegioi.vn': 'Một Thế Giới', 'congluan.vn': 'Công Luận' };
  // Người chơi vừa tan làm: không đưa tin buồn, bạo lực, chính trị, đồn đoán, đời tư.
  const BANNED = ['tử vong', 'thiệt mạng', 'qua đời', 'chết', 'tang lễ', 'tự tử', 'tai nạn', 'cháy', 'nổ', 'giết', 'án mạng', 'khởi tố', 'truy tố', 'bắt giữ', 'bị bắt', 'bắt giam', 'truy nã', 'lừa đảo', 'hối lộ', 'ma túy', 'mại dâm', 'hiếp', 'xâm hại', 'bạo lực', 'bạo hành', 'khủng bố', 'chiến tranh', 'chiến sự', 'tấn công', 'không kích', 'ngừng bắn', 'tên lửa', 'xung đột', 'chính trị', 'đảng', 'bầu cử', 'biểu tình', 'chủ tịch nước', 'chủ tịch ubnd', 'thủ tướng', 'tổng bí thư', 'quốc hội', 'bộ trưởng', 'tổng thống', 'đại tướng', 'thượng tướng', 'nguyên thủ', 'lãnh đạo nhà nước', 'nhà nước', 'chính phủ', 'quân đội', 'quân sự', 'bộ quốc phòng', 'ngoại giao', 'trừng phạt', 'cấm vận', 'thuế quan', 'thuế đối ứng', 'đại sứ', 'biển đông', 'xổ số', 'cá cược', 'cá độ', 'soi kèo', 'nhận định', 'dự đoán', 'lô đề', 'casino', 'dịch bệnh', 'ung thư', 'sex', '18+', 'tin đồn', 'nghi vấn', 'hẹn hò', 'ly hôn', 'ngoại tình', 'lộ clip', 'phốt', 'bóc phốt', 'tố cáo', 'kiện'];
  const isObj = v => v && typeof v === 'object' && !Array.isArray(v), low = s => String(s).toLowerCase().normalize('NFC');
  const hasBanned = s => { const t = ' ' + low(s).replace(/[^\p{L}\p{N}+]+/gu, ' ') + ' '; return BANNED.find(w => t.includes(' ' + w + ' ')); };
  const host = u => { try { const x = new URL(u); if (x.protocol !== 'https:') return ''; const h = x.hostname.replace(/^www\./, ''); return Object.keys(HOSTS).find(k => h === k || h.endsWith('.' + k)) || ''; } catch (e) { return ''; } };

  function text(err, at, v, max) {
    if (typeof v !== 'string' || !v.trim()) { err.push(`${at}: thiếu chữ`); return ''; }
    const s = v.normalize('NFC').replace(/\s+/g, ' ').trim(); if ([...s].length > max) err.push(`${at}: dài ${[...s].length} ký tự, tối đa ${max}`);
    if (/[<>{}`]/.test(s) || /https?:|www\./i.test(s)) err.push(`${at}: có ký tự cấm hoặc đường dẫn`); const b = hasBanned(s); if (b) err.push(`${at}: có từ không phù hợp "${b}"`); return s;
  }
  function story(v, at = 'chuyện') {
    const err = []; if (!isObj(v)) return { ok: false, errors: [at + ': phải là object'], data: null }; const q = isObj(v.quiz) ? v.quiz : {}, s = isObj(v.source) ? v.source : {}, g = isObj(v.guest) ? v.guest : {};
    const d = { id: String(v.id || ''), group: v.group, icon: text(err, at + '.icon', v.icon, 6), title: text(err, at + '.title', v.title, 64), tell: text(err, at + '.tell', v.tell, 260),
      source: { name: HOSTS[host(s.url)] || '', url: s.url || '', time: String(s.time || '') }, guest: { name: text(err, at + '.guest.name', g.name || 'Khách quen', 24), look: LOOKS.includes(g.look) ? g.look : 'Regular Customer' },
      quiz: { q: text(err, at + '.quiz.q', q.q, 130), options: [], answer: q.answer } };
    if (!/^[a-z0-9_-]{1,48}$/.test(d.id)) err.push(at + '.id: chỉ dùng a-z 0-9 _ -'); if (!GROUPS[d.group]) err.push(`${at}.group: phải là ${Object.keys(GROUPS).join(', ')}`);
    if (!d.source.name) err.push(at + '.source.url: phải là link https của báo có trong HOSTS'); if (isNaN(Date.parse(d.source.time))) err.push(at + '.source.time: thiếu giờ đăng');
    if (!Array.isArray(q.options) || q.options.length !== 3) err.push(at + '.quiz.options: phải đúng 3 đáp án'); else { d.quiz.options = q.options.map((o, i) => text(err, `${at}.quiz.options[${i}]`, String(o == null ? '' : o), 48)); if (new Set(d.quiz.options.map(low)).size !== 3) err.push(at + '.quiz.options: đáp án bị trùng'); }
    if (![0, 1, 2].includes(q.answer)) err.push(at + '.quiz.answer: phải là 0, 1 hoặc 2'); return { ok: !err.length, errors: err, data: d };
  }
  /** Kiểm tra cả file. Chuyện nào hỏng thì bỏ riêng chuyện đó; còn ít nhất 1 chuyện là dùng được. */
  function check(raw) {
    const err = []; if (!isObj(raw) || !/^\d{4}-\d{2}-\d{2}$/.test(raw.date || '') || !Array.isArray(raw.stories)) return { ok: false, errors: ['File phải có date (YYYY-MM-DD) và stories'], data: null };
    const ids = new Set(), stories = []; raw.stories.slice(0, 8).forEach((s, i) => { const r = story(s, `stories[${i}]`); if (!r.ok) return err.push(...r.errors); if (ids.has(r.data.id)) return err.push(`stories[${i}].id: trùng`); ids.add(r.data.id); stories.push(r.data); });
    return { ok: stories.length > 0, errors: err, data: { schema: 1, date: raw.date, updated: String(raw.updated || ''), stories } };
  }
  // ── Chống bịa: mọi con số và tên riêng trong lời kể phải có trong bài gốc ──
  const words = s => low(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean), nums = s => (String(s).match(/\d+(?:[.,]\d+)*/g) || []).map(n => n.replace(/[.,](?=\d{3}(?!\d))/g, '').replace(',', '.'));
  function names(s) { const out = []; String(s).split(/(?<=[.!?:“"])\s+/).forEach(p => { const w = p.split(/\s+/); let run = []; const end = () => { if (run.length) out.push(run.join(' ')); run = []; }; w.forEach((x, i) => { const t = x.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''); if (/^\p{Lu}/u.test(t) && i > 0) run.push(t); else end(); if (/[,;]$/.test(x)) end(); }); end(); }); return out; }
  function ground(s, src) {
    const err = [], S = ' ' + words(src).join(' ') + ' ', N = new Set(nums(src)), right = s.quiz.options[s.quiz.answer] || '', own = [s.title, s.tell, s.quiz.q, right];
    own.forEach(t => { nums(t).forEach(n => { if (!N.has(n)) err.push(`số "${n}" không có trong bài gốc`); }); names(t).forEach(n => { if (!S.includes(' ' + words(n).join(' ') + ' ')) err.push(`tên "${n}" không có trong bài gốc`); }); });
    const aw = words(right); if (aw.length && aw.filter(w => S.includes(' ' + w + ' ')).length / aw.length < 0.6) err.push(`đáp án đúng "${right}" không thấy trong bài gốc`);
    const T = ' ' + words(s.tell).join(' ') + ' '; if (aw.length && aw.filter(w => T.includes(' ' + w + ' ')).length / aw.length < 0.6) err.push('lời kể chưa nhắc tới đáp án đúng');
    const tw = words(s.tell); for (let i = 0; i + 12 <= tw.length; i++) if (S.includes(' ' + tw.slice(i, i + 12).join(' ') + ' ')) { err.push('chép nguyên câu của báo, hãy kể lại bằng lời khác'); break; }
    return [...new Set(err)];
  }
  return { check, story, ground, hasBanned, host, GROUPS, HOSTS, LOOKS, BANNED };
});
