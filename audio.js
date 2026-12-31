/**
 * audio.js - Phase 4: Audio System for Trendy Cafe
 * 
 * Features:
 * - Background ambient sounds (cafe murmur, coffee machine, rain)
 * - Sound effects: order complete, customer arrives, coffee brewing
 * - Volume controls (master, music, SFX)
 * - Audio toggle (mute/unmute)
 * - Audio based on weather (rain sounds, etc.)
 * - Procedural audio generation using Web Audio API
 */

(function() {
  "use strict";

  // ── Audio Context State ─────────────────────────────────────
  let audioCtx = null;
  let masterGain = null;
  let musicGain = null;
  let sfxGain = null;
  let muted = false;
  let initialized = false;

  // ── Volume Settings ──────────────────────────────────────────
  const Volumes = {
    master: 0.7,
    music: 0.5,
    sfx: 0.6
  };

  // ── Active Audio Nodes Tracking ──────────────────────────────
  const activeNodes = [];
  const activeIntervals = [];

  // ── Sound Generation Utilities ───────────────────────────────
  
  /**
   * Generate noise buffer (for ambient sounds like rain, murmur)
   */
  function createNoiseBuffer(duration = 2, type = 'white') {
    if (!audioCtx) return null;
    
    const sampleRate = audioCtx.sampleRate;
    const length = sampleRate * duration;
    const buffer = audioCtx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    
    for (let i = 0; i < length; i++) {
      if (type === 'white') {
        data[i] = Math.random() * 2 - 1;
      } else if (type === 'pink') {
        // Pink noise (more natural)
        let white = Math.random() * 2 - 1;
        data[i] = (data[i - 1] || 0) + (white - (data[i - 1] || 0)) * 0.02;
      }
    }
    
    return buffer;
  }

  /**
   * Create oscillator with envelope
   */
  function createTone(freq, duration, type = 'sine', volume = 0.1, attack = 0.01, release = 0.1) {
    if (!audioCtx || muted) return null;
    
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    
    // ADSR envelope
    gain.gain.setValueAtTime(0, audioCtx.currentTime);
    gain.gain.linearRampToValueAtTime(volume, audioCtx.currentTime + attack);
    gain.gain.linearRampToValueAtTime(volume * 0.7, audioCtx.currentTime + duration * 0.5);
    gain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + duration);
    
    osc.connect(gain);
    gain.connect(sfxGain || masterGain || audioCtx.destination);
    
    osc.start();
    osc.stop(audioCtx.currentTime + duration + release);
    
    // Track for cleanup
    activeNodes.push({ node: osc, type: 'oscillator' });
    activeNodes.push({ node: gain, type: 'gain' });
    
    return { osc, gain };
  }

  /**
   * Create filtered noise burst
   */
  function createNoiseBurst(duration, filterFreq = 1000, volume = 0.1) {
    if (!audioCtx || muted) return null;
    
    const bufferSize = audioCtx.sampleRate * duration;
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    
    const source = audioCtx.createBufferSource();
    source.buffer = buffer;
    
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, audioCtx.currentTime);
    
    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(volume, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    
    source.connect(filter);
    filter.connect(gain);
    gain.connect(sfxGain || masterGain || audioCtx.destination);
    
    source.start();
    
    activeNodes.push({ node: source, type: 'bufferSource' });
    activeNodes.push({ node: filter, type: 'filter' });
    activeNodes.push({ node: gain, type: 'gain' });
    
    return { source, filter, gain };
  }

  // ── Background Ambient Sound System ──────────────────────────
  
  const ambientSounds = {
    cafeMurmur: null,
    coffeeMachine: null,
    rain: null,
    wind: null
  };

  /**
   * Start background ambient sound
   */
  function startAmbient(soundName) {
    if (!audioCtx || muted || ambientSounds[soundName]) return;
    
    switch(soundName) {
      case 'cafeMurmur':
        // Low frequency murmur using filtered noise
        ambientSounds.cafeMurmur = createAmbientLoop('cafeMurmur', 200, 0.05);
        break;
        
      case 'coffeeMachine':
        // Rhythmic mechanical sound
        ambientSounds.coffeeMachine = createAmbientLoop('coffeeMachine', 80, 0.08, 'square');
        break;
        
      case 'rain':
        // White noise filtered for rain
        ambientSounds.rain = createAmbientLoop('rain', 0, 0.1, 'white', 2000);
        break;
        
      case 'wind':
        // Pink noise for wind
        ambientSounds.wind = createAmbientLoop('wind', 0, 0.08, 'pink', 800);
        break;
    }
  }

  /**
   * Create looping ambient sound
   */
  function createAmbientLoop(name, freq, volume, type = 'sine', filterFreq = null) {
    if (!audioCtx || muted) return null;
    
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const filter = audioCtx.createBiquadFilter();
    
    if (freq > 0) {
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    } else {
      // For noise-based sounds, we'd use a buffer source
      // Simplified: use very low frequency oscillator
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1, audioCtx.currentTime);
    }
    
    gain.gain.setValueAtTime(volume, audioCtx.currentTime);
    
    if (filterFreq) {
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(filterFreq, audioCtx.currentTime);
      osc.connect(filter);
      filter.connect(gain);
    } else {
      osc.connect(gain);
    }
    
    gain.connect(musicGain || masterGain || audioCtx.destination);
    osc.start();
    
    activeNodes.push({ node: osc, type: 'oscillator', ambient: name });
    activeNodes.push({ node: gain, type: 'gain', ambient: name });
    if (filterFreq) {
      activeNodes.push({ node: filter, type: 'filter', ambient: name });
    }
    
    return { osc, gain, filter };
  }

  /**
   * Stop ambient sound
   */
  function stopAmbient(soundName) {
    const sound = ambientSounds[soundName];
    if (sound) {
      try {
        sound.osc.stop();
      } catch(e) {}
      ambientSounds[soundName] = null;
    }
  }

  /**
   * Stop all ambient sounds
   */
  function stopAllAmbient() {
    Object.keys(ambientSounds).forEach(stopAmbient);
  }

  // ── Sound Effects ─────────────────────────────────────────────
  
  const SFX = {
    /**
     * Order complete - pleasant chime
     */
    orderComplete: function() {
      if (muted) return;
      createTone(880, 0.15, 'sine', 0.1);
      setTimeout(() => createTone(1100, 0.1, 'sine', 0.08), 80);
      setTimeout(() => createTone(1320, 0.2, 'sine', 0.06), 160);
    },
    
    /**
     * Customer arrives - door chime
     */
    customerArrives: function() {
      if (muted) return;
      createTone(660, 0.1, 'sine', 0.08);
      setTimeout(() => createTone(880, 0.15, 'sine', 0.06), 100);
    },
    
    /**
     * Coffee brewing - bubbling/steaming
     */
    coffeeBrewing: function() {
      if (muted) return;
      // Multiple short noise bursts for bubbling
      for (let i = 0; i < 3; i++) {
        setTimeout(() => {
          createNoiseBurst(0.05, 2000 + Math.random() * 1000, 0.03);
        }, i * 50);
      }
    },
    
    /**
     * Coin sound - metallic ping
     */
    coin: function() {
      if (muted) return;
      createTone(1200, 0.08, 'sine', 0.06);
      setTimeout(() => createTone(1600, 0.06, 'sine', 0.04), 40);
    },
    
    /**
     * Level up - triumphant fanfare
     */
    levelUp: function() {
      if (muted) return;
      const notes = [523, 659, 784, 1047];
      notes.forEach((freq, i) => {
        setTimeout(() => createTone(freq, 0.2, 'square', 0.08), i * 100);
      });
    },
    
    /**
     * Error/buzz - low tone
     */
    error: function() {
      if (muted) return;
      createTone(220, 0.3, 'sawtooth', 0.1);
    },
    
    /**
     * Click - subtle feedback
     */
    click: function() {
      if (muted) return;
      createTone(500, 0.03, 'sine', 0.03);
    },
    
    /**
     * New order notification
     */
    orderNew: function() {
      if (muted) return;
      createTone(700, 0.08, 'sine', 0.05);
      setTimeout(() => createTone(900, 0.1, 'sine', 0.04), 60);
    },
    
    /**
     * Serve complete - success sound
     */
    serveComplete: function() {
      if (muted) return;
      createTone(660, 0.1, 'sine', 0.06);
      setTimeout(() => createTone(880, 0.1, 'sine', 0.05), 60);
      setTimeout(() => createTone(1100, 0.15, 'sine', 0.04), 120);
    },
    
    /**
     * Purchase - cash register style
     */
    purchase: function() {
      if (muted) return;
      createTone(440, 0.15, 'triangle', 0.08);
      setTimeout(() => createTone(660, 0.1, 'triangle', 0.06), 100);
    },
    
    /**
     * Rain drop - single drop
     */
    rainDrop: function() {
      if (muted) return;
      createNoiseBurst(0.02, 3000, 0.02);
    },
    
    /**
     * Steam hiss
     */
    steamHiss: function() {
      if (muted) return;
      createNoiseBurst(0.3, 4000, 0.04);
    }
  };

  // ── Volume Control API ────────────────────────────────────────
  
  /**
   * Set master volume (0-1)
   */
  function setMasterVolume(value) {
    Volumes.master = Math.max(0, Math.min(1, value));
    if (masterGain) {
      masterGain.gain.setValueAtTime(Volumes.master, audioCtx.currentTime);
    }
  }
  
  /**
   * Set music volume (0-1)
   */
  function setMusicVolume(value) {
    Volumes.music = Math.max(0, Math.min(1, value));
    if (musicGain) {
      musicGain.gain.setValueAtTime(Volumes.music, audioCtx.currentTime);
    }
  }
  
  /**
   * Set SFX volume (0-1)
   */
  function setSFXVolume(value) {
    Volumes.sfx = Math.max(0, Math.min(1, value));
    if (sfxGain) {
      sfxGain.gain.setValueAtTime(Volumes.sfx, audioCtx.currentTime);
    }
  }
  
  /**
   * Get current volume settings
   */
  function getVolumes() {
    return { ...Volumes };
  }

  // ── Mute/Unmute ───────────────────────────────────────────────
  
  /**
   * Toggle mute
   */
  function toggleMute() {
    muted = !muted;
    if (muted) {
      stopAllAmbient();
    } else {
      // Restore ambient if any were active
      // This is simplified - in practice you'd track which were active
    }
    return muted;
  }
  
  /**
   * Set mute state
   */
  function setMute(isMuted) {
    muted = isMuted;
    if (muted) {
      stopAllAmbient();
    }
  }
  
  /**
   * Check if muted
   */
  function isMuted() {
    return muted;
  }

  // ── Audio-Based Weather Integration ────────────────────────────
  
  /**
   * Update audio based on weather
   */
  function updateWeatherAudio(weatherType, intensity) {
    if (!audioCtx) return;
    
    // Stop all ambient first
    stopAllAmbient();
    
    if (muted) return;
    
    switch(weatherType) {
      case 'rain':
        startAmbient('rain');
        break;
      case 'snow':
        startAmbient('wind');
        break;
      case 'fog':
        startAmbient('wind');
        break;
      case 'cloudy':
        // Subtle wind
        startAmbient('wind');
        break;
      case 'clear':
      default:
        // Default cafe ambiance
        startAmbient('cafeMurmur');
        break;
    }
  }

  // ── Initialization ─────────────────────────────────────────────
  
  /**
   * Initialize audio system
   */
  function init() {
    if (initialized) return true;
    
    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      
      // Create gain nodes for different channels
      masterGain = audioCtx.createGain();
      musicGain = audioCtx.createGain();
      sfxGain = audioCtx.createGain();
      
      // Connect to destination
      musicGain.connect(masterGain);
      sfxGain.connect(masterGain);
      masterGain.connect(audioCtx.destination);
      
      // Set initial volumes
      masterGain.gain.setValueAtTime(Volumes.master, audioCtx.currentTime);
      musicGain.gain.setValueAtTime(Volumes.music, audioCtx.currentTime);
      sfxGain.gain.setValueAtTime(Volumes.sfx, audioCtx.currentTime);
      
      initialized = true;
      console.log('🔊 Audio system initialized');
      
      return true;
    } catch(e) {
      console.warn('Web Audio API not supported:', e);
      return false;
    }
  }
  
  /**
   * Resume audio context (needed after user interaction)
   */
  function resume() {
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
  }
  
  /**
   * Cleanup audio resources
   */
  function destroy() {
    stopAllAmbient();
    
    // Clear tracked nodes
    activeNodes.length = 0;
    
    if (audioCtx) {
      audioCtx.close();
      audioCtx = null;
      masterGain = null;
      musicGain = null;
      sfxGain = null;
      initialized = false;
    }
  }

  // ── Public API ─────────────────────────────────────────────────
  window.audioSystem = {
    // Initialization
    init,
    resume,
    destroy,
    
    // Sound effects
    SFX,
    
    // Ambient sounds
    startAmbient,
    stopAmbient,
    stopAllAmbient,
    
    // Volume control
    setMasterVolume,
    setMusicVolume,
    setSFXVolume,
    getVolumes,
    
    // Mute control
    toggleMute,
    setMute,
    isMuted,
    
    // Weather integration
    updateWeatherAudio
  };

  console.log('🔊 Phase 4 audio system loaded');

})();