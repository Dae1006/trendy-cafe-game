/**
 * effects.js - Phase 2: Visual Effects System
 * 
 * Provides PixiJS filter integration, screen shake, day/night color grading,
 * and enhanced visual effects with Canvas 2D fallback.
 */

(function() {
  "use strict";

  // ── State ──────────────────────────────────────────────────
  let stage = null;
  let app = null;
  let usePixiJS = false;
  let canvas2dCtx = null;
  
  // Screen shake state
  let shakeActive = false;
  let shakeIntensity = 0;
  let shakeDecay = 0.92;
  let shakeTimeout = null;

  // Color grading state
  let colorGradeActive = false;
  let colorGradeTarget = null;

  // ── PixiJS Filters ─────────────────────────────────────────
  
  /**
   * Create a glow filter for neon effects
   */
  function createGlowFilter(color, strength) {
    if (!usePixiJS || !PIXI) return null;
    
    const filter = new PIXI.Filter(undefined, `
      uniform float glowStrength;
      uniform vec4 glowColor;
      
      void mainFilter() {
        vec4 color = vTextureColor;
        vec4 glow = vec4(0.0);
        
        // Simple box blur for glow
        float dist = 8.0 * glowStrength;
        for (float x = -1.0; x <= 1.0; x += 1.0) {
          for (float y = -1.0; y <= 1.0; y += 1.0) {
            vec2 offset = vec2(x, y) * dist / vOutputTextureSize;
            glow += texture(uTexture, vTextureCoord + offset);
          }
        }
        glow /= 9.0;
        
        gl_FragColor = color + glow * glowColor * glowStrength;
      }
    `, {
      glowStrength: strength,
      glowColor: [color.r/255, color.g/255, color.b/255, 1.0]
    });
    
    return filter;
  }

  /**
   * Create a color matrix filter for day/night grading
   */
  function createColorMatrixFilter(brightness, contrast, saturation) {
    if (!usePixiJS || !PIXI) return null;
    
    const matrix = [
      saturation, 0, 0, 0, 0,
      0, saturation, 0, 0, 0,
      0, 0, saturation, 0, 0,
      0, 0, 0, 1, 0
    ];
    
    const filter = new PIXI.ColorMatrixFilter();
    filter.matrix = matrix;
    filter.brightness(brightness, false);
    filter.contrast(contrast, false);
    
    return filter;
  }

  /**
   * Create a blur filter
   */
  function createBlurFilter(strength) {
    if (!usePixiJS || !PIXI) return null;
    
    const filter = new PIXI.BlurFilter();
    filter.blur = strength;
    filter.blur = strength;
    
    return filter;
  }

  // ── Screen Shake ───────────────────────────────────────────
  
  /**
   * Trigger screen shake effect
   */
  function triggerScreenShake(intensity, duration) {
    shakeIntensity = intensity;
    shakeActive = true;
    
    if (shakeTimeout) clearTimeout(shakeTimeout);
    
    shakeTimeout = setTimeout(() => {
      shakeActive = false;
      shakeIntensity = 0;
    }, duration || 500);
    
    if (usePixiJS && stage) {
      // Apply to PixiJS stage
      applyShakeToStage();
    }
  }

  function applyShakeToStage() {
    if (!shakeActive || !stage) return;
    
    const offsetX = (Math.random() - 0.5) * shakeIntensity;
    const offsetY = (Math.random() - 0.5) * shakeIntensity;
    
    stage.position.set(offsetX, offsetY);
    shakeIntensity *= shakeDecay;
    
    if (shakeIntensity > 0.1) {
      requestAnimationFrame(applyShakeToStage);
    } else {
      stage.position.set(0, 0);
      shakeActive = false;
      shakeIntensity = 0;
    }
  }

  // ── Color Grading ──────────────────────────────────────────
  
  /**
   * Apply day/night color grading
   */
  function applyColorGrading(timeOfDay) {
    if (!usePixiJS || !stage) {
      // Canvas 2D fallback - handled by cafe_scene_v11.js
      return;
    }
    
    // Smooth transition based on time
    const warmth = timeOfDay < 0.5 ? 
      lerp(1.0, 0.7, timeOfDay * 2) : 
      lerp(0.7, 0.5, (timeOfDay - 0.5) * 2);
    
    const brightness = timeOfDay < 0.5 ? 
      lerp(1.0, 0.6, timeOfDay * 2) : 
      lerp(0.6, 0.3, (timeOfDay - 0.5) * 2);
    
    const filter = createColorMatrixFilter(brightness, 1.1, warmth);
    
    if (filter) {
      if (stage.filters.length === 0) {
        stage.filters = [filter];
      } else {
        stage.filters[0] = filter;
      }
    }
  }

  // ── Particle Effects ───────────────────────────────────────
  
  /**
   * Create a particle burst effect
   */
  function createParticleBurst(type, x, y, count) {
    const particles = [];
    
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 / count) * i;
      const speed = 2 + Math.random() * 3;
      
      particles.push({
        type: type,
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1.0,
        decay: 0.02 + Math.random() * 0.01
      });
    }
    
    return particles;
  }

  // ── Utility Functions ──────────────────────────────────────
  
  function lerp(a, b, t) {
    return a + (b - a) * Math.max(0, Math.min(1, t));
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  // ── Initialization ─────────────────────────────────────────
  
  /**
   * Initialize effects system
   */
  function init(stageRef, appRef) {
    stage = stageRef;
    app = appRef;
    usePixiJS = !!(stage && app && typeof PIXI !== 'undefined');
    
    console.log('✨ Effects system initialized, using PixiJS:', usePixiJS);
  }

  /**
   * Update effects (called each frame)
   */
  function update(deltaTime) {
    if (shakeActive) {
      applyShakeToStage();
    }
  }

  /**
   * Cleanup
   */
  function destroy() {
    if (shakeTimeout) clearTimeout(shakeTimeout);
    stage = null;
    app = null;
    usePixiJS = false;
  }

  // ── Public API ─────────────────────────────────────────────
  window.visualEffects = {
    init,
    update,
    triggerScreenShake,
    applyColorGrading,
    createParticleBurst,
    createGlowFilter,
    createColorMatrixFilter,
    createBlurFilter,
    destroy
  };

})();