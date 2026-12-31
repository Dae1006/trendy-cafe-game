/**
 * tileset.js - Cafe Interior Tileset System (Smooth 2D Upgrade)
 * 
 * Provides smooth, anti-aliased tiles for floor, walls, ceiling, and furniture.
 * Uses gradients, rounded shapes, and smooth curves instead of pixel blocks.
 */

(function() {
  "use strict";

  const tileCache = new Map();
  const TILE_SIZE = 16;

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

  function createTileCanvas(drawFn) {
    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = TILE_SIZE * scale;
    canvas.height = TILE_SIZE * scale;
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    drawFn(ctx, TILE_SIZE, TILE_SIZE);
    return canvas;
  }

  // ── Tile Definitions ─────────────────────────────────────────
  const FLOOR_TILES = {
    wood: { base: P.brown1, light: P.brown3, dark: shadeColor(P.brown1, -30), pattern: 'planks' },
    tile: { base: P.gray2, light: P.gray3, dark: shadeColor(P.gray2, -20), pattern: 'checkered' },
    carpet: { base: P.red1, light: P.red2, dark: shadeColor(P.red1, -25), pattern: 'texture' },
    accent: { base: P.green1, light: P.green2, dark: shadeColor(P.green1, -20), pattern: 'dots' }
  };

  const WALL_TILES = {
    plain: { base: P.cream1, shadow: shadeColor(P.cream1, -15), pattern: 'solid' },
    brick: { base: shadeColor(P.brown1, -10), mortar: P.cream4 || '#E8DCC8', pattern: 'bricks' },
    wallpaper: { base: P.brown4, pattern: P.cream2, accent: P.red2, pattern: 'stripes' },
    window: { frame: P.gray1, glass: P.blue2, pattern: 'window' }
  };

  const CEILING_TILES = {
    plain: { base: P.cream2, pattern: 'solid' },
    beams: { base: P.cream2, beam: P.brown2, pattern: 'exposed_beams' },
    lights: { base: P.cream2, glow: '#FFF8DC', pattern: 'recessed_lights' }
  };

  const FURNITURE_TILES = {
    table: { top: P.brown3, leg: P.brown1, pattern: 'round_table' },
    chair: { seat: P.brown2, back: P.brown1, pattern: 'simple_chair' },
    counter: { top: shadeColor(P.brown1, -15), body: P.brown1, pattern: 'counter' },
    shelf: { wood: P.brown2, items: P.cream1, pattern: 'shelf' },
    booth: { cushion: P.red1, frame: P.brown1, pattern: 'booth_seat' }
  };

  const DECORATIVE_TILES = {
    plant: { pot: P.brown2, leaves: P.green1, pattern: 'potted_plant' },
    sign: { board: '#3E2723', text: P.cream2, pattern: 'hanging_sign' },
    art: { frame: P.brown1, canvas: P.cream1, pattern: 'wall_art' },
    books: { spine: P.red1, pages: P.cream2, pattern: 'book_stack' }
  };

  // ── Smooth Tile Renderers ────────────────────────────────────
  const tileRenderers = {
    'wood_planks': function(ctx, size) {
      // Smooth wood floor with gradient
      ctx.fillStyle = gradientFill(ctx, 0, 0, size, size, FLOOR_TILES.wood.base, FLOOR_TILES.wood.dark, true);
      ctx.fillRect(0, 0, size, size);
      // Plank lines (smooth)
      ctx.strokeStyle = colorWithAlpha(FLOOR_TILES.wood.dark, 0.4);
      ctx.lineWidth = 0.5;
      for (let i=0; i<4; i++) {
        ctx.beginPath();
        ctx.moveTo(0, i*4+3);
        ctx.lineTo(size, i*4+3);
        ctx.stroke();
      }
      // Subtle grain
      ctx.fillStyle = colorWithAlpha(FLOOR_TILES.wood.light, 0.15);
      for (let i=0; i<4; i++) {
        const gx = (i*7+3)%size, gy = (i*5+2)%size;
        ctx.beginPath();
        ctx.ellipse(gx, gy, 1.5, 0.5, 0, 0, Math.PI*2);
        ctx.fill();
      }
    },

    'wood_checkered': function(ctx, size) {
      const half = size/2;
      ctx.fillStyle = FLOOR_TILES.tile.base;
      roundRect(ctx, 0, 0, half, half, 1);
      ctx.fill();
      ctx.fillStyle = FLOOR_TILES.tile.light;
      roundRect(ctx, half, half, half, half, 1);
      ctx.fill();
      ctx.fillStyle = FLOOR_TILES.tile.base;
      roundRect(ctx, half, 0, half, half, 1);
      ctx.fill();
      ctx.fillStyle = FLOOR_TILES.tile.light;
      roundRect(ctx, 0, half, half, half, 1);
      ctx.fill();
      // Grout lines
      ctx.strokeStyle = colorWithAlpha(FLOOR_TILES.tile.dark, 0.5);
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(half, 0); ctx.lineTo(half, size);
      ctx.moveTo(0, half); ctx.lineTo(size, half);
      ctx.stroke();
    },

    'wood_texture': function(ctx, size) {
      // Carpet with smooth texture
      ctx.fillStyle = gradientFill(ctx, 0, 0, size, size, FLOOR_TILES.carpet.base, FLOOR_TILES.carpet.dark, true);
      ctx.fillRect(0, 0, size, size);
      // Soft noise texture
      ctx.fillStyle = colorWithAlpha(FLOOR_TILES.carpet.light, 0.15);
      for (let x=0; x<size; x+=3) {
        for (let y=0; y<size; y+=3) {
          if ((x*7+y*11)%5 < 2) {
            ctx.beginPath();
            ctx.arc(x+1, y+1, 0.8, 0, Math.PI*2);
            ctx.fill();
          }
        }
      }
    },

    'wood_dots': function(ctx, size) {
      ctx.fillStyle = gradientFill(ctx, 0, 0, size, size, FLOOR_TILES.accent.base, FLOOR_TILES.accent.dark, true);
      ctx.fillRect(0, 0, size, size);
      // Smooth decorative dots
      ctx.fillStyle = colorWithAlpha(FLOOR_TILES.accent.light, 0.4);
      const dots = [[3,3],[7,7],[11,3],[3,11],[7,3],[11,7],[3,7],[7,11]];
      dots.forEach(([x,y]) => {
        if (x<size && y<size) {
          ctx.beginPath();
          ctx.arc(x+1, y+1, 1.2, 0, Math.PI*2);
          ctx.fill();
        }
      });
    },

    'wall_solid': function(ctx, size) {
      // Smooth wall with subtle gradient
      ctx.fillStyle = gradientFill(ctx, 0, 0, size, size, WALL_TILES.plain.base, shadeColor(WALL_TILES.plain.base, -8), true);
      ctx.fillRect(0, 0, size, size);
      // Subtle texture noise
      ctx.fillStyle = colorWithAlpha(WALL_TILES.plain.shadow, 0.08);
      for (let i=0; i<6; i++) {
        const x = (i*7+2)%size, y = (i*5+3)%size;
        ctx.beginPath();
        ctx.arc(x, y, 0.6, 0, Math.PI*2);
        ctx.fill();
      }
    },

    'wall_bricks': function(ctx, size) {
      // Mortar background
      ctx.fillStyle = WALL_TILES.brick.mortar;
      ctx.fillRect(0, 0, size, size);
      // Smooth brick pattern
      const brickW = 8, brickH = 4;
      for (let y=0; y<size; y+=brickH) {
        const offset = (Math.floor(y/brickH)%2) * (brickW/2);
        for (let x=-brickW; x<size; x+=brickW) {
          ctx.fillStyle = gradientFill(ctx, x+offset+1, y+1, brickW-1, brickH-1,
            shadeColor(WALL_TILES.brick.base, 10), WALL_TILES.brick.base, false);
          roundRect(ctx, x+offset+1, y+1, brickW-1, brickH-1, 0.5);
          ctx.fill();
        }
      }
    },

    'wall_stripes': function(ctx, size) {
      ctx.fillStyle = WALL_TILES.wallpaper.base;
      ctx.fillRect(0, 0, size, size);
      // Smooth vertical stripes
      ctx.fillStyle = colorWithAlpha(WALL_TILES.wallpaper.pattern || P.cream2, 0.3);
      for (let x=0; x<size; x+=4) {
        ctx.fillRect(x, 0, 2, size);
      }
    },

    'wall_window': function(ctx, size) {
      ctx.fillStyle = WALL_TILES.plain.base;
      ctx.fillRect(0, 0, size, size);
      // Window frame (rounded)
      ctx.fillStyle = WALL_TILES.window.frame;
      roundRect(ctx, 2, 2, size-4, size-4, 1);
      ctx.fill();
      // Glass with gradient
      ctx.fillStyle = gradientFill(ctx, 3, 3, size-6, size-6, WALL_TILES.window.glass, shadeColor(WALL_TILES.window.glass, 20), false);
      roundRect(ctx, 3, 3, size-6, size-6, 0.5);
      ctx.fill();
      // Cross frame
      ctx.fillStyle = WALL_TILES.window.frame;
      ctx.fillRect(size/2-0.5, 3, 1, size-6);
      ctx.fillRect(3, size/2-0.5, size-6, 1);
    },

    'ceiling_solid': function(ctx, size) {
      ctx.fillStyle = gradientFill(ctx, 0, 0, size, size, CEILING_TILES.plain.base, shadeColor(CEILING_TILES.plain.base, -5), true);
      ctx.fillRect(0, 0, size, size);
    },

    'ceiling_beams': function(ctx, size) {
      ctx.fillStyle = CEILING_TILES.beams.base;
      ctx.fillRect(0, 0, size, size);
      // Smooth beam edges
      ctx.fillStyle = CEILING_TILES.beams.beam;
      roundRect(ctx, 0, 0, size, 3, 0.5);
      ctx.fill();
      roundRect(ctx, 0, size-3, size, 3, 0.5);
      ctx.fill();
      roundRect(ctx, 0, 0, 3, size, 0.5);
      ctx.fill();
      roundRect(ctx, size-3, 0, 3, size, 0.5);
      ctx.fill();
    },

    'ceiling_lights': function(ctx, size) {
      ctx.fillStyle = CEILING_TILES.lights.base;
      ctx.fillRect(0, 0, size, size);
      // Recessed light (smooth glow)
      const grad = ctx.createRadialGradient(size/2, size/2, 0, size/2, size/2, 4);
      grad.addColorStop(0, CEILING_TILES.lights.glow);
      grad.addColorStop(1, 'rgba(255,248,220,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(size/2, size/2, 4, 0, Math.PI*2);
      ctx.fill();
    },

    'furniture_table': function(ctx, size) {
      ctx.clearRect(0, 0, size, size);
      // Table top (smooth oval)
      ctx.fillStyle = gradientFill(ctx, 2, 2, size-4, size-8, FURNITURE_TILES.table.top, shadeColor(FURNITURE_TILES.table.top, -10), true);
      ctx.beginPath();
      ctx.ellipse(size/2, size/2-2, size/2-2, size/3, 0, 0, Math.PI*2);
      ctx.fill();
      // Legs
      ctx.fillStyle = FURNITURE_TILES.table.leg;
      roundRect(ctx, 3, size-6, 2, 6, 0.5);
      ctx.fill();
      roundRect(ctx, size-5, size-6, 2, 6, 0.5);
      ctx.fill();
    },

    'furniture_chair': function(ctx, size) {
      ctx.clearRect(0, 0, size, size);
      // Seat (rounded)
      ctx.fillStyle = FURNITURE_TILES.chair.seat;
      roundRect(ctx, 4, size-8, size-8, 4, 1.5);
      ctx.fill();
      // Back (curved top)
      ctx.fillStyle = FURNITURE_TILES.chair.back;
      ctx.beginPath();
      ctx.moveTo(6, 4);
      ctx.quadraticCurveTo(size/2, 2, size-6, 4);
      ctx.lineTo(size-6, size-12);
      ctx.lineTo(6, size-12);
      ctx.closePath();
      ctx.fill();
      // Legs
      ctx.fillStyle = FURNITURE_TILES.chair.back;
      roundRect(ctx, 4, size-4, 2, 4, 0.5);
      ctx.fill();
      roundRect(ctx, size-6, size-4, 2, 4, 0.5);
      ctx.fill();
    },

    'furniture_counter': function(ctx, size) {
      ctx.clearRect(0, 0, size, size);
      // Counter top
      ctx.fillStyle = gradientFill(ctx, 0, 0, size, 4, FURNITURE_TILES.counter.top, shadeColor(FURNITURE_TILES.counter.top, 10), true);
      roundRect(ctx, 0, 0, size, 4, 1);
      ctx.fill();
      // Body
      ctx.fillStyle = FURNITURE_TILES.counter.body;
      roundRect(ctx, 2, 4, size-4, size-4, 1);
      ctx.fill();
    },

    'furniture_shelf': function(ctx, size) {
      ctx.clearRect(0, 0, size, size);
      // Shelf wood
      ctx.fillStyle = FURNITURE_TILES.shelf.wood;
      roundRect(ctx, 0, size-4, size, 4, 0.5);
      ctx.fill();
      // Items (smooth rounded)
      ctx.fillStyle = FURNITURE_TILES.shelf.items;
      roundRect(ctx, 2, size-8, 3, 4, 1);
      ctx.fill();
      roundRect(ctx, 7, size-7, 2, 3, 0.5);
      ctx.fill();
      roundRect(ctx, 11, size-9, 3, 5, 1);
      ctx.fill();
    },

    'furniture_booth': function(ctx, size) {
      ctx.clearRect(0, 0, size, size);
      // Cushion
      ctx.fillStyle = gradientFill(ctx, 2, size-10, size-4, 6, FURNITURE_TILES.booth.cushion, shadeColor(FURNITURE_TILES.booth.cushion, -10), true);
      roundRect(ctx, 2, size-10, size-4, 6, 2);
      ctx.fill();
      // Frame
      ctx.fillStyle = FURNITURE_TILES.booth.frame;
      roundRect(ctx, 0, size-4, size, 4, 0.5);
      ctx.fill();
      roundRect(ctx, 0, size-10, 2, 6, 0.5);
      ctx.fill();
      roundRect(ctx, size-2, size-10, 2, 6, 0.5);
      ctx.fill();
    },

    'decor_plant': function(ctx, size) {
      ctx.clearRect(0, 0, size, size);
      // Pot (smooth)
      ctx.fillStyle = DECORATIVE_TILES.plant.pot;
      roundRect(ctx, 4, size-6, size-8, 6, 1.5);
      ctx.fill();
      // Leaves (smooth ellipses)
      ctx.fillStyle = DECORATIVE_TILES.plant.leaves;
      ctx.beginPath();
      ctx.ellipse(size/2, size-12, size/4, 4, 0, 0, Math.PI*2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(size/2-1, size-14, size/5, 3, -0.2, 0, Math.PI*2);
      ctx.fill();
    },

    'decor_sign': function(ctx, size) {
      ctx.clearRect(0, 0, size, size);
      // Sign board
      ctx.fillStyle = DECORATIVE_TILES.sign.board;
      roundRect(ctx, 2, 2, size-4, size-4, 1.5);
      ctx.fill();
      // Text lines
      ctx.fillStyle = DECORATIVE_TILES.sign.text;
      roundRect(ctx, 4, 6, size-8, 2, 0.5);
      ctx.fill();
      roundRect(ctx, 4, 10, size-10, 2, 0.5);
      ctx.fill();
    },

    'decor_art': function(ctx, size) {
      ctx.clearRect(0, 0, size, size);
      // Frame
      ctx.fillStyle = DECORATIVE_TILES.art.frame;
      roundRect(ctx, 2, 2, size-4, size-4, 1);
      ctx.fill();
      // Canvas
      ctx.fillStyle = DECORATIVE_TILES.art.canvas;
      roundRect(ctx, 4, 4, size-8, size-8, 0.5);
      ctx.fill();
      // Abstract art (smooth circles)
      ctx.fillStyle = colorWithAlpha(P.red1, 0.6);
      ctx.beginPath();
      ctx.arc(6, 6, 2, 0, Math.PI*2);
      ctx.fill();
      ctx.fillStyle = colorWithAlpha(P.blue1, 0.6);
      ctx.beginPath();
      ctx.arc(size-6, size-6, 2, 0, Math.PI*2);
      ctx.fill();
    },

    'decor_books': function(ctx, size) {
      ctx.clearRect(0, 0, size, size);
      const bookColors = [P.red1, P.blue1, P.green1, P.brown2];
      for (let i=0; i<4; i++) {
        ctx.fillStyle = bookColors[i];
        roundRect(ctx, 2, size-4-i*3, size-4, 2, 0.5);
        ctx.fill();
      }
    }
  };

  // ── Tile Generator ───────────────────────────────────────────
  function getTile(type, variant) {
    const key = `${type}_${variant}`;
    if (tileCache.has(key)) return tileCache.get(key);
    const canvas = createTileCanvas(tileRenderers[key] || tileRenderers['wall_solid']);
    tileCache.set(key, canvas);
    return canvas;
  }

  function generateTileSheet(category) {
    const categories = {
      floor: ['wood_planks','wood_checkered','wood_texture','wood_dots'],
      wall: ['wall_solid','wall_bricks','wall_stripes','wall_window'],
      ceiling: ['ceiling_solid','ceiling_beams','ceiling_lights'],
      furniture: ['furniture_table','furniture_chair','furniture_counter','furniture_shelf','furniture_booth'],
      decorative: ['decor_plant','decor_sign','decor_art','decor_books']
    };
    const tiles = categories[category] || [];
    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = TILE_SIZE * scale * tiles.length;
    canvas.height = TILE_SIZE * scale;
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);
    tiles.forEach((tileName, index) => {
      const tile = getTile(...tileName.split('_'));
      if (tile) ctx.drawImage(tile, index * TILE_SIZE, 0, TILE_SIZE, TILE_SIZE);
    });
    return canvas;
  }

  function clearCache() { tileCache.clear(); }

  window.tileSystem = {
    TILE_SIZE, FLOOR_TILES, WALL_TILES, CEILING_TILES, FURNITURE_TILES, DECORATIVE_TILES,
    getTile, generateTileSheet, clearCache,
    getFloorTile: (variant) => getTile('floor', variant),
    getWallTile: (variant) => getTile('wall', variant),
    getCeilingTile: (variant) => getTile('ceiling', variant),
    getFurnitureTile: (variant) => getTile('furniture', variant),
    getDecorativeTile: (variant) => getTile('decorative', variant),
  };

  console.log('🎨 Smooth tileset system loaded:', Object.keys(tileRenderers).length, 'tile types');
})();