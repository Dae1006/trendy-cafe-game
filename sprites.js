/**
 * sprites.js - Phase 3: Character Animation, Clothing & Expression System
 * 
 * Enhanced character system with:
 * - 4 animation states: idle, walk, sit, drink
 * - Smooth transitions between states
 * - Clothing variety: base, outer, accessories
 * - Expression system: happy, neutral, sad, surprised, sleepy
 * - Secondary motion: hair, clothing sway
 * 
 * Backward compatible with existing API.
 */

(function() {
  "use strict";

  // ── Palette Reference ────────────────────────────────────────
  const P = window.palette || {
    PALETTE: {
      brown1: '#8B6F47', brown2: '#A0826D', brown3: '#C4A882', brown4: '#D4C4A8',
      gray1: '#6B5D5D', gray2: '#8B7D7D', gray3: '#A09090',
      cream1: '#F5E6D3', cream2: '#FFF8DC', cream3: '#FFFACD',
      red1: '#8B475D', red2: '#A05A6B',
      blue1: '#6B8CA0', blue2: '#8BA8B8',
      green1: '#7A9B76', green2: '#9DB89A',
    }
  };

  // ── Expression System ────────────────────────────────────────
  const EXPRESSIONS = {
    happy: {
      eyes: 'open',
      mouth: 'smile',
      blush: true,
      eyebrowRaise: 0
    },
    neutral: {
      eyes: 'open',
      mouth: 'line',
      blush: false,
      eyebrowRaise: 0
    },
    sad: {
      eyes: 'squint',
      mouth: 'frown',
      blush: false,
      eyebrowRaise: -1
    },
    surprised: {
      eyes: 'wide',
      mouth: 'o',
      blush: false,
      eyebrowRaise: 2
    },
    sleepy: {
      eyes: 'closed',
      mouth: 'line',
      blush: false,
      eyebrowRaise: -0.5
    },
    // Extended expressions for variety
    excited: {
      eyes: 'wide',
      mouth: 'open_smile',
      blush: true,
      eyebrowRaise: 1
    },
    thoughtful: {
      eyes: 'half',
      mouth: 'line',
      blush: false,
      eyebrowRaise: 0.5
    },
    curious: {
      eyes: 'open',
      mouth: 'small_o',
      blush: false,
      eyebrowRaise: 1
    }
  };

  // ── Clothing Style Definitions ───────────────────────────────
  const CLOTHING_STYLES = {
    casual: {
      tops: ['#E8C87A', '#FFD700', '#F5E6D3', '#87CEEB'],
      bottoms: ['#5C6B7A', '#3B3B3F', '#4A4A4A'],
      accessories: []
    },
    business: {
      tops: ['#2C5F7C', '#1565C0', '#4A4A4A', '#1A1A2E'],
      bottoms: ['#3B3B3F', '#2C2C2C', '#0f0f1e'],
      accessories: ['tie', 'briefcase']
    },
    cozy: {
      tops: ['#8B475D', '#A05A6B', '#7A9B76', '#6F4E37'],
      bottoms: ['#5C4033', '#654321', '#8B6F47'],
      accessories: ['scarf']
    },
    trendy: {
      tops: ['#FF1493', '#9370DB', '#00FF7F', '#FF6347'],
      bottoms: ['#4B0082', '#2F4F4F', '#000080'],
      accessories: ['glasses', 'hat']
    },
    seasonal_summer: {
      tops: ['#FFD700', '#FF6347', '#87CEEB', '#98FB98'],
      bottoms: ['#F5F5DC', '#E0E0E0', '#B0E0E6'],
      accessories: ['sun_hat']
    },
    seasonal_winter: {
      tops: ['#8B0000', '#2F4F4F', '#483D8B', '#800080'],
      bottoms: ['#2F2F2F', '#1C1C1C', '#363636'],
      accessories: ['scarf', 'beanie']
    }
  };

  // ── Animation State Definitions ──────────────────────────────
  const ANIMATION_STATES = {
    idle: {
      frames: 4,
      speed: 1.0,
      loop: true,
      description: 'Breathing motion, blinking'
    },
    walk: {
      frames: 6,
      speed: 1.5,
      loop: true,
      description: 'Bobbing, arm swing, leg movement'
    },
    sit: {
      frames: 2,
      speed: 0.5,
      loop: true,
      description: 'Settling animation, relaxed posture'
    },
    drink: {
      frames: 3,
      speed: 1.0,
      loop: false,
      description: 'Hand to mouth, satisfaction'
    },
    work: {
      frames: 6,
      speed: 1.2,
      loop: true,
      description: 'Working animation for barista'
    },
    interact: {
      frames: 3,
      speed: 1.0,
      loop: true,
      description: 'Reaching gesture'
    }
  };

  // ── Character Definitions ────────────────────────────────────
  const CHARACTER_TYPES = {
    barista: {
      width: 8,
      height: 16,
      headSize: 6,
      bodySize: 8,
      colors: {
        skin: P.SKIN_TONES?.light || '#FDDCB5',
        shirt: '#2C5F7C',
        pants: '#3B3B3F',
        hair: '#3B2F1B',
        apron: P.PALETTE.cream1 || '#F5F0E8',
        accent: P.PALETTE.brown1 || '#8B6F47',
      },
      animations: ['idle', 'work', 'walk', 'interact'],
      framesPerAnimation: { idle: 4, work: 6, walk: 4, interact: 3 },
      features: {
        hairStyle: 'short',
        hasApron: true,
        hasNameTag: true,
        expression: 'neutral',
        clothingStyle: 'business',
      }
    },
    business_person: {
      width: 6,
      height: 14,
      headSize: 5,
      bodySize: 7,
      colors: {
        hair: '#2C2C2C',
        shirt: '#1a1a2e',
        skin: P.SKIN_TONES?.medium || '#E8C8A0',
        pants: '#0f0f1e',
        accent: '#C0C0C0',
        tie: '#8B0000',
      },
      animations: ['idle', 'walk', 'sit', 'drink'],
      framesPerAnimation: { idle: 4, walk: 6, sit: 2, drink: 3 },
      features: {
        hairStyle: 'slicked',
        hasGlasses: false,
        hasBriefcase: true,
        expression: 'neutral',
        posture: 'upright',
        clothingStyle: 'business',
      }
    },
    student: {
      width: 6,
      height: 12,
      headSize: 5,
      bodySize: 6,
      colors: {
        hair: '#8B4513',
        shirt: '#4169E1',
        skin: P.SKIN_TONES?.light || '#FDDCB5',
        pants: '#2F4F4F',
        accent: '#FFD700',
        backpack: '#8B4513',
      },
      animations: ['idle', 'walk', 'sit', 'drink'],
      framesPerAnimation: { idle: 4, walk: 6, sit: 2, drink: 3 },
      features: {
        hairStyle: 'messy',
        hasGlasses: false,
        hasBackpack: true,
        expression: 'happy',
        posture: 'relaxed',
        clothingStyle: 'casual',
      }
    },
    elderly: {
      width: 6,
      height: 13,
      headSize: 5,
      bodySize: 6,
      colors: {
        hair: '#C0C0C0',
        shirt: '#8B7D7D',
        skin: P.SKIN_TONES?.light || '#FDDCB5',
        pants: '#6B5D5D',
        accent: '#D4C4A8',
        cane: '#8B4513',
      },
      animations: ['idle', 'walk', 'sit', 'drink'],
      framesPerAnimation: { idle: 4, walk: 6, sit: 2, drink: 4 },
      features: {
        hairStyle: 'thin',
        hasGlasses: true,
        hasCane: true,
        expression: 'happy',
        posture: 'slightly_hunched',
        clothingStyle: 'cozy',
      }
    },
    child: {
      width: 5,
      height: 10,
      headSize: 6,
      bodySize: 4,
      colors: {
        hair: '#FFD700',
        shirt: '#FF6347',
        skin: P.SKIN_TONES?.light || '#FDDCB5',
        pants: '#4169E1',
        accent: '#FF69B4',
      },
      animations: ['idle', 'walk', 'sit', 'drink'],
      framesPerAnimation: { idle: 4, walk: 4, sit: 2, drink: 3 },
      features: {
        hairStyle: 'pigtails',
        hasGlasses: false,
        expression: 'excited',
        posture: 'bouncy',
        clothingStyle: 'casual',
      }
    },
    hipster: {
      width: 6,
      height: 13,
      headSize: 5,
      bodySize: 6,
      colors: {
        hair: '#6F4E37',
        shirt: '#556B2F',
        skin: P.SKIN_TONES?.medium || '#E8C8A0',
        pants: '#2F4F4F',
        accent: '#DAA520',
        beard: '#6F4E37',
      },
      animations: ['idle', 'walk', 'sit', 'drink'],
      framesPerAnimation: { idle: 4, walk: 6, sit: 2, drink: 3 },
      features: {
        hairStyle: 'man_bun',
        hasGlasses: true,
        hasBeard: true,
        expression: 'thoughtful',
        posture: 'casual',
        clothingStyle: 'trendy',
      }
    },
    tourist: {
      width: 6,
      height: 12,
      headSize: 5,
      bodySize: 6,
      colors: {
        hair: '#DAA520',
        shirt: '#FF6347',
        skin: P.SKIN_TONES?.light || '#FDDCB5',
        pants: '#F5F5DC',
        accent: '#00CED1',
        camera: '#2F4F4F',
      },
      animations: ['idle', 'walk', 'sit', 'drink'],
      framesPerAnimation: { idle: 4, walk: 6, sit: 2, drink: 3 },
      features: {
        hairStyle: 'sun_hat',
        hasGlasses: false,
        hasCamera: true,
        expression: 'curious',
        posture: 'energetic',
        clothingStyle: 'seasonal_summer',
      }
    },
    artist: {
      width: 6,
      height: 13,
      headSize: 5,
      bodySize: 6,
      colors: {
        hair: '#9370DB',
        shirt: '#FF1493',
        skin: P.SKIN_TONES?.dark || '#C4A080',
        pants: '#4B0082',
        accent: '#00FF7F',
        paint_splotch: '#FF4500',
      },
      animations: ['idle', 'walk', 'sit', 'drink'],
      framesPerAnimation: { idle: 4, walk: 6, sit: 2, drink: 3 },
      features: {
        hairStyle: 'dyed',
        hasGlasses: false,
        hasPaintSplotches: true,
        expression: 'thoughtful',
        posture: 'relaxed',
        clothingStyle: 'trendy',
      }
    },
    // Legacy customers for backward compatibility
    customer1: {
      width: 6, height: 12, headSize: 5, bodySize: 6,
      colors: { hair: '#E8C87A', shirt: '#D32F2F', skin: P.SKIN_TONES?.light || '#FDDCB5', pants: '#5C6B7A', accent: P.PALETTE.red1 || '#8B475D' },
      animations: ['sit', 'idle', 'drink', 'walk'],
      framesPerAnimation: { sit: 2, idle: 4, drink: 3, walk: 6 },
      features: { hairStyle: 'long', hasGlasses: false, expression: 'happy', clothingStyle: 'casual' }
    },
    customer2: {
      width: 6, height: 12, headSize: 5, bodySize: 6,
      colors: { hair: '#5C4033', shirt: '#1565C0', skin: P.SKIN_TONES?.medium || '#E8C8A0', pants: '#333333', accent: P.PALETTE.blue1 || '#6B8CA0' },
      animations: ['sit', 'idle', 'drink', 'walk'],
      framesPerAnimation: { sit: 2, idle: 4, drink: 3, walk: 6 },
      features: { hairStyle: 'short', hasGlasses: true, expression: 'neutral', clothingStyle: 'business' }
    },
    customer3: {
      width: 6, height: 12, headSize: 5, bodySize: 6,
      colors: { hair: '#DAA520', shirt: '#2E7D32', skin: P.SKIN_TONES?.light || '#FDDCB5', pants: '#4A4A4A', accent: P.PALETTE.green1 || '#7A9B76' },
      animations: ['sit', 'idle', 'drink', 'walk'],
      framesPerAnimation: { sit: 2, idle: 4, drink: 3, walk: 6 },
      features: { hairStyle: 'curly', hasGlasses: false, expression: 'surprised', clothingStyle: 'casual' }
    },
    customer4: {
      width: 6, height: 12, headSize: 5, bodySize: 6,
      colors: { hair: '#6F4E37', shirt: '#9C27B0', skin: P.SKIN_TONES?.dark || '#C4A080', pants: '#2C2C2C', accent: P.PALETTE.red2 || '#A05A6B' },
      animations: ['sit', 'idle', 'drink', 'walk'],
      framesPerAnimation: { sit: 2, idle: 4, drink: 3, walk: 6 },
      features: { hairStyle: 'bun', hasGlasses: false, expression: 'happy', clothingStyle: 'cozy' }
    },
    customer5: {
      width: 6, height: 12, headSize: 6, bodySize: 5,
      colors: { hair: '#FFB6C1', shirt: '#FFD700', skin: P.SKIN_TONES?.light || '#FDDCB5', pants: '#4169E1', accent: P.PALETTE.cream2 || '#FFF8DC' },
      animations: ['sit', 'idle', 'drink', 'walk'],
      framesPerAnimation: { sit: 2, idle: 4, drink: 3, walk: 6 },
      features: { hairStyle: 'pigtails', hasGlasses: false, expression: 'happy', clothingStyle: 'casual' }
    }
  };

  // ── Texture Cache ───────────────────────────────────────────
  const textureCache = new Map();
  const animationCache = new Map();

  // ── Sprite Drawing Helpers ──────────────────────────────────
  
  function drawPixelRect(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }

  function drawHair(ctx, x, y, width, style, color) {
    switch(style) {
      case 'short':
        drawPixelRect(ctx, x, y, width, 2, color);
        drawPixelRect(ctx, x-1, y+1, width+2, 1, color);
        break;
      case 'long':
        drawPixelRect(ctx, x-1, y, width+2, 3, color);
        drawPixelRect(ctx, x-1, y+2, 2, 4, color);
        drawPixelRect(ctx, x+width-1, y+2, 2, 4, color);
        break;
      case 'curly':
        drawPixelRect(ctx, x, y-1, width, 3, color);
        drawPixelRect(ctx, x-1, y, 1, 2, color);
        drawPixelRect(ctx, x+width, y, 1, 2, color);
        break;
      case 'bun':
        drawPixelRect(ctx, x, y, width, 2, color);
        drawPixelRect(ctx, x+Math.floor(width/2)-1, y-2, 3, 3, color);
        break;
      case 'pigtails':
        drawPixelRect(ctx, x, y, width, 2, color);
        drawPixelRect(ctx, x-2, y+1, 2, 3, color);
        drawPixelRect(ctx, x+width, y+1, 2, 3, color);
        break;
      case 'slicked':
        drawPixelRect(ctx, x, y, width, 2, color);
        drawPixelRect(ctx, x, y+1, width, 1, shadeColor(color, -20));
        break;
      case 'messy':
        drawPixelRect(ctx, x-1, y, width+2, 2, color);
        drawPixelRect(ctx, x, y-1, 2, 1, color);
        drawPixelRect(ctx, x+width-2, y-1, 2, 1, color);
        break;
      case 'thin':
        drawPixelRect(ctx, x+1, y, width-2, 2, color);
        break;
      case 'man_bun':
        drawPixelRect(ctx, x, y, width, 2, color);
        drawPixelRect(ctx, x+Math.floor(width/2)-1, y-3, 3, 4, color);
        break;
      case 'dyed':
        drawPixelRect(ctx, x, y, width, 2, color);
        drawPixelRect(ctx, x-1, y+1, width+2, 1, shadeColor(color, 30));
        break;
      case 'sun_hat':
        // Hat instead of hair
        drawPixelRect(ctx, x-2, y-1, width+4, 2, '#DAA520');
        drawPixelRect(ctx, x-1, y-3, width+2, 3, '#DAA520');
        break;
      default:
        drawPixelRect(ctx, x, y, width, 2, color);
    }
  }

  function shadeColor(hex, amt) {
    const r=parseInt(hex.slice(1,3),16),g=parseInt(hex.slice(3,5),16),b=parseInt(hex.slice(5,7),16);
    return "#"+[Math.max(0,Math.min(255,r+amt)),Math.max(0,Math.min(255,g+amt)),Math.max(0,Math.min(255,b+amt))].map(v=>v.toString(16).padStart(2,'0')).join('');
  }

  function drawFace(ctx, x, y, width, height, expression, skinColor) {
    // Face base
    drawPixelRect(ctx, x, y, width, height, skinColor);
    
    const expr = EXPRESSIONS[expression] || EXPRESSIONS.neutral;
    const eyeY = y + Math.floor(height * 0.4);
    const eyeColor = '#2C2C2C';
    
    // Eyebrows (Phase 3: expression-based)
    if (expr.eyebrowRaise !== 0) {
      drawPixelRect(ctx, x+1, eyeY-1+expr.eyebrowRaise, 1, 1, eyeColor);
      drawPixelRect(ctx, x+width-2, eyeY-1+expr.eyebrowRaise, 1, 1, eyeColor);
    }
    
    // Eyes based on expression
    switch(expr.eyes) {
      case 'open':
        drawPixelRect(ctx, x+1, eyeY, 1, 1, eyeColor);
        drawPixelRect(ctx, x+width-2, eyeY, 1, 1, eyeColor);
        break;
      case 'wide':
        drawPixelRect(ctx, x+1, eyeY-1, 2, 2, eyeColor);
        drawPixelRect(ctx, x+width-3, eyeY-1, 2, 2, eyeColor);
        break;
      case 'squint':
        drawPixelRect(ctx, x+1, eyeY, 2, 1, eyeColor);
        drawPixelRect(ctx, x+width-3, eyeY, 2, 1, eyeColor);
        break;
      case 'closed':
        drawPixelRect(ctx, x+1, eyeY, 1, 1, '#666666');
        drawPixelRect(ctx, x+width-2, eyeY, 1, 1, '#666666');
        break;
      case 'half':
        drawPixelRect(ctx, x+1, eyeY, 1, 1, eyeColor);
        drawPixelRect(ctx, x+width-2, eyeY, 1, 1, eyeColor);
        drawPixelRect(ctx, x+1, eyeY+1, 1, 1, '#666666');
        drawPixelRect(ctx, x+width-2, eyeY+1, 1, 1, '#666666');
        break;
      default:
        drawPixelRect(ctx, x+1, eyeY, 1, 1, eyeColor);
        drawPixelRect(ctx, x+width-2, eyeY, 1, 1, eyeColor);
    }
    
    // Mouth based on expression
    const mouthY = eyeY + 2;
    switch(expr.mouth) {
      case 'smile':
        drawPixelRect(ctx, x+Math.floor(width/2)-1, mouthY, 3, 1, '#C89070');
        break;
      case 'line':
        drawPixelRect(ctx, x+Math.floor(width/2)-1, mouthY, 2, 1, '#C89070');
        break;
      case 'frown':
        drawPixelRect(ctx, x+Math.floor(width/2)-1, mouthY, 3, 1, '#A07050');
        drawPixelRect(ctx, x+Math.floor(width/2), mouthY-1, 1, 1, '#A07050');
        break;
      case 'o':
        drawPixelRect(ctx, x+Math.floor(width/2)-1, mouthY, 2, 2, '#C89070');
        break;
      case 'open_smile':
        drawPixelRect(ctx, x+Math.floor(width/2)-1, mouthY, 3, 2, '#C89070');
        drawPixelRect(ctx, x+Math.floor(width/2), mouthY+1, 1, 1, '#FFB6C1');
        break;
      case 'small_o':
        drawPixelRect(ctx, x+Math.floor(width/2), mouthY, 1, 1, '#C89070');
        break;
      default:
        drawPixelRect(ctx, x+Math.floor(width/2)-1, mouthY, 2, 1, '#C89070');
    }
    
    // Blush effect
    if (expr.blush) {
      drawPixelRect(ctx, x, mouthY-1, 1, 1, 'rgba(255,180,180,0.3)');
      drawPixelRect(ctx, x+width-1, mouthY-1, 1, 1, 'rgba(255,180,180,0.3)');
    }
  }

  function drawBody(ctx, x, y, width, height, shirtColor, pantsColor, hasApron, clothingStyle) {
    // Body/torso
    drawPixelRect(ctx, x, y, width, height, shirtColor);
    
    // Clothing style variations
    if (clothingStyle === 'business') {
      // Suit jacket lapels
      drawPixelRect(ctx, x, y, 1, height, shadeColor(shirtColor, -30));
      drawPixelRect(ctx, x+width-1, y, 1, height, shadeColor(shirtColor, -30));
    } else if (clothingStyle === 'cozy') {
      // Sweater texture
      for (let row = 0; row < height; row += 2) {
        drawPixelRect(ctx, x+1, y+row, width-2, 1, shadeColor(shirtColor, 10));
      }
    }
    
    // Apron overlay
    if (hasApron) {
      const apronColor = '#F5F0E8';
      drawPixelRect(ctx, x+1, y+1, width-2, height-2, apronColor);
      drawPixelRect(ctx, x+Math.floor(width/2)-1, y+Math.floor(height/2), 2, 2, '#FFF8E1');
    }
    
    // Pants (lower portion)
    drawPixelRect(ctx, x, y+height, width, 3, pantsColor);
  }

  function drawArms(ctx, x, y, width, skinColor, armSwing) {
    // Left arm
    drawPixelRect(ctx, x-2, y+2+armSwing, 2, 4, skinColor);
    // Right arm  
    drawPixelRect(ctx, x+width, y+2-armSwing, 2, 4, skinColor);
  }

  function drawAccessories(ctx, x, y, width, height, features, colors) {
    // Glasses
    if (features.hasGlasses) {
      drawPixelRect(ctx, x-1, y+2, width+2, 1, '#333333');
      drawPixelRect(ctx, x, y+2, 1, 1, '#87CEEB');
      drawPixelRect(ctx, x+width-1, y+2, 1, 1, '#87CEEB');
    }
    
    // Beard
    if (features.hasBeard && colors.beard) {
      drawPixelRect(ctx, x+1, y+4, width-2, 2, colors.beard);
    }
    
    // Tie (business style)
    if (colors.tie) {
      drawPixelRect(ctx, x+Math.floor(width/2), y+6, 1, 4, colors.tie);
    }
    
    // Scarf (cozy style)
    if (features.clothingStyle === 'cozy') {
      drawPixelRect(ctx, x-1, y+5, width+2, 2, colors.accent);
    }
    
    // Name tag (barista)
    if (features.hasNameTag) {
      drawPixelRect(ctx, x+Math.floor(width/2)-1, y+8, 3, 2, '#FFF8E1');
    }
  }

  // ── Character Frame Generator ────────────────────────────────
  
  function generateCharacterFrame(charType, frameIndex, animation, totalFrames) {
    const def = CHARACTER_TYPES[charType];
    if (!def) return null;
    
    const canvas = document.createElement('canvas');
    canvas.width = def.width;
    canvas.height = def.height;
    const ctx = canvas.getContext('2d');
    
    const { width, height, headSize, bodySize, colors, features } = def;
    const clothingStyle = features.clothingStyle || 'casual';
    
    // Animation offsets
    let breatheOffset = 0;
    let armSwing = 0;
    let headBob = 0;
    let bodySquash = 1;
    let secondaryMotion = 0;
    let legSwing = 0;
    
    const phase = (frameIndex / totalFrames) * Math.PI * 2;
    
    if (animation === 'idle') {
      breatheOffset = Math.sin(phase) * 0.5;
      headBob = breatheOffset * 0.3;
      secondaryMotion = Math.sin(phase * 0.5) * 0.3;
      bodySquash = 1 + Math.sin(phase) * 0.02;
    } else if (animation === 'walk') {
      headBob = Math.sin(phase) * 1;
      armSwing = Math.sin(phase) * 2;
      secondaryMotion = Math.sin(phase * 2) * 0.5;
      bodySquash = 1 + Math.abs(Math.sin(phase)) * 0.03;
      legSwing = Math.sin(phase) * 1.5;
    } else if (animation === 'work') {
      armSwing = Math.sin(phase) * 3;
      breatheOffset = Math.sin(phase * 2) * 0.3;
      secondaryMotion = Math.sin(phase) * 0.4;
    } else if (animation === 'sit') {
      breatheOffset = Math.sin(phase) * 0.3;
      headBob = breatheOffset * 0.2;
      bodySquash = 1.02;
    } else if (animation === 'drink') {
      headBob = Math.sin(phase) * 0.5;
      breatheOffset = Math.sin(phase * 0.5) * 0.2;
      secondaryMotion = Math.sin(phase) * 0.2;
      armSwing = Math.sin(phase) * 1;  // Hand to mouth motion
    } else if (animation === 'interact') {
      armSwing = Math.sin(phase) * 4;
      headBob = Math.sin(phase * 0.5) * 0.5;
      bodySquash = 1 + Math.sin(phase) * 0.04;
    }
    
    const baseY = Math.round(headBob);
    const squashY = Math.round(bodySquash);
    
    // Draw hair with secondary motion
    drawHair(ctx, 1 + secondaryMotion * 0.5, baseY, width - 2, features.hairStyle, colors.hair);
    
    // Draw face with expression
    drawFace(ctx, 1, baseY + 2, width - 2, headSize - 2, features.expression, colors.skin);
    
    // Draw accessories
    drawAccessories(ctx, 1, baseY + 2, width - 2, headSize - 2, features, colors);
    
    // Draw body with clothing style
    drawBody(ctx, 1, baseY + headSize, width - 2, bodySize * squashY, colors.shirt, colors.pants, features.hasApron, clothingStyle);
    
    // Draw arms with swing
    drawArms(ctx, 1, baseY + headSize + 1, width - 2, colors.skin, armSwing);
    
    // Draw legs with walk animation
    if (animation === 'walk') {
      drawPixelRect(ctx, 1, baseY + headSize + bodySize * squashY + 3 + legSwing, 2, 3, colors.pants);
      drawPixelRect(ctx, width - 3, baseY + headSize + bodySize * squashY + 3 - legSwing, 2, 3, colors.pants);
    } else {
      drawPixelRect(ctx, 1, baseY + headSize + bodySize * squashY + 3, 2, 3, colors.pants);
      drawPixelRect(ctx, width - 3, baseY + headSize + bodySize * squashY + 3, 2, 3, colors.pants);
    }
    
    // Draw shoes
    drawPixelRect(ctx, 0, baseY + headSize + bodySize * squashY + 6, 3, 2, '#2C2C2C');
    drawPixelRect(ctx, width - 3, baseY + headSize + bodySize * squashY + 6, 3, 2, '#2C2C2C');
    
    return canvas;
  }

  // ── Sprite Sheet Generator ───────────────────────────────────
  
  function generateSpriteSheet(charType, animationName) {
    const def = CHARACTER_TYPES[charType];
    if (!def) return null;
    
    const frameCount = def.framesPerAnimation[animationName] || 4;
    const frameWidth = def.width;
    const frameHeight = def.height;
    
    const canvas = document.createElement('canvas');
    canvas.width = frameWidth * frameCount;
    canvas.height = frameHeight;
    const ctx = canvas.getContext('2d');
    
    for (let i = 0; i < frameCount; i++) {
      const frame = generateCharacterFrame(charType, i, animationName, frameCount);
      if (frame) {
        ctx.drawImage(frame, i * frameWidth, 0);
      }
    }
    
    return canvas;
  }

  // ── Animation Frame Generator ────────────────────────────────
  
  function generateAnimationFrames(charType, animationName) {
    const def = CHARACTER_TYPES[charType];
    if (!def || !def.animations.includes(animationName)) return null;
    
    const frameCount = def.framesPerAnimation[animationName] || 4;
    const frames = [];
    
    for (let i = 0; i < frameCount; i++) {
      const frame = generateCharacterFrame(charType, i, animationName, frameCount);
      if (frame && typeof PIXI !== 'undefined') {
        frames.push(PIXI.Texture.from(frame));
      }
    }
    
    return frames;
  }

  // ── Animated Sprite Creator ──────────────────────────────────
  
  function createAnimatedSprite(charType, animationName) {
    if (typeof PIXI === 'undefined') {
      console.warn('PIXI not available for animated sprite');
      return null;
    }
    
    const frames = generateAnimationFrames(charType, animationName);
    if (!frames || frames.length === 0) return null;
    
    const animatedSprite = new PIXI.AnimatedSprite(frames);
    animatedSprite.animationSpeed = 0.15;
    animatedSprite.loop = true;
    animatedSprite.play();
    
    return animatedSprite;
  }

  // ── Canvas-Based Sprite Renderer ─────────────────────────────
  
  function drawCharacterToContext(ctx, charType, x, y, scale, animationName, frameIndex, totalFrames) {
    const def = CHARACTER_TYPES[charType];
    if (!def) return;
    
    const frame = generateCharacterFrame(charType, frameIndex, animationName, totalFrames);
    if (frame) {
      ctx.drawImage(frame, x * scale, y * scale, def.width * scale, def.height * scale);
    }
  }

  // ── Get Character Definition ─────────────────────────────────
  
  function getCharacterDef(charType) {
    return CHARACTER_TYPES[charType];
  }

  // ── Register Custom Character ────────────────────────────────
  
  function registerCharacter(charType, def) {
    CHARACTER_TYPES[charType] = def;
  }

  // ── Get Available Character Types ────────────────────────────
  
  function getCharacterTypes() {
    return Object.keys(CHARACTER_TYPES);
  }

  // ── Set Character Expression ─────────────────────────────────
  
  function setCharacterExpression(charType, expression) {
    const def = CHARACTER_TYPES[charType];
    if (def && def.features) {
      def.features.expression = expression;
    }
  }

  // ── Set Character Clothing Style ─────────────────────────────
  
  function setCharacterClothingStyle(charType, styleName) {
    const def = CHARACTER_TYPES[charType];
    const style = CLOTHING_STYLES[styleName];
    if (def && style) {
      def.features.clothingStyle = styleName;
      // Update colors based on style
      if (style.tops && style.tops.length > 0) {
        def.colors.shirt = style.tops[Math.floor(Math.random() * style.tops.length)];
      }
      if (style.bottoms && style.bottoms.length > 0) {
        def.colors.pants = style.bottoms[Math.floor(Math.random() * style.bottoms.length)];
      }
    }
  }

  // ── Get Clothing Style ───────────────────────────────────────
  
  function getClothingStyle(styleName) {
    return CLOTHING_STYLES[styleName];
  }

  // ── Get All Clothing Styles ──────────────────────────────────
  
  function getAvailableClothingStyles() {
    return Object.keys(CLOTHING_STYLES);
  }

  // ── Get Expression ───────────────────────────────────────────
  
  function getExpression(expressionName) {
    return EXPRESSIONS[expressionName] || EXPRESSIONS.neutral;
  }

  // ── Get All Expressions ──────────────────────────────────────
  
  function getAvailableExpressions() {
    return Object.keys(EXPRESSIONS);
  }

  // ── Clear Cache ──────────────────────────────────────────────
  
  function clearCache() {
    textureCache.clear();
    animationCache.clear();
  }

  // ── Public API ──────────────────────────────────────────────
  window.spriteSystem = {
    // Character definitions
    CHARACTER_TYPES,
    getCharacterDef,
    registerCharacter,
    getCharacterTypes,
    
    // Sprite generation
    generateSpriteSheet,
    generateAnimationFrames,
    generateCharacterFrame,
    
    // Animated sprites (requires PIXI)
    createAnimatedSprite,
    
    // Canvas drawing
    drawCharacterToContext,
    
    // Phase 3: Expression system
    EXPRESSIONS,
    setCharacterExpression,
    getExpression,
    getAvailableExpressions,
    
    // Phase 3: Clothing system
    CLOTHING_STYLES,
    setCharacterClothingStyle,
    getClothingStyle,
    getAvailableClothingStyles,
    
    // Phase 3: Animation states
    ANIMATION_STATES,
    
    // Utilities
    clearCache,
    
    // Legacy compatibility
    getSpriteDef: getCharacterDef,
  };

  console.log('👤 Phase 3 sprite system loaded:', Object.keys(CHARACTER_TYPES).length, 'characters,', 
    Object.keys(EXPRESSIONS).length, 'expressions,', Object.keys(CLOTHING_STYLES).length, 'clothing styles');

})();