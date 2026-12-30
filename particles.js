/**
 * particles.js - Phase 2: Enhanced Particle System
 * 
 * GPU-friendly particle system with multiple particle types:
 * steam, sparkle, firefly, dust, confetti, rain
 */

(function() {
  "use strict";

  // ── Particle Types ─────────────────────────────────────────
  const PARTICLE_TYPES = {
    steam: {
      color: [255, 255, 255],
      alphaRange: [0.1, 0.4],
      sizeRange: [1, 3],
      speedRange: [0.3, 0.8],
      gravity: -0.02,
      turbulence: 0.15,
      lifetime: [60, 120]
    },
    sparkle: {
      color: [255, 215, 0],
      alphaRange: [0.6, 1.0],
      sizeRange: [2, 5],
      speedRange: [1.5, 4],
      gravity: 0.05,
      turbulence: 0.3,
      lifetime: [30, 60]
    },
    firefly: {
      color: [255, 230, 100],
      alphaRange: [0.4, 0.9],
      sizeRange: [1, 2],
      speedRange: [0.1, 0.5],
      gravity: 0,
      turbulence: 0.08,
      lifetime: [120, 300],
      glow: true
    },
    dust: {
      color: [200, 200, 180],
      alphaRange: [0.1, 0.25],
      sizeRange: [1, 2],
      speedRange: [0.05, 0.2],
      gravity: 0.01,
      turbulence: 0.05,
      lifetime: [90, 180]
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
    },
    rain: {
      color: [174, 194, 224],
      alphaRange: [0.3, 0.6],
      sizeRange: [1, 2],
      speedRange: [8, 15],
      gravity: 0.5,
      turbulence: 0.1,
      lifetime: [40, 80],
      streak: true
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
      
      // Velocity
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
      
      // Color
      if (Array.isArray(typeDef.color[0])) {
        this.color = typeDef.color[Math.floor(Math.random() * typeDef.color.length)];
      } else {
        this.color = typeDef.color;
      }
    }

    update(dt) {
      // Turbulence
      this.vx += (Math.random() - 0.5) * this.turbulence;
      this.vy += (Math.random() - 0.5) * this.turbulence;
      
      // Gravity
      this.vy += this.gravity * dt;
      
      // Position
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      
      // Rotation
      if (this.rotSpeed) {
        this.rotation += this.rotSpeed * dt;
      }
      
      // Life decay
      this.life -= dt;
      
      return this.life > 0;
    }

    draw(ctx, scale) {
      const alpha = Math.max(0, (this.life / this.maxLife) * this.alpha);
      const size = this.size * scale;
      
      ctx.save();
      
      if (this.type === 'confetti') {
        ctx.translate(this.x * scale, this.y * scale);
        ctx.rotate(this.rotation);
        ctx.fillStyle = `rgba(${this.color[0]},${this.color[1]},${this.color[2]},${alpha})`;
        ctx.fillRect(-size/2, -size/2, size, size);
      } else if (this.type === 'rain') {
        ctx.strokeStyle = `rgba(${this.color[0]},${this.color[1]},${this.color[2]},${alpha})`;
        ctx.lineWidth = size;
        ctx.beginPath();
        ctx.moveTo(this.x * scale, this.y * scale);
        ctx.lineTo(this.x * scale, (this.y + this.vy * 2) * scale);
        ctx.stroke();
      } else if (this.type === 'firefly' && PARTICLE_TYPES.firefly.glow) {
        const glow = 0.5 + 0.5 * Math.sin(performance.now() * 0.005 + this.x);
        ctx.fillStyle = `rgba(${this.color[0]},${this.color[1]},${this.color[2]},${alpha * glow})`;
        ctx.beginPath();
        ctx.arc(this.x * scale, this.y * scale, size, 0, Math.PI * 2);
        ctx.fill();
      } else {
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
    update,
    draw,
    getCount,
    clear,
    setEnabled,
    setMaxParticles,
    PARTICLE_TYPES
  };

})();