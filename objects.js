/**
 * objects.js - Cafe Furniture & Objects System (Smooth 2D Sprite Upgrade)
 * 
 * Provides smooth, anti-aliased 2D shapes for all cafe objects:
 * coffee machines, cups, pastries, tables, chairs, shelves, plants, books, etc.
 * All objects use rounded edges, gradients, proper shadows, and smooth curves.
 */

(function() {
  "use strict";

  const objectCache = new Map();
  const BASE_SIZE = 16;

  const P = window.palette?.PALETTE || {
    brown1: '#8B6F47', brown2: '#A0826D', brown3: '#C4A882', brown4: '#D4C4A8',
    gray1: '#6B5D5D', gray2: '#8B7D7D', gray3: '#A09090',
    cream1: '#F5E6D3', cream2: '#FFF8DC', cream3: '#FFFACD',
    red1: '#8B475D', red2: '#A05A6B',
    blue1: '#6B8CA0', blue2: '#8BA8B8',
    green1: '#7A9B76', green2: '#9DB89A',
  };

  // ── Smooth Drawing Helpers ──────────────────────────────────
  function hexToRgb(hex) {
    const r = parseInt(hex.slice(1,3),16), g = parseInt(hex.slice(3,5),16), b = parseInt(hex.slice(5,7),16);
    return {r,g,b};
  }
  function rgbToHex(r,g,b) {
    return '#'+[Math.max(0,Math.min(255,Math.round(r))),Math.max(0,Math.min(255,Math.round(g))),Math.max(0,Math.min(255,Math.round(b)))].map(v=>v.toString(16).padStart(2,'0')).join('');
  }
  function shadeColor(hex, amt) {
    const {r,g,b}=hexToRgb(hex);
    return rgbToHex(r+amt,g+amt,b+amt);
  }
  function colorWithAlpha(hex, a) {
    const {r,g,b}=hexToRgb(hex);
    return `rgba(${r},${g},${b},${a})`;
  }

  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w/2, h/2);
    ctx.beginPath();
    ctx.moveTo(x+r, y);
    ctx.lineTo(x+w-r, y);
    ctx.quadraticCurveTo(x+w, y, x+w, y+r);
    ctx.lineTo(x+w, y+h-r);
    ctx.quadraticCurveTo(x+w, y+h, x+w-r, y+h);
    ctx.lineTo(x+r, y+h);
    ctx.quadraticCurveTo(x, y+h, x, y+h-r);
    ctx.lineTo(x, y+r);
    ctx.quadraticCurveTo(x, y, x+r, y);
    ctx.closePath();
  }

  function gradientFill(ctx, x, y, w, h, c1, c2, vertical) {
    const grad = vertical
      ? ctx.createLinearGradient(x, y, x, y+h)
      : ctx.createLinearGradient(x, y, x+w, y);
    grad.addColorStop(0, c1);
    grad.addColorStop(1, c2);
    return grad;
  }

  function radialGradient(ctx, cx, cy, r, c1, c2) {
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    grad.addColorStop(0, c1);
    grad.addColorStop(1, c2);
    return grad;
  }

  function createObjectCanvas(drawFn, width, height) {
    const scale = 2; // Render at 2x for smooth anti-aliased output
    const canvas = document.createElement('canvas');
    canvas.width = (width || BASE_SIZE) * scale;
    canvas.height = (height || BASE_SIZE) * scale;
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    drawFn(ctx, width || BASE_SIZE, height || BASE_SIZE);
    return canvas;
  }

  // ── Object Definitions ───────────────────────────────────────
  const OBJECT_DEFINITIONS = {
    'coffee_machine_small': { width:16, height:24 },
    'coffee_machine_large': { width:24, height:32 },
    'coffee_cup_small': { width:8, height:10 },
    'coffee_cup_medium': { width:10, height:12 },
    'coffee_cup_large': { width:12, height:14 },
    'croissant': { width:12, height:8 },
    'cake_slice': { width:10, height:10 },
    'sandwich': { width:14, height:10 },
    'pastry_box': { width:16, height:12 },
    'table_round': { width:16, height:20 },
    'table_square': { width:16, height:16 },
    'table_rectangular': { width:20, height:14 },
    'table_booth': { width:24, height:18 },
    'chair_simple': { width:8, height:12 },
    'chair_padded': { width:10, height:14 },
    'chair_wooden': { width:8, height:14 },
    'chair_cushioned': { width:10, height:14 },
    'chair_barstool': { width:6, height:16 },
    'booth_seat': { width:24, height:16 },
    'counter_wood': { width:32, height:24 },
    'counter_marble': { width:32, height:24 },
    'counter_metal': { width:32, height:24 },
    'shelf_wall': { width:16, height:24 },
    'shelf_open': { width:20, height:20 },
    'shelf_glass': { width:20, height:24 },
    'display_case': { width:20, height:20 },
    'menu_board': { width:16, height:20 },
    'plant_pot': { width:10, height:14 },
    'plant_hanging': { width:12, height:16 },
    'candle': { width:6, height:10 },
    'book_stack': { width:12, height:8 },
    'wall_art': { width:16, height:16 },
    'wall_clock': { width:12, height:12 },
    'wall_mirror': { width:14, height:18 },
    'neon_sign': { width:24, height:12 },
    'pendant_lamp': { width:8, height:16 },
    'table_lamp': { width:8, height:12 },
    'ceiling_light': { width:12, height:8 },
    'area_rug': { width:24, height:16 },
    'floor_wear': { width:16, height:8 },
  };

  // ── Smooth Object Renderers ──────────────────────────────────
  const objectRenderers = {
    'coffee_machine_small': function(ctx, w, h) {
      // Body with gradient
      ctx.fillStyle = gradientFill(ctx, 2, 4, w-4, h-8, '#E0E0E0', '#C8C8C8', false);
      roundRect(ctx, 2, 4, w-4, h-8, 2);
      ctx.fill();
      // Top section
      ctx.fillStyle = '#A8A8A8';
      roundRect(ctx, 4, 0, w-8, 6, 1.5);
      ctx.fill();
      // Drip tray
      ctx.fillStyle = '#909090';
      roundRect(ctx, 4, h-4, w-8, 3, 1);
      ctx.fill();
      // Buttons with glow
      const lights = ['#E74C3C','#27AE60','#F39C12'];
      lights.forEach((c,i) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(5+i*4, 8+i*2, 1.2, 0, Math.PI*2);
        ctx.fill();
        ctx.fillStyle = colorWithAlpha(c, 0.3);
        ctx.beginPath();
        ctx.arc(5+i*4, 8+i*2, 2.5, 0, Math.PI*2);
        ctx.fill();
      });
    },

    'coffee_machine_large': function(ctx, w, h) {
      // Main body
      ctx.fillStyle = gradientFill(ctx, 2, 6, w-4, h-10, '#E8E8E8', '#D0D0D0', false);
      roundRect(ctx, 2, 6, w-4, h-10, 3);
      ctx.fill();
      // Grinder section
      ctx.fillStyle = '#B0B0B0';
      roundRect(ctx, 4, 0, w-8, 8, 2);
      ctx.fill();
      // Steam wand
      ctx.fillStyle = '#808080';
      ctx.beginPath();
      ctx.moveTo(w-6, 10);
      ctx.quadraticCurveTo(w-4, 14, w-5, 18);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#808080';
      ctx.stroke();
      // Portafilter
      ctx.fillStyle = '#5C4033';
      roundRect(ctx, 6, h-6, 6, 3, 1);
      ctx.fill();
      // Control panel
      ctx.fillStyle = '#404040';
      roundRect(ctx, 4, 10, w-8, 6, 1);
      ctx.fill();
      // Indicator lights
      const indicators = ['#E74C3C','#27AE60','#3498DB'];
      indicators.forEach((c,i) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(6+i*4, 12, 1, 0, Math.PI*2);
        ctx.fill();
      });
    },

    'coffee_cup_small': function(ctx, w, h) {
      // Cup body (rounded trapezoid)
      ctx.fillStyle = gradientFill(ctx, 1, 2, w-2, h-4, P.cream1, shadeColor(P.cream1, -10), false);
      ctx.beginPath();
      ctx.moveTo(1.5, 2);
      ctx.lineTo(w-1.5, 2);
      ctx.quadraticCurveTo(w-0.5, h/2, w-1.5, h-2);
      ctx.lineTo(1.5, h-2);
      ctx.quadraticCurveTo(0.5, h/2, 1.5, 2);
      ctx.fill();
      // Coffee inside
      ctx.fillStyle = '#3C2415';
      roundRect(ctx, 2, 3, w-4, h-6, 1);
      ctx.fill();
      // Handle
      ctx.strokeStyle = P.cream1;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(w-0.5, h/2, 2, -Math.PI/2, Math.PI/2);
      ctx.stroke();
    },

    'coffee_cup_medium': function(ctx, w, h) {
      // Cup body
      ctx.fillStyle = gradientFill(ctx, 1, 2, w-2, h-4, P.cream2, shadeColor(P.cream2, -10), false);
      roundRect(ctx, 1, 2, w-2, h-4, 2);
      ctx.fill();
      // Latte art (heart shape)
      ctx.fillStyle = '#8B6F47';
      const cx = w/2, cy = h/2 - 1;
      ctx.beginPath();
      ctx.moveTo(cx, cy+1);
      ctx.quadraticCurveTo(cx-2, cy-1, cx, cy-2.5);
      ctx.quadraticCurveTo(cx+2, cy-1, cx, cy+1);
      ctx.fill();
      // Handle
      ctx.strokeStyle = P.cream2;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(w-0.5, h/2, 2.5, -Math.PI/2, Math.PI/2);
      ctx.stroke();
    },

    'coffee_cup_large': function(ctx, w, h) {
      // Tall cup body
      ctx.fillStyle = gradientFill(ctx, 1, 1, w-2, h-2, P.cream1, shadeColor(P.cream1, -15), false);
      roundRect(ctx, 1, 1, w-2, h-2, 2);
      ctx.fill();
      // Layered drink
      ctx.fillStyle = '#F5E6D3';
      roundRect(ctx, 2, 2, w-4, 3, 0.5);
      ctx.fill();
      ctx.fillStyle = '#8B6F47';
      roundRect(ctx, 2, 5, w-4, 3, 0.5);
      ctx.fill();
      ctx.fillStyle = '#3C2415';
      roundRect(ctx, 2, 8, w-4, h-10, 0.5);
      ctx.fill();
      // Handle
      ctx.strokeStyle = P.cream1;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(w-0.5, h/2, 3, -Math.PI/2, Math.PI/2);
      ctx.stroke();
    },

    'croissant': function(ctx, w, h) {
      // Smooth crescent shape
      ctx.fillStyle = gradientFill(ctx, 2, 2, w-4, h-4, '#E8C87A', '#C49A6C', false);
      ctx.beginPath();
      ctx.moveTo(2, h/2);
      ctx.quadraticCurveTo(w/4, 1, w/2, 2);
      ctx.quadraticCurveTo(3*w/4, 1, w-2, h/2);
      ctx.quadraticCurveTo(3*w/4, h-1, w/2, h-2);
      ctx.quadraticCurveTo(w/4, h-1, 2, h/2);
      ctx.fill();
      // Layer lines
      ctx.strokeStyle = colorWithAlpha('#A0724A', 0.4);
      ctx.lineWidth = 0.5;
      for (let i=0; i<3; i++) {
        ctx.beginPath();
        ctx.moveTo(3+i*3, 3);
        ctx.quadraticCurveTo(w/2, h/2, 3+i*3, h-3);
        ctx.stroke();
      }
    },

    'cake_slice': function(ctx, w, h) {
      // Cake base (triangular slice)
      ctx.fillStyle = gradientFill(ctx, 2, 4, w-4, h-6, '#F5E6D3', '#D4C4A8', true);
      ctx.beginPath();
      ctx.moveTo(w/2, 2);
      ctx.lineTo(w-2, h-2);
      ctx.lineTo(2, h-2);
      ctx.closePath();
      ctx.fill();
      // Frosting top
      ctx.fillStyle = '#FFF8DC';
      ctx.beginPath();
      ctx.moveTo(w/2, 2);
      ctx.quadraticCurveTo(w/2+3, 3, w-3, 5);
      ctx.quadraticCurveTo(w/2, 6, 3, 5);
      ctx.closePath();
      ctx.fill();
      // Berry decoration
      ctx.fillStyle = '#8B475D';
      ctx.beginPath();
      ctx.arc(w/2, 2, 1.5, 0, Math.PI*2);
      ctx.fill();
    },

    'sandwich': function(ctx, w, h) {
      // Bread top (rounded)
      ctx.fillStyle = gradientFill(ctx, 1, 2, w-2, 3, '#E8C87A', '#D4A574', true);
      roundRect(ctx, 1, 2, w-2, 3, 1.5);
      ctx.fill();
      // Fillings
      ctx.fillStyle = '#7A9B76';
      roundRect(ctx, 2, 5, w-4, 1, 0.5);
      ctx.fill();
      ctx.fillStyle = '#A05A6B';
      roundRect(ctx, 2, 6, w-4, 1, 0.5);
      ctx.fill();
      ctx.fillStyle = '#FFD700';
      roundRect(ctx, 2, 7, w-4, 1, 0.5);
      ctx.fill();
      // Bread bottom
      ctx.fillStyle = '#D4A574';
      roundRect(ctx, 1, 8, w-2, 2, 1);
      ctx.fill();
    },

    'pastry_box': function(ctx, w, h) {
      // Box body
      ctx.fillStyle = gradientFill(ctx, 1, 2, w-2, h-4, '#A0826D', '#8B6F47', true);
      roundRect(ctx, 1, 2, w-2, h-4, 2);
      ctx.fill();
      // Open lid
      ctx.fillStyle = '#A0826D';
      ctx.beginPath();
      ctx.moveTo(1, 0);
      ctx.lineTo(w-1, 0);
      ctx.lineTo(w-2, 4);
      ctx.lineTo(2, 4);
      ctx.closePath();
      ctx.fill();
      // Pastries inside
      ctx.fillStyle = '#E8C87A';
      ctx.beginPath();
      ctx.arc(5, 6, 2, 0, Math.PI*2);
      ctx.fill();
      ctx.fillStyle = '#C49A6C';
      ctx.beginPath();
      ctx.arc(10, 7, 1.5, 0, Math.PI*2);
      ctx.fill();
    },

    'table_round': function(ctx, w, h) {
      // Table top (smooth oval)
      ctx.fillStyle = gradientFill(ctx, 2, 2, w-4, h-10, P.brown4, P.brown3, true);
      ctx.beginPath();
      ctx.ellipse(w/2, h/2-2, w/2-2, h/3, 0, 0, Math.PI*2);
      ctx.fill();
      // Edge highlight
      ctx.strokeStyle = colorWithAlpha(P.brown4, 0.5);
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.ellipse(w/2, h/2-2, w/2-2, h/3, 0, 0, Math.PI*2);
      ctx.stroke();
      // Table leg
      ctx.fillStyle = P.brown1;
      roundRect(ctx, w/2-1, h/2+h/4, 2, h/3, 1);
      ctx.fill();
      // Base
      ctx.fillStyle = P.brown2;
      ctx.beginPath();
      ctx.ellipse(w/2, h-1, 3, 1, 0, 0, Math.PI*2);
      ctx.fill();
      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.1)';
      ctx.beginPath();
      ctx.ellipse(w/2, h-0.5, w/3, 1, 0, 0, Math.PI*2);
      ctx.fill();
    },

    'table_square': function(ctx, w, h) {
      // Table top
      ctx.fillStyle = gradientFill(ctx, 1, 1, w-2, h-8, P.brown4, P.brown3, true);
      roundRect(ctx, 1, 1, w-2, h-8, 2);
      ctx.fill();
      // Edge highlight
      ctx.fillStyle = colorWithAlpha(P.brown4, 0.3);
      roundRect(ctx, 2, 2, w-4, 2, 1);
      ctx.fill();
      // Legs
      ctx.fillStyle = P.brown1;
      roundRect(ctx, 2, h-7, 2, 7, 0.5);
      ctx.fill();
      roundRect(ctx, w-4, h-7, 2, 7, 0.5);
      ctx.fill();
      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.08)';
      roundRect(ctx, 2, h-1, w-4, 1, 0.5);
      ctx.fill();
    },

    'table_rectangular': function(ctx, w, h) {
      // Table top
      ctx.fillStyle = gradientFill(ctx, 1, 1, w-2, h-8, P.brown3, P.brown2, true);
      roundRect(ctx, 1, 1, w-2, h-8, 2);
      ctx.fill();
      // Wood grain
      ctx.strokeStyle = colorWithAlpha(P.brown1, 0.15);
      ctx.lineWidth = 0.5;
      for (let i=0; i<4; i++) {
        ctx.beginPath();
        ctx.moveTo(3+i*5, 2);
        ctx.lineTo(3+i*5, h-9);
        ctx.stroke();
      }
      // Legs
      ctx.fillStyle = P.brown1;
      roundRect(ctx, 2, h-7, 2, 7, 0.5);
      ctx.fill();
      roundRect(ctx, w-4, h-7, 2, 7, 0.5);
      ctx.fill();
    },

    'table_booth': function(ctx, w, h) {
      // Booth base
      ctx.fillStyle = P.brown1;
      roundRect(ctx, 0, h-4, w, 4, 1);
      ctx.fill();
      // Cushion
      ctx.fillStyle = gradientFill(ctx, 2, h-10, w-4, 6, P.red2, P.red1, true);
      roundRect(ctx, 2, h-10, w-4, 6, 2);
      ctx.fill();
      // Back cushion
      ctx.fillStyle = P.red1;
      roundRect(ctx, 2, 2, w-4, h-12, 2);
      ctx.fill();
      // Cushion texture
      ctx.fillStyle = colorWithAlpha(P.red2, 0.3);
      roundRect(ctx, 3, 3, w-6, 2, 0.5);
      ctx.fill();
      roundRect(ctx, 3, 7, w-6, 2, 0.5);
      ctx.fill();
    },

    'chair_simple': function(ctx, w, h) {
      // Seat (rounded)
      ctx.fillStyle = gradientFill(ctx, 1, h-6, w-2, 3, P.brown2, P.brown1, true);
      roundRect(ctx, 1, h-6, w-2, 3, 1.5);
      ctx.fill();
      // Back (curved)
      ctx.fillStyle = P.brown1;
      ctx.beginPath();
      ctx.moveTo(2, 2);
      ctx.quadraticCurveTo(w/2, 0, w-2, 2);
      ctx.lineTo(w-2, h-8);
      ctx.lineTo(2, h-8);
      ctx.closePath();
      ctx.fill();
      // Legs
      ctx.fillStyle = P.brown1;
      roundRect(ctx, 1, h-3, 1.5, 3, 0.5);
      ctx.fill();
      roundRect(ctx, w-2.5, h-3, 1.5, 3, 0.5);
      ctx.fill();
    },

    'chair_padded': function(ctx, w, h) {
      // Padded seat
      ctx.fillStyle = gradientFill(ctx, 1, h-7, w-2, 4, P.red2, P.red1, true);
      roundRect(ctx, 1, h-7, w-2, 4, 2);
      ctx.fill();
      // Padded back (curved top)
      ctx.fillStyle = P.red1;
      ctx.beginPath();
      ctx.moveTo(2, 1);
      ctx.quadraticCurveTo(w/2, -1, w-2, 1);
      ctx.lineTo(w-2, h-8);
      ctx.lineTo(2, h-8);
      ctx.closePath();
      ctx.fill();
      // Highlight
      ctx.fillStyle = colorWithAlpha('#FFFFFF', 0.08);
      roundRect(ctx, 2, 2, w-4, 2, 0.5);
      ctx.fill();
      // Legs
      ctx.fillStyle = P.brown1;
      roundRect(ctx, 1, h-3, 1.5, 3, 0.5);
      ctx.fill();
      roundRect(ctx, w-2.5, h-3, 1.5, 3, 0.5);
      ctx.fill();
    },

    'chair_wooden': function(ctx, w, h) {
      // Seat
      ctx.fillStyle = P.brown2;
      roundRect(ctx, 1, h-5, w-2, 3, 1);
      ctx.fill();
      // Slatted back
      ctx.fillStyle = P.brown1;
      roundRect(ctx, 2, 2, 1.5, h-7, 0.5);
      ctx.fill();
      roundRect(ctx, w-3.5, 2, 1.5, h-7, 0.5);
      ctx.fill();
      roundRect(ctx, 2, 4, w-4, 1, 0.5);
      ctx.fill();
      roundRect(ctx, 2, 8, w-4, 1, 0.5);
      ctx.fill();
      // Legs
      ctx.fillStyle = P.brown1;
      roundRect(ctx, 1, h-2, 1.5, 2, 0.5);
      ctx.fill();
      roundRect(ctx, w-2.5, h-2, 1.5, 2, 0.5);
      ctx.fill();
    },

    'chair_cushioned': function(ctx, w, h) {
      // Cushion seat
      ctx.fillStyle = gradientFill(ctx, 1, h-6, w-2, 4, P.red2, P.red1, true);
      roundRect(ctx, 1, h-6, w-2, 4, 2);
      ctx.fill();
      // Cushion back
      ctx.fillStyle = P.red2;
      roundRect(ctx, 1, 1, w-2, h-7, 2);
      ctx.fill();
      // Highlight
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      roundRect(ctx, 2, 2, w-4, 2, 0.5);
      ctx.fill();
      // Legs
      ctx.fillStyle = P.brown1;
      roundRect(ctx, 1, h-2, 1.5, 2, 0.5);
      ctx.fill();
      roundRect(ctx, w-2.5, h-2, 1.5, 2, 0.5);
      ctx.fill();
    },

    'chair_barstool': function(ctx, w, h) {
      // Stool seat (rounded top)
      ctx.fillStyle = gradientFill(ctx, 1, h-8, w-2, 3, P.brown3, P.brown2, true);
      roundRect(ctx, 1, h-8, w-2, 3, 1.5);
      ctx.fill();
      // Center leg
      ctx.fillStyle = '#808080';
      roundRect(ctx, w/2-1, h-5, 2, 5, 0.5);
      ctx.fill();
      // Footrest ring
      ctx.strokeStyle = '#A0A0A0';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.ellipse(w/2, h-3, w/3, 0.8, 0, 0, Math.PI*2);
      ctx.stroke();
    },

    'booth_seat': function(ctx, w, h) {
      // Booth base
      ctx.fillStyle = P.brown1;
      roundRect(ctx, 0, h-4, w, 4, 1);
      ctx.fill();
      // Cushion
      ctx.fillStyle = gradientFill(ctx, 2, h-10, w-4, 6, P.red2, P.red1, true);
      roundRect(ctx, 2, h-10, w-4, 6, 2);
      ctx.fill();
      // Back
      ctx.fillStyle = P.red1;
      roundRect(ctx, 2, 2, w-4, h-12, 2);
      ctx.fill();
      // Armrests
      ctx.fillStyle = P.brown2;
      roundRect(ctx, 0, h-10, 2, 6, 0.5);
      ctx.fill();
      roundRect(ctx, w-2, h-10, 2, 6, 0.5);
      ctx.fill();
    },

    'shelf_wall': function(ctx, w, h) {
      // Shelf wood
      ctx.fillStyle = P.brown2;
      roundRect(ctx, 0, h-3, w, 3, 0.5);
      ctx.fill();
      roundRect(ctx, 0, 0, w, 2, 0.5);
      ctx.fill();
      // Items with smooth shapes
      ctx.fillStyle = P.red1;
      roundRect(ctx, 2, h-8, 3, 5, 1);
      ctx.fill();
      ctx.fillStyle = P.blue1;
      roundRect(ctx, 6, h-7, 2, 4, 0.5);
      ctx.fill();
      ctx.fillStyle = P.cream1;
      roundRect(ctx, 9, h-9, 3, 6, 1);
      ctx.fill();
      ctx.fillStyle = P.green1;
      roundRect(ctx, 13, h-6, 2, 3, 0.5);
      ctx.fill();
    },

    'shelf_open': function(ctx, w, h) {
      ctx.fillStyle = P.brown2;
      roundRect(ctx, 0, h-3, w, 3, 0.5);
      ctx.fill();
      roundRect(ctx, 0, 0, w, 2, 0.5);
      ctx.fill();
      ctx.fillStyle = P.red1;
      roundRect(ctx, 2, h-8, 3, 5, 1);
      ctx.fill();
      ctx.fillStyle = P.blue1;
      roundRect(ctx, 6, h-7, 2, 4, 0.5);
      ctx.fill();
      ctx.fillStyle = P.cream1;
      roundRect(ctx, 9, h-9, 3, 6, 1);
      ctx.fill();
    },

    'shelf_glass': function(ctx, w, h) {
      // Wood frame
      ctx.fillStyle = P.brown2;
      roundRect(ctx, 0, h-3, w, 3, 0.5);
      ctx.fill();
      roundRect(ctx, 0, 0, w, 2, 0.5);
      ctx.fill();
      // Glass front
      ctx.fillStyle = 'rgba(200,220,240,0.25)';
      roundRect(ctx, 1, 2, w-2, h-5, 1);
      ctx.fill();
      // Glass reflection
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      roundRect(ctx, 2, 3, 3, h-7, 0.5);
      ctx.fill();
      // Items
      ctx.fillStyle = P.green1;
      roundRect(ctx, 5, h-7, 4, 4, 1);
      ctx.fill();
    },

    'display_case': function(ctx, w, h) {
      // Frame
      ctx.fillStyle = '#808080';
      roundRect(ctx, 0, 0, w, h, 1);
      ctx.fill();
      // Glass
      ctx.fillStyle = 'rgba(200,220,240,0.25)';
      roundRect(ctx, 1, 1, w-2, h-2, 1);
      ctx.fill();
      // Items
      ctx.fillStyle = '#E8C87A';
      ctx.beginPath(); ctx.arc(5, 6, 2, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = '#C49A6C';
      ctx.beginPath(); ctx.arc(10, 7, 1.5, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = '#D4A574';
      ctx.beginPath(); ctx.arc(15, 6, 1.8, 0, Math.PI*2); ctx.fill();
      // Shelf line
      ctx.fillStyle = '#B0B0B0';
      roundRect(ctx, 1, h/2, w-2, 1, 0.5);
      ctx.fill();
    },

    'menu_board': function(ctx, w, h) {
      // Board
      ctx.fillStyle = '#3E2723';
      roundRect(ctx, 1, 1, w-2, h-2, 2);
      ctx.fill();
      // Frame
      ctx.strokeStyle = '#5D4037';
      ctx.lineWidth = 1.5;
      roundRect(ctx, 0, 0, w, h, 2);
      ctx.stroke();
      // Menu lines
      ctx.fillStyle = P.cream2;
      roundRect(ctx, 3, 4, w-6, 1, 0.5); ctx.fill();
      roundRect(ctx, 3, 7, w-8, 1, 0.5); ctx.fill();
      roundRect(ctx, 3, 10, w-7, 1, 0.5); ctx.fill();
      roundRect(ctx, 3, 13, w-9, 1, 0.5); ctx.fill();
      // Price highlights
      ctx.fillStyle = '#FFD700';
      roundRect(ctx, w-6, 4, 3, 1, 0.5); ctx.fill();
      roundRect(ctx, w-7, 7, 4, 1, 0.5); ctx.fill();
    },

    'plant_pot': function(ctx, w, h) {
      // Pot (rounded)
      ctx.fillStyle = gradientFill(ctx, 2, h-6, w-4, 6, P.brown2, P.brown1, true);
      ctx.beginPath();
      ctx.moveTo(2, h-6);
      ctx.lineTo(w-2, h-6);
      ctx.quadraticCurveTo(w-1, h/2, w-2, 1);
      ctx.lineTo(2, 1);
      ctx.quadraticCurveTo(1, h/2, 2, h-6);
      ctx.fill();
      // Pot rim
      ctx.fillStyle = P.brown3;
      roundRect(ctx, 1, h-7, w-2, 2, 0.5);
      ctx.fill();
      // Leaves (smooth ellipses)
      ctx.fillStyle = P.green1;
      ctx.beginPath();
      ctx.ellipse(w/2, h-12, w/3, 4, 0, 0, Math.PI*2);
      ctx.fill();
      ctx.fillStyle = P.green2;
      ctx.beginPath();
      ctx.ellipse(w/2-1, h-14, w/4, 3, -0.2, 0, Math.PI*2);
      ctx.fill();
      ctx.fillStyle = P.green1;
      ctx.beginPath();
      ctx.ellipse(w/2+1, h-15, w/5, 2.5, 0.2, 0, Math.PI*2);
      ctx.fill();
    },

    'plant_hanging': function(ctx, w, h) {
      // Rope
      ctx.strokeStyle = '#8B7355';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(w/2, 0);
      ctx.lineTo(w/2, 4);
      ctx.stroke();
      // Pot
      ctx.fillStyle = P.brown2;
      roundRect(ctx, 2, 4, w-4, 6, 1.5);
      ctx.fill();
      // Trailing leaves
      ctx.fillStyle = P.green1;
      ctx.beginPath();
      ctx.ellipse(3, 12, 2, 3, 0, 0, Math.PI*2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(w-3, 12, 2, 3, 0, 0, Math.PI*2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(w/2, 13, 1.5, 3.5, 0, 0, Math.PI*2);
      ctx.fill();
    },

    'candle': function(ctx, w, h) {
      // Candle body
      ctx.fillStyle = gradientFill(ctx, 2, 4, w-4, h-6, P.cream2, shadeColor(P.cream2, -10), false);
      roundRect(ctx, 2, 4, w-4, h-6, 1);
      ctx.fill();
      // Holder
      ctx.fillStyle = P.brown1;
      roundRect(ctx, 1, h-3, w-2, 3, 0.5);
      ctx.fill();
      // Flame (smooth teardrop)
      ctx.fillStyle = '#FFD700';
      ctx.beginPath();
      ctx.moveTo(w/2, 0);
      ctx.quadraticCurveTo(w/2+1.5, 2, w/2, 4);
      ctx.quadraticCurveTo(w/2-1.5, 2, w/2, 0);
      ctx.fill();
      ctx.fillStyle = '#FFA500';
      ctx.beginPath();
      ctx.moveTo(w/2, 0.5);
      ctx.quadraticCurveTo(w/2+0.8, 1.5, w/2, 3);
      ctx.quadraticCurveTo(w/2-0.8, 1.5, w/2, 0.5);
      ctx.fill();
      // Glow
      ctx.fillStyle = 'rgba(255,215,0,0.15)';
      ctx.beginPath();
      ctx.arc(w/2, 2, 4, 0, Math.PI*2);
      ctx.fill();
    },

    'book_stack': function(ctx, w, h) {
      const bookColors = [P.red1, P.blue1, P.green1];
      for (let i=0; i<3; i++) {
        ctx.fillStyle = bookColors[i];
        roundRect(ctx, 1, h-3-i*3, w-2, 2, 0.5);
        ctx.fill();
        // Pages
        ctx.fillStyle = P.cream2;
        roundRect(ctx, w-3, h-3-i*3, 2, 2, 0.3);
        ctx.fill();
      }
    },

    'wall_art': function(ctx, w, h) {
      // Frame
      ctx.fillStyle = P.brown1;
      roundRect(ctx, 0, 0, w, h, 1);
      ctx.fill();
      // Canvas
      ctx.fillStyle = P.cream1;
      roundRect(ctx, 2, 2, w-4, h-4, 1);
      ctx.fill();
      // Abstract art (smooth shapes)
      ctx.fillStyle = colorWithAlpha(P.red1, 0.7);
      ctx.beginPath();
      ctx.ellipse(6, 6, 3, 3, 0, 0, Math.PI*2);
      ctx.fill();
      ctx.fillStyle = colorWithAlpha(P.blue1, 0.7);
      ctx.beginPath();
      ctx.ellipse(w-6, 6, 3, 3, 0, 0, Math.PI*2);
      ctx.fill();
      ctx.fillStyle = colorWithAlpha(P.green1, 0.7);
      ctx.beginPath();
      ctx.ellipse(6, h-6, 3, 3, 0, 0, Math.PI*2);
      ctx.fill();
      ctx.fillStyle = colorWithAlpha(P.brown3, 0.7);
      ctx.beginPath();
      ctx.ellipse(w-6, h-6, 3, 3, 0, 0, Math.PI*2);
      ctx.fill();
    },

    'wall_clock': function(ctx, w, h) {
      // Frame
      ctx.fillStyle = P.brown1;
      ctx.beginPath();
      ctx.arc(w/2, h/2, w/2, 0, Math.PI*2);
      ctx.fill();
      // Face
      ctx.fillStyle = P.cream1;
      ctx.beginPath();
      ctx.arc(w/2, h/2, w/2-2, 0, Math.PI*2);
      ctx.fill();
      // Hands
      ctx.strokeStyle = '#2C2C2C';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(w/2, h/2);
      ctx.lineTo(w/2, 3);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(w/2, h/2);
      ctx.lineTo(w-3, h/2);
      ctx.stroke();
      // Center dot
      ctx.fillStyle = '#2C2C2C';
      ctx.beginPath();
      ctx.arc(w/2, h/2, 1, 0, Math.PI*2);
      ctx.fill();
    },

    'wall_mirror': function(ctx, w, h) {
      // Frame
      ctx.fillStyle = P.brown1;
      roundRect(ctx, 0, 0, w, h, 2);
      ctx.fill();
      // Mirror surface
      ctx.fillStyle = 'rgba(200,220,240,0.35)';
      roundRect(ctx, 2, 2, w-4, h-4, 1.5);
      ctx.fill();
      // Reflection highlight
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.ellipse(w/3, h/3, 2, h/4, 0, 0, Math.PI*2);
      ctx.fill();
    },

    'neon_sign': function(ctx, w, h) {
      // Dark background
      ctx.fillStyle = '#1a1a2e';
      roundRect(ctx, 0, 0, w, h, 1);
      ctx.fill();
      // Glow
      ctx.fillStyle = 'rgba(255,110,199,0.2)';
      roundRect(ctx, 1, 1, w-2, h-2, 1);
      ctx.fill();
      // Neon lines
      ctx.fillStyle = '#FF6EC7';
      roundRect(ctx, 3, 3, w-6, 2, 0.5); ctx.fill();
      ctx.fillStyle = '#4FC3F7';
      roundRect(ctx, 3, 7, w-8, 2, 0.5); ctx.fill();
      ctx.fillStyle = '#4CAF50';
      roundRect(ctx, 3, 10, w-10, 1, 0.5); ctx.fill();
    },

    'pendant_lamp': function(ctx, w, h) {
      // Cord
      ctx.strokeStyle = '#4A4A4A';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(w/2, 0);
      ctx.lineTo(w/2, 6);
      ctx.stroke();
      // Shade (smooth cone)
      ctx.fillStyle = gradientFill(ctx, 1, 6, w-2, 6, '#D4A574', '#FFC107', true);
      ctx.beginPath();
      ctx.moveTo(w/2, 6);
      ctx.lineTo(1, 12);
      ctx.lineTo(w-1, 12);
      ctx.closePath();
      ctx.fill();
      // Inner glow
      ctx.fillStyle = '#FFC107';
      ctx.beginPath();
      ctx.moveTo(w/2, 7);
      ctx.lineTo(2, 11);
      ctx.lineTo(w-2, 11);
      ctx.closePath();
      ctx.fill();
      // Light glow
      ctx.fillStyle = 'rgba(255,255,200,0.25)';
      ctx.beginPath();
      ctx.arc(w/2, 14, 4, 0, Math.PI*2);
      ctx.fill();
    },

    'table_lamp': function(ctx, w, h) {
      // Base
      ctx.fillStyle = P.brown1;
      roundRect(ctx, 2, h-3, w-4, 3, 1);
      ctx.fill();
      // Stem
      ctx.fillStyle = '#808080';
      roundRect(ctx, w/2-0.5, 4, 1, h-7, 0.5);
      ctx.fill();
      // Shade
      ctx.fillStyle = gradientFill(ctx, 1, 1, w-2, 5, P.cream2, shadeColor(P.cream2, -10), true);
      ctx.beginPath();
      ctx.moveTo(w/2, 1);
      ctx.lineTo(1, 6);
      ctx.lineTo(w-1, 6);
      ctx.closePath();
      ctx.fill();
      // Glow
      ctx.fillStyle = 'rgba(255,248,220,0.3)';
      ctx.beginPath();
      ctx.arc(w/2, 3, 5, 0, Math.PI*2);
      ctx.fill();
    },

    'ceiling_light': function(ctx, w, h) {
      // Fixture
      ctx.fillStyle = '#4A4A4A';
      roundRect(ctx, 0, 0, w, 2, 0.5);
      ctx.fill();
      // Light
      ctx.fillStyle = '#FFC107';
      roundRect(ctx, 2, 2, w-4, h-4, 1);
      ctx.fill();
      // Glow
      ctx.fillStyle = 'rgba(255,255,200,0.4)';
      ctx.beginPath();
      ctx.arc(w/2, h/2, w/3, 0, Math.PI*2);
      ctx.fill();
    },

    'counter_wood': function(ctx, w, h) {
      // Wood counter
      ctx.fillStyle = gradientFill(ctx, 0, 0, w, h, P.brown1, shadeColor(P.brown1, -15), true);
      roundRect(ctx, 0, 0, w, h, 2);
      ctx.fill();
      // Counter top
      ctx.fillStyle = P.brown2;
      roundRect(ctx, 0, 0, w, 4, 1);
      ctx.fill();
      // Wood grain
      ctx.strokeStyle = colorWithAlpha(shadeColor(P.brown1, -20), 0.2);
      ctx.lineWidth = 0.5;
      for (let i=0; i<6; i++) {
        ctx.beginPath();
        ctx.moveTo(2+i*5, 5);
        ctx.lineTo(2+i*5, h-2);
        ctx.stroke();
      }
    },

    'counter_marble': function(ctx, w, h) {
      // Marble counter
      ctx.fillStyle = '#E8E8E8';
      roundRect(ctx, 0, 0, w, h, 2);
      ctx.fill();
      // Top surface
      ctx.fillStyle = '#F5F5F5';
      roundRect(ctx, 0, 0, w, 4, 1);
      ctx.fill();
      // Marble veining
      ctx.strokeStyle = 'rgba(200,200,210,0.4)';
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(3, 5);
      ctx.quadraticCurveTo(7, 8, 11, 5);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(15, 8);
      ctx.quadraticCurveTo(21, 12, 27, 8);
      ctx.stroke();
    },

    'counter_metal': function(ctx, w, h) {
      // Metal counter
      ctx.fillStyle = gradientFill(ctx, 0, 0, w, h, '#D8D8D8', '#C0C0C0', false);
      roundRect(ctx, 0, 0, w, h, 2);
      ctx.fill();
      // Top (reflective)
      ctx.fillStyle = '#E0E0E0';
      roundRect(ctx, 0, 0, w, 4, 1);
      ctx.fill();
      // Brushed texture
      ctx.fillStyle = 'rgba(160,160,160,0.15)';
      for (let i=0; i<8; i++) {
        roundRect(ctx, i*4, 8, 2, h-10, 0.5);
        ctx.fill();
      }
      // Highlight
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      roundRect(ctx, 2, 5, w-4, 2, 0.5);
      ctx.fill();
    },

    'area_rug': function(ctx, w, h) {
      // Rug base
      ctx.fillStyle = P.red1;
      roundRect(ctx, 0, 0, w, h, 2);
      ctx.fill();
      // Border pattern
      ctx.strokeStyle = P.brown1;
      ctx.lineWidth = 1;
      roundRect(ctx, 1, 1, w-2, h-2, 1.5);
      ctx.stroke();
      // Texture
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      roundRect(ctx, 3, 3, w-6, 2, 0.5);
      ctx.fill();
    },

    'floor_wear': function(ctx, w, h) {
      // Wear pattern
      ctx.fillStyle = 'rgba(100,80,60,0.12)';
      roundRect(ctx, 0, 0, w, h, 1);
      ctx.fill();
      // Wear lines
      ctx.fillStyle = 'rgba(80,60,40,0.08)';
      roundRect(ctx, 2, 2, w-4, 1, 0.5);
      ctx.fill();
      roundRect(ctx, 2, h-3, w-4, 1, 0.5);
      ctx.fill();
    }
  };

  // ── Object Generator ──────────────────────────────────────────
  function getObject(type) {
    if (objectCache.has(type)) return objectCache.get(type);
    const def = OBJECT_DEFINITIONS[type];
    if (!def) { console.warn('Unknown object type:', type); return null; }
    const renderer = objectRenderers[type];
    if (!renderer) { console.warn('No renderer for object type:', type); return null; }
    const canvas = createObjectCanvas(renderer, def.width, def.height);
    objectCache.set(type, canvas);
    return canvas;
  }

  function generateObjectSheet(category) {
    const categories = {
      coffee: ['coffee_machine_small','coffee_machine_large','coffee_cup_small','coffee_cup_medium','coffee_cup_large'],
      food: ['croissant','cake_slice','sandwich','pastry_box'],
      furniture: ['table_round','table_square','chair_simple','chair_padded','booth_seat'],
      shelves: ['shelf_wall','display_case','menu_board'],
      decorations: ['plant_pot','plant_hanging','candle','book_stack','wall_art','neon_sign'],
      lighting: ['pendant_lamp','table_lamp','ceiling_light']
    };
    const objects = categories[category] || [];
    if (objects.length === 0) return null;
    let totalWidth = 0, maxHeight = 0;
    objects.forEach(objName => {
      const def = OBJECT_DEFINITIONS[objName];
      if (def) { totalWidth += def.width; maxHeight = Math.max(maxHeight, def.height); }
    });
    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = totalWidth * scale;
    canvas.height = maxHeight * scale;
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);
    let xOffset = 0;
    objects.forEach(objName => {
      const obj = getObject(objName);
      if (obj) { ctx.drawImage(obj, xOffset, 0, OBJECT_DEFINITIONS[objName].width, OBJECT_DEFINITIONS[objName].height); xOffset += OBJECT_DEFINITIONS[objName].width; }
    });
    return canvas;
  }

  function clearCache() { objectCache.clear(); }

  window.objectSystem = {
    BASE_SIZE, OBJECT_DEFINITIONS,
    getObject, generateObjectSheet, clearCache,
    getCoffeeObject: (type) => getObject(type),
    getFoodObject: (type) => getObject(type),
    getFurnitureObject: (type) => getObject(type),
    getDecorationObject: (type) => getObject(type),
    getLightingObject: (type) => getObject(type),
  };

  console.log('🪑 Smooth object system loaded:', Object.keys(OBJECT_DEFINITIONS).length, 'object types');
})();