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
    const v = VENUES[venueLevel];
    const count = clamp(2 + venueLevel, 2, 6);
    const palette = ["#E8C87A", "#FFD700", "#FDDCB5", "#D32F2F", "#1565C0", "#2E7D32"];
    for (let i = 0; i < count; i++) {
      const t = v.tables[i % v.tables.length];
      customers.push({
        tx: t.x + t.w / 2,
        ty: t.y + t.d / 2,
        x: t.x + t.w / 2,
        y: t.y + t.d / 2,
        phase: Math.random() * Math.PI * 2,
        color: palette[i % palette.length],
        seated: true
      });
    }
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

    // Customers
    customers.forEach(function (c) { drawCustomer(c, t); });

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

    drawFrame(animTime);
  }

  let lastDrawnVenue = 0;

  // ── Mount / lifecycle ──────────────────────────────────────
  function mount() {
    if (mounted || destroyed) return;
    const el = document.getElementById("cafe-canvas");
    if (!el) return;
    canvas = el;
    canvas.width = 320;
    canvas.height = 200;
    ctx = canvas.getContext("2d");
    mounted = true;
    destroyed = false;
    animTime = 0;
    lastTs = 0;
    particles = [];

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
    canvas = null;
    ctx = null;
    particles = [];
    customers = [];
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

  // ── Public API ─────────────────────────────────────────────
  window.cafeSceneV13 = {
    mount: mount,
    still: still,
    play: play,
    setVenue: setVenue,
    getVenue: getVenue,
    destroy: destroy
  };

  // Backward compatibility: old code may reference window.cafeSceneV11
  window.cafeSceneV11 = window.cafeSceneV11 || {
    getCanvas: function () { return canvas; },
    setTimeOfDay: function () {},
    getTimeOfDay: function () { return 0.5; },
    destroy: destroy
  };
})();