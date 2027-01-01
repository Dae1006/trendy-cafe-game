/**
 * cafe_scene_v13.js — Isometric Cafe Scene (Graphics Upgrade Phase 1)
 *
 * Self-contained isometric scene that auto-mounts to #cafe-canvas.
 * - Reacts to G.venueLevel (0=street, 1=mall, 2=garden, 3=park) live, no reload.
 * - Exposes window.cafeSceneV13 = { mount, still, play, setVenue, getVenue, destroy }.
 * - Pauses cleanly when window.gamePaused is true (no errors, freezes scene).
 * - No external dependencies (no PixiJS, no GSAP, no palette.js).
 * - Backward compatible: window.cafeSceneV11 proxy kept for old references.
 */
(function () {
  "use strict";

  // ── Constants ──────────────────────────────────────────────
  const CELL_W = 16;   // iso tile half-width (screen px)
  const CELL_H = 8;    // iso tile half-height (screen px)
  const WALL_H = 34;   // wall height in screen px
  const MAX_PARTICLES = 60;

  // ── Venue palettes ─────────────────────────────────────────
  // colors: floorA, floorB, wallTop, wallSide, wood, woodDark, accent, sky
  const VENUES = [
    { // 0: street
      name: "Quán Ven Đường",
      floorA: "#A0826D", floorB: "#8B7355",
      wallTop: "#F5E6D3", wallSide: "#D4C4A8",
      wood: "#9B6E4F", woodDark: "#654321",
      accent: "#A05A6B", sky: "#87CEEB",
      grid: { w: 12, d: 12 },
      tables: [
        { x: 2, y: 2, w: 2, d: 2 },
        { x: 6, y: 3, w: 2, d: 2 },
        { x: 3, y: 7, w: 2, d: 2 },
        { x: 8, y: 8, w: 2, d: 2 }
      ],
      counter: { x: 8, y: 2, w: 3, d: 1 },
      plants: [
        { x: 1, y: 10 }, { x: 10, y: 1 }, { x: 5, y: 5 }, { x: 9, y: 6 }
      ],
      decor: []
    },
    { // 1: mall
      name: "Quán Trong Mall",
      floorA: "#C8C4BC", floorB: "#B0ACA4",
      wallTop: "#EDE9E0", wallSide: "#D8D2C6",
      wood: "#8A6A4F", woodDark: "#5C4433",
      accent: "#4FC3F7", sky: "#B0E0F0",
      grid: { w: 14, d: 12 },
      tables: [
        { x: 2, y: 2, w: 2, d: 2 },
        { x: 6, y: 2, w: 2, d: 2 },
        { x: 10, y: 3, w: 2, d: 2 },
        { x: 3, y: 7, w: 2, d: 2 },
        { x: 8, y: 8, w: 2, d: 2 }
      ],
      counter: { x: 9, y: 9, w: 4, d: 1 },
      plants: [
        { x: 1, y: 10 }, { x: 12, y: 1 }, { x: 5, y: 5 }, { x: 11, y: 6 }
      ],
      decor: [
        { type: "sign", x: 1, y: 0 }, { type: "sign", x: 12, y: 0 }
      ]
    },
    { // 2: garden
      name: "Quán Sân Vườn",
      floorA: "#7A9A5A", floorB: "#6B8A4C",
      wallTop: "#E8E4D8", wallSide: "#CFC9B8",
      wood: "#8B5E3C", woodDark: "#5C3D2E",
      accent: "#4CAF50", sky: "#A8D8B8",
      grid: { w: 16, d: 14 },
      tables: [
        { x: 2, y: 3, w: 2, d: 2 },
        { x: 7, y: 2, w: 2, d: 2 },
        { x: 12, y: 4, w: 2, d: 2 },
        { x: 4, y: 8, w: 2, d: 2 },
        { x: 9, y: 9, w: 2, d: 2 }
      ],
      counter: { x: 13, y: 10, w: 3, d: 1 },
      plants: [
        { x: 1, y: 1 }, { x: 14, y: 1 }, { x: 1, y: 12 }, { x: 14, y: 12 },
        { x: 6, y: 6 }, { x: 11, y: 11 }, { x: 3, y: 11 }, { x: 8, y: 5 }
      ],
      decor: [
        { type: "fence", x: 0, y: 0 }, { type: "fence", x: 15, y: 0 }
      ]
    },
    { // 3: park
      name: "Công Viên Cafe",
      floorA: "#8FAE6B", floorB: "#7A9A58",
      wallTop: "#F0EDE4", wallSide: "#DDD8CA",
      wood: "#A0724A", woodDark: "#6B4A2E",
      accent: "#FFD54F", sky: "#FFE9A8",
      grid: { w: 18, d: 14 },
      tables: [
        { x: 2, y: 3, w: 2, d: 2 },
        { x: 7, y: 2, w: 2, d: 2 },
        { x: 13, y: 3, w: 2, d: 2 },
        { x: 4, y: 9, w: 2, d: 2 },
        { x: 10, y: 9, w: 2, d: 2 },
        { x: 15, y: 8, w: 2, d: 2 }
      ],
      counter: { x: 14, y: 11, w: 4, d: 1 },
      plants: [
        { x: 1, y: 1 }, { x: 16, y: 1 }, { x: 1, y: 12 }, { x: 16, y: 12 },
        { x: 5, y: 6 }, { x: 12, y: 6 }, { x: 8, y: 11 }, { x: 3, y: 12 },
        { x: 14, y: 5 }, { x: 6, y: 12 }
      ],
      decor: [
        { type: "fountain", x: 8, y: 6 },
        { type: "fence", x: 0, y: 0 }, { type: "fence", x: 17, y: 0 }
      ]
    }
  ];

  // ── State ──────────────────────────────────────────────────
  let canvas = null;
  let ctx = null;
  let mounted = false;
  let destroyed = false;
  let rafId = 0;
  let animTime = 0;
  let lastTs = 0;
  let venueLevel = 0;
  let particles = [];
  let customers = [];
  let barista = { x: 0, y: 0, bob: 0 };

  // T07: Tap-to-serve support
  let tapHandlers = [];  // { id, x, y, state } — screen-space hit targets for customers
  let pointerHandler = null;

  // T08: Visual effects system
  let effects = [];       // active visual effects (fly animations, confetti, etc.)
  let reducedMotion = false;
  let comboDisplay = { active: false, text: '', timer: 0 };
  let rushHourVisual = { active: false, timer: 0 };
  let levelUpConfetti = [];
  let angryEffects = [];  // { x, y, timer, type }
  let serveAnimations = []; // { type: 'cup'|'coin', x, y, tx, ty, progress, color }

  // T09: Season overlay state
  let currentSeason = 'spring';  // synced from G via window.cafeSceneV13.setSeason()

  // Check prefers-reduced-motion
  try {
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotion = mql.matches;
    if (mql.addEventListener) {
      mql.addEventListener('change', function(e) { reducedMotion = e.matches; });
    }
  } catch(e) { /* fallback: reducedMotion stays false */ }

  // ── Helpers ────────────────────────────────────────────────
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }

  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const r = clamp(((n >> 16) & 255) + amt, 0, 255);
    const g = clamp(((n >> 8) & 255) + amt, 0, 255);
    const b = clamp((n & 255) + amt, 0, 255);
    return "rgb(" + r + "," + g + "," + b + ")";
  }

  // Grid cell (gx, gy) -> screen px (origin at canvas center-top area)
  function iso(gx, gy) {
    const gw = VENUES[venueLevel].grid.w;
    const ox = canvas.width / 2;
    const oy = 26;
    return {
      x: ox + (gx - gy) * CELL_W,
      y: oy + (gx + gy) * CELL_H
    };
  }

  function getVenue() { return venueLevel; }

  function setVenue(level) {
    const lv = clamp(Math.floor(level) || 0, 0, VENUES.length - 1);
    if (lv === venueLevel && mounted) return;
    venueLevel = lv;
    if (mounted && !destroyed) {
      spawnCustomers();
      if (window.gamePaused) {
        // redraw once so the change is visible even while paused
        drawFrame(0);
      }
    }
  }

  function spawnCustomers() {
    customers = [];
    tapHandlers = [];
    const v = VENUES[venueLevel];
    
    // T06: Calculate customer count based on venue max orders
    let maxOrders = 8; // default street venue
    if (typeof G !== 'undefined' && G && typeof G.venueLevel === 'number') {
      // Use venue type max orders from game config
      const venueTypes = [
        { maxOrders: 8 },   // street
        { maxOrders: 14 },  // mall
        { maxOrders: 20 },  // garden
        { maxOrders: 28 }   // park
      ];
      maxOrders = venueTypes[G.venueLevel]?.maxOrders || 8;
    }
    
    // Seated customers: ~40% of max orders (tables capacity)
    const seatedCount = Math.min(v.tables.length * 2, Math.ceil(maxOrders * 0.4));
    // Standing customers: remaining orders (show at door as "+N")
    const standingCount = Math.max(0, maxOrders - seatedCount);
    
    const palette = ["#E8C87A", "#FFD700", "#FDDCB5", "#D32F2F", "#1565C0", "#2E7D32"];
    
    // Seated customers at tables
    for (let i = 0; i < seatedCount; i++) {
      const t = v.tables[i % v.tables.length];
      const cx = t.x + t.w / 2;
      const cy = t.y + t.d / 2;
      customers.push({
        tx: cx,
        ty: cy,
        x: cx,
        y: cy,
        phase: Math.random() * Math.PI * 2,
        color: palette[i % palette.length],
        seated: true,
        state: 'wait',  // T07: tap-to-serve state
        orderIdx: null  // will be linked from G.orders
      });
    }
    
    // Standing customers near door (shown as queue)
    for (let i = 0; i < Math.min(standingCount, 8); i++) { // Cap visual standing at 8
      const doorX = 0.5;
      const doorY = v.grid.d - 1;
      const sx = doorX + (i % 3) * 0.8;
      const sy = doorY + Math.floor(i / 3) * 0.6;
      customers.push({
        tx: sx,
        ty: sy,
        x: sx,
        y: sy,
        phase: Math.random() * Math.PI * 2,
        color: palette[i % palette.length],
        seated: false,
        state: 'wait',  // T07: tap-to-serve state
        orderIdx: null
      });
    }
  }

  // T07: Sync tap hit-targets from customers each frame.
  // Each waiting customer gets a 44×44px logical-space hit zone centred on their
  // screen position. The scene converts these to screen coords in the pointerdown handler.
  function syncTapTargets() {
    tapHandlers = [];
    if (!canvas) return;
    const scale = canvas.width / 480;  // logical width is 480
    for (let i = 0; i < customers.length; i++) {
      const c = customers[i];
      if (c.state !== 'wait') continue;
      const p = iso(c.x, c.y);
      tapHandlers.push({
        id: i,
        x: p.x / scale,   // store in logical 480-space
        y: p.y / scale
      });
    }
  }

  // T07: Pointer-down handler — converts screen coords to 480×344 logical space,
  // finds nearest waiting customer within 26px, dispatches cafe:serve event.
  function onPointerDown(e) {
    if (!canvas || !mounted || destroyed) return;
    // Prevent double-fire on touch devices (pointerdown fires for both mouse and touch)
    if (e.pointerType === 'touch' && e.isPrimary === false) return;
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const scaleX = 480 / rect.width;
    const scaleY = 344 / rect.height;
    const lx = (e.clientX - rect.left) * scaleX;
    const ly = (e.clientY - rect.top) * scaleY;
    
    // Find nearest waiting customer within 26px logical space
    let bestDist = 26;
    let bestIdx = -1;
    for (let i = 0; i < tapHandlers.length; i++) {
      const th = tapHandlers[i];
      const dx = lx - th.x;
      const dy = ly - th.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = th.id;
      }
    }
    
    if (bestIdx >= 0) {
      // Dispatch cafe:serve event with the customer's order index
      // The event carries the customer index; index.html maps it to G.orders
      const evt = new CustomEvent('cafe:serve', {
        detail: { customerIdx: bestIdx, source: 'tap' },
        bubbles: true
      });
      canvas.dispatchEvent(evt);
    }
  }

  // ── T09: Season Overlay System ──────────────────────────────

  function setSeason(season) {
    if (['spring','summer','autumn','winter'].indexOf(season) >= 0) {
      currentSeason = season;
    }
  }

  // Draw season-specific overlay on top of the scene
  function drawSeasonOverlay(t) {
    if (!ctx || !canvas) return;
    const W = canvas.width, H = canvas.height;
    
    switch (currentSeason) {
      case 'spring':
        drawSpringOverlay(t, W, H);
        break;
      case 'summer':
        drawSummerOverlay(t, W, H);
        break;
      case 'autumn':
        drawAutumnOverlay(t, W, H);
        break;
      case 'winter':
        drawWinterOverlay(t, W, H);
        break;
    }
  }

  // Spring: apricot blossom branches + red envelopes
  function drawSpringOverlay(t, W, H) {
    // Pink blossom particles floating
    const blossomCount = 8;
    for (let i = 0; i < blossomCount; i++) {
      const phase = t * 0.5 + i * 1.3;
      const bx = (W * 0.1 + i * W / blossomCount + Math.sin(phase) * 20) % W;
      const by = (H * 0.1 + (t * 15 + i * 40) % H);
      const size = 2 + Math.sin(phase * 2) * 1;
      ctx.fillStyle = 'rgba(255, 183, 197, ' + (0.4 + Math.sin(phase) * 0.2) + ')';
      ctx.beginPath();
      ctx.arc(bx, by, size, 0, Math.PI * 2);
      ctx.fill();
    }
    
    // Red envelope decorations in corners
    ctx.fillStyle = 'rgba(220, 20, 60, 0.6)';
    ctx.fillRect(4, H - 30, 12, 16);
    ctx.fillStyle = '#FFD700';
    ctx.fillRect(6, H - 28, 8, 4);
    ctx.fillRect(W - 16, H - 30, 12, 16);
    ctx.fillRect(W - 14, H - 28, 8, 4);
  }

  // Summer: fan blades + harsh sunlight rays
  function drawSummerOverlay(t, W, H) {
    // Sunlight rays from top-right
    const rayCount = 5;
    ctx.save();
    ctx.globalAlpha = 0.08 + Math.sin(t * 2) * 0.03;
    ctx.fillStyle = '#FFD700';
    for (let i = 0; i < rayCount; i++) {
      const angle = -0.8 + i * 0.3;
      ctx.beginPath();
      ctx.moveTo(W, 0);
      ctx.lineTo(W - 60 - i * 30, H);
      ctx.lineTo(W - 40 - i * 30, H);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    
    // Fan blade indicator (bottom-left)
    const fanAngle = t * 3;
    ctx.save();
    ctx.translate(20, H - 20);
    ctx.rotate(fanAngle);
    ctx.strokeStyle = 'rgba(100, 149, 237, 0.5)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(i * Math.PI / 2) * 8, Math.sin(i * Math.PI / 2) * 8);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Autumn: yellow/brown leaves falling
  function drawAutumnOverlay(t, W, H) {
    const leafCount = 6;
    const leafColors = ['#DAA520', '#CD853F', '#B8860B', '#8B4513'];
    for (let i = 0; i < leafCount; i++) {
      const phase = t * 0.7 + i * 2.1;
      const lx = (W * 0.05 + i * W / leafCount + Math.sin(phase) * 30) % W;
      const ly = (t * 20 + i * 50) % H;
      const rot = phase * 0.5;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(rot);
      ctx.fillStyle = leafColors[i % leafColors.length];
      // Simple leaf shape
      ctx.beginPath();
      ctx.ellipse(0, 0, 4, 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    
    // Warm tint overlay
    ctx.fillStyle = 'rgba(218, 165, 32, 0.04)';
    ctx.fillRect(0, 0, W, H);
  }

  // Winter: colored lights + snowflake accents
  function drawWinterOverlay(t, W, H) {
    // Colored string lights across top
    const lightColors = ['#FF0000', '#00FF00', '#0080FF', '#FFD700', '#FF69B4'];
    const lightCount = 8;
    for (let i = 0; i < lightCount; i++) {
      const lx = 20 + i * (W - 40) / (lightCount - 1);
      const ly = 8 + Math.sin(t * 2 + i * 0.8) * 3;
      const glow = 0.5 + Math.sin(t * 3 + i * 1.2) * 0.3;
      ctx.fillStyle = lightColors[i % lightColors.length];
      ctx.globalAlpha = glow;
      ctx.beginPath();
      ctx.arc(lx, ly, 3, 0, Math.PI * 2);
      ctx.fill();
      // Glow halo
      ctx.globalAlpha = glow * 0.3;
      ctx.beginPath();
      ctx.arc(lx, ly, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    
    // Subtle snowflake particles
    const snowCount = 5;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    for (let i = 0; i < snowCount; i++) {
      const phase = t * 0.4 + i * 1.7;
      const sx = (W * 0.1 + i * W / snowCount + Math.sin(phase) * 15) % W;
      const sy = (t * 10 + i * 60) % H;
      ctx.beginPath();
      ctx.arc(sx, sy, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ── T08: Visual Effects System ──────────────────────────────

  // Spawn a serve animation (cup flies from customer to counter, coins fly to money box)
  function spawnServeEffect(customerIdx) {
    if (!canvas || !mounted) return;
    const c = customers[customerIdx];
    if (!c) return;
    const p = iso(c.x, c.y);
    const scale = canvas.width / 480;
    
    // Cup fly: 500ms
    serveAnimations.push({
      type: 'cup',
      x: p.x / scale,
      y: p.y / scale,
      tx: 240, // centre of canvas (money box area)
      ty: 172,
      progress: 0,
      duration: 500,
      startTime: Date.now(),
      color: '#8B4513'
    });
    
    // Coins fly: 700ms
    for (let i = 0; i < 3; i++) {
      serveAnimations.push({
        type: 'coin',
        x: p.x / scale + (Math.random() - 0.5) * 20,
        y: p.y / scale - 10,
        tx: 240 + (Math.random() - 0.5) * 30,
        ty: 172,
        progress: 0,
        duration: 700,
        startTime: Date.now(),
        color: '#FFD700'
      });
    }
    
    // Mark customer as served (remove from tap targets)
    c.state = 'served';
    
    // Auto-clean after max duration
    setTimeout(function() {
      serveAnimations = serveAnimations.filter(function(a) { return Date.now() - a.startTime < a.duration; });
    }, 800);
  }

  // Combo display: bounce text when combo >= 3
  function showComboEffect(count) {
    if (reducedMotion) return; // respect prefers-reduced-motion
    comboDisplay = { active: true, text: 'COMBO ×' + count, timer: 600, startTime: Date.now() };
    setTimeout(function() {
      if (comboDisplay.text === 'COMBO ×' + count) comboDisplay.active = false;
    }, 600);
  }

  // Rush hour visual: sky turns orange, scrolling banner
  function startRushHourVisual() {
    rushHourVisual = { active: true, timer: 0, startTime: Date.now() };
  }

  function endRushHourVisual() {
    rushHourVisual.active = false;
  }

  // Level up confetti: 1.2s burst
  function spawnLevelUpConfetti() {
    if (reducedMotion) return;
    levelUpConfetti = [];
    const colors = ['#FFD700', '#FF6347', '#4FC3F7', '#2E7D32', '#FF69B4', '#9B59B6'];
    for (let i = 0; i < 30; i++) {
      levelUpConfetti.push({
        x: 240 + (Math.random() - 0.5) * 200,
        y: -10,
        vx: (Math.random() - 0.5) * 4,
        vy: 1 + Math.random() * 3,
        size: 3 + Math.random() * 4,
        color: colors[i % colors.length],
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.3
      });
    }
    setTimeout(function() { levelUpConfetti = []; }, 1200);
  }

  // Angry customer effect: gray smoke + star shake
  function spawnAngryEffect(customerIdx) {
    if (!canvas || !mounted) return;
    const c = customers[customerIdx];
    if (!c) return;
    const p = iso(c.x, c.y);
    const scale = canvas.width / 480;
    
    angryEffects.push({
      x: p.x / scale,
      y: p.y / scale - 15,
      timer: 500,
      startTime: Date.now(),
      type: 'angry'
    });
    
    // Mark customer as gone
    c.state = 'gone';
  }

  // Update all effects (call each frame)
  function updateEffects(dt) {
    // Serve animations
    const now = Date.now();
    serveAnimations = serveAnimations.filter(function(a) {
      a.progress = Math.min(1, (now - a.startTime) / a.duration);
      return a.progress < 1;
    });
    
    // Angry effects
    angryEffects = angryEffects.filter(function(e) {
      e.timer = 500 - (now - e.startTime);
      return e.timer > 0;
    });
    
    // Level up confetti
    levelUpConfetti.forEach(function(p) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.1; // gravity
      p.rotation += p.rotSpeed;
    });
    levelUpConfetti = levelUpConfetti.filter(function(p) { return p.y < 400; });
    
    // Combo display
    if (comboDisplay.active && now - comboDisplay.startTime > 600) {
      comboDisplay.active = false;
    }
    
    // Rush hour visual
    if (rushHourVisual.active) {
      rushHourVisual.timer = now - rushHourVisual.startTime;
    }
  }

  // Draw all effects
  function drawEffects(t) {
    if (!ctx || !canvas) return;
    const W = canvas.width, H = canvas.height;
    
    // Rush hour: orange sky tint + scrolling banner
    if (rushHourVisual.active) {
      const alpha = 0.15 + Math.sin(t * 3) * 0.05;
      ctx.fillStyle = 'rgba(255, 140, 0, ' + alpha + ')';
      ctx.fillRect(0, 0, W, H);
      
      // Scrolling banner text at top
      if (!reducedMotion) {
        const bannerText = '🔥 RUSH HOUR — 2x ORDERS! 🔥';
        ctx.font = 'bold 14px monospace';
        ctx.textAlign = 'left';
        const textW = ctx.measureText(bannerText).width;
        const scrollX = W - ((t * 80) % (W + textW));
        ctx.fillStyle = 'rgba(255, 215, 0, 0.9)';
        ctx.fillText(bannerText, scrollX, 16);
      }
    }
    
    // Serve animations (cup + coins)
    serveAnimations.forEach(function(a) {
      const px = a.x + (a.tx - a.x) * a.progress;
      const py = a.y + (a.ty - a.y) * a.progress - Math.sin(a.progress * Math.PI) * 20;
      ctx.fillStyle = a.color;
      if (a.type === 'cup') {
        ctx.fillRect(px - 3, py - 4, 6, 8);
      } else {
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    
    // Combo display
    if (comboDisplay.active) {
      const elapsed = Date.now() - comboDisplay.startTime;
      const bounce = reducedMotion ? 0 : Math.abs(Math.sin(elapsed * 0.01)) * 8;
      ctx.font = 'bold 18px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFD700';
      ctx.fillText(comboDisplay.text, W / 2, H / 2 - 40 - bounce);
      
      // Orange glow border
      if (!reducedMotion) {
        ctx.strokeStyle = 'rgba(255, 140, 0, ' + (0.5 + Math.sin(elapsed * 0.005) * 0.3) + ')';
        ctx.lineWidth = 3;
        ctx.strokeRect(2, 2, W - 4, H - 4);
      }
    }
    
    // Level up confetti
    levelUpConfetti.forEach(function(p) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
      ctx.restore();
    });
    
    // Angry effects (gray smoke puffs)
    angryEffects.forEach(function(e) {
      const elapsed = Date.now() - e.startTime;
      const alpha = Math.max(0, 1 - elapsed / 500);
      ctx.fillStyle = 'rgba(128, 128, 128, ' + (alpha * 0.6) + ')';
      for (let i = 0; i < 3; i++) {
        const ox = Math.sin(elapsed * 0.01 + i * 2) * 5;
        const oy = -elapsed * 0.02 - i * 4;
        ctx.beginPath();
        ctx.arc(e.x + ox, e.y + oy, 4 + i, 0, Math.PI * 2);
        ctx.fill();
      }
      // Angry face emoji
      if (alpha > 0.3) {
        ctx.font = '16px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('😠', e.x, e.y - 10);
      }
    });
  }

  // ── Drawing ────────────────────────────────────────────────
  function drawIsoDiamond(gx, gy, color, height) {
    const p = iso(gx, gy);
    const h = height || 0;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - h);
    ctx.lineTo(p.x + CELL_W, p.y + CELL_H - h);
    ctx.lineTo(p.x, p.y + CELL_H * 2 - h);
    ctx.lineTo(p.x - CELL_W, p.y + CELL_H - h);
    ctx.closePath();
    ctx.fill();
  }

  function drawIsoBox(gx, gy, w, d, h, topColor, sideColor) {
    // Top face
    const p00 = iso(gx, gy);
    const p10 = iso(gx + w, gy);
    const p11 = iso(gx + w, gy + d);
    const p01 = iso(gx, gy + d);
    // Top
    ctx.fillStyle = topColor;
    ctx.beginPath();
    ctx.moveTo(p00.x, p00.y - h);
    ctx.lineTo(p10.x, p10.y - h);
    ctx.lineTo(p11.x, p11.y - h);
    ctx.lineTo(p01.x, p01.y - h);
    ctx.closePath();
    ctx.fill();
    // Right side
    ctx.fillStyle = shade(sideColor, -18);
    ctx.beginPath();
    ctx.moveTo(p10.x, p10.y - h);
    ctx.lineTo(p11.x, p11.y - h);
    ctx.lineTo(p11.x, p11.y);
    ctx.lineTo(p10.x, p10.y);
    ctx.closePath();
    ctx.fill();
    // Left side
    ctx.fillStyle = sideColor;
    ctx.beginPath();
    ctx.moveTo(p01.x, p01.y - h);
    ctx.lineTo(p11.x, p11.y - h);
    ctx.lineTo(p11.x, p11.y);
    ctx.lineTo(p01.x, p01.y);
    ctx.closePath();
    ctx.fill();
  }

  function drawTable(t) {
    const v = VENUES[venueLevel];
    drawIsoBox(t.x, t.y, t.w, t.d, 10, v.wood, v.woodDark);
    // chairs (simple dots around table)
    const cx = t.x + t.w / 2, cy = t.y + t.d / 2;
    const chairColor = shade(v.woodDark, 10);
    [[-1.2, 0], [1.2, 0], [0, -1.2], [0, 1.2]].forEach(function (off) {
      const p = iso(cx + off[0], cy + off[1]);
      ctx.fillStyle = chairColor;
      ctx.beginPath();
      ctx.arc(p.x, p.y - 6, 3, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function drawCounter(c) {
    const v = VENUES[venueLevel];
    drawIsoBox(c.x, c.y, c.w, c.d, 14, shade(v.accent, 20), v.woodDark);
    // espresso machine block
    const p = iso(c.x + c.w / 2, c.y);
    ctx.fillStyle = "#3B3B3F";
    ctx.fillRect(p.x - 5, p.y - 26, 10, 12);
    ctx.fillStyle = "#FFD700";
    ctx.fillRect(p.x - 3, p.y - 24, 6, 3);
  }

  function drawPlant(pt) {
    const p = iso(pt.x, pt.y);
    // pot
    ctx.fillStyle = "#C67B30";
    ctx.beginPath();
    ctx.moveTo(p.x - 4, p.y - 2);
    ctx.lineTo(p.x + 4, p.y - 2);
    ctx.lineTo(p.x + 3, p.y + 4);
    ctx.lineTo(p.x - 3, p.y + 4);
    ctx.closePath();
    ctx.fill();
    // leaves
    ctx.fillStyle = "#4CAF50";
    ctx.beginPath();
    ctx.arc(p.x, p.y - 8, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#2E7D32";
    ctx.beginPath();
    ctx.arc(p.x - 3, p.y - 11, 4, 0, Math.PI * 2);
    ctx.arc(p.x + 3, p.y - 10, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawDecor(d) {
    const p = iso(d.x, d.y);
    if (d.type === "sign") {
      ctx.fillStyle = "#FFD54F";
      ctx.fillRect(p.x - 8, p.y - 30, 16, 10);
      ctx.fillStyle = "#3B2F1B";
      ctx.font = "8px monospace";
      ctx.textAlign = "center";
      ctx.fillText("CAFÉ", p.x, p.y - 22);
    } else if (d.type === "fence") {
      ctx.strokeStyle = "#8B5E3C";
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(p.x + i * 6, p.y);
        ctx.lineTo(p.x + i * 6, p.y - 14);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - 12);
      ctx.lineTo(p.x + 18, p.y - 12);
      ctx.stroke();
    } else if (d.type === "fountain") {
      ctx.fillStyle = "#A8C8E0";
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 14, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#D8ECF8";
      ctx.beginPath();
      ctx.ellipse(p.x, p.y - 2, 8, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#A8C8E0";
      ctx.fillRect(p.x - 2, p.y - 14, 4, 12);
    }
  }

  function drawCustomer(c, t) {
    const bob = Math.sin(t * 2 + c.phase) * 1.5;
    const p = iso(c.x, c.y);
    const y = p.y - 8 + bob;
    // body
    ctx.fillStyle = c.color;
    ctx.fillRect(p.x - 3, y, 6, 8);
    // head
    ctx.fillStyle = "#FDDCB5";
    ctx.beginPath();
    ctx.arc(p.x, y - 4, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawBarista(t) {
    const bob = Math.sin(t * 3) * 1;
    const p = iso(barista.x, barista.y);
    const y = p.y - 10 + bob;
    // body (apron)
    ctx.fillStyle = "#2C5F7C";
    ctx.fillRect(p.x - 4, y, 8, 10);
    // head
    ctx.fillStyle = "#FDDCB5";
    ctx.beginPath();
    ctx.arc(p.x, y - 5, 4.5, 0, Math.PI * 2);
    ctx.fill();
    // hair
    ctx.fillStyle = "#3B2F1B";
    ctx.beginPath();
    ctx.arc(p.x, y - 7, 4, Math.PI, 0);
    ctx.fill();
  }

  function emitParticle() {
    if (particles.length >= MAX_PARTICLES) return;
    const v = VENUES[venueLevel];
    const c = v.counter;
    const p = iso(c.x + c.w / 2, c.y);
    particles.push({
      x: p.x + (Math.random() - 0.5) * 6,
      y: p.y - 20,
      vx: (Math.random() - 0.5) * 0.3,
      vy: -0.4 - Math.random() * 0.3,
      life: 1,
      decay: 0.012 + Math.random() * 0.01,
      size: 1.5 + Math.random() * 2
    });
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.life -= pt.decay;
      if (pt.life <= 0) particles.splice(i, 1);
    }
  }

  function drawParticles() {
    particles.forEach(function (pt) {
      ctx.fillStyle = "rgba(255,255,255," + (pt.life * 0.5).toFixed(2) + ")";
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * pt.life, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // ── Trend Item Custom Drawings (T05) ────────────────────────
  // TREND_ART: maps trend id -> { slot, at: [x, y], draw: drawingFnName }
  // ART: drawing functions for custom trend items
  const TREND_ART = {
    // Epic items (first 20 by rarity order)
    t_piano: { slot: 'floor', at: [2.5, 4.5], draw: 'piano' },
    t_sky: { slot: 'wall', at: [11, 1], draw: 'skyLounge' },
    t_rooftop: { slot: 'floor', at: [8.5, 8.5], draw: 'rooftopBar' },
    t_artwall: { slot: 'wall', at: [0.5, 7], draw: 'artWall' },
    t_privroom: { slot: 'floor', at: [10.5, 10.5], draw: 'privateRoom' },
    t_petzone: { slot: 'floor', at: [4.5, 10.5], draw: 'petZone' },
    t_gaming: { slot: 'floor', at: [8.4, 8.2], draw: 'arcade' },
    t_japanese: { slot: 'floor', at: [1.5, 8.5], draw: 'zenCorner' },
    t_industrial: { slot: 'wall', at: [11.5, 5], draw: 'industrial' },
    t_karaoke: { slot: 'floor', at: [6.5, 11], draw: 'karaoke' },
    t_boardgame: { slot: 'floor', at: [3.5, 11], draw: 'boardGame' },
    t_cowork: { slot: 'floor', at: [5.5, 11], draw: 'cowork' },
    t_date: { slot: 'floor', at: [9.5, 4.5], draw: 'dateCorner' },
    t_yoga: { slot: 'floor', at: [2.5, 11], draw: 'yoga' },
    t_anime: { slot: 'wall', at: [0.5, 3], draw: 'anime' },
    t_lofig: { slot: 'floor', at: [7.5, 11], draw: 'lofi' },
    t_genshin: { slot: 'floor', at: [4.5, 11], draw: 'genshin' },
    t_mlbb: { slot: 'floor', at: [6.5, 11], draw: 'mlbb' },
    t_instawall: { slot: 'wall', at: [11.5, 3], draw: 'instaWall' },
    t_tiktok: { slot: 'floor', at: [5.5, 11], draw: 'tiktok' }
  };

  // ART drawing functions
  const ART = {
    piano(x, y, T) {
      shadow(x, y, 0.4);
      box(x - 0.4, y - 0.2, 0, 0.8, 0.4, 20, '#1a1a1a');
      onFaceY(x - 0.4, y + 0.2, 20, () => {
        // Piano keys
        for (let i = 0; i < 8; i++) {
          ctx.fillStyle = i % 2 === 0 ? '#FFF' : '#000';
          ctx.fillRect(x - 0.35 + i * 0.08, y - 0.15, 0.06, 0.08);
        }
      });
    },
    skyLounge(x, y, T) {
      // Wall art - city skyline
      shadow(x, y, 0.3);
      box(x - 0.5, y - 0.1, 0, 1.0, 0.2, 30, '#4FC3F7');
      onFaceY(x - 0.5, y + 0.1, 30, () => {
        // Buildings
        const colors = ['#FFD700', '#FF6347', '#4169E1', '#32CD32'];
        for (let i = 0; i < 5; i++) {
          ctx.fillStyle = colors[i % colors.length];
          ctx.fillRect(x - 0.4 + i * 0.15, y - 0.05, 0.1, 0.05 + Math.random() * 0.03);
        }
      });
    },
    rooftopBar(x, y, T) {
      shadow(x, y, 0.5);
      box(x - 0.3, y - 0.3, 0, 0.6, 0.6, 15, '#8B4513');
      onFaceY(x - 0.3, y + 0.3, 15, () => {
        // Bar surface with bottles
        ctx.fillStyle = '#654321';
        ctx.fillRect(x - 0.25, y - 0.25, 0.5, 0.05);
        for (let i = 0; i < 3; i++) {
          ctx.fillStyle = ['#FF6B6B', '#4ECDC4', '#45B7D1'][i];
          ctx.fillRect(x - 0.2 + i * 0.15, y - 0.2, 0.04, 0.08);
        }
      });
    },
    artWall(x, y, T) {
      shadow(x, y, 0.4);
      box(x - 0.4, y - 0.05, 0, 0.8, 0.1, 35, '#FFF');
      onFaceY(x - 0.4, y + 0.05, 35, () => {
        // Abstract art frames
        const frameColors = ['#FF6347', '#4169E1', '#32CD32', '#FFD700'];
        for (let i = 0; i < 4; i++) {
          ctx.fillStyle = frameColors[i];
          ctx.fillRect(x - 0.35 + i * 0.18, y - 0.02, 0.12, 0.08);
        }
      });
    },
    privateRoom(x, y, T) {
      shadow(x, y, 0.5);
      box(x - 0.25, y - 0.25, 0, 0.5, 0.5, 25, '#8B0000');
      onFaceY(x - 0.25, y + 0.25, 25, () => {
        // Door
        ctx.fillStyle = '#654321';
        ctx.fillRect(x - 0.1, y - 0.2, 0.2, 0.15);
        ctx.fillStyle = '#FFD700';
        ctx.fillRect(x + 0.05, y - 0.15, 0.03, 0.03);
      });
    },
    petZone(x, y, T) {
      shadow(x, y, 0.4);
      box(x - 0.3, y - 0.3, 0, 0.6, 0.6, 10, '#90EE90');
      onFaceY(x - 0.3, y + 0.3, 10, () => {
        // Pet beds
        ctx.fillStyle = '#FFB6C1';
        ctx.fillRect(x - 0.2, y - 0.2, 0.15, 0.1);
        ctx.fillStyle = '#87CEEB';
        ctx.fillRect(x + 0.05, y - 0.2, 0.15, 0.1);
      });
    },
    arcade(x, y, T) {
      shadow(x, y, 0.5);
      box(x - 0.3, y - 0.3, 0, 0.6, 0.6, 40, '#5b57c9');
      onFaceY(x - 0.3, y + 0.3, 40, () => {
        rr(3, 5, 9, 9, 1, '#8fe0ff');
      });
    },
    zenCorner(x, y, T) {
      shadow(x, y, 0.4);
      box(x - 0.35, y - 0.2, 0, 0.7, 0.4, 12, '#D2B48C');
      onFaceY(x - 0.35, y + 0.2, 12, () => {
        // Zen garden sand pattern
        ctx.strokeStyle = '#C0C0C0';
        ctx.lineWidth = 0.5;
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.arc(x, y - 0.1 + i * 0.05, 0.15 - i * 0.03, 0, Math.PI * 2);
          ctx.stroke();
        }
      });
    },
    industrial(x, y, T) {
      shadow(x, y, 0.4);
      box(x - 0.3, y - 0.1, 0, 0.6, 0.2, 30, '#696969');
      onFaceY(x - 0.3, y + 0.1, 30, () => {
        // Pipes
        ctx.strokeStyle = '#A9A9A9';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x - 0.2, y - 0.05);
        ctx.lineTo(x + 0.2, y - 0.05);
        ctx.stroke();
      });
    },
    karaoke(x, y, T) {
      shadow(x, y, 0.5);
      box(x - 0.25, y - 0.25, 0, 0.5, 0.5, 35, '#4B0082');
      onFaceY(x - 0.25, y + 0.25, 35, () => {
        // Microphone
        ctx.fillStyle = '#FFD700';
        ctx.fillRect(x - 0.05, y - 0.2, 0.1, 0.05);
        ctx.fillStyle = '#000';
        ctx.fillRect(x - 0.03, y - 0.18, 0.06, 0.02);
      });
    },
    boardGame(x, y, T) {
      shadow(x, y, 0.4);
      box(x - 0.3, y - 0.3, 0, 0.6, 0.6, 8, '#DEB887');
      onFaceY(x - 0.3, y + 0.3, 8, () => {
        // Game board
        ctx.fillStyle = '#228B22';
        ctx.fillRect(x - 0.2, y - 0.2, 0.4, 0.4);
        ctx.fillStyle = '#FFF';
        ctx.fillRect(x - 0.15, y - 0.15, 0.3, 0.3);
      });
    },
    cowork(x, y, T) {
      shadow(x, y, 0.5);
      box(x - 0.3, y - 0.2, 0, 0.6, 0.4, 20, '#4682B4');
      onFaceY(x - 0.3, y + 0.2, 20, () => {
        // Laptop screens
        ctx.fillStyle = '#1C1C1C';
        ctx.fillRect(x - 0.2, y - 0.15, 0.15, 0.1);
        ctx.fillStyle = '#4169E1';
        ctx.fillRect(x - 0.18, y - 0.14, 0.11, 0.08);
      });
    },
    dateCorner(x, y, T) {
      shadow(x, y, 0.4);
      box(x - 0.25, y - 0.25, 0, 0.5, 0.5, 15, '#FFB6C1');
      onFaceY(x - 0.25, y + 0.25, 15, () => {
        // Heart
        ctx.fillStyle = '#FF0000';
        ctx.beginPath();
        ctx.moveTo(x, y - 0.2);
        ctx.bezierCurveTo(x - 0.1, y - 0.25, x - 0.1, y - 0.15, x, y - 0.1);
        ctx.bezierCurveTo(x + 0.1, y - 0.15, x + 0.1, y - 0.25, x, y - 0.2);
        ctx.fill();
      });
    },
    yoga(x, y, T) {
      shadow(x, y, 0.4);
      box(x - 0.3, y - 0.2, 0, 0.6, 0.4, 10, '#98FB98');
      onFaceY(x - 0.3, y + 0.2, 10, () => {
        // Yoga mat
        ctx.fillStyle = '#DDA0DD';
        ctx.fillRect(x - 0.25, y - 0.15, 0.5, 0.05);
      });
    },
    anime(x, y, T) {
      shadow(x, y, 0.3);
      box(x - 0.4, y - 0.05, 0, 0.8, 0.1, 30, '#FF69B4');
      onFaceY(x - 0.4, y + 0.05, 30, () => {
        // Anime poster
        ctx.fillStyle = '#FFF';
        ctx.fillRect(x - 0.3, y - 0.02, 0.6, 0.06);
        ctx.fillStyle = '#FF1493';
        ctx.fillRect(x - 0.25, y, 0.5, 0.04);
      });
    },
    lofi(x, y, T) {
      shadow(x, y, 0.5);
      box(x - 0.25, y - 0.25, 0, 0.5, 0.5, 18, '#2F4F4F');
      onFaceY(x - 0.25, y + 0.25, 18, () => {
        // Headphones
        ctx.strokeStyle = '#FFD700';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(x, y - 0.2, 0.08, Math.PI, 0);
        ctx.stroke();
        ctx.fillStyle = '#FFD700';
        ctx.fillRect(x - 0.08, y - 0.2, 0.04, 0.04);
        ctx.fillRect(x + 0.04, y - 0.2, 0.04, 0.04);
      });
    },
    genshin(x, y, T) {
      shadow(x, y, 0.4);
      box(x - 0.3, y - 0.2, 0, 0.6, 0.4, 25, '#4169E1');
      onFaceY(x - 0.3, y + 0.2, 25, () => {
        // Genshin star
        ctx.fillStyle = '#FFD700';
        for (let i = 0; i < 5; i++) {
          const angle = (i / 5) * Math.PI * 2 - Math.PI / 2;
          ctx.fillRect(x + Math.cos(angle) * 0.1 - 0.02, y - 0.15 + Math.sin(angle) * 0.08, 0.04, 0.04);
        }
      });
    },
    mlbb(x, y, T) {
      shadow(x, y, 0.4);
      box(x - 0.3, y - 0.2, 0, 0.6, 0.4, 25, '#8B0000');
      onFaceY(x - 0.3, y + 0.2, 25, () => {
        // MLBB sword
        ctx.fillStyle = '#C0C0C0';
        ctx.fillRect(x - 0.02, y - 0.18, 0.04, 0.12);
        ctx.fillStyle = '#FFD700';
        ctx.fillRect(x - 0.04, y - 0.06, 0.08, 0.03);
      });
    },
    instaWall(x, y, T) {
      shadow(x, y, 0.3);
      box(x - 0.4, y - 0.05, 0, 0.8, 0.1, 35, '#FF1493');
      onFaceY(x - 0.4, y + 0.05, 35, () => {
        // Instagram photo grid
        ctx.fillStyle = '#FFF';
        ctx.fillRect(x - 0.3, y - 0.02, 0.6, 0.06);
        const colors = ['#FF6347', '#4169E1', '#32CD32', '#FFD700', '#FF69B4', '#9370DB'];
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle = colors[i];
          ctx.fillRect(x - 0.28 + (i % 3) * 0.18, y - 0.01 + Math.floor(i / 3) * 0.03, 0.14, 0.025);
        }
      });
    },
    tiktok(x, y, T) {
      shadow(x, y, 0.5);
      box(x - 0.25, y - 0.25, 0, 0.5, 0.5, 30, '#000000');
      onFaceY(x - 0.25, y + 0.25, 30, () => {
        // TikTok logo
        ctx.fillStyle = '#FF0050';
        ctx.fillRect(x - 0.15, y - 0.2, 0.08, 0.08);
        ctx.fillStyle = '#00F2EA';
        ctx.fillRect(x + 0.07, y - 0.2, 0.08, 0.08);
        ctx.fillStyle = '#FFF';
        ctx.fillRect(x - 0.05, y - 0.18, 0.1, 0.04);
      });
    }
  };

  // Helper functions for ART drawings
  function shadow(x, y, size) {
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath();
    ctx.ellipse(x, y + size * 0.1, size * 0.8, size * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function box(x, y, z, w, d, h, color) {
    drawIsoBox(x, y, w, d, h, color, shade(color, -20));
  }

  function onFaceY(x, y, h, drawFn) {
    ctx.save();
    const p = iso(x, y);
    ctx.translate(p.x, p.y - h);
    drawFn();
    ctx.restore();
  }

  function rr(x, y, w, h, r, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }

  // ── Equipment Drawing (T04) ──────────────────────────────
  function drawEquipment() {
    if (typeof G === 'undefined' || !G.equipment) return;
    const eq = G.equipment;
    const t = animTime;
    
    // WiFi router (wall right, on shelf)
    if (eq.wifi > 0) {
      const p = iso(10, 1);
      // Router box
      ctx.fillStyle = '#2C2C2C';
      ctx.fillRect(p.x - 6, p.y - 12, 12, 6);
      // Blinking signal rings
      for (let i = 0; i < 3; i++) {
        const phase = (t * 2 + i * 0.3) % 1;
        const alpha = Math.sin(phase * Math.PI) * 0.7;
        ctx.strokeStyle = `rgba(76, 175, 80, ${alpha})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(p.x, p.y - 14, 4 + i * 3 + Math.sin(t * 3 + i) * 2, -Math.PI * 0.8, Math.PI * 0.8);
        ctx.stroke();
      }
    }
    
    // Bar counter (extends counter end, x≈8)
    if (eq.bar_counter > 0) {
      const baseX = 8, baseY = 2;
      // Extended counter surface
      drawIsoBox(baseX, baseY, 2, 1, 18, shade(VENUES[venueLevel].accent, 30), VENUES[venueLevel].woodDark);
      // 2 stools
      for (let i = 0; i < 2; i++) {
        const sp = iso(baseX + 0.5 + i * 1.2, baseY + 1.5);
        ctx.fillStyle = '#8B4513';
        ctx.fillRect(sp.x - 3, sp.y - 8, 6, 2);
        ctx.fillStyle = '#654321';
        ctx.fillRect(sp.x - 1, sp.y - 6, 2, 6);
      }
      // Colored bottles
      const bottleColors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A'];
      for (let i = 0; i < 4; i++) {
        const bp = iso(baseX + 0.3 + i * 0.4, baseY + 0.5);
        ctx.fillStyle = bottleColors[i % bottleColors.length];
        ctx.fillRect(bp.x - 1.5, bp.y - 16, 3, 8);
        ctx.fillStyle = '#FFF';
        ctx.fillRect(bp.x - 1, bp.y - 18, 2, 2);
      }
    }
    
    // Auto espresso robot (on counter, x≈7.4)
    if (eq.auto_espresso > 0) {
      const p = iso(7.4, 2);
      // Robot body
      ctx.fillStyle = '#708090';
      ctx.fillRect(p.x - 5, p.y - 20, 10, 12);
      // Head
      ctx.fillStyle = '#A9A9A9';
      ctx.fillRect(p.x - 4, p.y - 24, 8, 6);
      // Moving arm
      const armAngle = Math.sin(t * 4) * 0.3;
      ctx.strokeStyle = '#2F4F4F';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x + 5, p.y - 16);
      ctx.lineTo(p.x + 8 + Math.sin(armAngle) * 3, p.y - 12 + Math.cos(armAngle) * 2);
      ctx.stroke();
      // Eye LED
      ctx.fillStyle = Math.sin(t * 5) > 0 ? '#FF0000' : '#8B0000';
      ctx.fillRect(p.x - 1, p.y - 22, 2, 2);
    }
    
    // Cooling system (AC unit, left wall, on window)
    if (eq.cooling_sys > 0) {
      const p = iso(0.5, 5);
      // AC unit box
      ctx.fillStyle = '#F5F5F5';
      ctx.fillRect(p.x - 8, p.y - 28, 16, 8);
      // Vent lines
      ctx.strokeStyle = '#B0B0B0';
      ctx.lineWidth = 1;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(p.x - 6 + i * 4, p.y - 26);
        ctx.lineTo(p.x - 6 + i * 4, p.y - 22);
        ctx.stroke();
      }
      // Wind lines (animated)
      ctx.strokeStyle = 'rgba(173, 216, 230, 0.6)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 4; i++) {
        const offset = Math.sin(t * 2 + i * 0.5) * 2;
        ctx.beginPath();
        ctx.moveTo(p.x + 8, p.y - 24 + i * 2);
        ctx.quadraticCurveTo(p.x + 12 + offset, p.y - 24 + i * 2, p.x + 16, p.y - 22 + i * 2);
        ctx.stroke();
      }
    }
    
    // Premium store (shelf with boxes and coffee bags, right back corner)
    if (eq.premium_store > 0) {
      const p = iso(11, 10);
      // Shelf structure
      ctx.fillStyle = '#8B7355';
      ctx.fillRect(p.x - 10, p.y - 24, 20, 2);
      ctx.fillRect(p.x - 10, p.y - 16, 20, 2);
      // Boxes
      const boxColors = ['#D2691E', '#CD853F', '#DEB887'];
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = boxColors[i % boxColors.length];
        ctx.fillRect(p.x - 8 + i * 6, p.y - 22, 5, 6);
      }
      // Coffee bags
      ctx.fillStyle = '#3C1414';
      ctx.fillRect(p.x - 6, p.y - 14, 4, 8);
      ctx.fillStyle = '#F5DEB3';
      ctx.fillRect(p.x - 5, p.y - 13, 2, 2);
      ctx.fillStyle = '#2F1B14';
      ctx.fillRect(p.x + 2, p.y - 14, 4, 8);
      ctx.fillStyle = '#FFF8DC';
      ctx.fillRect(p.x + 3, p.y - 13, 2, 2);
    }
    
    // Outdoor tent (striped awning, outside left door)
    if (eq.outdoor_tent > 0) {
      const p = iso(-1, 6);
      // Tent poles
      ctx.strokeStyle = '#654321';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x - 8, p.y);
      ctx.lineTo(p.x - 8, p.y - 20);
      ctx.moveTo(p.x + 8, p.y);
      ctx.lineTo(p.x + 8, p.y - 20);
      ctx.stroke();
      // Striped awning
      const stripeWidth = 4;
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#FF6347' : '#FFFACD';
        ctx.fillRect(p.x - 8 + i * stripeWidth, p.y - 20, stripeWidth, 6);
      }
      // Scalloped edge
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#FF6347' : '#FFFACD';
        ctx.beginPath();
        ctx.arc(p.x - 6 + i * stripeWidth, p.y - 14, 2, 0, Math.PI);
        ctx.fill();
      }
    }
    
    // Chandelier (hanging light, center room, z≈90)
    if (eq.chandelier > 0) {
      const p = iso(6, 6);
      // Chain
      ctx.strokeStyle = '#B8860B';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - 40);
      ctx.lineTo(p.x, p.y - 30);
      ctx.stroke();
      // Main body
      ctx.fillStyle = '#FFD700';
      ctx.beginPath();
      ctx.arc(p.x, p.y - 28, 6, 0, Math.PI * 2);
      ctx.fill();
      // Crystal drops
      const dropCount = 6;
      for (let i = 0; i < dropCount; i++) {
        const angle = (i / dropCount) * Math.PI * 2;
        const dx = Math.cos(angle) * 8;
        const dy = Math.sin(angle) * 4;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.beginPath();
        ctx.moveTo(p.x + dx, p.y - 26 + dy);
        ctx.lineTo(p.x + dx - 1, p.y - 22 + dy);
        ctx.lineTo(p.x + dx + 1, p.y - 22 + dy);
        ctx.closePath();
        ctx.fill();
      }
      // Glow effect (night mode)
      const glow = 0.3 + Math.sin(t * 2) * 0.1;
      ctx.fillStyle = `rgba(255, 215, 0, ${glow})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y - 28, 12, 0, Math.PI * 2);
      ctx.fill();
    }
    
    // Smart POS (large screen, replace current cash register)
    if (eq.smart_pos > 0) {
      const c = VENUES[venueLevel].counter;
      const p = iso(c.x + c.w / 2, c.y);
      // Screen frame
      ctx.fillStyle = '#1C1C1C';
      ctx.fillRect(p.x - 8, p.y - 22, 16, 10);
      // Screen display
      ctx.fillStyle = '#4169E1';
      ctx.fillRect(p.x - 7, p.y - 21, 14, 8);
      // Chart bars (animated)
      const barCount = 4;
      for (let i = 0; i < barCount; i++) {
        const height = 2 + Math.sin(t * 3 + i) * 2;
        ctx.fillStyle = '#00FF7F';
        ctx.fillRect(p.x - 5 + i * 3, p.y - 15 - height, 2, height);
      }
      // Status indicator
      ctx.fillStyle = Math.sin(t * 4) > 0 ? '#00FF00' : '#008000';
      ctx.fillRect(p.x + 4, p.y - 20, 2, 2);
    }
  }

  // ── Trend Item Drawing (T05) ────────────────────────────────
  function drawTrendItems() {
    if (typeof G === 'undefined' || !G.trendItems) return;
    
    G.trendItems.forEach(item => {
      const art = TREND_ART[item.id];
      if (!art) return;
      
      const drawFn = ART[art.draw];
      if (!drawFn) return;
      
      const [x, y] = art.at;
      drawFn(x, y, animTime);
    });
  }

  function drawFrame(t) {
    if (!ctx || !canvas) return;
    const v = VENUES[venueLevel];
    const W = canvas.width, H = canvas.height;

    // Sky gradient
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, v.sky);
    grad.addColorStop(1, shade(v.sky, -30));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Back wall (two sides of iso room)
    ctx.fillStyle = v.wallSide;
    ctx.beginPath();
    ctx.moveTo(0, 40);
    ctx.lineTo(W / 2, 8);
    ctx.lineTo(W, 40);
    ctx.lineTo(W, 0);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = v.wallTop;
    ctx.beginPath();
    ctx.moveTo(0, 26);
    ctx.lineTo(W / 2, 0);
    ctx.lineTo(W, 26);
    ctx.lineTo(W, 8);
    ctx.lineTo(W / 2, 0);
    ctx.lineTo(0, 8);
    ctx.closePath();
    ctx.fill();

    // Floor grid (checkerboard)
    const gw = v.grid.w, gd = v.grid.d;
    for (let gy = 0; gy < gd; gy++) {
      for (let gx = 0; gx < gw; gx++) {
        const color = (gx + gy) % 2 === 0 ? v.floorA : v.floorB;
        drawIsoDiamond(gx, gy, color, 0);
      }
    }

    // Decor (back)
    v.decor.forEach(drawDecor);

    // Counter
    drawCounter(v.counter);

    // Tables
    v.tables.forEach(drawTable);

    // Plants
    v.plants.forEach(drawPlant);

    // Equipment (T04)
    drawEquipment();

    // Trend items (T05)
    drawTrendItems();

    // Customers
    customers.forEach(function (c) { drawCustomer(c, t); });

    // Standing customer queue indicator (T06)
    const standingCount = customers.filter(c => !c.seated).length;
    if (standingCount > 0) {
      const doorP = iso(0.5, VENUES[venueLevel].grid.d - 1);
      ctx.fillStyle = 'rgba(0,0,0,0.7)';
      ctx.fillRect(doorP.x - 12, doorP.y - 30, 24, 14);
      ctx.fillStyle = '#FFD700';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('+' + standingCount, doorP.x, doorP.y - 20);
    }

    // Barista
    drawBarista(t);

    // Steam particles
    drawParticles();

    // Venue label
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fillRect(6, H - 20, 150, 14);
    ctx.fillStyle = "#FFD700";
    ctx.font = "10px monospace";
    ctx.textAlign = "left";
    ctx.fillText("☕ " + v.name + " (v13)", 10, H - 9);
    
    // T08: Draw visual effects on top
    drawEffects(t);
    
    // T09: Draw season overlay
    drawSeasonOverlay(t);
  }

  // ── Main loop ──────────────────────────────────────────────
  function loop(ts) {
    if (destroyed) return;
    rafId = requestAnimationFrame(loop);

    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    // Pause handling: freeze time, skip updates, still redraw on venue change
    if (window.gamePaused) {
      // Draw a static frame occasionally so venue changes are visible
      if (venueLevel !== lastDrawnVenue) {
        drawFrame(animTime);
        lastDrawnVenue = venueLevel;
      }
      return;
    }
    lastDrawnVenue = venueLevel;

    animTime += dt;

    // Sync venue from game state (live switching via console)
    if (typeof G !== "undefined" && G && typeof G.venueLevel === "number" && G.venueLevel !== venueLevel) {
      setVenue(G.venueLevel);
    }

    // Barista position: behind counter
    const v = VENUES[venueLevel];
    barista.x = v.counter.x + v.counter.w / 2;
    barista.y = v.counter.y - 1;

    // Customer idle bob handled in draw via time
    updateParticles(dt);
    if (Math.random() < 0.3) emitParticle();
    
    // T07: Sync tap hit targets from customers
    syncTapTargets();

    // T08: Update visual effects
    updateEffects(dt);

    drawFrame(animTime);
  }

  let lastDrawnVenue = 0;

  // ── Mount / lifecycle ──────────────────────────────────────
  function mount() {
    if (mounted || destroyed) return;
    const el = document.getElementById("cafe-canvas");
    if (!el) return;
    canvas = el;
    canvas.width = 480;
    canvas.height = 344;
    ctx = canvas.getContext("2d");
    mounted = true;
    destroyed = false;
    animTime = 0;
    lastTs = 0;
    particles = [];

    // T07: Attach pointerdown for tap-to-serve
    if (!pointerHandler) {
      pointerHandler = onPointerDown.bind(null);
      canvas.addEventListener('pointerdown', pointerHandler, { passive: false });
    }

    // Read initial venue from game state if available
    if (typeof G !== "undefined" && G && typeof G.venueLevel === "number") {
      venueLevel = clamp(G.venueLevel, 0, VENUES.length - 1);
    }
    spawnCustomers();
    rafId = requestAnimationFrame(loop);
  }

  function still() {
    // Scene pauses via window.gamePaused flag; this is a no-op marker
    // kept for API compatibility with the pause system.
  }

  function play() {
    // Resume handled by clearing window.gamePaused in the game loop.
  }

  function destroy() {
    destroyed = true;
    mounted = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
    // T07: Remove pointer handler
    if (pointerHandler && canvas) {
      canvas.removeEventListener('pointerdown', pointerHandler);
      pointerHandler = null;
    }
    canvas = null;
    ctx = null;
    particles = [];
    customers = [];
    tapHandlers = [];
  }

  // ── Auto-mount ─────────────────────────────────────────────
  function boot() {
    mount();
    // Retry shortly if canvas not yet present (script order safety)
    if (!mounted) {
      setTimeout(mount, 100);
      setTimeout(mount, 500);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

  // ── T12: Draw item thumbnail on external canvas ────────
  function drawItemThumb(extCtx, itemId, w, h) {
    if (!extCtx) return;
    const art = TREND_ART[itemId];
    if (art && ART[art.draw]) {
      // Use scene ART system: set up temporary ctx, scale, and draw
      const prevCtx = ctx;
      const prevCanvas = canvas;
      ctx = extCtx;
      canvas = { width: w, height: h };
      try {
        extCtx.save();
        const scale = Math.min(w, h) / 32;
        extCtx.translate(w/2, h/2);
        extCtx.scale(scale, scale);
        extCtx.translate(-0.5, -0.5);
        ART[art.draw](0.5, 0.5, 0);
        extCtx.restore();
      } catch(e) { /* fallback to emoji */ }
      ctx = prevCtx;
      canvas = prevCanvas;
    }
  }

  // ── Public API ─────────────────────────────────────────────
  window.cafeSceneV13 = {
    mount: mount,
    still: still,
    play: play,
    setVenue: setVenue,
    getVenue: getVenue,
    destroy: destroy,
    // T08: Visual effect triggers (called from index.html)
    triggerServeEffect: spawnServeEffect,
    triggerComboEffect: showComboEffect,
    startRushHourVisual: startRushHourVisual,
    endRushHourVisual: endRushHourVisual,
    triggerLevelUpConfetti: spawnLevelUpConfetti,
    triggerAngryEffect: spawnAngryEffect,
    // T09: Season overlay
    setSeason: setSeason,
    // T12: Item thumbnail drawing
    drawItemThumb: drawItemThumb
  };

  // Backward compatibility: old code may reference window.cafeSceneV11
  window.cafeSceneV11 = window.cafeSceneV11 || {
    getCanvas: function () { return canvas; },
    setTimeOfDay: function () {},
    getTimeOfDay: function () { return 0.5; },
    destroy: destroy
  };
})();