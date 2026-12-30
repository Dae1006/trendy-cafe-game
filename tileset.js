/**
 * tileset.js - Cafe Interior Tileset System
 * 
 * Provides warm, cozy pixel art tiles for floor, walls, ceiling, and furniture.
 * All tiles use 16x16 base size with palette integration.
 */

(function() {
  "use strict";

  // ── Tile Cache ──────────────────────────────────────────────
  const tileCache = new Map();
  const TILE_SIZE = 16;

  // ── Color Palette Reference ──────────────────────────────────
  const P = window.palette?.PALETTE || {
    brown1: '#8B6F47', brown2: '#A0826D', brown3: '#C4A882', brown4: '#D4C4A8',
    gray1: '#6B5D5D', gray2: '#8B7D7D', gray3: '#A09090',
    cream1: '#F5E6D3', cream2: '#FFF8DC', cream3: '#FFFACD',
    red1: '#8B475D', red2: '#A05A6B',
    blue1: '#6B8CA0', blue2: '#8BA8B8',
    green1: '#7A9B76', green2: '#9DB89A',
  };

  // ── Tile Generation Helpers ──────────────────────────────────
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

  function createTileCanvas(drawFn) {
    const canvas = document.createElement('canvas');
    canvas.width = TILE_SIZE;
    canvas.height = TILE_SIZE;
    const ctx = canvas.getContext('2d');
    drawFn(ctx, TILE_SIZE, TILE_SIZE);
    return canvas;
  }

  // ── Floor Tile Definitions ───────────────────────────────────
  const FLOOR_TILES = {
    wood: {
      base: P.brown1,
      light: P.brown3,
      dark: shadeColor(P.brown1, -30),
      pattern: 'planks'
    },
    tile: {
      base: P.gray2,
      light: P.gray3,
      dark: shadeColor(P.gray2, -20),
      pattern: 'checkered'
    },
    carpet: {
      base: P.red1,
      light: P.red2,
      dark: shadeColor(P.red1, -25),
      pattern: 'texture'
    },
    accent: {
      base: P.green1,
      light: P.green2,
      dark: shadeColor(P.green1, -20),
      pattern: 'dots'
    }
  };

  // ── Wall Tile Definitions ────────────────────────────────────
  const WALL_TILES = {
    plain: {
      base: P.cream1,
      shadow: shadeColor(P.cream1, -15),
      pattern: 'solid'
    },
    brick: {
      base: shadeColor(P.brown1, -10),
      mortar: P.cream4 || '#E8DCC8',
      pattern: 'bricks'
    },
    wallpaper: {
      base: P.brown4,
      pattern: P.cream2,
      accent: P.red2,
      pattern: 'stripes'
    },
    window: {
      frame: P.gray1,
      glass: P.blue2,
      pattern: 'window'
    }
  };

  // ── Ceiling Tile Definitions ─────────────────────────────────
  const CEILING_TILES = {
    plain: {
      base: P.cream2,
      pattern: 'solid'
    },
    beams: {
      base: P.cream2,
      beam: P.brown2,
      pattern: 'exposed_beams'
    },
    lights: {
      base: P.cream2,
      glow: '#FFF8DC',
      pattern: 'recessed_lights'
    }
  };

  // ── Furniture Tile Definitions ───────────────────────────────
  const FURNITURE_TILES = {
    table: {
      top: P.brown3,
      leg: P.brown1,
      pattern: 'round_table'
    },
    chair: {
      seat: P.brown2,
      back: P.brown1,
      pattern: 'simple_chair'
    },
    counter: {
      top: shadeColor(P.brown1, -15),
      body: P.brown1,
      pattern: 'counter'
    },
    shelf: {
      wood: P.brown2,
      items: P.cream1,
      pattern: 'shelf'
    },
    booth: {
      cushion: P.red1,
      frame: P.brown1,
      pattern: 'booth_seat'
    }
  };

  // ── Decorative Tile Definitions ──────────────────────────────
  const DECORATIVE_TILES = {
    plant: {
      pot: P.brown2,
      leaves: P.green1,
      pattern: 'potted_plant'
    },
    sign: {
      board: '#3E2723',
      text: P.cream2,
      pattern: 'hanging_sign'
    },
    art: {
      frame: P.brown1,
      canvas: P.cream1,
      pattern: 'wall_art'
    },
    books: {
      spine: P.red1,
      pages: P.cream2,
      pattern: 'book_stack'
    }
  };

  // ── Tile Renderers ───────────────────────────────────────────
  const tileRenderers = {
    // Floor renderers
    'wood_planks': function(ctx, size) {
      ctx.fillStyle = FLOOR_TILES.wood.base;
      ctx.fillRect(0, 0, size, size);
      
      // Plank lines
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = FLOOR_TILES.wood.dark;
        ctx.fillRect(0, i * 4 + 3, size, 1);
      }
      
      // Wood grain texture
      ctx.fillStyle = FLOOR_TILES.wood.light;
      for (let i = 0; i < 6; i++) {
        const x = Math.floor(Math.random() * size);
        const y = Math.floor(Math.random() * size);
        ctx.fillRect(x, y, 2, 1);
      }
    },

    'wood_checkered': function(ctx, size) {
      const half = size / 2;
      ctx.fillStyle = FLOOR_TILES.tile.base;
      ctx.fillRect(0, 0, half, half);
      ctx.fillRect(half, half, half, half);
      
      ctx.fillStyle = FLOOR_TILES.tile.light;
      ctx.fillRect(half, 0, half, half);
      ctx.fillRect(0, half, half, half);
      
      // Grout lines
      ctx.fillStyle = FLOOR_TILES.tile.dark;
      ctx.fillRect(half - 1, 0, 1, size);
      ctx.fillRect(0, half - 1, size, 1);
    },

    'wood_texture': function(ctx, size) {
      ctx.fillStyle = FLOOR_TILES.carpet.base;
      ctx.fillRect(0, 0, size, size);
      
      // Carpet texture noise
      for (let x = 0; x < size; x += 2) {
        for (let y = 0; y < size; y += 2) {
          if (Math.random() > 0.7) {
            ctx.fillStyle = FLOOR_TILES.carpet.light;
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
    },

    'wood_dots': function(ctx, size) {
      ctx.fillStyle = FLOOR_TILES.accent.base;
      ctx.fillRect(0, 0, size, size);
      
      // Decorative dots
      ctx.fillStyle = FLOOR_TILES.accent.light;
      const dotPositions = [[2,2],[6,6],[10,2],[14,6],[2,10],[6,14],[10,10],[14,14]];
      for (const [x, y] of dotPositions) {
        if (x < size && y < size) {
          ctx.fillRect(x, y, 2, 2);
        }
      }
    },

    // Wall renderers
    'wall_solid': function(ctx, size) {
      ctx.fillStyle = WALL_TILES.plain.base;
      ctx.fillRect(0, 0, size, size);
      
      // Subtle texture
      ctx.fillStyle = WALL_TILES.plain.shadow;
      for (let i = 0; i < 8; i++) {
        const x = Math.floor(Math.random() * size);
        const y = Math.floor(Math.random() * size);
        ctx.fillRect(x, y, 1, 1);
      }
    },

    'wall_bricks': function(ctx, size) {
      ctx.fillStyle = WALL_TILES.brick.mortar;
      ctx.fillRect(0, 0, size, size);
      
      // Brick pattern
      const brickW = 8, brickH = 4;
      for (let y = 0; y < size; y += brickH) {
        const offset = (Math.floor(y / brickH) % 2) * (brickW / 2);
        for (let x = -brickW; x < size; x += brickW) {
          ctx.fillStyle = WALL_TILES.brick.base;
          ctx.fillRect(x + offset + 1, y + 1, brickW - 1, brickH - 1);
        }
      }
    },

    'wall_stripes': function(ctx, size) {
      ctx.fillStyle = WALL_TILES.wallpaper.base;
      ctx.fillRect(0, 0, size, size);
      
      // Vertical stripes
      ctx.fillStyle = WALL_TILES.wallpaper.pattern;
      for (let x = 0; x < size; x += 4) {
        ctx.fillRect(x, 0, 2, size);
      }
    },

    'wall_window': function(ctx, size) {
      ctx.fillStyle = WALL_TILES.plain.base;
      ctx.fillRect(0, 0, size, size);
      
      // Window frame
      ctx.fillStyle = WALL_TILES.window.frame;
      ctx.fillRect(2, 2, size - 4, size - 4);
      
      // Glass
      ctx.fillStyle = WALL_TILES.window.glass;
      ctx.fillRect(3, 3, size - 6, size - 6);
      
      // Window cross
      ctx.fillStyle = WALL_TILES.window.frame;
      ctx.fillRect(size/2 - 1, 3, 2, size - 6);
      ctx.fillRect(3, size/2 - 1, size - 6, 2);
    },

    // Ceiling renderers
    'ceiling_solid': function(ctx, size) {
      ctx.fillStyle = CEILING_TILES.plain.base;
      ctx.fillRect(0, 0, size, size);
    },

    'ceiling_beams': function(ctx, size) {
      ctx.fillStyle = CEILING_TILES.beams.base;
      ctx.fillRect(0, 0, size, size);
      
      // Exposed beams
      ctx.fillStyle = CEILING_TILES.beams.beam;
      ctx.fillRect(0, 0, size, 3);
      ctx.fillRect(0, size - 3, size, 3);
      ctx.fillRect(0, 0, 3, size);
      ctx.fillRect(size - 3, 0, 3, size);
    },

    'ceiling_lights': function(ctx, size) {
      ctx.fillStyle = CEILING_TILES.lights.base;
      ctx.fillRect(0, 0, size, size);
      
      // Recessed light
      ctx.fillStyle = CEILING_TILES.lights.glow;
      ctx.fillRect(size/2 - 2, size/2 - 2, 4, 4);
      
      // Light halo
      ctx.fillStyle = 'rgba(255,248,220,0.3)';
      ctx.fillRect(size/2 - 4, size/2 - 4, 8, 8);
    },

    // Furniture renderers
    'furniture_table': function(ctx, size) {
      ctx.clearRect(0, 0, size, size);
      
      // Table top (round)
      ctx.fillStyle = FURNITURE_TILES.table.top;
      ctx.fillRect(2, 2, size - 4, size - 8);
      
      // Table legs
      ctx.fillStyle = FURNITURE_TILES.table.leg;
      ctx.fillRect(3, size - 6, 2, 6);
      ctx.fillRect(size - 5, size - 6, 2, 6);
    },

    'furniture_chair': function(ctx, size) {
      ctx.clearRect(0, 0, size, size);
      
      // Chair seat
      ctx.fillStyle = FURNITURE_TILES.chair.seat;
      ctx.fillRect(4, size - 8, size - 8, 4);
      
      // Chair back
      ctx.fillStyle = FURNITURE_TILES.chair.back;
      ctx.fillRect(6, 4, size - 12, size - 12);
      
      // Chair legs
      ctx.fillStyle = FURNITURE_TILES.chair.back;
      ctx.fillRect(4, size - 4, 2, 4);
      ctx.fillRect(size - 6, size - 4, 2, 4);
    },

    'furniture_counter': function(ctx, size) {
      ctx.clearRect(0, 0, size, size);
      
      // Counter top
      ctx.fillStyle = FURNITURE_TILES.counter.top;
      ctx.fillRect(0, 0, size, 4);
      
      // Counter body
      ctx.fillStyle = FURNITURE_TILES.counter.body;
      ctx.fillRect(2, 4, size - 4, size - 4);
    },

    'furniture_shelf': function(ctx, size) {
      ctx.clearRect(0, 0, size, size);
      
      // Shelf wood
      ctx.fillStyle = FURNITURE_TILES.shelf.wood;
      ctx.fillRect(0, size - 4, size, 4);
      
      // Shelf items (books/cups)
      ctx.fillStyle = FURNITURE_TILES.shelf.items;
      ctx.fillRect(2, size - 8, 3, 4);
      ctx.fillRect(7, size - 7, 2, 3);
      ctx.fillRect(11, size - 9, 3, 5);
    },

    'furniture_booth': function(ctx, size) {
      ctx.clearRect(0, 0, size, size);
      
      // Booth cushion
      ctx.fillStyle = FURNITURE_TILES.booth.cushion;
      ctx.fillRect(2, size - 10, size - 4, 6);
      
      // Booth frame
      ctx.fillStyle = FURNITURE_TILES.booth.frame;
      ctx.fillRect(0, size - 4, size, 4);
      ctx.fillRect(0, size - 10, 2, 6);
      ctx.fillRect(size - 2, size - 10, 2, 6);
    },

    // Decorative renderers
    'decor_plant': function(ctx, size) {
      ctx.clearRect(0, 0, size, size);
      
      // Pot
      ctx.fillStyle = DECORATIVE_TILES.plant.pot;
      ctx.fillRect(4, size - 6, size - 8, 6);
      
      // Leaves
      ctx.fillStyle = DECORATIVE_TILES.plant.leaves;
      ctx.fillRect(6, size - 12, size - 12, 6);
      ctx.fillRect(8, size - 14, size - 16, 2);
    },

    'decor_sign': function(ctx, size) {
      ctx.clearRect(0, 0, size, size);
      
      // Sign board
      ctx.fillStyle = DECORATIVE_TILES.sign.board;
      ctx.fillRect(2, 2, size - 4, size - 4);
      
      // Sign text (abstract lines)
      ctx.fillStyle = DECORATIVE_TILES.sign.text;
      ctx.fillRect(4, 6, size - 8, 2);
      ctx.fillRect(4, 10, size - 10, 2);
    },

    'decor_art': function(ctx, size) {
      ctx.clearRect(0, 0, size, size);
      
      // Frame
      ctx.fillStyle = DECORATIVE_TILES.art.frame;
      ctx.fillRect(2, 2, size - 4, size - 4);
      
      // Canvas
      ctx.fillStyle = DECORATIVE_TILES.art.canvas;
      ctx.fillRect(4, 4, size - 8, size - 8);
      
      // Abstract art
      ctx.fillStyle = P.red1;
      ctx.fillRect(6, 6, 4, 4);
      ctx.fillStyle = P.blue1;
      ctx.fillRect(size - 10, size - 10, 4, 4);
    },

    'decor_books': function(ctx, size) {
      ctx.clearRect(0, 0, size, size);
      
      // Book stack
      const bookColors = [P.red1, P.blue1, P.green1, P.brown2];
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = bookColors[i];
        ctx.fillRect(2, size - 4 - i * 3, size - 4, 2);
      }
    }
  };

  // ── Tile Generator ───────────────────────────────────────────
  function getTile(type, variant) {
    const key = `${type}_${variant}`;
    
    if (tileCache.has(key)) {
      return tileCache.get(key);
    }
    
    const canvas = createTileCanvas(tileRenderers[key] || tileRenderers['wall_solid']);
    tileCache.set(key, canvas);
    return canvas;
  }

  // ── Tile Sheet Generator ─────────────────────────────────────
  function generateTileSheet(category) {
    const categories = {
      floor: ['wood_planks', 'wood_checkered', 'wood_texture', 'wood_dots'],
      wall: ['wall_solid', 'wall_bricks', 'wall_stripes', 'wall_window'],
      ceiling: ['ceiling_solid', 'ceiling_beams', 'ceiling_lights'],
      furniture: ['furniture_table', 'furniture_chair', 'furniture_counter', 'furniture_shelf', 'furniture_booth'],
      decorative: ['decor_plant', 'decor_sign', 'decor_art', 'decor_books']
    };
    
    const tiles = categories[category] || [];
    const canvas = document.createElement('canvas');
    canvas.width = TILE_SIZE * tiles.length;
    canvas.height = TILE_SIZE;
    const ctx = canvas.getContext('2d');
    
    tiles.forEach((tileName, index) => {
      const tile = getTile(...tileName.split('_'));
      if (tile) {
        ctx.drawImage(tile, index * TILE_SIZE, 0);
      }
    });
    
    return canvas;
  }

  // ── Clear Cache ──────────────────────────────────────────────
  function clearCache() {
    tileCache.clear();
  }

  // ── Public API ──────────────────────────────────────────────
  window.tileSystem = {
    TILE_SIZE,
    FLOOR_TILES,
    WALL_TILES,
    CEILING_TILES,
    FURNITURE_TILES,
    DECORATIVE_TILES,
    
    getTile,
    generateTileSheet,
    clearCache,
    
    // Convenience methods
    getFloorTile: (variant) => getTile('floor', variant),
    getWallTile: (variant) => getTile('wall', variant),
    getCeilingTile: (variant) => getTile('ceiling', variant),
    getFurnitureTile: (variant) => getTile('furniture', variant),
    getDecorativeTile: (variant) => getTile('decorative', variant),
  };

  console.log('🎨 Tileset system loaded:', Object.keys(tileRenderers).length, 'tile types');

})();