/**
 * lighting.js - Lighting and Atmosphere System
 * 
 * Provides ambient lighting, shadows, color temperature shifts,
 * and time-of-day atmospheric effects for the cafe scene.
 */

(function() {
  "use strict";

  // ── State ──────────────────────────────────────────────────
  let currentTime = 0.5;  // 0=midnight, 0.5=noon, 1=midnight again
  let lightSources = [];
  let ambientColor = { r: 255, g: 220, b: 180 };
  let ambientIntensity = 1.0;
  let weatherEffect = 'clear'; // clear, rain, fog, snow
  let weatherIntensity = 0;

  // ── Time-of-Day Color Mapping (Enhanced 8-stop cycle) ──────
  const TIME_COLORS = {
    // t: [skyTop, skyMid, skyBot, ambientR, ambientG, ambientB, intensity]
    0.0:  ['#0D1B2A','#1B2838','#2C3E50', 40, 40, 80, 0.25],   // Midnight
    0.1:  ['#1A1A3E','#2C2C5E','#3E3E7E', 50, 50, 90, 0.3],    // Late night
    0.2:  ['#2C1A4A','#4A2C6A','#6A3E8A', 70, 50, 100, 0.35],  // Pre-dawn
    0.28: ['#4A3060','#6B4080','#8B50A0', 100, 80, 120, 0.45], // Dawn
    0.35: ['#FF6B35','#FF9966','#FFD4A0', 255, 180, 100, 0.75], // Sunrise
    0.42: ['#FFB366','#FFC999','#FFDDB3', 255, 220, 150, 0.85], // Morning
    0.5:  ['#87CEEB','#B0E0F0','#D6F0FF', 255, 255, 220, 1.0],  // Noon
    0.58: ['#87CEEB','#A8D8EA','#C8E8F8', 250, 250, 210, 0.95], // Early afternoon
    0.65: ['#FFB366','#FFC999','#FFDDB3', 255, 220, 150, 0.85], // Late afternoon
    0.72: ['#FF8C42','#FF6B35','#FF4500', 255, 160, 100, 0.7],  // Golden hour
    0.8:  ['#FF6B35','#FF8C42','#FFB366', 255, 150, 80, 0.6],   // Sunset
    0.88: ['#2C1A4A','#3E2C5E','#5A3E7E', 80, 60, 100, 0.4],    // Dusk
    0.95: ['#1A1A3E','#2C2C5E','#3E3E7E', 50, 50, 90, 0.3],     // Evening
    1.0:  ['#0D1B2A','#1B2838','#2C3E50', 40, 40, 80, 0.25],    // Midnight (loop)
  };

  // ── Light Source Types ──────────────────────────────────────
  const LIGHT_TYPES = {
    candle: {
      color: [255, 200, 100],
      intensity: 0.8,
      radius: 20,
      flicker: 0.3,
      falloff: 'radial',
    },
    lamp: {
      color: [255, 220, 150],
      intensity: 1.0,
      radius: 40,
      flicker: 0.1,
      falloff: 'linear',
    },
    window: {
      color: [200, 220, 255],
      intensity: 0.6,
      radius: 60,
      flicker: 0.0,
      falloff: 'directional',
    },
    neon: {
      color: [255, 110, 199],
      intensity: 0.7,
      radius: 30,
      flicker: 0.5,
      falloff: 'radial',
    },
    // Week 4: Weather-based lights
    moonlight: {
      color: [180, 200, 255],
      intensity: 0.3,
      radius: 80,
      flicker: 0.05,
      falloff: 'radial',
    },
    lantern: {
      color: [255, 180, 80],
      intensity: 0.9,
      radius: 35,
      flicker: 0.2,
      falloff: 'radial',
    },
    // Phase 1: Enhanced light sources
    warmGlow: {
      color: [255, 179, 102],  // FFB366 - atmospheric warm glow
      intensity: 0.9,
      radius: 45,
      flicker: 0.15,
      falloff: 'radial',
    },
    lampLight: {
      color: [255, 214, 153],  // FFD699 - pendant lamp
      intensity: 1.1,
      radius: 50,
      flicker: 0.05,
      falloff: 'linear',
    },
  };

  // ── Lighting Layers (Phase 1 Foundation) ─────────────────────
  const LIGHTING_LAYERS = {
    ambient: { intensity: 1.0, warmth: 0.5, brightness: 0.8 },
    localLight: { intensity: 1.0, radius: 40, falloff: 'radial' },
    specular: { intensity: 0.4, highlightColor: [255, 255, 200] },
  };

  // ── Interpolation Helpers ───────────────────────────────────
  function lerp(a, b, t) {
    return a + (b - a) * Math.max(0, Math.min(1, t));
  }

  function lerpColorHex(hex1, hex2, t) {
    const r1 = parseInt(hex1.slice(1,3), 16);
    const g1 = parseInt(hex1.slice(3,5), 16);
    const b1 = parseInt(hex1.slice(5,7), 16);
    const r2 = parseInt(hex2.slice(1,3), 16);
    const g2 = parseInt(hex2.slice(3,5), 16);
    const b2 = parseInt(hex2.slice(5,7), 16);
    return '#' + [
      Math.round(lerp(r1, r2, t)),
      Math.round(lerp(g1, g2, t)),
      Math.round(lerp(b1, b2, t))
    ].map(v => v.toString(16).padStart(2, '0')).join('');
  }

  // ── Time Interpolation ──────────────────────────────────────
  function getTimeColors(t) {
    const keys = Object.keys(TIME_COLORS).map(Number).sort((a,b) => a-b);
    
    // Find surrounding time keys
    let lower = keys[0], upper = keys[keys.length - 1];
    for (let i = 0; i < keys.length - 1; i++) {
      if (t >= keys[i] && t <= keys[i + 1]) {
        lower = keys[i];
        upper = keys[i + 1];
        break;
      }
    }
    
    const range = upper - lower;
    const localT = range > 0 ? (t - lower) / range : 0;
    
    const lowerColors = TIME_COLORS[lower];
    const upperColors = TIME_COLORS[upper];
    
    return {
      skyTop: lerpColorHex(lowerColors[0], upperColors[0], localT),
      skyMid: lerpColorHex(lowerColors[1], upperColors[1], localT),
      skyBot: lerpColorHex(lowerColors[2], upperColors[2], localT),
      ambientR: Math.round(lerp(lowerColors[3], upperColors[3], localT)),
      ambientG: Math.round(lerp(lowerColors[4], upperColors[4], localT)),
      ambientB: Math.round(lerp(lowerColors[5], upperColors[5], localT)),
      intensity: lerp(lowerColors[6], upperColors[6], localT),
    };
  }

  // ── Light Source Management ─────────────────────────────────
  function addLightSource(x, y, type, options = {}) {
    const lightType = LIGHT_TYPES[type] || LIGHT_TYPES.lamp;
    lightSources.push({
      x, y,
      type,
      color: lightType.color,
      intensity: lightType.intensity * (options.intensity || 1),
      radius: lightType.radius * (options.radius || 1),
      flicker: lightType.flicker,
      falloff: lightType.falloff,
      active: true,
    });
  }

  function clearLightSources() {
    lightSources = [];
  }

  // ── Lighting Calculation ────────────────────────────────────
  function calculateLightAt(px, py) {
    let totalR = 0, totalG = 0, totalB = 0;
    let totalIntensity = 0;
    
    for (const light of lightSources) {
      if (!light.active) continue;
      
      const dx = px - light.x;
      const dy = py - light.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      
      if (dist < light.radius) {
        let falloffFactor;
        if (light.falloff === 'radial') {
          falloffFactor = 1 - (dist / light.radius);
        } else if (light.falloff === 'linear') {
          falloffFactor = Math.max(0, 1 - (dist / light.radius) * 0.5);
        } else {
          falloffFactor = Math.max(0, 1 - (dist / light.radius) * 0.3);
        }
        
        const flickerMod = light.flicker > 0 ? 
          1 + Math.sin(performance.now() * 0.005 + light.x) * light.flicker : 1;
        
        const contribution = light.intensity * falloffFactor * flickerMod;
        totalR += light.color[0] * contribution;
        totalG += light.color[1] * contribution;
        totalB += light.color[2] * contribution;
        totalIntensity += contribution;
      }
    }
    
    // Blend with ambient
    const ambientR = ambientColor.r * ambientIntensity;
    const ambientG = ambientColor.g * ambientIntensity;
    const ambientB = ambientColor.b * ambientIntensity;
    
    if (totalIntensity > 0) {
      const blend = Math.min(1, totalIntensity / (totalIntensity + 1));
      return {
        r: Math.round(lerp(ambientR, totalR / totalIntensity, blend)),
        g: Math.round(lerp(ambientG, totalG / totalIntensity, blend)),
        b: Math.round(lerp(ambientB, totalB / totalIntensity, blend)),
      };
    }
    
    return { r: ambientR, g: ambientG, b: ambientB };
  }

  // ── Shadow Casting ──────────────────────────────────────────
  function calculateShadow(px, py, lightX, lightY, objectHeight) {
    const dx = px - lightX;
    const dy = py - lightY;
    const angle = Math.atan2(dy, dx);
    const shadowLength = objectHeight * 0.5;
    
    return {
      x: px + Math.cos(angle) * shadowLength,
      y: py + Math.sin(angle) * shadowLength * 0.3,
      length: shadowLength,
      angle,
    };
  }

  // ── Ambient Update ──────────────────────────────────────────
  function updateAmbient(time) {
    currentTime = time;
    const colors = getTimeColors(time);
    ambientColor = { r: colors.ambientR, g: colors.ambientG, b: colors.ambientB };
    ambientIntensity = colors.intensity;
    
    // Update lighting layers based on time
    LIGHTING_LAYERS.ambient.intensity = colors.intensity;
    LIGHTING_LAYERS.ambient.warmth = colors.intensity < 0.5 ? 0.8 : 0.3;
    LIGHTING_LAYERS.ambient.brightness = colors.intensity;
    
    return colors;
  }

  // ── Specular Highlight Rendering (Phase 1) ───────────────────
  function drawSpecularHighlights(ctx, x, y, width, height, time) {
    // Add bright spots on reflective surfaces (coffee machine, ceramic cups)
    const highlightAlpha = LIGHTING_LAYERS.specular.intensity;
    const [hr, hg, hb] = LIGHTING_LAYERS.specular.highlightColor;
    
    // Pulsing highlight effect
    const pulse = 0.7 + 0.3 * Math.sin(time * 2);
    ctx.fillStyle = `rgba(${hr},${hg},${hb},${highlightAlpha * pulse})`;
    ctx.fillRect(x, y, width, height);
  }

  // ── Gradient Overlay ────────────────────────────────────────
  function getAmbientGradient(ctx, x, y, width, height) {
    const colors = getTimeColors(currentTime);
    const gradient = ctx.createLinearGradient(x, y, x, y + height);
    
    const topColor = `rgba(${colors.ambientR},${colors.ambientG},${colors.ambientB},${colors.intensity * 0.1})`;
    const midColor = `rgba(${colors.ambientR},${colors.ambientG},${colors.ambientB},${colors.intensity * 0.05})`;
    const botColor = `rgba(${colors.ambientR},${colors.ambientG},${colors.ambientB},${colors.intensity * 0.15})`;
    
    gradient.addColorStop(0, topColor);
    gradient.addColorStop(0.5, midColor);
    gradient.addColorStop(1, botColor);
    
    return gradient;
  }

  // ── Weather Effects ────────────────────────────────────────
  function setWeather(type, intensity = 1.0) {
    weatherEffect = type;
    weatherIntensity = Math.max(0, Math.min(1, intensity));
  }

  function getWeather() {
    return { type: weatherEffect, intensity: weatherIntensity };
  }

  function drawWeatherOverlay(ctx, x, y, w, h, time) {
    if (weatherEffect === 'clear' || weatherIntensity <= 0) return;
    
    const alpha = weatherIntensity;
    
    if (weatherEffect === 'rain') {
      // Rain streaks
      for (let i = 0; i < 30 * alpha; i++) {
        const rx = x + ((time * 100 + i * 37) % w);
        const ry = y + ((time * 200 + i * 53) % h);
        ctx.fillStyle = `rgba(174,194,224,${0.3 * alpha})`;
        ctx.fillRect(rx, ry, 1, 4);
      }
    } else if (weatherEffect === 'fog') {
      // Fog overlay
      ctx.fillStyle = `rgba(200,200,210,${0.1 * alpha})`;
      ctx.fillRect(x, y, w, h);
      
      // Fog wisps
      for (let i = 0; i < 5; i++) {
        const fx = x + Math.sin(time * 0.5 + i) * w * 0.3 + w * 0.5;
        const fy = y + h * 0.3 + i * h * 0.1;
        const fw = 40 + Math.sin(time + i) * 20;
        ctx.fillStyle = `rgba(220,220,230,${0.05 * alpha})`;
        ctx.fillRect(fx - fw/2, fy, fw, 8);
      }
    } else if (weatherEffect === 'snow') {
      // Snowflakes
      for (let i = 0; i < 20 * alpha; i++) {
        const sx = x + ((time * 30 + i * 73) % w);
        const sy = y + ((time * 50 + i * 97) % h);
        const size = 1 + (i % 3);
        ctx.fillStyle = `rgba(255,255,255,${0.6 * alpha})`;
        ctx.fillRect(sx, sy, size, size);
      }
    }
  }

  // ── Public API ──────────────────────────────────────────────
  window.lightingSystem = {
    // State
    getTimeColors,
    updateAmbient,
    
    // Light sources
    addLightSource,
    clearLightSources,
    calculateLightAt,
    
    // Shadows
    calculateShadow,
    
    // Effects
    getAmbientGradient,
    
    // Weather
    setWeather,
    getWeather,
    drawWeatherOverlay,
    
    // Utilities
    lerp,
    lerpColorHex,
    
    // Phase 1: Lighting layers
    LIGHTING_LAYERS,
    drawSpecularHighlights,
  };

  console.log('💡 Lighting system loaded');

})();