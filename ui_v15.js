// ui_v15.js: sắp lại các phần nổi và thêm hàng tab con. Nạp sau script chính của index.html.
(function () {
  'use strict';
  const GROUPS = {
    orders: [['orders', 'Khách'], ['today', 'Hôm nay']],
    menu: [['menu', 'Thực đơn'], ['vn', 'Món Việt'], ['trends', 'Theo mùa']],
    equip: [['equip', 'Thiết bị'], ['shop', 'Trang trí'], ['expand', 'Mở quán']],
    stats: [['stats', 'Thống kê'], ['events', 'Sự kiện'], ['achievements', 'Thành tích']]
  };
  const content = document.getElementById('content');
  const sub = Object.assign(document.createElement('div'), { id: 'subnav' });
  const dock = Object.assign(document.createElement('div'), { id: 'ai-dock' });
  (document.getElementById('moment15') || content).before(sub); content.after(dock);

  let shown = '', badge = 0;
  const dot = () => { const b = sub.querySelector('[data-go=today]'); if (!b) return; const d = b.querySelector('.dot'); if (d) d.remove(); if (badge) b.insertAdjacentHTML('beforeend', `<span class="dot">${badge}</span>`); };
  window.syncBadge = n => { if (n === badge) return; badge = n; dot(); };
  window.syncSubnav = function () {
    const list = GROUPS[TAB_TO_GROUP[G.tab] || G.tab] || [];
    dock.style.display = G.tab === 'orders' ? '' : 'none';
    if (shown === G.tab) return; shown = G.tab;
    sub.innerHTML = list.map(t => `<button data-go="${t[0]}" aria-pressed="${t[0] === G.tab}">${t[1]}</button>`).join(''); dot();
  };
  sub.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; G.tab = b.dataset.go; updateUI(); });
  const before = window.updateUI;
  window.updateUI = function () { before.apply(this, arguments); window.syncSubnav(); };
  window.syncSubnav();

  // Nút loa và nút AI về thanh trên
  const tools = Object.assign(document.createElement('div'), { id: 'hdr-tools' });
  tools.innerHTML = '<button id="snd" aria-label="Âm thanh" aria-expanded="false"><svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9zM17 9a4 4 0 0 1 0 6M19.5 6.5a8 8 0 0 1 0 11"/></svg></button>';
  document.getElementById('hdr').append(tools);
  const audio = document.getElementById('audio-panel');
  document.getElementById('snd').onclick = e => e.currentTarget.setAttribute('aria-expanded', audio.classList.toggle('open'));

  // Bảng của trợ lý AI được tạo ở cuối <body>: chuyển vào trang
  const adopt = () => ['ai-manager-panel', 'ai-coach-panel', 'ai-rival-panel'].forEach(id => { const n = document.getElementById(id); if (n && n.parentNode !== dock) dock.append(n); });
  const moveAi = () => { const b = document.getElementById('ai-toggle-btn'); if (b && b.parentNode !== tools) tools.append(b); adopt(); };
  new MutationObserver(moveAi).observe(document.body, { childList: true }); moveAi();
})();
