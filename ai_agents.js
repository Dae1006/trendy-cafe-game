// ============================================================
// TRENDY CAFÉ — AGENTIC AI SYSTEM (v12)
// 3 autonomous agents: Manager • Coach • Rival
// Runs 100% in-browser, no API needed
// ============================================================

const AI = {
  // ============ SHARED STATE ============
  state: {
    manager: { lastTip: 0, tipCount: 0 },
    coach: { lastReview: 0, serveTimes: [], lostOrders: 0, totalServed: 0 },
    rival: {
      name: '☕ CyberBean AI',
      coins: 2000,
      served: 0,
      level: 1,
      upgrades: 0,
      revenue: 0,
      lastMove: 0
    },
    enabled: true
  },

  // ============ UTILITY ============
  fmt(n) {
    if (n >= 1000000) return (n/1000000).toFixed(1) + 'M';
    if (n >= 1000) return (n/1000).toFixed(1) + 'K';
    return Math.floor(n).toString();
  },

  now() { return Date.now(); },

  // ============================================================
  // 🤖 AI MANAGER — Strategic advisor
  // ============================================================
  manager: {
    think() {
      if (!AI.state.enabled) return null;
      if (AI.state.manager.lastTip && (AI.now() - AI.state.manager.lastTip) < 15000) return null;

      const g = G;
      const tips = [];

      // CRITICAL: Bankruptcy risk
      if (g.coins < 200) {
        tips.push({
          priority: 100, icon: '🚨',
          text: 'Tiền sắp cạn! Ưu tiên phục vụ nhanh, TẠM ĐỪNG mua sắm.',
          action: 'serve'
        });
      }

      // HIGH: No staff but high orders
      if (g.staff.length === 0 && g.orders.length >= 3 && g.coins >= 100) {
        tips.push({
          priority: 90, icon: '👥',
          text: `Đang ${g.orders.length} order nhưng KHÔNG có nhân viên! Tuyến ngay 1 Intern (100💰)`,
          action: 'hire', target: 'intern'
        });
      }

      // HIGH: Low staff for order volume
      const staffPerOrder = g.staff.length / Math.max(1, g.orders.length);
      if (staffPerOrder < 0.5 && g.coins >= 300 && g.staff.length < 3) {
        tips.push({
          priority: 80, icon: '👥',
          text: 'Khách đông, nhân viên thiếu. Tuyến thêm 1 Barista (300💰) để tăng tốc.',
          action: 'hire', target: 'barista'
        });
      }

      // MEDIUM: Equipment gap
      if (!g.equipment.espresso_mach && g.coins >= 200) {
        tips.push({
          priority: 70, icon: '☕',
          text: 'Chưa có Espresso Machine! +5% doanh thu/lv — đáng đầu tư sớm.',
          action: 'buy', target: 'espresso_mach'
        });
      }

      if (g.equipment.espresso_mach === 1 && g.coins >= 400) {
        tips.push({
          priority: 60, icon: '☕',
          text: 'Nâng cấp Espresso Machine Lv2 (400💰) → +10% revenue total.',
          action: 'buy', target: 'espresso_mach'
        });
      }

      // MEDIUM: Seating when orders max out
      if (g.orders.length >= 6 && g.coins >= 300 && !g.equipment.seating) {
        tips.push({
          priority: 65, icon: '🪑',
          text: 'Bàn đầy! Mua Seating (300💰) để nhận thêm order.',
          action: 'buy', target: 'seating'
        });
      }

      // MEDIUM: Menu unlock opportunity
      if (g.lv >= 2 && !g.unlockedMenu.includes('latte')) {
        tips.push({
          priority: 50, icon: '🥤',
          text: 'Đã đủ Lv2 — Latte & Matcha đã mở! Menu cao = giá cao hơn.',
          action: 'none'
        });
      }

      // LOW: Trend decorations
      const trendCount = g.trendItems.length;
      if (trendCount < 3 && g.coins >= 1500) {
        tips.push({
          priority: 40, icon: '🌟',
          text: `Chỉ có ${trendCount} decor. Mua 1 Trend (200-300💰) để tăng revenue + rep.`,
          action: 'buy', target: 't_doge'
        });
      }

      // LOW: Venue upgrade
      if (g.venueLevel === 0 && g.coins >= 3000) {
        tips.push({
          priority: 55, icon: '🏬',
          text: 'Đủ 3,000💰! Mở rộng lên Quán Trong Mall → +15% revenue, khách VIP hơn.',
          action: 'expand'
        });
      }

      // Sort by priority, take top
      tips.sort((a, b) => b.priority - a.priority);
      if (tips.length === 0) return null;

      const top = tips[0];
      AI.state.manager.lastTip = AI.now();
      AI.state.manager.tipCount++;

      if (typeof notify === 'function') {
        notify(top.icon + ' ' + top.text, 5000);
      }

      this.renderTip(top);
      return top;
    },

    renderTip(tip) {
      let panel = document.getElementById('ai-manager-panel');
      if (!panel) {
        panel = document.createElement('div');
        panel.id = 'ai-manager-panel';
        panel.style.cssText = `
          position:fixed;bottom:80px;right:15px;z-index:997;
          background:linear-gradient(135deg,#1a1a4e,#16213e);
          border:2px solid #00d4ff;border-radius:12px;
          padding:12px 16px;max-width:280px;
          box-shadow:0 0 20px rgba(0,212,255,0.3);
          animation:slideIn 0.3s ease-out;
          font-family:'Courier New',monospace;font-size:12px;
        `;
        document.body.appendChild(panel);
      }
      panel.innerHTML = `
        <div style="color:#00d4ff;font-weight:bold;margin-bottom:6px">🤖 AI MANAGER</div>
        <div style="color:#e8e8e8">${tip.icon} ${tip.text}</div>
        <div style="color:#888;font-size:10px;margin-top:8px">Gợi ý #${AI.state.manager.tipCount}</div>
      `;
      setTimeout(() => { if (panel.parentNode) panel.style.opacity = '0'; }, 8000);
    }
  },

  // ============================================================
  // 🎯 AI COACH — Performance analysis
  // ============================================================
  coach: {
    trackServe(order) {
      const timeTaken = (AI.now() - (order.created || AI.now())) / 1000;
      AI.state.coach.serveTimes.push(timeTaken);
      if (AI.state.coach.serveTimes.length > 20) AI.state.coach.serveTimes.shift();
      AI.state.coach.totalServed++;
    },

    trackLost() {
      AI.state.coach.lostOrders++;
    },

    review() {
      if (!AI.state.enabled) return;
      if (AI.state.coach.lastReview && (AI.now() - AI.state.coach.lastReview) < 30000) return;
      if (AI.state.coach.totalServed < 5) return;

      const g = G;
      const avgServe = AI.state.coach.serveTimes.reduce((a,b)=>a+b,0) / AI.state.coach.serveTimes.length;
      const lossRate = AI.state.coach.lostOrders / Math.max(1, AI.state.coach.totalServed + AI.state.coach.lostOrders);
      const issues = [];
      const score = 100;

      if (avgServe > 5) {
        issues.push({ icon:'🐢', text:`Tốc độ phục vụ trung bình ${avgServe.toFixed(1)}s — hơi chậm. Cân nhắc thêm nhân viên hoặc nâng cấp Auto Espresso Bot.` });
        score -= 15;
      }

      if (lossRate > 0.3) {
        issues.push({ icon:'😤', text:`${Math.round(lossRate*100)}% khách bỏ đi! Cần phục vụ nhanh hơn hoặc thêm chỗ ngồi.` });
        score -= 20;
      }

      if (g.totalTips / Math.max(1, g.totalServed) < 5) {
        issues.push({ icon:'💸', text:'Tip trung bình thấp. Nâng rep hoặc mua Smart POS (+20% tip/lv).'});
        score -= 10;
      }

      if (!g.unlockedMenu.includes('special') && g.lv >= 6) {
        issues.push({ icon:'📋', text:`Đã Lv${g.lv} nhưng chưa có Chef Special (60-80💰/order) — nâng cấp Bar Counter!`});
        score -= 10;
      }

      if (issues.length === 0 && score >= 80) {
        issues.push({ icon:'⭐', text:'Đang chơi rất tốt! Phục vụ nhanh, ít khách mất. Tiếp tục!'});
      }

      AI.state.coach.lastReview = AI.now();

      let panel = document.getElementById('ai-coach-panel');
      if (!panel) {
        panel = document.createElement('div');
        panel.id = 'ai-coach-panel';
        panel.style.cssText = `
          position:fixed;bottom:170px;right:15px;z-index:997;
          background:linear-gradient(135deg,#2d1b4e,#1a1a4e);
          border:2px solid #9b59b6;border-radius:12px;
          padding:12px 16px;max-width:280px;
          box-shadow:0 0 20px rgba(155,89,182,0.3);
          animation:slideIn 0.3s ease-out;
          font-family:'Courier New',monospace;font-size:12px;
        `;
        document.body.appendChild(panel);
      }

      const scoreColor = score >= 80 ? '#28a745' : score >= 60 ? '#FFD700' : '#FF6347';
      panel.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
          <span style="color:#9b59b6;font-weight:bold">🎯 AI COACH</span>
          <span style="color:${scoreColor};font-weight:bold;font-size:14px">Score: ${score}</span>
        </div>
        ${issues.map(i => `<div style="color:#e8e8e8;margin:4px 0">${i.icon} ${i.text}</div>`).join('')}
        <div style="color:#888;font-size:10px;margin-top:8px">
          📊 ${AI.state.coach.totalServed} served | avg ${avgServe.toFixed(1)}s | ${Math.round(lossRate*100)}% lost
        </div>
      `;
      setTimeout(() => { if (panel.parentNode) panel.style.opacity = '0'; }, 10000);
    }
  },

  // ============================================================
  // 🏆 AI RIVAL — Competing AI cafe
  // ============================================================
  rival: {
    think() {
      if (!AI.state.enabled) return;
      const r = AI.state.rival;
      const now = AI.now();
      if (now - r.lastMove < 8000) return;
      r.lastMove = now;

      if (r.coins < 100) {
        r.coins += rand(5, 15);
        r.served++;
        return;
      }

      const roll = Math.random();

      if (roll < 0.4 && r.coins >= 200) {
        r.coins -= rand(100, 200);
        r.upgrades++;
      } else if (roll < 0.7 && r.coins >= 100) {
        r.coins -= rand(50, 150);
        r.upgrades++;
      } else {
        const serveCount = rand(1, 3);
        const revenue = serveCount * rand(15, 40);
        r.coins += revenue;
        r.served += serveCount;
        r.revenue += revenue;
      }

      const needed = r.level * 100;
      if (r.revenue >= needed) {
        r.level++;
        r.revenue -= needed;
      }

      this.render();
    },

    render() {
      const r = AI.state.rival;
      let panel = document.getElementById('ai-rival-panel');
      if (!panel) {
        panel = document.createElement('div');
        panel.id = 'ai-rival-panel';
        panel.style.cssText = `
          position:fixed;top:80px;right:15px;z-index:997;
          background:linear-gradient(135deg,#1a0a2e,#0d0d1a);
          border:2px solid #e74c3c;border-radius:12px;
          padding:10px 14px;max-width:240px;
          box-shadow:0 0 15px rgba(231,76,60,0.3);
          animation:slideIn 0.3s ease-out;
          font-family:'Courier New',monospace;font-size:11px;
        `;
        document.body.appendChild(panel);
      }

      const g = G;
      let status = '';
      let statusColor = '';

      if (r.coins > g.coins && r.served > g.totalServed) {
        status = '🔥 ĐANG DẪN';
        statusColor = '#e74c3c';
      } else if (r.coins < g.coins && r.served < g.totalServed) {
        status = '😰 ĐANG TRẬM';
        statusColor = '#28a745';
      } else {
        status = '⚔️ GẦN NGANG';
        statusColor = '#FFD700';
      }

      panel.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
          <span style="color:#e74c3c;font-weight:bold">🏆 AI RIVAL</span>
          <span style="color:${statusColor};font-size:10px;font-weight:bold">${status}</span>
        </div>
        <div style="color:#FFD700;margin-bottom:4px">${r.name}</div>
        <div style="color:#a0a0b0">
          💰 ${AI.fmt(r.coins)} | 📦 ${r.served} served | Lv${r.level}
        </div>
        <div style="border-top:1px solid #333;margin:6px 0"></div>
        <div style="color:#a0a0b0;font-size:10px">
          BẠN: 💰 ${AI.fmt(g.coins)} | 📦 ${g.totalServed} served | Lv${g.lv}
        </div>
      `;
    }
  },

  // ============================================================
  // 🚀 INIT — Hook into game
  // ============================================================
  init() {
    console.log('🤖 Trendy Café AI Agents loaded!');

    // Hook serveOrder to track serve times
    const origServe = window.serveOrder;
    if (origServe) {
      window.serveOrder = function(idx) {
        const order = G.orders[idx];
        origServe.call(this, idx);
        if (order) AI.coach.trackServe(order);
      };
    }

    // Start main loop
    setInterval(() => {
      if (!AI.state.enabled) return;
      if (typeof gamePaused !== 'undefined' && gamePaused) return; // T02: pause freezes AI agents
      AI.manager.think();
      AI.coach.review();
      AI.rival.think();
    }, 5000);

    // Toggle button
    const btn = document.createElement('button');
    btn.id = 'ai-toggle-btn';
    btn.style.cssText = `
      position:fixed;top:80px;right:15px;z-index:998;
      background:#00d4ff;color:#000;border:none;border-radius:8px;
      padding:6px 12px;font-family:'Courier New',monospace;
      font-size:11px;font-weight:bold;cursor:pointer;
      box-shadow:0 0 10px rgba(0,212,255,0.5);
    `;
    btn.textContent = '🤖 AI ON';
    btn.onclick = () => {
      AI.state.enabled = !AI.state.enabled;
      btn.textContent = AI.state.enabled ? '🤖 AI ON' : '🤖 AI OFF';
      btn.style.background = AI.state.enabled ? '#00d4ff' : '#555';
      console.log('AI agents:', AI.state.enabled ? 'ENABLED' : 'DISABLED');
    };
    document.body.appendChild(btn);

    // Console API for debugging
    window.AI = AI;
  }
};

// Auto-init when game loads
if (typeof G !== 'undefined') {
  AI.init();
} else {
  window.addEventListener('load', () => {
    setTimeout(() => {
      if (typeof G !== 'undefined') AI.init();
    }, 2000);
  });
}
