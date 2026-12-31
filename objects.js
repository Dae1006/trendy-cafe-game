/**
 * objects.js - Cafe Furniture & Objects System
 * 
 * Provides detailed pixel art objects: coffee machines, cups, pastries,
 * tables, chairs, shelves, plants, books, candles, and decorative items.
 * All objects use consistent 16x16 or 32x32 base sizes with warm palette.
 */

(function() {
  "use strict";

  // ── Object Cache ─────────────────────────────────────────────
  const objectCache = new Map();
  const BASE_SIZE = 16;

  // ── Color Palette Reference ──────────────────────────────────
  const P = window.palette?.PALETTE || {
    brown1: '#8B6F47', brown2: '#A0826D', brown3: '#C4A882', brown4: '#D4C4A8',
    gray1: '#6B5D5D', gray2: '#8B7D7D', gray3: '#A09090',
    cream1: '#F5E6D3', cream2: '#FFF8DC', cream3: '#FFFACD',
    red1: '#8B475D', red2: '#A05A6B',
    blue1: '#6B8CA0', blue2: '#8BA8B8',
    green1: '#7A9B76', green2: '#9DB89A',
  };

  // ── Object Drawing Helpers ───────────────────────────────────
  function hexToRgb(hex) {
    const r = parseInt(hex.slice(1,3), 16);
    const g = parseInt(hex.slice(3,5), 16);
    const b = parseInt(hex.slice(5,7), 16);
    return { r, g, b };
  }

  function rgbToHex(r, g, b) {
    return '#' + [r, g, b].map(v => 
      Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')
    ).join('');
  }

  function shadeColor(hex, amount) {
    const { r, g, b } = hexToRgb(hex);
    return rgbToHex(
      Math.max(0, Math.min(255, r + amount)),
      Math.max(0, Math.min(255, g + amount)),
      Math.max(0, Math.min(255, b + amount))
    );
  }

  function createObjectCanvas(drawFn, width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = width || BASE_SIZE;
    canvas.height = height || BASE_SIZE;
    const ctx = canvas.getContext('2d');
    drawFn(ctx, canvas.width, canvas.height);
    return canvas;
  }

  // ── Object Definitions ───────────────────────────────────────
  const OBJECT_DEFINITIONS = {
    // Coffee equipment
    'coffee_machine_small': { width: 16, height: 24 },
    'coffee_machine_large': { width: 24, height: 32 },
    'coffee_cup_small': { width: 8, height: 10 },
    'coffee_cup_medium': { width: 10, height: 12 },
    'coffee_cup_large': { width: 12, height: 14 },
    
    // Food items
    'croissant': { width: 12, height: 8 },
    'cake_slice': { width: 10, height: 10 },
    'sandwich': { width: 14, height: 10 },
    'pastry_box': { width: 16, height: 12 },
    
    // Furniture - Tables (3 styles)
    'table_round': { width: 16, height: 20 },
    'table_square': { width: 16, height: 16 },
    'table_rectangular': { width: 20, height: 14 },
    'table_booth': { width: 24, height: 18 },
    
    // Furniture - Chairs (3 styles)
    'chair_simple': { width: 8, height: 12 },
    'chair_padded': { width: 10, height: 14 },
    'chair_wooden': { width: 8, height: 14 },
    'chair_cushioned': { width: 10, height: 14 },
    'chair_barstool': { width: 6, height: 16 },
    'booth_seat': { width: 24, height: 16 },
    
    // Furniture - Counters (3 variations)
    'counter_wood': { width: 32, height: 24 },
    'counter_marble': { width: 32, height: 24 },
    'counter_metal': { width: 32, height: 24 },
    
    // Shelves & displays (3 designs)
    'shelf_wall': { width: 16, height: 24 },
    'shelf_open': { width: 20, height: 20 },
    'shelf_glass': { width: 20, height: 24 },
    'display_case': { width: 20, height: 20 },
    'menu_board': { width: 16, height: 20 },
    
    // Decorations
    'plant_pot': { width: 10, height: 14 },
    'plant_hanging': { width: 12, height: 16 },
    'candle': { width: 6, height: 10 },
    'book_stack': { width: 12, height: 8 },
    'wall_art': { width: 16, height: 16 },
    'wall_clock': { width: 12, height: 12 },
    'wall_mirror': { width: 14, height: 18 },
    'neon_sign': { width: 24, height: 12 },
    
    // Lighting
    'pendant_lamp': { width: 8, height: 16 },
    'table_lamp': { width: 8, height: 12 },
    'ceiling_light': { width: 12, height: 8 },
    
    // Floor details (Phase 2)
    'area_rug': { width: 24, height: 16 },
    'floor_wear': { width: 16, height: 8 },
  };

  // ── Object Renderers ─────────────────────────────────────────
  const objectRenderers = {
    'coffee_machine_small': function(ctx, w, h) {
      // Body
      ctx.fillStyle = '#C8C8C8';
      ctx.fillRect(2, 4, w - 4, h - 8);
      ctx.fillStyle = '#E0E0E0';
      ctx.fillRect(3, 5, w - 6, h - 10);
      
      // Top section
      ctx.fillStyle = '#A8A8A8';
      ctx.fillRect(4, 0, w - 8, 6);
      
      // Drip tray
      ctx.fillStyle = '#909090';
      ctx.fillRect(4, h - 4, w - 8, 3);
      
      // Buttons (blinking lights)
      ctx.fillStyle = '#E74C3C';
      ctx.fillRect(5, 8, 2, 2);
      ctx.fillStyle = '#27AE60';
      ctx.fillRect(9, 8, 2, 2);
      ctx.fillStyle = '#F39C12';
      ctx.fillRect(5, 12, 2, 2);
    },

    'coffee_machine_large': function(ctx, w, h) {
      // Main body
      ctx.fillStyle = '#D0D0D0';
      ctx.fillRect(2, 6, w - 4, h - 10);
      ctx.fillStyle = '#E8E8E8';
      ctx.fillRect(3, 7, w - 6, h - 12);
      
      // Top grinder section
      ctx.fillStyle = '#B0B0B0';
      ctx.fillRect(4, 0, w - 8, 8);
      ctx.fillStyle = '#C8C8C8';
      ctx.fillRect(6, 2, w - 12, 4);
      
      // Steam wand
      ctx.fillStyle = '#808080';
      ctx.fillRect(w - 6, 10, 3, 8);
      
      // Portafilter
      ctx.fillStyle = '#5C4033';
      ctx.fillRect(6, h - 6, 6, 3);
      ctx.fillStyle = '#7B5B3A';
      ctx.fillRect(12, h - 5, 4, 2);
      
      // Control panel
      ctx.fillStyle = '#404040';
      ctx.fillRect(4, 10, w - 8, 6);
      ctx.fillStyle = '#E74C3C';
      ctx.fillRect(6, 12, 2, 2);
      ctx.fillStyle = '#27AE60';
      ctx.fillRect(10, 12, 2, 2);
      ctx.fillStyle = '#3498DB';
      ctx.fillRect(14, 12, 2, 2);
    },

    'coffee_cup_small': function(ctx, w, h) {
      // Cup body
      ctx.fillStyle = P.cream1;
      ctx.fillRect(1, 2, w - 2, h - 4);
      
      // Coffee inside
      ctx.fillStyle = '#3C2415';
      ctx.fillRect(2, 3, w - 4, h - 6);
      
      // Handle
      ctx.fillStyle = P.cream1;
      ctx.fillRect(w - 2, 4, 2, 4);
      ctx.fillRect(w - 1, 5, 1, 2);
    },

    'coffee_cup_medium': function(ctx, w, h) {
      // Cup body
      ctx.fillStyle = P.cream2;
      ctx.fillRect(1, 2, w - 2, h - 4);
      
      // Latte art (simple heart)
      ctx.fillStyle = '#8B6F47';
      ctx.fillRect(w/2 - 1, 4, 2, 2);
      ctx.fillRect(w/2 - 2, 5, 4, 1);
      
      // Handle
      ctx.fillStyle = P.cream2;
      ctx.fillRect(w - 2, 4, 2, 5);
    },

    'coffee_cup_large': function(ctx, w, h) {
      // Cup body (taller)
      ctx.fillStyle = P.cream1;
      ctx.fillRect(1, 1, w - 2, h - 2);
      
      // Layered drink (latte macchiato style)
      ctx.fillStyle = '#F5E6D3';
      ctx.fillRect(2, 2, w - 4, 3);
      ctx.fillStyle = '#8B6F47';
      ctx.fillRect(2, 5, w - 4, 3);
      ctx.fillStyle = '#3C2415';
      ctx.fillRect(2, 8, w - 4, h - 10);
      
      // Handle
      ctx.fillStyle = P.cream1;
      ctx.fillRect(w - 2, 3, 2, 6);
    },

    'croissant': function(ctx, w, h) {
      // Croissant body (curved shape)
      ctx.fillStyle = '#E8C87A';
      ctx.fillRect(2, 2, w - 4, h - 4);
      
      // Croissant layers
      ctx.fillStyle = '#C49A6C';
      ctx.fillRect(3, 3, w - 6, 1);
      ctx.fillRect(3, 5, w - 6, 1);
      
      // Golden brown edges
      ctx.fillStyle = '#A0724A';
      ctx.fillRect(1, 3, 1, h - 6);
      ctx.fillRect(w - 2, 3, 1, h - 6);
    },

    'cake_slice': function(ctx, w, h) {
      // Cake base
      ctx.fillStyle = '#F5E6D3';
      ctx.fillRect(2, 4, w - 4, h - 6);
      
      // Frosting top
      ctx.fillStyle = '#FFF8DC';
      ctx.fillRect(2, 2, w - 4, 4);
      
      // Decoration (berry or chocolate)
      ctx.fillStyle = '#8B475D';
      ctx.fillRect(w/2 - 1, 1, 2, 2);
      
      // Cake layers
      ctx.fillStyle = '#D4C4A8';
      ctx.fillRect(3, 6, w - 6, 1);
      ctx.fillRect(3, 9, w - 6, 1);
    },

    'sandwich': function(ctx, w, h) {
      // Bread top
      ctx.fillStyle = '#E8C87A';
      ctx.fillRect(1, 2, w - 2, 3);
      
      // Fillings (lettuce, tomato, cheese)
      ctx.fillStyle = '#7A9B76';
      ctx.fillRect(2, 5, w - 4, 1);
      ctx.fillStyle = '#A05A6B';
      ctx.fillRect(2, 6, w - 4, 1);
      ctx.fillStyle = '#FFD700';
      ctx.fillRect(2, 7, w - 4, 1);
      
      // Bread bottom
      ctx.fillStyle = '#D4A574';
      ctx.fillRect(1, 8, w - 2, 2);
    },

    'pastry_box': function(ctx, w, h) {
      // Box body
      ctx.fillStyle = '#8B6F47';
      ctx.fillRect(1, 2, w - 2, h - 4);
      
      // Box lid (open)
      ctx.fillStyle = '#A0826D';
      ctx.fillRect(1, 0, w - 2, 4);
      
      // Pastries inside (visible)
      ctx.fillStyle = '#E8C87A';
      ctx.fillRect(3, 4, 3, 3);
      ctx.fillStyle = '#C49A6C';
      ctx.fillRect(8, 5, 3, 2);
      ctx.fillStyle = '#D4A574';
      ctx.fillRect(12, 4, 2, 3);
    },

    'table_round': function(ctx, w, h) {
      // Table top (circular approximation)
      ctx.fillStyle = P.brown3;
      ctx.fillRect(2, 2, w - 4, h - 10);
      
      // Table edge highlight
      ctx.fillStyle = P.brown4;
      ctx.fillRect(3, 3, w - 6, 2);
      
      // Table leg (center)
      ctx.fillStyle = P.brown1;
      ctx.fillRect(w/2 - 1, h - 8, 2, 8);
      
      // Table base
      ctx.fillStyle = P.brown2;
      ctx.fillRect(w/2 - 3, h - 2, 6, 2);
    },

    'table_square': function(ctx, w, h) {
      // Table top
      ctx.fillStyle = P.brown3;
      ctx.fillRect(1, 1, w - 2, h - 8);
      
      // Table edge
      ctx.fillStyle = P.brown4;
      ctx.fillRect(2, 2, w - 4, 2);
      
      // Table legs (4 corners)
      ctx.fillStyle = P.brown1;
      ctx.fillRect(2, h - 7, 2, 7);
      ctx.fillRect(w - 4, h - 7, 2, 7);
    },

    'chair_simple': function(ctx, w, h) {
      // Chair seat
      ctx.fillStyle = P.brown2;
      ctx.fillRect(1, h - 6, w - 2, 3);
      
      // Chair back
      ctx.fillStyle = P.brown1;
      ctx.fillRect(2, 2, w - 4, h - 8);
      
      // Chair legs
      ctx.fillStyle = P.brown1;
      ctx.fillRect(1, h - 3, 1, 3);
      ctx.fillRect(w - 2, h - 3, 1, 3);
    },

    'chair_padded': function(ctx, w, h) {
      // Chair seat (padded)
      ctx.fillStyle = P.red1;
      ctx.fillRect(1, h - 7, w - 2, 4);
      
      // Chair back (padded)
      ctx.fillStyle = P.red2;
      ctx.fillRect(2, 1, w - 4, h - 8);
      
      // Chair legs (wood)
      ctx.fillStyle = P.brown1;
      ctx.fillRect(1, h - 3, 1, 3);
      ctx.fillRect(w - 2, h - 3, 1, 3);
    },

    'booth_seat': function(ctx, w, h) {
      // Booth base
      ctx.fillStyle = P.brown1;
      ctx.fillRect(0, h - 4, w, 4);
      
      // Booth cushion (long)
      ctx.fillStyle = P.red1;
      ctx.fillRect(2, h - 10, w - 4, 6);
      
      // Booth back
      ctx.fillStyle = P.red2;
      ctx.fillRect(2, 2, w - 4, h - 12);
      
      // Booth armrests
      ctx.fillStyle = P.brown2;
      ctx.fillRect(0, h - 10, 2, 6);
      ctx.fillRect(w - 2, h - 10, 2, 6);
    },

    'shelf_wall': function(ctx, w, h) {
      // Shelf wood
      ctx.fillStyle = P.brown2;
      ctx.fillRect(0, h - 3, w, 3);
      ctx.fillRect(0, 0, w, 2);
      
      // Shelf items (books, cups)
      ctx.fillStyle = P.red1;
      ctx.fillRect(2, h - 8, 3, 5);
      ctx.fillStyle = P.blue1;
      ctx.fillRect(6, h - 7, 2, 4);
      ctx.fillStyle = P.cream1;
      ctx.fillRect(9, h - 9, 3, 6);
      ctx.fillStyle = P.green1;
      ctx.fillRect(13, h - 6, 2, 3);
    },

    'display_case': function(ctx, w, h) {
      // Case frame
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, w, h);
      
      // Glass front (transparent effect)
      ctx.fillStyle = 'rgba(200,220,240,0.3)';
      ctx.fillRect(1, 1, w - 2, h - 2);
      
      // Items inside
      ctx.fillStyle = '#E8C87A';
      ctx.fillRect(3, 4, 4, 3);
      ctx.fillStyle = '#C49A6C';
      ctx.fillRect(9, 5, 3, 2);
      ctx.fillStyle = '#D4A574';
      ctx.fillRect(14, 4, 3, 3);
      
      // Shelf inside
      ctx.fillStyle = '#B0B0B0';
      ctx.fillRect(1, h/2, w - 2, 1);
    },

    'menu_board': function(ctx, w, h) {
      // Board background
      ctx.fillStyle = '#3E2723';
      ctx.fillRect(1, 1, w - 2, h - 2);
      
      // Board frame
      ctx.fillStyle = '#5D4037';
      ctx.fillRect(0, 0, w, 2);
      ctx.fillRect(0, h - 2, w, 2);
      ctx.fillRect(0, 0, 2, h);
      ctx.fillRect(w - 2, 0, 2, h);
      
      // Menu text lines (abstract)
      ctx.fillStyle = P.cream2;
      ctx.fillRect(3, 4, w - 6, 1);
      ctx.fillRect(3, 7, w - 8, 1);
      ctx.fillRect(3, 10, w - 7, 1);
      ctx.fillRect(3, 13, w - 9, 1);
      
      // Price highlights
      ctx.fillStyle = '#FFD700';
      ctx.fillRect(w - 6, 4, 3, 1);
      ctx.fillRect(w - 7, 7, 4, 1);
    },

    'plant_pot': function(ctx, w, h) {
      // Pot
      ctx.fillStyle = P.brown2;
      ctx.fillRect(2, h - 6, w - 4, 6);
      
      // Pot rim
      ctx.fillStyle = P.brown3;
      ctx.fillRect(1, h - 7, w - 2, 2);
      
      // Plant leaves (multiple layers)
      ctx.fillStyle = P.green1;
      ctx.fillRect(3, h - 12, w - 6, 6);
      ctx.fillStyle = P.green2;
      ctx.fillRect(4, h - 14, w - 8, 4);
      ctx.fillStyle = P.green1;
      ctx.fillRect(5, h - 16, w - 10, 3);
    },

    'plant_hanging': function(ctx, w, h) {
      // Hanging rope
      ctx.fillStyle = '#8B7355';
      ctx.fillRect(w/2 - 1, 0, 2, 4);
      
      // Pot
      ctx.fillStyle = P.brown2;
      ctx.fillRect(2, 4, w - 4, 6);
      
      // Trailing leaves
      ctx.fillStyle = P.green1;
      ctx.fillRect(1, 10, 3, 4);
      ctx.fillRect(w - 4, 10, 3, 4);
      ctx.fillRect(w/2 - 1, 10, 2, 5);
    },

    'candle': function(ctx, w, h) {
      // Candle body
      ctx.fillStyle = P.cream2;
      ctx.fillRect(2, 4, w - 4, h - 6);
      
      // Candle holder
      ctx.fillStyle = P.brown1;
      ctx.fillRect(1, h - 3, w - 2, 3);
      
      // Flame
      ctx.fillStyle = '#FFD700';
      ctx.fillRect(w/2 - 1, 1, 2, 3);
      ctx.fillStyle = '#FFA500';
      ctx.fillRect(w/2 - 1, 0, 2, 2);
      
      // Glow effect
      ctx.fillStyle = 'rgba(255,215,0,0.2)';
      ctx.fillRect(0, 0, w, 6);
    },

    'book_stack': function(ctx, w, h) {
      // Book stack (3 books)
      const bookColors = [P.red1, P.blue1, P.green1];
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = bookColors[i];
        ctx.fillRect(1, h - 3 - i * 3, w - 2, 2);
        
        // Book pages (white edge)
        ctx.fillStyle = P.cream2;
        ctx.fillRect(w - 3, h - 3 - i * 3, 2, 2);
      }
    },

    'wall_art': function(ctx, w, h) {
      // Frame
      ctx.fillStyle = P.brown1;
      ctx.fillRect(0, 0, w, h);
      
      // Canvas
      ctx.fillStyle = P.cream1;
      ctx.fillRect(2, 2, w - 4, h - 4);
      
      // Abstract art (geometric shapes)
      ctx.fillStyle = P.red1;
      ctx.fillRect(4, 4, 4, 4);
      ctx.fillStyle = P.blue1;
      ctx.fillRect(w - 8, 4, 4, 4);
      ctx.fillStyle = P.green1;
      ctx.fillRect(4, h - 8, 4, 4);
      ctx.fillStyle = P.brown3;
      ctx.fillRect(w - 8, h - 8, 4, 4);
    },

    'neon_sign': function(ctx, w, h) {
      // Sign background (dark)
      ctx.fillStyle = '#1a1a2e';
      ctx.fillRect(0, 0, w, h);
      
      // Neon glow effect
      ctx.fillStyle = 'rgba(255,110,199,0.3)';
      ctx.fillRect(1, 1, w - 2, h - 2);
      
      // Neon text (abstract lines)
      ctx.fillStyle = '#FF6EC7';
      ctx.fillRect(3, 3, w - 6, 2);
      ctx.fillStyle = '#4FC3F7';
      ctx.fillRect(3, 7, w - 8, 2);
      ctx.fillStyle = '#4CAF50';
      ctx.fillRect(3, 10, w - 10, 1);
    },

    'pendant_lamp': function(ctx, w, h) {
      // Lamp cord
      ctx.fillStyle = '#4A4A4A';
      ctx.fillRect(w/2 - 1, 0, 2, 6);
      
      // Lamp shade
      ctx.fillStyle = '#D4A574';
      ctx.fillRect(1, 6, w - 2, 6);
      ctx.fillStyle = '#FFC107';
      ctx.fillRect(2, 7, w - 4, 4);
      
      // Light glow
      ctx.fillStyle = 'rgba(255,255,200,0.3)';
      ctx.fillRect(0, 12, w, 4);
    },

    'table_lamp': function(ctx, w, h) {
      // Lamp base
      ctx.fillStyle = P.brown1;
      ctx.fillRect(2, h - 3, w - 4, 3);
      
      // Lamp stem
      ctx.fillStyle = '#808080';
      ctx.fillRect(w/2 - 1, 4, 2, h - 7);
      
      // Lamp shade
      ctx.fillStyle = P.cream2;
      ctx.fillRect(1, 1, w - 2, 5);
      
      // Light glow
      ctx.fillStyle = 'rgba(255,248,220,0.4)';
      ctx.fillRect(0, 0, w, 8);
    },

    'ceiling_light': function(ctx, w, h) {
      // Light fixture
      ctx.fillStyle = '#4A4A4A';
      ctx.fillRect(0, 0, w, 2);
      
      // Light bulb area
      ctx.fillStyle = '#FFC107';
      ctx.fillRect(2, 2, w - 4, h - 4);
      
      // Light glow
      ctx.fillStyle = 'rgba(255,255,200,0.5)';
      ctx.fillRect(1, 1, w - 2, h - 2);
    },

    // ── Phase 2: Enhanced Furniture Designs ─────────────────────
    
    'table_rectangular': function(ctx, w, h) {
      // Table top (rectangular)
      ctx.fillStyle = P.brown3;
      ctx.fillRect(1, 1, w - 2, h - 8);
      
      // Table edge highlight
      ctx.fillStyle = P.brown4;
      ctx.fillRect(2, 2, w - 4, 2);
      
      // Wood grain pattern
      ctx.fillStyle = 'rgba(139, 111, 71, 0.3)';
      for (let i = 0; i < 4; i++) {
        ctx.fillRect(3 + i * 5, 3, 1, h - 12);
      }
      
      // Table legs (4 corners)
      ctx.fillStyle = P.brown1;
      ctx.fillRect(2, h - 7, 2, 7);
      ctx.fillRect(w - 4, h - 7, 2, 7);
      ctx.fillRect(2, h - 4, 2, 4);
      ctx.fillRect(w - 4, h - 4, 2, 4);
    },

    'table_booth': function(ctx, w, h) {
      // Booth table (attached to seating)
      ctx.fillStyle = P.brown2;
      ctx.fillRect(0, h - 6, w, 6);
      
      // Table surface
      ctx.fillStyle = P.brown3;
      ctx.fillRect(2, h - 10, w - 4, 4);
      
      // Booth back (cushioned)
      ctx.fillStyle = P.red1;
      ctx.fillRect(2, 2, w - 4, h - 12);
      
      // Cushion texture
      ctx.fillStyle = P.red2;
      ctx.fillRect(3, 3, w - 6, 2);
      ctx.fillRect(3, 7, w - 6, 2);
    },

    'chair_wooden': function(ctx, w, h) {
      // Wooden chair with slatted back
      ctx.fillStyle = P.brown2;
      ctx.fillRect(1, h - 5, w - 2, 3);
      
      // Chair back (slatted)
      ctx.fillStyle = P.brown1;
      ctx.fillRect(2, 2, 1, h - 7);
      ctx.fillRect(w - 3, 2, 1, h - 7);
      ctx.fillRect(2, 4, w - 4, 1);
      ctx.fillRect(2, 8, w - 4, 1);
      
      // Chair legs
      ctx.fillStyle = P.brown1;
      ctx.fillRect(1, h - 2, 1, 2);
      ctx.fillRect(w - 2, h - 2, 1, 2);
    },

    'chair_cushioned': function(ctx, w, h) {
      // Cushioned chair with padding
      ctx.fillStyle = P.red1;
      ctx.fillRect(1, h - 6, w - 2, 4);
      
      // Cushioned back
      ctx.fillStyle = P.red2;
      ctx.fillRect(1, 1, w - 2, h - 7);
      
      // Cushion highlight
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      ctx.fillRect(2, 2, w - 4, 2);
      
      // Wooden legs
      ctx.fillStyle = P.brown1;
      ctx.fillRect(1, h - 2, 1, 2);
      ctx.fillRect(w - 2, h - 2, 1, 2);
    },

    'chair_barstool': function(ctx, w, h) {
      // Bar stool (tall, no back)
      ctx.fillStyle = P.brown3;
      ctx.fillRect(1, h - 8, w - 2, 3);
      
      // Stool leg (single center)
      ctx.fillStyle = '#808080';
      ctx.fillRect(w/2 - 1, h - 5, 2, 5);
      
      // Footrest ring
      ctx.fillStyle = '#A0A0A0';
      ctx.fillRect(1, h - 3, w - 2, 1);
    },

    'counter_wood': function(ctx, w, h) {
      // Wood counter
      ctx.fillStyle = P.brown1;
      ctx.fillRect(0, 0, w, h);
      
      // Counter top
      ctx.fillStyle = P.brown2;
      ctx.fillRect(0, 0, w, 4);
      
      // Wood grain
      ctx.fillStyle = 'rgba(92, 64, 51, 0.3)';
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(2 + i * 5, 5, 1, h - 7);
      }
    },

    'counter_marble': function(ctx, w, h) {
      // Marble counter
      ctx.fillStyle = '#E8E8E8';
      ctx.fillRect(0, 0, w, h);
      
      // Counter top (marble pattern)
      ctx.fillStyle = '#F5F5F5';
      ctx.fillRect(0, 0, w, 4);
      
      // Marble veining
      ctx.fillStyle = 'rgba(200, 200, 210, 0.5)';
      ctx.fillRect(3, 5, 8, 1);
      ctx.fillRect(15, 8, 12, 1);
      ctx.fillRect(5, 12, 6, 1);
    },

    'counter_metal': function(ctx, w, h) {
      // Metal counter (stainless steel look)
      ctx.fillStyle = '#C0C0C0';
      ctx.fillRect(0, 0, w, h);
      
      // Counter top (reflective)
      ctx.fillStyle = '#D8D8D8';
      ctx.fillRect(0, 0, w, 4);
      
      // Metal reflection highlight
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.fillRect(2, 5, w - 4, 2);
      
      // Brushed metal texture
      ctx.fillStyle = 'rgba(160, 160, 160, 0.2)';
      for (let i = 0; i < 8; i++) {
        ctx.fillRect(i * 4, 8, 2, h - 10);
      }
    },

    'shelf_open': function(ctx, w, h) {
      // Open shelf (no doors)
      ctx.fillStyle = P.brown2;
      ctx.fillRect(0, h - 3, w, 3);
      ctx.fillRect(0, 0, w, 2);
      
      // Shelf items (books, cups visible)
      ctx.fillStyle = P.red1;
      ctx.fillRect(2, h - 8, 3, 5);
      ctx.fillStyle = P.blue1;
      ctx.fillRect(6, h - 7, 2, 4);
      ctx.fillStyle = P.cream1;
      ctx.fillRect(9, h - 9, 3, 6);
    },

    'shelf_glass': function(ctx, w, h) {
      // Glass-front shelf
      ctx.fillStyle = P.brown2;
      ctx.fillRect(0, h - 3, w, 3);
      ctx.fillRect(0, 0, w, 2);
      
      // Glass front
      ctx.fillStyle = 'rgba(200,220,240,0.3)';
      ctx.fillRect(1, 2, w - 2, h - 5);
      
      // Glass reflection
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      ctx.fillRect(2, 3, 3, h - 7);
      
      // Items inside (visible through glass)
      ctx.fillStyle = P.green1;
      ctx.fillRect(5, h - 7, 4, 4);
    },

    'wall_clock': function(ctx, w, h) {
      // Clock frame
      ctx.fillStyle = P.brown1;
      ctx.fillRect(0, 0, w, h);
      
      // Clock face
      ctx.fillStyle = P.cream1;
      ctx.fillRect(2, 2, w - 4, h - 4);
      
      // Clock hands (simplified)
      ctx.fillStyle = '#2C2C2C';
      ctx.fillRect(w/2, 3, 1, h/2 - 2);
      ctx.fillRect(w/2, h/2, w/2 - 2, 1);
      
      // Clock center dot
      ctx.fillStyle = '#2C2C2C';
      ctx.fillRect(w/2 - 1, h/2 - 1, 2, 2);
    },

    'wall_mirror': function(ctx, w, h) {
      // Mirror frame
      ctx.fillStyle = P.brown1;
      ctx.fillRect(0, 0, w, h);
      
      // Mirror surface
      ctx.fillStyle = 'rgba(200,220,240,0.4)';
      ctx.fillRect(2, 2, w - 4, h - 4);
      
      // Mirror reflection highlight
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.fillRect(3, 3, 3, h - 6);
    },

    'area_rug': function(ctx, w, h) {
      // Area rug (floor decoration)
      ctx.fillStyle = P.red1;
      ctx.fillRect(0, 0, w, h);
      
      // Rug pattern (border)
      ctx.fillStyle = P.brown1;
      ctx.fillRect(1, 1, w - 2, 1);
      ctx.fillRect(1, h - 2, w - 2, 1);
      ctx.fillRect(1, 1, 1, h - 2);
      ctx.fillRect(w - 2, 1, 1, h - 2);
      
      // Rug texture
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      ctx.fillRect(3, 3, w - 6, 2);
    },

    'floor_wear': function(ctx, w, h) {
      // Floor wear pattern (high traffic area)
      ctx.fillStyle = 'rgba(100, 80, 60, 0.15)';
      ctx.fillRect(0, 0, w, h);
      
      // Wear lines
      ctx.fillStyle = 'rgba(80, 60, 40, 0.1)';
      ctx.fillRect(2, 2, w - 4, 1);
      ctx.fillRect(2, h - 3, w - 4, 1);
    }
  };

  // ── Object Generator ──────────────────────────────────────────
  function getObject(type) {
    if (objectCache.has(type)) {
      return objectCache.get(type);
    }
    
    const def = OBJECT_DEFINITIONS[type];
    if (!def) {
      console.warn('Unknown object type:', type);
      return null;
    }
    
    const renderer = objectRenderers[type];
    if (!renderer) {
      console.warn('No renderer for object type:', type);
      return null;
    }
    
    const canvas = createObjectCanvas(renderer, def.width, def.height);
    objectCache.set(type, canvas);
    return canvas;
  }

  // ── Object Sheet Generator ────────────────────────────────────
  function generateObjectSheet(category) {
    const categories = {
      coffee: ['coffee_machine_small', 'coffee_machine_large', 'coffee_cup_small', 'coffee_cup_medium', 'coffee_cup_large'],
      food: ['croissant', 'cake_slice', 'sandwich', 'pastry_box'],
      furniture: ['table_round', 'table_square', 'chair_simple', 'chair_padded', 'booth_seat'],
      shelves: ['shelf_wall', 'display_case', 'menu_board'],
      decorations: ['plant_pot', 'plant_hanging', 'candle', 'book_stack', 'wall_art', 'neon_sign'],
      lighting: ['pendant_lamp', 'table_lamp', 'ceiling_light']
    };
    
    const objects = categories[category] || [];
    if (objects.length === 0) return null;
    
    // Calculate total dimensions
    let totalWidth = 0;
    let maxHeight = 0;
    objects.forEach(objName => {
      const def = OBJECT_DEFINITIONS[objName];
      if (def) {
        totalWidth += def.width;
        maxHeight = Math.max(maxHeight, def.height);
      }
    });
    
    const canvas = document.createElement('canvas');
    canvas.width = totalWidth;
    canvas.height = maxHeight;
    const ctx = canvas.getContext('2d');
    
    let xOffset = 0;
    objects.forEach(objName => {
      const obj = getObject(objName);
      if (obj) {
        ctx.drawImage(obj, xOffset, 0);
        xOffset += obj.width;
      }
    });
    
    return canvas;
  }

  // ── Clear Cache ──────────────────────────────────────────────
  function clearCache() {
    objectCache.clear();
  }

  // ── Public API ──────────────────────────────────────────────
  window.objectSystem = {
    BASE_SIZE,
    OBJECT_DEFINITIONS,
    
    getObject,
    generateObjectSheet,
    clearCache,
    
    // Convenience methods
    getCoffeeObject: (type) => getObject(type),
    getFoodObject: (type) => getObject(type),
    getFurnitureObject: (type) => getObject(type),
    getDecorationObject: (type) => getObject(type),
    getLightingObject: (type) => getObject(type),
  };

  console.log('🪑 Object system loaded:', Object.keys(OBJECT_DEFINITIONS).length, 'object types');

})();