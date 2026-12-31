/**
 * palette.js - Color Palette System for Trendy Cafe
 * 
 * Implements warm, cozy pixel art palette inspired by Glomzy 05 / Comfy52.
 * All colors are desaturated and warm-shifted for a nostalgic cafe aesthetic.
 * NO pure black (#000000), NO pure white (#FFFFFF).
 */

(function() {
  "use strict";

  // ── Primary Palette (22 colors) ─────────────────────────────
  const PALETTE = {
    // Base browns (wood, coffee, warmth)
    brown1:  '#8B6F47',  // Dark wood
    brown2:  '#A0826D',  // Medium wood
    brown3:  '#C4A882',  // Light wood
    brown4:  '#D4C4A8',  // Pale wood / parchment
    
    // Warm grays (muted, nostalgic)
    gray1:   '#6B5D5D',  // Dark warm gray
    gray2:   '#8B7D7D',  // Medium warm gray
    gray3:   '#A09090',  // Light warm gray
    
    // Cream/white (highlights, light sources)
    cream1:  '#F5E6D3',  // Warm cream
    cream2:  '#FFF8DC',  // Cornsilk
    cream3:  '#FFFACD',  // Lemon chiffon
    
    // Accent red (coffee, warmth, love)
    red1:    '#8B475D',  // Muted burgundy
    red2:    '#A05A6B',  // Soft rose
    
    // Cool accent (ceramic, cooling elements, sky)
    blue1:   '#6B8CA0',  // Muted steel blue
    blue2:   '#8BA8B8',  // Light powder blue
    
    // Green accent (plants, freshness, nature)
    green1:  '#7A9B76',  // Sage green
    green2:  '#9DB89A',  // Light sage
    
    // ── Atmospheric Colors (Phase 1 Foundation) ─────────────────
    // Warm light sources
    warmGlow:   '#FFB366',  // Soft amber glow (candles, warm light)
    lampLight:  '#FFD699',  // Warm pendant lamp glow
    neonPink:   '#FF6EC7',  // Neon sign pink
    neonBlue:   '#4FC3F7',  // Neon sign blue
    
    // Shadow tones (for depth - hue-shifted cooler)
    shadow1:    '#3D2B1F',  // Deep brown shadow (hue-shifted cooler)
    shadow2:    '#4A3728',  // Medium shadow
    shadow3:    '#5C4033',  // Light shadow (warmer highlight)
    
    // Material tones (ceramic, metal, glass)
    ceramic:    '#F5F0E8',  // Coffee cup white (no pure white)
    metal:      '#808080',  // Coffee machine steel
    glass:      'rgba(200,220,240,0.3)',  // Window glass tint
    
    // Nature/plant tones
    plantGreen: '#7A9B76',  // Sage green (matches green1)
    plantDark:  '#5A7B56',  // Dark leaf green
    plantLight: '#9DB89A',  // Light leaf green (matches green2)
    
    // Food/pastry tones
    pastryGold: '#E8C87A',  // Croissant golden
    pastryBrown:'#C49A6C',  // Bread brown
    pastryDark: '#A0724A',  // Crust dark
  };

  // ── Extended Palette (derived shades for depth) ─────────────
  const EXTENDED = {};
  
  // Generate shade variants programmatically
  function generateShades() {
    const baseColors = Object.values(PALETTE);
    
    // Create 3 shade levels for each base color (darker, base, lighter)
    baseColors.forEach(hex => {
      const r = parseInt(hex.slice(1,3), 16);
      const g = parseInt(hex.slice(3,5), 16);
      const b = parseInt(hex.slice(5,7), 16);
      
      // Darker (shadow)
      EXTENDED[hex + '_dark'] = '#' + [
        Math.max(0, Math.floor(r * 0.7)),
        Math.max(0, Math.floor(g * 0.7)),
        Math.max(0, Math.floor(b * 0.7))
      ].map(v => v.toString(16).padStart(2,'0')).join('');
      
      // Lighter (highlight)
      EXTENDED[hex + '_light'] = '#' + [
        Math.min(255, Math.floor(r + (255 - r) * 0.3)),
        Math.min(255, Math.floor(g + (255 - g) * 0.3)),
        Math.min(255, Math.floor(b + (255 - b) * 0.3))
      ].map(v => v.toString(16).padStart(2,'0')).join('');
    });
  }
  
  generateShades();

  // ── Skin Tones (derived from warm palette) ──────────────────
  const SKIN_TONES = {
    light:  '#FDDCB5',
    medium: '#E8C8A0',
    dark:   '#C4A080',
  };

  // ── Time-of-Day Color Presets (Enhanced 5-stage) ──────────────
  const TIME_PRESETS = {
    dawn: {
      sky: ['#2C3E50', '#34495E', '#5D6D7E'],
      ambient: '#8B7D7D',
      warmth: 0.3,
      brightness: 0.5,
      lightIntensity: 0.4,
      shadowTint: '#3D2B1F',  // Cooler shadows at dawn
      highlightTint: '#FFD699',  // Warmer highlights
    },
    morning: {
      sky: ['#B8D4E8', '#D4E8F0', '#E8F4FF'],
      ambient: '#FFF8DC',
      warmth: 0.8,
      brightness: 0.9,
      lightIntensity: 0.6,
      shadowTint: '#4A3728',  // Medium shadows
      highlightTint: '#FFB366',  // Warm glow
    },
    afternoon: {
      sky: ['#87CEEB', '#B0E0F0', '#D6F0FF'],
      ambient: '#FFFACD',
      warmth: 0.9,
      brightness: 1.0,
      lightIntensity: 0.8,
      shadowTint: '#5C4033',  // Lighter shadows
      highlightTint: '#FFD699',  // Lamp light
    },
    evening: {
      sky: ['#FF6B35', '#FF9966', '#FFD4A0'],
      ambient: '#FFD700',
      warmth: 1.0,
      brightness: 0.7,
      lightIntensity: 1.0,
      shadowTint: '#4A3728',  // Deep shadows for contrast
      highlightTint: '#FFB366',  // Strong warm glow
    },
    night: {
      sky: ['#0D1B2A', '#1B2838', '#2C3E50'],
      ambient: '#483D8B',
      warmth: 0.4,
      brightness: 0.3,
      lightIntensity: 1.2,
      shadowTint: '#3D2B1F',  // Deep shadows
      highlightTint: '#FFB366',  // Warm light sources stand out
    },
  };

  // ── Utility Functions ────────────────────────────────────────
  
  /**
   * Get time-of-day preset based on t value (0-1)
   */
  function getTimePresetByValue(t) {
    if (t < 0.1) return TIME_PRESETS.dawn;
    if (t < 0.3) return TIME_PRESETS.morning;
    if (t < 0.5) return TIME_PRESETS.afternoon;
    if (t < 0.7) return TIME_PRESETS.evening;
    return TIME_PRESETS.night;
  }
  
  /**
   * Convert hex to RGB components
   */
  function hexToRgb(hex) {
    const r = parseInt(hex.slice(1,3), 16);
    const g = parseInt(hex.slice(3,5), 16);
    const b = parseInt(hex.slice(5,7), 16);
    return { r, g, b };
  }
  
  /**
   * Convert RGB to hex string
   */
  function rgbToHex(r, g, b) {
    return '#' + [r, g, b].map(v => 
      Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')
    ).join('');
  }
  
  /**
   * Lerp between two hex colors
   */
  function lerpColor(hex1, hex2, t) {
    const c1 = hexToRgb(hex1);
    const c2 = hexToRgb(hex2);
    return rgbToHex(
      c1.r + (c2.r - c1.r) * t,
      c1.g + (c2.g - c1.g) * t,
      c1.b + (c2.b - c1.b) * t
    );
  }
  
  /**
   * Apply warmth shift to a color (toward warm orange)
   */
  function applyWarmth(hex, warmth) {
    const { r, g, b } = hexToRgb(hex);
    const warmR = Math.min(255, r + (255 - r) * warmth * 0.1);
    const warmG = Math.min(255, g + warmth * 0.05);
    const warmB = Math.max(0, b - warmth * 0.1);
    return rgbToHex(warmR, warmG, warmB);
  }
  
  /**
   * Get color by key from palette or extended
   */
  function getColor(key) {
    return PALETTE[key] || EXTENDED[key] || SKIN_TONES[key] || '#FF00FF';
  }
  
  /**
   * Get time-of-day preset by name
   */
  function getTimePreset(preset) {
    return TIME_PRESETS[preset] || TIME_PRESETS.afternoon;
  }
  
  /**
   * Apply hue shift to a color (cooler shadows, warmer highlights)
   * @param {string} hex - Base color
   * @param {number} shift - Positive = warmer, negative = cooler
   */
  function hueShift(hex, shift) {
    const { r, g, b } = hexToRgb(hex);
    // Shift toward warm (increase red, decrease blue) or cool (decrease red, increase blue)
    const shiftR = Math.max(0, Math.min(255, r + shift * 10));
    const shiftG = Math.max(0, Math.min(255, g + shift * 5));
    const shiftB = Math.max(0, Math.min(255, b - shift * 10));
    return rgbToHex(shiftR, shiftG, shiftB);
  }

  // ── Phase 4: Color Grading System ─────────────────────────────
  
  /**
   * Seasonal color themes
   */
  const SEASONAL_THEMES = {
    spring: {
      name: 'Spring',
      emoji: '🌸',
      primaryShift: { r: 10, g: -5, b: 5 },  // Warmer with pink tint
      saturation: 1.1,
      brightness: 1.05,
      accentColors: ['#FFB7C5', '#98FB98', '#FFE4E1'],
      description: 'Fresh, blooming atmosphere'
    },
    summer: {
      name: 'Summer',
      emoji: '☀️',
      primaryShift: { r: 15, g: 10, b: -10 },  // Warm golden
      saturation: 1.2,
      brightness: 1.1,
      accentColors: ['#FFD700', '#FFA500', '#87CEEB'],
      description: 'Bright, vibrant summer vibes'
    },
    autumn: {
      name: 'Autumn',
      emoji: '🍂',
      primaryShift: { r: 20, g: 5, b: -15 },  // Warm orange/brown
      saturation: 0.9,
      brightness: 0.95,
      accentColors: ['#FF8C00', '#D2691E', '#8B4513'],
      description: 'Cozy, warm autumn tones'
    },
    winter: {
      name: 'Winter',
      emoji: '❄️',
      primaryShift: { r: -5, g: 0, b: 15 },  // Cool blue tint
      saturation: 0.8,
      brightness: 0.9,
      accentColors: ['#E0FFFF', '#B0E0E6', '#4682B4'],
      description: 'Cool, serene winter palette'
    }
  };
  
  /**
   * Mood-based color grading presets
   */
  const MOOD_PRESETS = {
    cozy: {
      name: 'Cozy',
      warmth: 1.2,
      saturation: 0.9,
      brightness: 0.85,
      contrast: 1.1,
      description: 'Warm, intimate cafe feeling'
    },
    energetic: {
      name: 'Energetic',
      warmth: 0.8,
      saturation: 1.3,
      brightness: 1.1,
      contrast: 1.2,
      description: 'Bright, lively atmosphere'
    },
    calm: {
      name: 'Calm',
      warmth: 1.0,
      saturation: 0.7,
      brightness: 0.9,
      contrast: 0.9,
      description: 'Soft, relaxing mood'
    },
    dramatic: {
      name: 'Dramatic',
      warmth: 0.6,
      saturation: 1.1,
      brightness: 0.7,
      contrast: 1.4,
      description: 'High contrast, moody lighting'
    }
  };
  
  /**
   * Apply color grading based on multiple factors
   */
  function applyColorGrading(baseColor, options = {}) {
    const {
      timeOfDay = 'afternoon',
      season = 'spring',
      mood = 'cozy',
      weather = 'clear',
      intensity = 1.0
    } = options;
    
    let result = baseColor;
    
    // Apply time-of-day grading
    const timePreset = TIME_PRESETS[timeOfDay] || TIME_PRESETS.afternoon;
    result = applyWarmth(result, timePreset.warmth * intensity);
    
    // Apply seasonal theme
    const seasonTheme = SEASONAL_THEMES[season];
    if (seasonTheme) {
      const { r, g, b } = hexToRgb(result);
      const shifted = rgbToHex(
        Math.max(0, Math.min(255, r + seasonTheme.primaryShift.r * intensity)),
        Math.max(0, Math.min(255, g + seasonTheme.primaryShift.g * intensity)),
        Math.max(0, Math.min(255, b + seasonTheme.primaryShift.b * intensity))
      );
      result = shifted;
    }
    
    // Apply mood grading
    const moodPreset = MOOD_PRESETS[mood];
    if (moodPreset) {
      result = applyWarmth(result, (moodPreset.warmth - 1) * intensity);
      // Adjust saturation would require HSL conversion - simplified here
    }
    
    return result;
  }
  
  /**
   * Get seasonal theme by name
   */
  function getSeasonalTheme(season) {
    return SEASONAL_THEMES[season] || SEASONAL_THEMES.spring;
  }
  
  /**
   * Get mood preset by name
   */
  function getMoodPreset(mood) {
    return MOOD_PRESETS[mood] || MOOD_PRESETS.cozy;
  }
  
  /**
   * Get all seasonal themes
   */
  function getAllSeasonalThemes() {
    return { ...SEASONAL_THEMES };
  }
  
  /**
   * Get all mood presets
   */
  function getAllMoodPresets() {
    return { ...MOOD_PRESETS };
  }

  // ── Public API ──────────────────────────────────────────────
  window.palette = {
    // Base colors
    PALETTE,
    EXTENDED,
    SKIN_TONES,
    TIME_PRESETS,
    
    // Phase 4: Color grading
    SEASONAL_THEMES,
    MOOD_PRESETS,
    
    // Utility functions
    hexToRgb,
    rgbToHex,
    lerpColor,
    applyWarmth,
    getColor,
    getTimePreset,
    getTimePresetByValue,
    hueShift,
    
    // Phase 4: Color grading API
    applyColorGrading,
    getSeasonalTheme,
    getMoodPreset,
    getAllSeasonalThemes,
    getAllMoodPresets
  };

  console.log('🎨 Phase 4 palette system loaded:', Object.keys(PALETTE).length, 'base colors,', 
              Object.keys(SEASONAL_THEMES).length, 'seasonal themes,',
              Object.keys(MOOD_PRESETS).length, 'mood presets');

})();