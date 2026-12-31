/**
 * particles.js - Phase 3: Enhanced Atmosphere Particle System
 * 
 * 6 particle types for cafe atmosphere:
 * - steam: from coffee cups (turbulence, fade)
 * - sparkle: on purchases (burst effect)
 * - firefly: at night (ambient, pulsing glow)
 * - dust: in light beams (subtle, slow)
 * - coffeeGrounds: near espresso machine (decorative)
 * - rain: weather system (streaks)
 * 
 * Backward compatible with existing API.
 */

(function() {
  "use strict";

  // ── Particle Type Definitions ───────────────────────────────
  const PARTICLE_TYPES = {
    steam: {
      color: [255, 255, 255],
      alphaRange: [0.1, 0.4],
      sizeRange: [1, 3],
      speedRange: [0.3, 0.8],
      gravity: -0.02,
      turbulence: 0.15,
      lifetime: [60, 120],
      wobble: true,
      fadeOut: true,
      // Phase 3: Steam-specific properties
      dissipate: true,
      riseSpeed: 0.3
    },
    sparkle: {
      color: [255, 215, 0],
      alphaRange: [0.6, 1.0],
      sizeRange: [2, 5],
      speedRange: [1.5, 4],
      gravity: 0.05,
      turbulence: 0.3,
      lifetime: [30, 60],
      fadeOut: true,
      // Phase 3: Sparkle-specific
      twinkle: true,
      shrink: true
    },
    firefly: {
      color: [255, 230, 100],
      alphaRange: [0.4, 0.9],
      sizeRange: [1, 2],
      speedRange: [0.1, 0.5],
      gravity: 0,
      turbulence: 0.08,
      lifetime: [120, 300],
      glow: true,
      pulse: true,
      // Phase 3: Firefly-specific
      ambientGlow: true,
      wander: true
    },
    dust: {
      color: [200, 200, 180],
      alphaRange: [0.1, 0.25],
      sizeRange: [1, 2],
      speedRange: [0.05, 0.2],
      gravity: 0.01,
      turbulence: 0.05,
      lifetime: [90, 180],
      drift: true,
      // Phase 3: Dust-specific
      slowFall: true,
      lightBeam: true
    },
    coffeeGrounds: {
      color: [60, 36, 21],  // Dark coffee brown
      alphaRange: [0.3, 0.6],
      sizeRange: [1, 2],
      speedRange: [0.5, 2],
      gravity: 0.15,
      turbulence: 0.4,
      lifetime: [40, 80],
      // Phase 3: Coffee grounds-specific
      scatter: true,
      settle: true
    },
    rain: {
      color: [174, 194, 224],
      alphaRange: [0.3, 0.6],
      sizeRange: [1, 2],
      speedRange: [8, 15],
      gravity: 0.5,
      turbulence: 0.1,
      lifetime: [40, 80],
      streak: true,
      // Phase 3: Rain-specific
      splash: true
    },
    snow: {
      color: [255, 255, 255],
      alphaRange: [0.4, 0.8],
      sizeRange: [1, 3],
      speedRange: [0.5, 1.5],
      gravity: 0.02,
      turbulence: 0.3,
      lifetime: [100, 200],
      wobble: true,
      drift: true,
      flutter: true
    },
    leaf: {
      color: [[255,140,0],[255,99,71],[139,69,19]],
      alphaRange: [0.6, 0.9],
      sizeRange: [2, 4],
      speedRange: [0.5, 2],
      gravity: 0.03,
      turbulence: 0.4,
      lifetime: [80, 150],
      rotation: true,
      flutter: true
    },
    petal: {
      color: [[255,182,193],[255,192,203],[255,105,180]],
      alphaRange: [0.5, 0.8],
      sizeRange: [2, 4],
      speedRange: [0.3, 1.2],
      gravity: 0.02,
      turbulence: 0.25,
      lifetime: [90, 160],
      rotation: true,
      wobble: true
    },
    ember: {
      color: [[255,100,0],[255,140,0],[255,69,0]],
      alphaRange: [0.7, 1.0],
      sizeRange: [1, 3],
      speedRange: [1, 3],
      gravity: -0.05,
      turbulence: 0.2,
      lifetime: [40, 80],
      glow: true,
      flicker: true
    },
    bubble: {
      color: [200, 220, 255],
      alphaRange: [0.2, 0.5],
      sizeRange: [2, 6],
      speedRange: [0.5, 1.5],
      gravity: -0.03,
      turbulence: 0.1,
      lifetime: [60, 120],
      wobble: true,
      shine: true
    },
    confetti: {
      color: [[255,0,0],[0,255,0],[0,0,255],[255,215,0],[255,0,255]],
      alphaRange: [0.8, 1.0],
      sizeRange: [3, 8],
      speedRange: [2, 6],
      gravity: 0.15,
      turbulence: 0.5,
      lifetime: [60, 120],
      rotation: true
    }
  };

  // ── State ──────────────────────────────────────────────────
  let particles = [];
  let maxParticles = 200;
  let enabled = true;

  // ── Particle Class ─────────────────────────────────────────
  class Particle {
    constructor(type, x, y, config) {
      this.type = type;
      this.x = x;
      this.y = y;
      
      const typeDef = PARTICLE_TYPES[type] || PARTICLE_TYPES.sparkle;
      
      // Velocity - radial pattern for bursts, random for ambient
      const angle = Math.random() * Math.PI * 2;
      const speed = randRange(typeDef.speedRange[0], typeDef.speedRange[1]);
      this.vx = Math.cos(angle) * speed;
      this.vy = Math.sin(angle) * speed;
      
      // Properties
      this.life = randRange(typeDef.lifetime[0], typeDef.lifetime[1]);
      this.maxLife = this.life;
      this.size = randRange(typeDef.sizeRange[0], typeDef.sizeRange[1]);
      this.alpha = randRange(typeDef.alphaRange[0], typeDef.alphaRange[1]);
      this.gravity = typeDef.gravity || 0;
      this.turbulence = typeDef.turbulence || 0;
      this.rotation = typeDef.rotation ? Math.random() * Math.PI * 2 : 0;
      this.rotSpeed = typeDef.rotation ? (Math.random() - 0.5) * 0.2 : 0;
      
      // Enhanced motion properties
      this.wobble = typeDef.wobble ? Math.random() * Math.PI * 2 : 0;
      this.wobbleSpeed = typeDef.wobble ? 0.1 + Math.random() * 0.1 : 0;
      this.drift = typeDef.drift ? (Math.random() - 0.5) * 0.1 : 0;
      this.pulse = typeDef.pulse ? Math.random() * Math.PI * 2 : 0;
      this.pulseSpeed = typeDef.pulse ? 0.05 + Math.random() * 0.05 : 0;
      this.flutter = typeDef.flutter ? Math.random() * Math.PI * 2 : 0;
      this.flicker = typeDef.flicker ? Math.random() : 0;
      this.shine = typeDef.shine ? Math.random() * Math.PI * 2 : 0;
      this.fadeOut = typeDef.fadeOut || false;
      
      // Phase 3: Special behavior flags
      this.dissipate = typeDef.dissipate || false;
      this.twinkle = typeDef.twinkle || false;
      this.shrink = typeDef.shrink || false;
      this.slowFall = typeDef.slowFall || false;
      this.streak = typeDef.streak || false;
      this.scatter = typeDef.scatter || false;
      this.settle = typeDef.settle || false;
      
      // Color
      if (Array.isArray(typeDef.color[0])) {
        this.color = typeDef.color[Math.floor(Math.random() * typeDef.color.length)];
      } else {
        this.color = typeDef.color;
      }
      
      // Phase 3: Store original size for shrink effect
      this.originalSize = this.size;
    }

    update(dt) {
      // Turbulence
      this.vx += (Math.random() - 0.5) * this.turbulence;
      this.vy += (Math.random() - 0.5) * this.turbulence;
      
      // Gravity
      this.vy += this.gravity * dt;
      
      // Drift (horizontal wind effect)
      if (this.drift) {
        this.vx += this.drift * dt;
      }
      
      // Wobble (oscillating motion)
      if (this.wobble) {
        this.wobble += this.wobbleSpeed * dt;
        this.vx += Math.sin(this.wobble) * 0.1;
      }
      
      // Flutter (for leaves/petals)
      if (this.flutter) {
        this.flutter += 0.15 * dt;
        this.vx += Math.sin(this.flutter) * 0.15;
        this.vy += Math.cos(this.flutter * 0.7) * 0.05;
      }
      
      // Pulse (for fireflies/embers)
      if (this.pulse) {
        this.pulse += this.pulseSpeed * dt;
      }
      
      // Position
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      
      // Rotation
      if (this.rotSpeed) {
        this.rotation += this.rotSpeed * dt;
      }
      
      // Phase 3: Shrink effect
      if (this.shrink) {
        this.size = Math.max(0.5, this.originalSize * (this.life / this.maxLife));
      }
      
      // Life decay
      this.life -= dt;
      
      return this.life > 0;
    }

    draw(ctx, scale) {
      let alpha = Math.max(0, (this.life / this.maxLife) * this.alpha);
      const size = this.size * scale;
      
      // Fade out effect
      if (this.fadeOut) {
        alpha *= (this.life / this.maxLife);
      }
      
      // Flicker effect
      if (this.flicker) {
        alpha *= (0.7 + 0.3 * Math.sin(performance.now() * 0.01 + this.flicker * 10));
      }
      
      // Twinkle effect (sparkles)
      if (this.twinkle) {
        alpha *= (0.5 + 0.5 * Math.sin(performance.now() * 0.02 + this.x * 0.1));
      }
      
      ctx.save();
      
      if (this.type === 'confetti' || this.type === 'leaf' || this.type === 'petal') {
        ctx.translate(this.x * scale, this.y * scale);
        ctx.rotate(this.rotation);
        ctx.fillStyle = `rgba(${this.color[0]},${this.color[1]},${this.color[2]},${alpha})`;
        ctx.fillRect(-size/2, -size/2, size, size);
      } else if (this.streak) {
        // Rain streaks
        ctx.strokeStyle = `rgba(${this.color[0]},${this.color[1]},${this.color[2]},${alpha})`;
        ctx.lineWidth = size;
        ctx.beginPath();
        ctx.moveTo(this.x * scale, this.y * scale);
        ctx.lineTo(this.x * scale, (this.y + this.vy * 3) * scale);
        ctx.stroke();
      } else if ((this.type === 'firefly' || this.type === 'ember') && PARTICLE_TYPES[this.type]?.glow) {
        // Glow effect
        const glow = this.pulse ? 
          (0.5 + 0.5 * Math.sin(this.pulse)) :
          (0.5 + 0.5 * Math.sin(performance.now() * 0.005 + this.x));
        ctx.fillStyle = `rgba(${this.color[0]},${this.color[1]},${this.color[2]},${alpha * glow})`;
        ctx.beginPath();
        ctx.arc(this.x * scale, this.y * scale, size, 0, Math.PI * 2);
        ctx.fill();
        
        // Ambient glow layer
        if (PARTICLE_TYPES[this.type]?.ambientGlow) {
          ctx.fillStyle = `rgba(${this.color[0]},${this.color[1]},${this.color[2]},${alpha * glow * 0.3})`;
          ctx.beginPath();
          ctx.arc(this.x * scale, this.y * scale, size * 2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (this.type === 'snow') {
        // Snowflake
        ctx.fillStyle = `rgba(${this.color[0]},${this.color[1]},${this.color[2]},${alpha})`;
        ctx.beginPath();
        ctx.arc(this.x * scale, this.y * scale, size/2, 0, Math.PI * 2);
        ctx.fill();
      } else if (this.type === 'bubble' && this.shine) {
        // Bubble with shine highlight
        ctx.fillStyle = `rgba(${this.color[0]},${this.color[1]},${this.color[2]},${alpha})`;
        ctx.beginPath();
        ctx.arc(this.x * scale, this.y * scale, size/2, 0, Math.PI * 2);
        ctx.fill();
        // Shine dot
        ctx.fillStyle = `rgba(255,255,255,${alpha * 0.6})`;
        ctx.beginPath();
        ctx.arc(this.x * scale - size/4, this.y * scale - size/4, size/6, 0, Math.PI * 2);
        ctx.fill();
      } else if (this.type === 'sparkle') {
        // Sparkle with star shape
        const s = size;
        ctx.fillStyle = `rgba(${this.color[0]},${this.color[1]},${this.color[2]},${alpha})`;
        // Draw star shape
        ctx.fillRect(this.x * scale - s/2, this.y * scale - 1, s, 2);
        ctx.fillRect(this.x * scale - 1, this.y * scale - s/2, 2, s);
      } else if (this.type === 'steam' && this.dissipate) {
        // Steam with dissipation
        const steamAlpha = alpha * (this.life / this.maxLife);
        ctx.fillStyle = `rgba(${this.color[0]},${this.color[1]},${this.color[2]},${steamAlpha * 0.5})`;
        ctx.fillRect(this.x * scale, this.y * scale, size * 1.5, size * 1.5);
      } else if (this.type === 'dust' && this.lightBeam) {
        // Dust motes in light beams
        ctx.fillStyle = `rgba(${this.color[0]},${this.color[1]},${this.color[2]},${alpha * 0.3})`;
        ctx.fillRect(this.x * scale, this.y * scale, size, size);
      } else {
        // Default rectangle rendering
        ctx.fillStyle = `rgba(${this.color[0]},${this.color[1]},${this.color[2]},${alpha})`;
        ctx.fillRect(this.x * scale, this.y * scale, size, size);
      }
      
      ctx.restore();
    }
  }

  // ── Utility Functions ──────────────────────────────────────
  function randRange(min, max) {
    return min + Math.random() * (max - min);
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  // ── Particle System API ────────────────────────────────────
  
  /**
   * Emit particles of a specific type
   */
  function emit(type, x, y, count, config) {
    if (!enabled) return;
    
    for (let i = 0; i < count; i++) {
      const particle = new Particle(type, x, y, config || {});
      particles.push(particle);
    }
    
    // Cleanup excess particles
    if (particles.length > maxParticles) {
      particles = particles.slice(-maxParticles);
    }
  }

  /**
   * Emit burst effect (all particles in radial pattern)
   */
  function emitBurst(type, x, y, count) {
    if (!enabled) return;
    
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 / count) * i;
      const speed = 2 + Math.random() * 3;
      
      const particle = new Particle(type, x, y, {});
      particle.vx = Math.cos(angle) * speed;
      particle.vy = Math.sin(angle) * speed;
      
      particles.push(particle);
    }
    
    if (particles.length > maxParticles) {
      particles = particles.slice(-maxParticles);
    }
  }

  /**
   * Emit steam from coffee cup position
   */
  function emitSteam(x, y, intensity = 1) {
    if (!enabled) return;
    const count = Math.ceil(3 * intensity);
    for (let i = 0; i < count; i++) {
      const p = new Particle('steam', x + (Math.random() - 0.5) * 4, y, {});
      p.vy = -0.3 - Math.random() * 0.2;
      p.vx = (Math.random() - 0.5) * 0.1;
      particles.push(p);
    }
    if (particles.length > maxParticles) {
      particles = particles.slice(-maxParticles);
    }
  }

  /**
   * Emit sparkle burst (for purchases/celebrations)
   */
  function emitSparkleBurst(x, y, count = 8) {
    emitBurst('sparkle', x, y, count);
  }

  /**
   * Emit coffee grounds scatter (near espresso machine)
   */
  function emitCoffeeGrounds(x, y, count = 3) {
    for (let i = 0; i < count; i++) {
      const p = new Particle('coffeeGrounds', x, y, {});
      p.vx = (Math.random() - 0.5) * 2;
      p.vy = -1 - Math.random();
      particles.push(p);
    }
    if (particles.length > maxParticles) {
      particles = particles.slice(-maxParticles);
    }
  }

  /**
   * Update all particles
   */
  function update(dt) {
    particles = particles.filter(p => p.update(dt));
  }

  /**
   * Draw all particles
   */
  function draw(ctx, scale) {
    for (const particle of particles) {
      particle.draw(ctx, scale);
    }
  }

  /**
   * Get particle count by type
   */
  function getCount(type) {
    return particles.filter(p => p.type === type).length;
  }

  /**
   * Get total particle count
   */
  function getTotalCount() {
    return particles.length;
  }

  /**
   * Clear all particles
   */
  function clear() {
    particles = [];
  }

  /**
   * Enable/disable particle system
   */
  function setEnabled(val) {
    enabled = val;
  }

  /**
   * Set maximum particle count
   */
  function setMaxParticles(max) {
    maxParticles = max;
  }

  // ── Public API ─────────────────────────────────────────────
  window.particleSystem = {
    emit,
    emitBurst,
    emitSteam,
    emitSparkleBurst,
    emitCoffeeGrounds,
    update,
    draw,
    getCount,
    getTotalCount,
    clear,
    setEnabled,
    setMaxParticles,
    PARTICLE_TYPES
  };

  console.log('✨ Phase 3 particle system loaded:', Object.keys(PARTICLE_TYPES).length, 'types');

})();