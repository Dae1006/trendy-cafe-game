/**
 * sprites.js - Character Sprite Generation and Animation System
 * 
 * Creates procedural pixel art character sprites with:
 * - Proper chibi proportions (head:body = 1:1.5)
 * - Idle animations (breathing motion)
 * - Walk cycle animations
 * - Expression system (happy, neutral, surprised)
 * - Warm palette integration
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
      }
    },
    // Week 2: Enhanced customer variants with unique appearances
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
      animations: ['idle', 'walk', 'sit', 'sip'],
      framesPerAnimation: { idle: 4, walk: 5, sit: 2, sip: 3 },
      features: {
        hairStyle: 'slicked',
        hasGlasses: false,
        hasBriefcase: true,
        expression: 'neutral',
        posture: 'upright',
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
      animations: ['idle', 'walk', 'sit', 'sip'],
      framesPerAnimation: { idle: 4, walk: 5, sit: 2, sip: 3 },
      features: {
        hairStyle: 'messy',
        hasGlasses: false,
        hasBackpack: true,
        expression: 'happy',
        posture: 'relaxed',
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
      animations: ['idle', 'walk', 'sit', 'sip'],
      framesPerAnimation: { idle: 4, walk: 6, sit: 2, sip: 4 },
      features: {
        hairStyle: 'thin',
        hasGlasses: true,
        hasCane: true,
        expression: 'warm',
        posture: 'slightly_hunched',
      }
    },
    child: {
      width: 5,
      height: 10,
      headSize: 6,  // Larger head ratio for child
      bodySize: 4,
      colors: {
        hair: '#FFD700',
        shirt: '#FF6347',
        skin: P.SKIN_TONES?.light || '#FDDCB5',
        pants: '#4169E1',
        accent: '#FF69B4',
      },
      animations: ['idle', 'walk', 'sit', 'sip'],
      framesPerAnimation: { idle: 4, walk: 4, sit: 2, sip: 3 },
      features: {
        hairStyle: 'pigtails',
        hasGlasses: false,
        expression: 'excited',
        posture: 'bouncy',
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
      animations: ['idle', 'walk', 'sit', 'sip'],
      framesPerAnimation: { idle: 4, walk: 5, sit: 2, sip: 3 },
      features: {
        hairStyle: 'man_bun',
        hasGlasses: true,
        hasBeard: true,
        expression: 'thoughtful',
        posture: 'casual',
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
      animations: ['idle', 'walk', 'sit', 'sip'],
      framesPerAnimation: { idle: 4, walk: 5, sit: 2, sip: 3 },
      features: {
        hairStyle: 'sun_hat',
        hasGlasses: false,
        hasCamera: true,
        expression: 'curious',
        posture: 'energetic',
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
      animations: ['idle', 'walk', 'sit', 'sip'],
      framesPerAnimation: { idle: 4, walk: 5, sit: 2, sip: 3 },
      features: {
        hairStyle: 'dyed',
        hasGlasses: false,
        hasPaintSplotches: true,
        expression: 'dreamy',
        posture: 'relaxed',
      }
    },
    // Keep original customers for backward compatibility
    customer1: {
      width: 6,
      height: 12,
      headSize: 5,
      bodySize: 6,
      colors: {
        hair: '#E8C87A',
        shirt: '#D32F2F',
        skin: P.SKIN_TONES?.light || '#FDDCB5',
        pants: '#5C6B7A',
        accent: P.PALETTE.red1 || '#8B475D',
      },
      animations: ['sit', 'idle', 'sip', 'walk'],
      framesPerAnimation: { sit: 2, idle: 3, sip: 4, walk: 4 },
      features: {
        hairStyle: 'long',
        hasGlasses: false,
        expression: 'happy',
      }
    },
    customer2: {
      width: 6,
      height: 12,
      headSize: 5,
      bodySize: 6,
      colors: {
        hair: '#5C4033',
        shirt: '#1565C0',
        skin: P.SKIN_TONES?.medium || '#E8C8A0',
        pants: '#333333',
        accent: P.PALETTE.blue1 || '#6B8CA0',
      },
      animations: ['sit', 'idle', 'sip', 'walk'],
      framesPerAnimation: { sit: 2, idle: 3, sip: 4, walk: 4 },
      features: {
        hairStyle: 'short',
        hasGlasses: true,
        expression: 'neutral',
      }
    },
    customer3: {
      width: 6,
      height: 12,
      headSize: 5,
      bodySize: 6,
      colors: {
        hair: '#DAA520',
        shirt: '#2E7D32',
        skin: P.SKIN_TONES?.light || '#FDDCB5',
        pants: '#4A4A4A',
        accent: P.PALETTE.green1 || '#7A9B76',
      },
      animations: ['sit', 'idle', 'sip', 'walk'],
      framesPerAnimation: { sit: 2, idle: 3, sip: 4, walk: 4 },
      features: {
        hairStyle: 'curly',
        hasGlasses: false,
        expression: 'surprised',
      }
    },
    customer4: {
      width: 6,
      height: 12,
      headSize: 5,
      bodySize: 6,
      colors: {
        hair: '#6F4E37',
        shirt: '#9C27B0',
        skin: P.SKIN_TONES?.dark || '#C4A080',
        pants: '#2C2C2C',
        accent: P.PALETTE.red2 || '#A05A6B',
      },
      animations: ['sit', 'idle', 'sip', 'walk'],
      framesPerAnimation: { sit: 2, idle: 3, sip: 4, walk: 4 },
      features: {
        hairStyle: 'bun',
        hasGlasses: false,
        expression: 'happy',
      }
    },
    customer5: {
      width: 6,
      height: 12,
      headSize: 6,  // Larger head for child character
      bodySize: 5,
      colors: {
        hair: '#FFB6C1',
        shirt: '#FFD700',
        skin: P.SKIN_TONES?.light || '#FDDCB5',
        pants: '#4169E1',
        accent: P.PALETTE.cream2 || '#FFF8DC',
      },
      animations: ['sit', 'idle', 'sip', 'walk'],
      framesPerAnimation: { sit: 2, idle: 3, sip: 4, walk: 4 },
      features: {
        hairStyle: 'pigtails',
        hasGlasses: false,
        expression: 'happy',
      }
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
      default:
        drawPixelRect(ctx, x, y, width, 2, color);
    }
  }

  function drawFace(ctx, x, y, width, height, expression, skinColor) {
    // Face base
    drawPixelRect(ctx, x, y, width, height, skinColor);
    
    // Eyes
    const eyeY = y + Math.floor(height * 0.4);
    const eyeColor = '#2C2C2C';
    
    switch(expression) {
      case 'happy':
        drawPixelRect(ctx, x+1, eyeY, 1, 1, eyeColor);
        drawPixelRect(ctx, x+width-2, eyeY, 1, 1, eyeColor);
        // Smile
        drawPixelRect(ctx, x+Math.floor(width/2)-1, eyeY+2, 3, 1, '#C89070');
        break;
      case 'surprised':
        drawPixelRect(ctx, x+1, eyeY-1, 2, 2, eyeColor);
        drawPixelRect(ctx, x+width-3, eyeY-1, 2, 2, eyeColor);
        // O mouth
        drawPixelRect(ctx, x+Math.floor(width/2)-1, eyeY+2, 2, 2, '#C89070');
        break;
      case 'neutral':
      default:
        drawPixelRect(ctx, x+1, eyeY, 1, 1, eyeColor);
        drawPixelRect(ctx, x+width-2, eyeY, 1, 1, eyeColor);
        // Neutral mouth
        drawPixelRect(ctx, x+Math.floor(width/2)-1, eyeY+2, 2, 1, '#C89070');
    }
  }

  function drawBody(ctx, x, y, width, height, shirtColor, pantsColor, hasApron) {
    // Body/torso
    drawPixelRect(ctx, x, y, width, height, shirtColor);
    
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

  // ── Character Frame Generator ────────────────────────────────
  
  function generateCharacterFrame(charType, frameIndex, animation, totalFrames) {
    const def = CHARACTER_TYPES[charType];
    if (!def) return null;
    
    const canvas = document.createElement('canvas');
    canvas.width = def.width;
    canvas.height = def.height;
    const ctx = canvas.getContext('2d');
    
    const { width, height, headSize, bodySize, colors, features } = def;
    
    // Animation offsets with enhanced motion (Week 4)
    let breatheOffset = 0;
    let armSwing = 0;
    let headBob = 0;
    let bodySquash = 1;  // Week 4: squash and stretch
    let secondaryMotion = 0;  // Week 4: hair/clothing sway
    
    const phase = (frameIndex / totalFrames) * Math.PI * 2;
    
    if (animation === 'idle') {
      // Enhanced breathing motion with secondary motion
      breatheOffset = Math.sin(phase) * 0.5;
      headBob = breatheOffset * 0.3;
      secondaryMotion = Math.sin(phase * 0.5) * 0.3;  // Gentle sway
      bodySquash = 1 + Math.sin(phase) * 0.02;  // Subtle squash
    } else if (animation === 'walk') {
      // Walk cycle with bobbing and arm swing
      headBob = Math.sin(phase) * 1;
      armSwing = Math.sin(phase) * 2;
      secondaryMotion = Math.sin(phase * 2) * 0.5;  // Hair bounce
      bodySquash = 1 + Math.abs(Math.sin(phase)) * 0.03;  // Walk squash
    } else if (animation === 'work') {
      // Working animation with emphasis
      armSwing = Math.sin(phase) * 3;
      breatheOffset = Math.sin(phase * 2) * 0.3;
      secondaryMotion = Math.sin(phase) * 0.4;
    } else if (animation === 'sit') {
      // Sitting animation - more settled
      breatheOffset = Math.sin(phase) * 0.3;
      headBob = breatheOffset * 0.2;
      bodySquash = 1.02;  // Slightly compressed when sitting
    } else if (animation === 'sip') {
      // Sipping animation - subtle head tilt
      headBob = Math.sin(phase) * 0.5;
      breatheOffset = Math.sin(phase * 0.5) * 0.2;
      secondaryMotion = Math.sin(phase) * 0.2;
    } else if (animation === 'interact') {
      // Interaction animation - reaching gesture
      armSwing = Math.sin(phase) * 4;
      headBob = Math.sin(phase * 0.5) * 0.5;
      bodySquash = 1 + Math.sin(phase) * 0.04;  // More expressive
    }
    
    const baseY = Math.round(headBob);
    const squashY = Math.round(bodySquash);
    
    // Draw hair with secondary motion (Week 4)
    drawHair(ctx, 1 + secondaryMotion * 0.5, baseY, width - 2, features.hairStyle, colors.hair);
    
    // Draw face with expression-based squash
    drawFace(ctx, 1, baseY + 2, width - 2, headSize - 2, features.expression, colors.skin);
    
    // Draw body with squash effect
    drawBody(ctx, 1, baseY + headSize, width - 2, bodySize * squashY, colors.shirt, colors.pants, features.hasApron);
    
    // Draw arms with enhanced swing
    drawArms(ctx, 1, baseY + headSize + 1, width - 2, colors.skin, armSwing);
    
    // Draw legs (simple)
    drawPixelRect(ctx, 1, baseY + headSize + bodySize * squashY + 3, 2, 3, colors.pants);
    drawPixelRect(ctx, width - 3, baseY + headSize + bodySize * squashY + 3, 2, 3, colors.pants);
    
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

  // ── Canvas-Based Sprite Renderer (for cafe_scene_v11) ───────
  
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
    
    // Canvas drawing (for cafe_scene_v11)
    drawCharacterToContext,
    
    // Utilities
    clearCache,
    
    // Legacy compatibility
    getSpriteDef: getCharacterDef,
  };

  console.log('👤 Sprite system loaded:', Object.keys(CHARACTER_TYPES).length, 'character types');

})();