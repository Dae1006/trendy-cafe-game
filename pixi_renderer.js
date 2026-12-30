/**
 * pixi_renderer.js - PixiJS v8 Rendering Layer
 * 
 * Provides GPU-accelerated 2D rendering with Canvas 2D fallback.
 * Manages PixiJS Application, stage, and sprite textures for the cafe scene.
 */

(function() {
  "use strict";

  // ── Configuration ──────────────────────────────────────────
  const CONFIG = {
    width: 640,      // Logical width (320 * 2)
    height: 400,     // Logical height (200 * 2)
    pixelScale: 2,   // Pixel art scale factor
    backgroundColor: 0x2A1F14,
    antialias: false  // Keep pixel art crisp
  };

  // ── State ──────────────────────────────────────────────────
  let app = null;
  let stage = null;
  let canvas2dFallback = null;
  let ctx2dFallback = null;
  let isWebGL = false;
  let usePixiJS = true;

  // ── Texture Cache ──────────────────────────────────────────
  const textureCache = new Map();

  /**
   * Initialize PixiJS renderer with Canvas 2D fallback
   */
  function init(canvasElement) {
    if (app) return; // Already initialized

    try {
      // Try to use PixiJS via CDN if available
      if (typeof PIXI !== 'undefined') {
        initPixiJS(canvasElement);
        isWebGL = true;
        usePixiJS = true;
        console.log('✅ PixiJS initialized successfully');
      } else {
        throw new Error('PIXI not loaded');
      }
    } catch (e) {
      console.warn('⚠️ PixiJS failed, falling back to Canvas 2D:', e.message);
      initCanvas2DFallback(canvasElement);
      usePixiJS = false;
    }
  }

  /**
   * Initialize PixiJS Application
   */
  function initPixiJS(canvasElement) {
    app = new PIXI.Application({
      view: canvasElement,
      width: CONFIG.width,
      height: CONFIG.height,
      backgroundColor: CONFIG.backgroundColor,
      antialias: CONFIG.antialias,
      resolution: 1,
      autoDensity: true
    });

    stage = new PIXI.Container();
    stage.sortableChildren = true;
    app.stage.addChild(stage);

    // Add Ticker for game loop
    app.ticker.add(update);
  }

  /**
   * Initialize Canvas 2D fallback (original rendering path)
   */
  function initCanvas2DFallback(canvasElement) {
    canvas2dFallback = canvasElement;
    canvas2dFallback.width = CONFIG.width;
    canvas2dFallback.height = CONFIG.height;
    ctx2dFallback = canvas2dFallback.getContext('2d');
    
    // Scale context for pixel art
    ctx2dFallback.imageSmoothingEnabled = false;
  }

  /**
   * Main update loop
   */
  function update(deltaTime) {
    if (usePixiJS && app) {
      // Update PixiJS stage
      stage.updateTransform();
    } else if (ctx2dFallback) {
      // Canvas 2D fallback - will be handled by cafe_scene_v11.js
      // This is a hook point for the drawing functions
    }
  }

  /**
   * Create a texture from color (for simple sprites)
   */
  function createColorTexture(color, width, height) {
    const key = `${color}_${width}_${height}`;
    if (textureCache.has(key)) {
      return textureCache.get(key);
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    
    ctx.fillStyle = '#' + color.toString(16).padStart(6, '0');
    ctx.fillRect(0, 0, width, height);

    const texture = PIXI.Texture.from(canvas);
    textureCache.set(key, texture);
    return texture;
  }

  /**
   * Create a sprite from texture
   */
  function createSprite(color, x, y, width, height) {
    const texture = createColorTexture(color, width, height);
    const sprite = new PIXI.Sprite(texture);
    sprite.x = x;
    sprite.y = y;
    sprite.width = width;
    sprite.height = height;
    return sprite;
  }

  /**
   * Add sprite to stage
   */
  function addToStage(sprite, zIndex = 0) {
    sprite.zIndex = zIndex;
    stage.addChild(sprite);
  }

  /**
   * Remove sprite from stage
   */
  function removeFromStage(sprite) {
    if (sprite.parent) {
      sprite.parent.removeChild(sprite);
    }
  }

  /**
   * Clear stage
   */
  function clearStage() {
    if (stage) {
      stage.removeChildren();
    }
  }

  /**
   * Get 2D context for fallback rendering
   */
  function get2DContext() {
    return ctx2dFallback;
  }

  /**
   * Check if using PixiJS (WebGL) or Canvas 2D
   */
  function isUsingWebGL() {
    return usePixiJS && isWebGL;
  }

  /**
   * Get PixiJS stage (for advanced usage)
   */
  function getStage() {
    return stage;
  }

  /**
   * Get PixiJS Application
   */
  function getApp() {
    return app;
  }

  /**
   * Destroy and cleanup
   */
  function destroy() {
    if (app) {
      app.destroy(true, { children: true, texture: true, baseTexture: true });
      app = null;
      stage = null;
    }
    textureCache.clear();
    canvas2dFallback = null;
    ctx2dFallback = null;
  }

  // ── Public API ─────────────────────────────────────────────
  window.pixiRenderer = {
    init,
    createSprite,
    addToStage,
    removeFromStage,
    clearStage,
    get2DContext,
    isUsingWebGL,
    getStage,
    getApp,
    destroy
  };

})();