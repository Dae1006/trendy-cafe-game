/**
 * weather.js - Phase 3: Weather System for Cafe Atmosphere
 * 
 * Weather types: clear, cloudy, rain, snow
 * - Weather affects lighting (darker when cloudy/rainy)
 * - Weather particles (rain, snow)
 * - Weather affects window view (outside scene)
 * - Time-based weather changes (optional)
 * 
 * Integrates with lighting.js and particles.js
 */

(function() {
  "use strict";

  // ── Weather State ───────────────────────────────────────────
  let currentWeather = 'clear';
  let weatherIntensity = 0;
  let weatherTransition = 0;
  let targetWeather = 'clear';
  let weatherTimer = 0;
  let weatherDuration = 300; // frames until weather changes
  
  // ── Weather Type Definitions ────────────────────────────────
  const WEATHER_TYPES = {
    clear: {
      name: 'Clear',
      darkness: 0,
      particleType: null,
      particleRate: 0,
      ambientModifier: 1.0,
      description: 'Clear sky, optimal lighting'
    },
    cloudy: {
      name: 'Cloudy',
      darkness: 0.3,
      particleType: null,
      particleRate: 0,
      ambientModifier: 0.85,
      description: 'Overcast, diffused light'
    },
    rain: {
      name: 'Rain',
      darkness: 0.5,
      particleType: 'rain',
      particleRate: 0.5,
      ambientModifier: 0.7,
      description: 'Rainy, moody atmosphere'
    },
    snow: {
      name: 'Snow',
      darkness: 0.4,
      particleType: 'snow',
      particleRate: 0.3,
      ambientModifier: 0.75,
      description: 'Snowy, serene atmosphere'
    },
    fog: {
      name: 'Fog',
      darkness: 0.6,
      particleType: 'dust',
      particleRate: 0.2,
      ambientModifier: 0.6,
      description: 'Foggy, mysterious atmosphere'
    }
  };

  // ── Weather History for smooth transitions ──────────────────
  let weatherHistory = ['clear'];
  const maxHistory = 5;

  // ── Initialize ──────────────────────────────────────────────
  function init() {
    currentWeather = 'clear';
    targetWeather = 'clear';
    weatherIntensity = 0;
    weatherTransition = 0;
    weatherTimer = 0;
    weatherHistory = ['clear'];
    console.log('🌤️ Weather system initialized');
  }

  // ── Set Weather ─────────────────────────────────────────────
  function setWeather(type, intensity = 1.0) {
    if (!WEATHER_TYPES[type]) {
      console.warn('Unknown weather type:', type);
      return;
    }
    
    targetWeather = type;
    weatherIntensity = Math.max(0, Math.min(1, intensity));
    weatherTimer = 0;
    weatherDuration = 300 + Math.random() * 600; // 5-15 seconds at 60fps
    
    // Add to history
    weatherHistory.push(type);
    if (weatherHistory.length > maxHistory) {
      weatherHistory.shift();
    }
    
    // Update lighting system if available
    if (window.lightingSystem && window.lightingSystem.setWeather) {
      window.lightingSystem.setWeather(type, weatherIntensity);
    }
  }

  // ── Get Current Weather ─────────────────────────────────────
  function getWeather() {
    return {
      type: currentWeather,
      intensity: weatherIntensity,
      transition: weatherTransition,
      definition: WEATHER_TYPES[currentWeather]
    };
  }

  // ── Update Weather (call each frame) ────────────────────────
  function update(dt) {
    weatherTimer += dt * 60; // Convert to frame count
    
    // Smooth transition between weather states
    if (currentWeather !== targetWeather) {
      weatherTransition += dt * 0.5; // Transition speed
      
      if (weatherTransition >= 1) {
        currentWeather = targetWeather;
        weatherTransition = 0;
      }
    }
    
    // Auto-change weather based on timer
    if (weatherTimer > weatherDuration) {
      weatherTimer = 0;
      autoChangeWeather();
    }
  }

  // ── Auto Change Weather (random) ────────────────────────────
  function autoChangeWeather() {
    const weatherOptions = Object.keys(WEATHER_TYPES);
    // Weight toward clear weather
    const weights = weatherOptions.map(w => w === 'clear' ? 3 : 1);
    const totalWeight = weights.reduce((a, b) => a + b, 0);
    
    let random = Math.random() * totalWeight;
    let selected = 'clear';
    
    for (let i = 0; i < weatherOptions.length; i++) {
      random -= weights[i];
      if (random <= 0) {
        selected = weatherOptions[i];
        break;
      }
    }
    
    setWeather(selected, 0.5 + Math.random() * 0.5);
  }

  // ── Get Weather Darkness Modifier ────────────────────────────
  function getDarknessModifier() {
    const weather = WEATHER_TYPES[currentWeather];
    return weather ? weather.darkness * weatherIntensity : 0;
  }

  // ── Get Ambient Modifier ─────────────────────────────────────
  function getAmbientModifier() {
    const weather = WEATHER_TYPES[currentWeather];
    return weather ? weather.ambientModifier : 1.0;
  }

  // ── Emit Weather Particles ──────────────────────────────────
  function emitWeatherParticles(x, y, width, height) {
    if (!window.particleSystem) return;
    
    const weather = WEATHER_TYPES[currentWeather];
    if (!weather || !weather.particleType || weather.particleRate <= 0) return;
    
    const rate = weather.particleRate * weatherIntensity;
    const count = Math.ceil(rate * width * height / 1000);
    
    if (weather.particleType === 'rain') {
      // Rain drops from top
      for (let i = 0; i < count; i++) {
        const rx = x + Math.random() * width;
        window.particleSystem.emit('rain', rx, y, 1);
      }
    } else if (weather.particleType === 'snow') {
      // Snow flakes gently falling
      for (let i = 0; i < count; i++) {
        const sx = x + Math.random() * width;
        const sy = y + Math.random() * height * 0.3;
        window.particleSystem.emit('snow', sx, sy, 1);
      }
    } else if (weather.particleType === 'dust') {
      // Fog/dust particles
      for (let i = 0; i < Math.ceil(count * 0.5); i++) {
        const dx = x + Math.random() * width;
        const dy = y + Math.random() * height;
        window.particleSystem.emit('dust', dx, dy, 1);
      }
    }
  }

  // ── Draw Weather Overlay (for canvas) ───────────────────────
  function drawWeatherOverlay(ctx, x, y, w, h, time) {
    if (currentWeather === 'clear' || weatherIntensity <= 0) return;
    
    const weather = WEATHER_TYPES[currentWeather];
    const alpha = weatherIntensity;
    
    if (currentWeather === 'rain') {
      // Rain streaks on window
      drawRainOverlay(ctx, x, y, w, h, time, alpha);
    } else if (currentWeather === 'snow') {
      // Snow accumulation effect
      drawSnowOverlay(ctx, x, y, w, h, time, alpha);
    } else if (currentWeather === 'fog') {
      // Fog overlay
      drawFogOverlay(ctx, x, y, w, h, time, alpha);
    } else if (currentWeather === 'cloudy') {
      // Subtle cloud shadow
      drawCloudOverlay(ctx, x, y, w, h, time, alpha);
    }
  }

  // ── Rain Overlay ────────────────────────────────────────────
  function drawRainOverlay(ctx, x, y, w, h, time, alpha) {
    // Rain streaks
    const streakCount = Math.floor(20 * alpha);
    for (let i = 0; i < streakCount; i++) {
      const rx = x + ((time * 50 + i * 37) % w);
      const ry = y + ((time * 150 + i * 53) % h);
      ctx.fillStyle = `rgba(174,194,224,${0.3 * alpha})`;
      ctx.fillRect(rx, ry, 1, 4 + Math.random() * 4);
    }
    
    // Window droplets (static)
    const dropletCount = Math.floor(10 * alpha);
    for (let i = 0; i < dropletCount; i++) {
      const dx = x + (i * 73 % w);
      const dy = y + (i * 97 % h);
      const size = 1 + (i % 3);
      ctx.fillStyle = `rgba(200,220,240,${0.4 * alpha})`;
      ctx.beginPath();
      ctx.arc(dx, dy, size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ── Snow Overlay ─────────────────────────────────────────────
  function drawSnowOverlay(ctx, x, y, w, h, time, alpha) {
    // Snow accumulation on edges
    const accumulation = Math.floor(5 * alpha);
    for (let i = 0; i < accumulation; i++) {
      const sx = x + (i * 67 % w);
      const sy = y + (i * 89 % h);
      const size = 2 + (i % 4);
      ctx.fillStyle = `rgba(255,255,255,${0.6 * alpha})`;
      ctx.fillRect(sx, sy, size, size);
    }
  }

  // ── Fog Overlay ──────────────────────────────────────────────
  function drawFogOverlay(ctx, x, y, w, h, time, alpha) {
    // Fog wisps
    for (let i = 0; i < 5; i++) {
      const fx = x + Math.sin(time * 0.3 + i * 1.5) * w * 0.3 + w * 0.5;
      const fy = y + h * 0.3 + i * h * 0.1;
      const fw = 40 + Math.sin(time + i) * 20;
      ctx.fillStyle = `rgba(220,220,230,${0.05 * alpha})`;
      ctx.fillRect(fx - fw/2, fy, fw, 8);
    }
    
    // Overall fog tint
    ctx.fillStyle = `rgba(200,200,210,${0.1 * alpha})`;
    ctx.fillRect(x, y, w, h);
  }

  // ── Cloud Overlay ────────────────────────────────────────────
  function drawCloudOverlay(ctx, x, y, w, h, time, alpha) {
    // Subtle cloud shadow movement
    const shadowX = Math.sin(time * 0.1) * 20;
    ctx.fillStyle = `rgba(100,100,120,${0.05 * alpha})`;
    ctx.fillRect(x + shadowX, y, w, h * 0.3);
  }

  // ── Get Weather for Scene Integration ────────────────────────
  function getWeatherForScene() {
    return {
      type: currentWeather,
      intensity: weatherIntensity,
      darkness: getDarknessModifier(),
      ambientModifier: getAmbientModifier(),
      particleType: WEATHER_TYPES[currentWeather]?.particleType,
      particleRate: WEATHER_TYPES[currentWeather]?.particleRate * weatherIntensity
    };
  }

  // ── Force Weather Change (for game events) ──────────────────
  function forceWeather(type) {
    setWeather(type, 1.0);
    weatherTimer = -weatherDuration; // Prevent auto-change for a while
  }

  // ── Get Weather History ──────────────────────────────────────
  function getWeatherHistory() {
    return [...weatherHistory];
  }

  // ── Public API ──────────────────────────────────────────────
  window.weatherSystem = {
    init,
    setWeather,
    getWeather,
    update,
    forceWeather,
    getWeatherHistory,
    
    // Modifiers
    getDarknessModifier,
    getAmbientModifier,
    
    // Particle emission
    emitWeatherParticles,
    
    // Drawing
    drawWeatherOverlay,
    
    // Scene integration
    getWeatherForScene,
    
    // Weather types
    WEATHER_TYPES
  };

  console.log('🌤️ Weather system loaded:', Object.keys(WEATHER_TYPES).length, 'weather types');

})();