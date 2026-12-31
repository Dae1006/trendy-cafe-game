/**
 * shadows.js - Shadow Casting System (Phase 2: Depth & Composition)
 * 
 * Provides shadow casting from light sources, soft shadows under furniture,
 * character shadows, window light casting directional shadows, and
 * shadow intensity based on time of day.
 */

(function() {
  "use strict";

  // ── Shadow Types ────────────────────────────────────────────
  const SHADOW_TYPES = {
    soft: { blur: 4, opacity: 0.3, spread: 2 },
    hard: { blur: 0, opacity: 0.5, spread: 0 },
    subtle: { blur: 6, opacity: 0.15, spread: 3 },
    directional: { blur: 2, opacity: 0.4, spread: 1 },
  };

  // ── Active Shadows ──────────────────────────────────────────
  let activeShadows = [];
  let shadowQuality = 'medium'; // low, medium, high
  let shadowEnabled = true;

  // ── Shadow Casting Calculation ──────────────────────────────
  function calculateShadowPosition(x, y, width, height, lightX, lightY, intensity) {
    const dx = x - lightX;
    const dy = y - lightY;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    // Shadow length based on object height and light distance
    const shadowLength = height * 0.5 * (1 + intensity * 0.5);
    const angle = Math.atan2(dy, dx);
    
    return {
      x: x + Math.cos(angle) * shadowLength * 0.3,
      y: y + height + Math.sin(angle) * shadowLength * 0.2,
      width: width + shadowLength * 0.1,
      height: 2 + shadowLength * 0.05,
      angle: angle,
      intensity: intensity,
    };
  }

  // ── Draw Shadow (Canvas 2D) ────────────────────────────────
  function drawShadow(ctx, x, y, width, height, type, intensity, timeOfDay) {
    if (!shadowEnabled) return;
    
    const shadowType = SHADOW_TYPES[type] || SHADOW_TYPES.soft;
    
    // Adjust opacity based on time of day
    // Brighter time = softer shadows, darker time = more pronounced
    const timeMultiplier = timeOfDay < 0.5 
      ? 0.7 + timeOfDay * 0.6  // Morning to noon: 0.7 to 1.0
      : 1.3 - (timeOfDay - 0.5) * 0.6;  // Noon to night: 1.0 to 0.7
    
    const opacity = shadowType.opacity * intensity * timeMultiplier;
    
    ctx.save();
    ctx.fillStyle = `rgba(0, 0, 0, ${opacity})`;
    
    // Draw shadow with optional blur effect
    if (shadowType.blur > 0 && shadowQuality !== 'low') {
      ctx.filter = `blur(${shadowType.blur}px)`;
    }
    
    ctx.fillRect(x, y, width, height);
    
    // Add spread shadow for softer effect
    if (shadowType.spread > 0) {
      ctx.fillStyle = `rgba(0, 0, 0, ${opacity * 0.3})`;
      ctx.fillRect(
        x - shadowType.spread, 
        y - shadowType.spread * 0.5,
        width + shadowType.spread * 2,
        height + shadowType.spread
      );
    }
    
    ctx.restore();
  }

  // ── Draw Soft Shadow Under Object ───────────────────────────
  function drawSoftShadow(ctx, x, y, width, height, timeOfDay) {
    if (!shadowEnabled) return;
    
    const shadowHeight = Math.max(2, height * 0.15);
    const opacity = 0.2 * (timeOfDay < 0.5 ? 1.2 : 0.8);
    
    ctx.save();
    ctx.fillStyle = `rgba(0, 0, 0, ${opacity})`;
    ctx.fillRect(x, y + height, width, shadowHeight);
    ctx.restore();
  }

  // ── Draw Directional Shadow (from window) ──────────────────
  function drawDirectionalShadow(ctx, x, y, width, height, lightAngle, intensity) {
    if (!shadowEnabled) return;
    
    const shadowLength = height * 0.8 * intensity;
    const offsetX = Math.cos(lightAngle) * shadowLength * 0.3;
    const offsetY = Math.sin(lightAngle) * shadowLength * 0.2;
    
    ctx.save();
    ctx.fillStyle = `rgba(0, 0, 0, ${0.3 * intensity})`;
    ctx.fillRect(
      x + offsetX,
      y + height + offsetY,
      width + Math.abs(offsetX) * 0.5,
      2 + Math.abs(offsetY) * 0.3
    );
    ctx.restore();
  }

  // ── Register Shadow ─────────────────────────────────────────
  function registerShadow(id, config) {
    activeShadows.push({
      id,
      x: config.x || 0,
      y: config.y || 0,
      width: config.width || 8,
      height: config.height || 4,
      type: config.type || 'soft',
      lightX: config.lightX || config.x || 0,
      lightY: config.lightY || config.y || 0,
      intensity: config.intensity || 1.0,
      active: true,
    });
  }

  // ── Remove Shadow ───────────────────────────────────────────
  function removeShadow(id) {
    activeShadows = activeShadows.filter(s => s.id !== id);
  }

  // ── Clear All Shadows ───────────────────────────────────────
  function clearShadows() {
    activeShadows = [];
  }

  // ── Update All Shadows (called each frame) ──────────────────
  function updateShadows(ctx, scale, timeOfDay) {
    if (!shadowEnabled) return;
    
    for (const shadow of activeShadows) {
      if (!shadow.active) continue;
      
      const shadowPos = calculateShadowPosition(
        shadow.x, shadow.y,
        shadow.width, shadow.height,
        shadow.lightX, shadow.lightY,
        shadow.intensity
      );
      
      drawShadow(
        ctx,
        shadowPos.x * scale,
        shadowPos.y * scale,
        shadowPos.width * scale,
        shadowPos.height * scale,
        shadow.type,
        shadow.intensity,
        timeOfDay
      );
    }
  }

  // ── Get Shadow Quality ──────────────────────────────────────
  function getShadowQuality() {
    return shadowQuality;
  }

  // ── Set Shadow Quality ──────────────────────────────────────
  function setShadowQuality(quality) {
    if (['low', 'medium', 'high'].includes(quality)) {
      shadowQuality = quality;
    }
  }

  // ── Enable/Disable Shadows ──────────────────────────────────
  function setShadowEnabled(enabled) {
    shadowEnabled = enabled;
  }

  function getShadowEnabled() {
    return shadowEnabled;
  }

  // ── Public API ──────────────────────────────────────────────
  window.shadowSystem = {
    // Core functions
    calculateShadowPosition,
    drawShadow,
    drawSoftShadow,
    drawDirectionalShadow,
    
    // Shadow management
    registerShadow,
    removeShadow,
    clearShadows,
    updateShadows,
    
    // Configuration
    getShadowQuality,
    setShadowQuality,
    setShadowEnabled,
    getShadowEnabled,
    
    // Constants
    SHADOW_TYPES,
  };

  console.log('🌑 Shadow system loaded');

})();