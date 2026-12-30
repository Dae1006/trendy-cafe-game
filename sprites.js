/**
 * sprites.js - Sprite Generation and Animation System
 * 
 * Creates placeholder sprite sheets programmatically for characters.
 * Provides AnimatedSprite infrastructure for future Aseprite sprites.
 */

(function() {
  "use strict";

  // ── Sprite Definitions ──────────────────────────────────────
  const SPRITE_DEFS = {
    barista: {
      width: 8,
      height: 16,
      colors: {
        skin: 0xFDDCB5,
        shirt: 0x2C5F7C,
        pants: 0x3B3B3F,
        hair: 0x3B2F1B,
        apron: 0xF5F0E8
      },
      animations: ['idle', 'work', 'walk', 'interact'],
      frameWidth: 8,
      frameHeight: 16,
      framesPerAnimation: { idle: 4, work: 6, walk: 4, interact: 3 }
    },
    customer1: {
      width: 6,
      height: 12,
      colors: {
        hair: 0xE8C87A,
        body: 0xFFD700,
        skin: 0xFDDCB5,
        shirt: 0xD32F2F
      },
      animations: ['sit', 'idle', 'sip', 'walk'],
      frameWidth: 6,
      frameHeight: 12,
      framesPerAnimation: { sit: 2, idle: 3, sip: 4, walk: 4 }
    },
    customer2: {
      width: 6,
      height: 12,
      colors: {
        hair: 0x5C4033,
        body: 0x8B6914,
        skin: 0xFDDCB5,
        shirt: 0x1565C0
      },
      animations: ['sit', 'idle', 'sip', 'walk'],
      frameWidth: 6,
      frameHeight: 12,
      framesPerAnimation: { sit: 2, idle: 3, sip: 4, walk: 4 }
    },
    customer3: {
      width: 6,
      height: 12,
      colors: {
        hair: 0xDAA520,
        body: 0x333333,
        skin: 0xFDDCB5,
        shirt: 0x2E7D32
      },
      animations: ['sit', 'idle', 'sip', 'walk'],
      frameWidth: 6,
      frameHeight: 12,
      framesPerAnimation: { sit: 2, idle: 3, sip: 4, walk: 4 }
    }
  };

  // ── Texture Cache ───────────────────────────────────────────
  const spriteTextures = new Map();

  /**
   * Generate a sprite sheet for a character type
   */
  function generateSpriteSheet(spriteType, frameWidth, frameHeight, frameCount) {
    const def = SPRITE_DEFS[spriteType];
    if (!def) return null;

    const canvas = document.createElement('canvas');
    canvas.width = frameWidth * frameCount;
    canvas.height = frameHeight;
    const ctx = canvas.getContext('2d');

    // Draw placeholder frames (colored rectangles)
    for (let frame = 0; frame < frameCount; frame++) {
      const x = frame * frameWidth;
      
      // Draw body (simple rectangle)
      ctx.fillStyle = '#' + def.colors.body.toString(16).padStart(6, '0');
      ctx.fillRect(x + 1, frameHeight * 0.4, frameWidth - 2, frameHeight * 0.4);
      
      // Draw head
      ctx.fillStyle = '#' + def.colors.skin.toString(16).padStart(6, '0');
      ctx.fillRect(x + 1, frameHeight * 0.1, frameWidth - 2, frameHeight * 0.3);
      
      // Draw hair
      ctx.fillStyle = '#' + def.colors.hair.toString(16).padStart(6, '0');
      ctx.fillRect(x, frameHeight * 0.05, frameWidth, frameHeight * 0.15);
      
      // Frame indicator (for debugging)
      if (frame > 0) {
        ctx.strokeStyle = '#FF0000';
        ctx.strokeRect(x, 0, frameWidth, frameHeight);
      }
    }

    return canvas;
  }

  /**
   * Generate animation frames for a specific animation type
   */
  function generateAnimationFrames(spriteType, animationName) {
    const def = SPRITE_DEFS[spriteType];
    if (!def || !def.animations.includes(animationName)) return null;
    
    const frameCount = def.framesPerAnimation[animationName] || 4;
    const frameWidth = def.frameWidth || def.width;
    const frameHeight = def.frameHeight || def.height;
    
    const frames = [];
    
    for (let i = 0; i < frameCount; i++) {
      // Generate frame with animation-specific offset/variation
      const canvas = document.createElement('canvas');
      canvas.width = frameWidth;
      canvas.height = frameHeight;
      const ctx = canvas.getContext('2d');
      
      // Draw base character
      ctx.fillStyle = '#' + def.colors.body.toString(16).padStart(6, '0');
      ctx.fillRect(1, frameHeight * 0.4, frameWidth - 2, frameHeight * 0.4);
      
      ctx.fillStyle = '#' + def.colors.skin.toString(16).padStart(6, '0');
      ctx.fillRect(1, frameHeight * 0.1, frameWidth - 2, frameHeight * 0.3);
      
      ctx.fillStyle = '#' + def.colors.hair.toString(16).padStart(6, '0');
      ctx.fillRect(0, frameHeight * 0.05, frameWidth, frameHeight * 0.15);
      
      frames.push(PIXI.Texture.from(canvas));
    }
    
    return frames;
  }

  /**
   * Create animated sprite from sprite sheet
   */
  function createAnimatedSprite(spriteType, frameCount, frameWidth, frameHeight) {
    const sheetCanvas = generateSpriteSheet(spriteType, frameWidth, frameHeight, frameCount);
    if (!sheetCanvas) return null;

    const texture = PIXI.Texture.from(sheetCanvas);
    const spritesheet = new PIXI.AnimatedSprite(
      createFramesFromSheet(texture, frameCount, frameWidth, frameHeight)
    );
    
    spritesheet.animationSpeed = 0.15;
    spritesheet.loop = true;
    spritesheet.play();

    return spritesheet;
  }

  /**
   * Create frame textures from sprite sheet
   */
  function createFramesFromSheet(texture, frameCount, frameWidth, frameHeight) {
    const frames = [];
    for (let i = 0; i < frameCount; i++) {
      const frame = new PIXI.Texture({
        source: texture.source,
        frame: new PIXI.Rectangle(i * frameWidth, 0, frameWidth, frameHeight)
      });
      frames.push(frame);
    }
    return frames;
  }

  /**
   * Create a simple colored sprite (for basic characters)
   */
  function createSimpleSprite(color, width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    
    ctx.fillStyle = '#' + color.toString(16).padStart(6, '0');
    ctx.fillRect(0, 0, width, height);

    return PIXI.Texture.from(canvas);
  }

  /**
   * Get sprite definition
   */
  function getSpriteDef(spriteType) {
    return SPRITE_DEFS[spriteType];
  }

  /**
   * Register custom sprite definition
   */
  function registerSprite(spriteType, def) {
    SPRITE_DEFS[spriteType] = def;
  }

  /**
   * Clear texture cache
   */
  function clearCache() {
    spriteTextures.clear();
  }

  /**
   * Create animated sprite with animation control
   */
  function createAnimatedSpriteWithControl(spriteType, animationName) {
    const frames = generateAnimationFrames(spriteType, animationName);
    if (!frames || frames.length === 0) return null;
    
    const animatedSprite = new PIXI.AnimatedSprite(frames);
    animatedSprite.animationSpeed = 0.15;
    animatedSprite.loop = true;
    animatedSprite.play();
    
    return animatedSprite;
  }

  // ── Public API ──────────────────────────────────────────────
  window.spriteSystem = {
    generateSpriteSheet,
    generateAnimationFrames,
    createAnimatedSprite,
    createAnimatedSpriteWithControl,
    createSimpleSprite,
    getSpriteDef,
    registerSprite,
    clearCache
  };

})();