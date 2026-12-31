/**
 * sprites.js - Phase 3: Character Animation, Clothing & Expression System
 * 
 * Enhanced character system with smooth 2D sprite-based rendering:
 * - 4 animation states: idle, walk, sit, drink
 * - Smooth transitions between states
 * - Clothing variety: base, outer, accessories
 * - Expression system: happy, neutral, sad, surprised, sleepy
 * - Secondary motion: hair, clothing sway
 * - Smooth anti-aliased rendering (circles, curves, gradients)
 * - Natural proportions (head:body ratio ~1:3)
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
    happy: { eyes: 'open', mouth: 'smile', blush: true, eyebrowRaise: 0 },
    neutral: { eyes: 'open', mouth: 'line', blush: false, eyebrowRaise: 0 },
    sad: { eyes: 'squint', mouth: 'frown', blush: false, eyebrowRaise: -1 },
    surprised: { eyes: 'wide', mouth: 'o', blush: false, eyebrowRaise: 2 },
    sleepy: { eyes: 'closed', mouth: 'line', blush: false, eyebrowRaise: -0.5 },
    excited: { eyes: 'wide', mouth: 'open_smile', blush: true, eyebrowRaise: 1 },
    thoughtful: { eyes: 'half', mouth: 'line', blush: false, eyebrowRaise: 0.5 },
    curious: { eyes: 'open', mouth: 'small_o', blush: false, eyebrowRaise: 1 }
  };

  // ── Clothing Style Definitions ───────────────────────────────
  const CLOTHING_STYLES = {
    casual: { tops: ['#E8C87A','#FFD700','#F5E6D3','#87CEEB'], bottoms: ['#5C6B7A','#3B3B3F','#4A4A4A'], accessories: [] },
    business: { tops: ['#2C5F7C','#1565C0','#4A4A4A','#1A1A2E'], bottoms: ['#3B3B3F','#2C2C2C','#0f0f1e'], accessories: ['tie','briefcase'] },
    cozy: { tops: ['#8B475D','#A05A6B','#7A9B76','#6F4E37'], bottoms: ['#5C4033','#654321','#8B6F47'], accessories: ['scarf'] },
    trendy: { tops: ['#FF1493','#9370DB','#00FF7F','#FF6347'], bottoms: ['#4B0082','#2F4F4F','#000080'], accessories: ['glasses','hat'] },
    seasonal_summer: { tops: ['#FFD700','#FF6347','#87CEEB','#98FB98'], bottoms: ['#F5F5DC','#E0E0E0','#B0E0E6'], accessories: ['sun_hat'] },
    seasonal_winter: { tops: ['#8B0000','#2F4F4F','#483D8B','#800080'], bottoms: ['#2F2F2F','#1C1C1C','#363636'], accessories: ['scarf','beanie'] }
  };

  // ── Animation State Definitions ──────────────────────────────
  const ANIMATION_STATES = {
    idle: { frames: 4, speed: 1.0, loop: true },
    walk: { frames: 6, speed: 1.5, loop: true },
    sit: { frames: 2, speed: 0.5, loop: true },
    drink: { frames: 3, speed: 1.0, loop: false },
    work: { frames: 6, speed: 1.2, loop: true },
    interact: { frames: 3, speed: 1.0, loop: true }
  };

  // ── Smooth Drawing Helpers ───────────────────────────────────
  function hexToRgb(hex) {
    const r = parseInt(hex.slice(1,3),16), g = parseInt(hex.slice(3,5),16), b = parseInt(hex.slice(5,7),16);
    return {r,g,b};
  }
  function rgbToHex(r,g,b) {
    return '#'+[Math.max(0,Math.min(255,Math.round(r))),Math.max(0,Math.min(255,Math.round(g))),Math.max(0,Math.min(255,Math.round(b)))].map(v=>v.toString(16).padStart(2,'0')).join('');
  }
  function shadeColor(hex, amt) {
    const {r,g,b}=hexToRgb(hex);
    return rgbToHex(r+amt,g+amt,b+amt);
  }
  function colorWithAlpha(hex, a) {
    const {r,g,b}=hexToRgb(hex);
    return `rgba(${r},${g},${b},${a})`;
  }
  function lerpColor(c1,c2,t) {
    const a=hexToRgb(c1),b=hexToRgb(c2);
    return rgbToHex(a.r+(b.r-a.r)*t,a.g+(b.g-a.g)*t,a.b+(b.b-a.b)*t);
  }

  // Smooth rounded rectangle
  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w/2, h/2);
    ctx.beginPath();
    ctx.moveTo(x+r, y);
    ctx.lineTo(x+w-r, y);
    ctx.quadraticCurveTo(x+w, y, x+w, y+r);
    ctx.lineTo(x+w, y+h-r);
    ctx.quadraticCurveTo(x+w, y+h, x+w-r, y+h);
    ctx.lineTo(x+r, y+h);
    ctx.quadraticCurveTo(x, y+h, x, y+h-r);
    ctx.lineTo(x, y+r);
    ctx.quadraticCurveTo(x, y, x+r, y);
    ctx.closePath();
  }

  // Smooth ellipse / oval
  function drawOval(ctx, cx, cy, rx, ry, fill) {
    ctx.save();
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI*2);
    ctx.fill();
    ctx.restore();
  }

  // Smooth curve path
  function drawCurve(ctx, points, fill, stroke, lineWidth) {
    if (points.length < 2) return;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i=1; i<points.length-1; i++) {
      const xc = (points[i][0]+points[i+1][0])/2;
      const yc = (points[i][1]+points[i+1][1])/2;
      ctx.quadraticCurveTo(points[i][0], points[i][1], xc, yc);
    }
    ctx.lineTo(points[points.length-1][0], points[points.length-1][1]);
    if (fill) { ctx.fillStyle=fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle=stroke; ctx.lineWidth=lineWidth||1; ctx.stroke(); }
    ctx.restore();
  }

  // Gradient fill helper
  function gradientFill(ctx, x, y, w, h, color1, color2, vertical) {
    const grad = vertical
      ? ctx.createLinearGradient(x, y, x, y+h)
      : ctx.createLinearGradient(x, y, x+w, y);
    grad.addColorStop(0, color1);
    grad.addColorStop(1, color2);
    return grad;
  }

  // Soft shadow under character
  function drawShadow(ctx, cx, cy, w, h, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha || 0.2;
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.ellipse(cx, cy, w, h, 0, 0, Math.PI*2);
    ctx.fill();
    ctx.restore();
  }

  // ── Smooth Hair Rendering ────────────────────────────────────
  function drawHair(ctx, x, y, width, style, color, phase) {
    ctx.save();
    const hairColor = color;
    const darkHair = shadeColor(color, -30);
    const lightHair = shadeColor(color, 25);
    const sway = Math.sin(phase) * 0.8;
    
    switch(style) {
      case 'short':
        // Smooth cap with gradient
        ctx.fillStyle = gradientFill(ctx, x, y, width, width*0.7, lightHair, hairColor, true);
        ctx.beginPath();
        ctx.ellipse(x + width/2, y + width*0.3, width/2 + 1, width*0.45, 0, Math.PI, 0);
        ctx.fill();
        // Side texture
        ctx.fillStyle = colorWithAlpha(darkHair, 0.3);
        ctx.beginPath();
        ctx.ellipse(x + width/2, y + width*0.5, width/2 - 1, width*0.2, 0, 0, Math.PI);
        ctx.fill();
        break;
        
      case 'long':
        // Flowing hair with curve
        ctx.fillStyle = gradientFill(ctx, x, y, width, width*1.5, lightHair, darkHair, true);
        // Top volume
        ctx.beginPath();
        ctx.ellipse(x + width/2, y + width*0.25, width/2 + 2, width*0.4, 0, Math.PI, 0);
        ctx.fill();
        // Left flowing strand
        ctx.beginPath();
        ctx.moveTo(x - 1, y + width*0.3);
        ctx.quadraticCurveTo(x - 2 + sway, y + width*1.2, x + width*0.15 + sway*0.5, y + width*1.8);
        ctx.quadraticCurveTo(x - 1 + sway, y + width*2.2, x + width*0.2, y + width*2.5);
        ctx.lineTo(x + width*0.1, y + width*2.5);
        ctx.quadraticCurveTo(x + width*0.05, y + width*1.5, x, y + width*0.5);
        ctx.fill();
        // Right flowing strand
        ctx.beginPath();
        ctx.moveTo(x + width + 1, y + width*0.3);
        ctx.quadraticCurveTo(x + width + 2 - sway, y + width*1.2, x + width*0.85 - sway*0.5, y + width*1.8);
        ctx.quadraticCurveTo(x + width + 1 - sway, y + width*2.2, x + width*0.8, y + width*2.5);
        ctx.lineTo(x + width*0.9, y + width*2.5);
        ctx.quadraticCurveTo(x + width*0.95, y + width*1.5, x + width, y + width*0.5);
        ctx.fill();
        break;
        
      case 'curly':
        // Bumpy curly shape using overlapping circles
        ctx.fillStyle = hairColor;
        const curls = 7;
        for (let i=0; i<curls; i++) {
          const angle = (i/curls) * Math.PI + Math.PI;
          const cr = width*0.22;
          const cx2 = x + width/2 + Math.cos(angle) * width*0.4;
          const cy2 = y + width*0.2 + Math.sin(angle) * width*0.15;
          ctx.beginPath();
          ctx.arc(cx2, cy2, cr, 0, Math.PI*2);
          ctx.fill();
        }
        // Top curls
        ctx.fillStyle = lightHair;
        for (let i=0; i<3; i++) {
          ctx.beginPath();
          ctx.arc(x + width*0.3 + i*width*0.2, y - width*0.05, width*0.18, 0, Math.PI*2);
          ctx.fill();
        }
        break;
        
      case 'bun':
        // Top bun with smooth shape
        ctx.fillStyle = hairColor;
        ctx.beginPath();
        ctx.ellipse(x + width/2, y + width*0.15, width*0.35, width*0.35, 0, 0, Math.PI*2);
        ctx.fill();
        // Hair band
        ctx.fillStyle = shadeColor(color, -40);
        ctx.beginPath();
        ctx.ellipse(x + width/2, y + width*0.35, width*0.4, width*0.08, 0, 0, Math.PI*2);
        ctx.fill();
        // Base hair
        ctx.fillStyle = gradientFill(ctx, x, y, width, width*0.6, lightHair, hairColor, true);
        ctx.beginPath();
        ctx.ellipse(x + width/2, y + width*0.4, width/2, width*0.35, 0, Math.PI, 0);
        ctx.fill();
        break;
        
      case 'pigtails':
        // Two pigtail buns
        ctx.fillStyle = hairColor;
        // Base cap
        ctx.beginPath();
        ctx.ellipse(x + width/2, y + width*0.3, width/2, width*0.35, 0, Math.PI, 0);
        ctx.fill();
        // Left pigtail
        ctx.beginPath();
        ctx.ellipse(x - width*0.05 + sway*0.3, y + width*0.7, width*0.2, width*0.4, 0, 0, Math.PI*2);
        ctx.fill();
        // Right pigtail
        ctx.beginPath();
        ctx.ellipse(x + width*1.05 - sway*0.3, y + width*0.7, width*0.2, width*0.4, 0, 0, Math.PI*2);
        ctx.fill();
        // Hair ties
        ctx.fillStyle = '#FF69B4';
        ctx.beginPath();
        ctx.arc(x + sway*0.3, y + width*0.5, width*0.1, 0, Math.PI*2);
        ctx.arc(x + width - sway*0.3, y + width*0.5, width*0.1, 0, Math.PI*2);
        ctx.fill();
        break;
        
      case 'slicked':
        // Smooth slicked-back look
        ctx.fillStyle = gradientFill(ctx, x, y, width, width*0.5, lightHair, darkHair, true);
        ctx.beginPath();
        ctx.ellipse(x + width/2, y + width*0.2, width/2 + 1, width*0.35, 0, Math.PI, 0);
        ctx.fill();
        // Shine line
        ctx.strokeStyle = colorWithAlpha('#FFFFFF', 0.15);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + width*0.2, y + width*0.1);
        ctx.quadraticCurveTo(x + width*0.5, y + width*0.05, x + width*0.8, y + width*0.1);
        ctx.stroke();
        break;
        
      case 'messy':
        // Messy spiky hair
        ctx.fillStyle = hairColor;
        ctx.beginPath();
        ctx.ellipse(x + width/2, y + width*0.3, width/2 + 1, width*0.4, 0, Math.PI, 0);
        ctx.fill();
        // Random spikes
        const spikes = 5;
        ctx.fillStyle = lightHair;
        for (let i=0; i<spikes; i++) {
          const sx = x + width*0.15 + i*width*0.15;
          const sh = width*0.15 + Math.sin(i*2.7)*width*0.08;
          ctx.beginPath();
          ctx.moveTo(sx - width*0.06, y + width*0.1);
          ctx.lineTo(sx, y - sh);
          ctx.lineTo(sx + width*0.06, y + width*0.1);
          ctx.fill();
        }
        break;
        
      case 'thin':
        // Thinning hair (elderly)
        ctx.fillStyle = colorWithAlpha(hairColor, 0.6);
        ctx.beginPath();
        ctx.ellipse(x + width/2, y + width*0.35, width/2 - 1, width*0.2, 0, Math.PI, 0);
        ctx.fill();
        break;
        
      case 'man_bun':
        // Man bun on top
        ctx.fillStyle = hairColor;
        ctx.beginPath();
        ctx.ellipse(x + width/2, y - width*0.1, width*0.25, width*0.3, 0, 0, Math.PI*2);
        ctx.fill();
        // Base hair
        ctx.beginPath();
        ctx.ellipse(x + width/2, y + width*0.3, width/2, width*0.3, 0, Math.PI, 0);
        ctx.fill();
        break;
        
      case 'dyed':
        // Colorful dyed hair
        ctx.fillStyle = gradientFill(ctx, x-width*0.3, y, width*1.6, width*0.8, hairColor, shadeColor(hairColor, 40), false);
        ctx.beginPath();
        ctx.ellipse(x + width/2, y + width*0.25, width/2 + 2, width*0.4, 0, Math.PI, 0);
        ctx.fill();
        // Highlight streaks
        ctx.fillStyle = colorWithAlpha(shadeColor(hairColor, 60), 0.4);
        ctx.beginPath();
        ctx.ellipse(x + width*0.3, y + width*0.15, width*0.15, width*0.2, 0, 0, Math.PI*2);
        ctx.fill();
        break;
        
      case 'sun_hat':
        // Sun hat (not hair - hat instead)
        ctx.fillStyle = '#DAA520';
        ctx.beginPath();
        ctx.ellipse(x + width/2, y + width*0.1, width*0.8, width*0.15, 0, 0, Math.PI*2);
        ctx.fill();
        // Hat crown
        ctx.fillStyle = '#C4960A';
        ctx.beginPath();
        ctx.ellipse(x + width/2, y - width*0.1, width*0.4, width*0.25, 0, Math.PI, 0);
        ctx.fill();
        break;
        
      default:
        // Default smooth cap
        ctx.fillStyle = hairColor;
        ctx.beginPath();
        ctx.ellipse(x + width/2, y + width*0.3, width/2, width*0.35, 0, Math.PI, 0);
        ctx.fill();
    }
    ctx.restore();
  }

  // ── Smooth Face Rendering ────────────────────────────────────
  function drawFace(ctx, x, y, width, height, expression, skinColor) {
    ctx.save();
    const expr = EXPRESSIONS[expression] || EXPRESSIONS.neutral;
    
    // Smooth head shape (oval)
    const headCx = x + width/2;
    const headCy = y + height/2;
    const headRx = width/2;
    const headRy = height/2;
    
    // Head base with skin gradient
    ctx.fillStyle = gradientFill(ctx, x, y, width, height, shadeColor(skinColor, 15), skinColor, true);
    ctx.beginPath();
    ctx.ellipse(headCx, headCy, headRx, headRy, 0, 0, Math.PI*2);
    ctx.fill();
    
    // Subtle face shadow (right side)
    ctx.fillStyle = colorWithAlpha(shadeColor(skinColor, -20), 0.15);
    ctx.beginPath();
    ctx.ellipse(headCx + headRx*0.2, headCy, headRx*0.6, headRy, 0, 0, Math.PI*2);
    ctx.fill();
    
    const eyeY = y + height * 0.38;
    const eyeSpacing = width * 0.28;
    const eyeL = headCx - eyeSpacing;
    const eyeR = headCx + eyeSpacing;
    const eyeColor = '#2C2C2C';
    
    // Eyebrows
    if (expr.eyebrowRaise !== 0) {
      ctx.strokeStyle = eyeColor;
      ctx.lineWidth = 1.2;
      ctx.lineCap = 'round';
      // Left eyebrow
      ctx.beginPath();
      const browY = eyeY - height*0.12 + expr.eyebrowRaise;
      ctx.moveTo(eyeL - width*0.08, browY + Math.abs(expr.eyebrowRaise)*0.3);
      ctx.quadraticCurveTo(eyeL, browY - Math.abs(expr.eyebrowRaise)*0.2, eyeL + width*0.08, browY);
      ctx.stroke();
      // Right eyebrow
      ctx.beginPath();
      ctx.moveTo(eyeR - width*0.08, browY);
      ctx.quadraticCurveTo(eyeR, browY - Math.abs(expr.eyebrowRaise)*0.2, eyeR + width*0.08, browY + Math.abs(expr.eyebrowRaise)*0.3);
      ctx.stroke();
    }
    
    // Eyes based on expression
    ctx.fillStyle = eyeColor;
    switch(expr.eyes) {
      case 'open':
        // Normal eyes with highlight
        ctx.beginPath();
        ctx.ellipse(eyeL, eyeY, width*0.07, width*0.08, 0, 0, Math.PI*2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(eyeR, eyeY, width*0.07, width*0.08, 0, 0, Math.PI*2);
        ctx.fill();
        // Eye highlights
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(eyeL + width*0.03, eyeY - width*0.03, width*0.03, 0, Math.PI*2);
        ctx.arc(eyeR + width*0.03, eyeY - width*0.03, width*0.03, 0, Math.PI*2);
        ctx.fill();
        break;
        
      case 'wide':
        // Wide surprised eyes
        ctx.beginPath();
        ctx.ellipse(eyeL, eyeY, width*0.1, width*0.12, 0, 0, Math.PI*2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(eyeR, eyeY, width*0.1, width*0.12, 0, 0, Math.PI*2);
        ctx.fill();
        // White highlights
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(eyeL + width*0.04, eyeY - width*0.04, width*0.04, 0, Math.PI*2);
        ctx.arc(eyeR + width*0.04, eyeY - width*0.04, width*0.04, 0, Math.PI*2);
        ctx.fill();
        break;
        
      case 'squint':
        // Happy squint eyes (curved lines)
        ctx.strokeStyle = eyeColor;
        ctx.lineWidth = 1.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(eyeL, eyeY, width*0.08, 0.2, Math.PI-0.2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(eyeR, eyeY, width*0.08, 0.2, Math.PI-0.2);
        ctx.stroke();
        break;
        
      case 'closed':
        // Closed eyes (sleeping)
        ctx.strokeStyle = '#666666';
        ctx.lineWidth = 1.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(eyeL - width*0.08, eyeY);
        ctx.lineTo(eyeL + width*0.08, eyeY);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(eyeR - width*0.08, eyeY);
        ctx.lineTo(eyeR + width*0.08, eyeY);
        ctx.stroke();
        break;
        
      case 'half':
        // Half-closed eyes
        ctx.beginPath();
        ctx.ellipse(eyeL, eyeY, width*0.07, width*0.04, 0, 0, Math.PI*2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(eyeR, eyeY, width*0.07, width*0.04, 0, 0, Math.PI*2);
        ctx.fill();
        break;
        
      default:
        ctx.beginPath();
        ctx.ellipse(eyeL, eyeY, width*0.07, width*0.08, 0, 0, Math.PI*2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(eyeR, eyeY, width*0.07, width*0.08, 0, 0, Math.PI*2);
        ctx.fill();
    }
    
    // Mouth
    const mouthY = eyeY + height * 0.22;
    ctx.fillStyle = '#C89070';
    switch(expr.mouth) {
      case 'smile':
        ctx.beginPath();
        ctx.arc(headCx, mouthY - height*0.05, width*0.12, 0.1, Math.PI-0.1);
        ctx.strokeStyle = '#C89070';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        break;
      case 'line':
        ctx.beginPath();
        ctx.moveTo(headCx - width*0.08, mouthY);
        ctx.lineTo(headCx + width*0.08, mouthY);
        ctx.strokeStyle = '#C89070';
        ctx.lineWidth = 1;
        ctx.stroke();
        break;
      case 'frown':
        ctx.beginPath();
        ctx.arc(headCx, mouthY + height*0.08, width*0.1, Math.PI+0.2, -0.2);
        ctx.strokeStyle = '#A07050';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        break;
      case 'o':
        ctx.beginPath();
        ctx.ellipse(headCx, mouthY, width*0.06, width*0.08, 0, 0, Math.PI*2);
        ctx.fill();
        break;
      case 'open_smile':
        ctx.beginPath();
        ctx.arc(headCx, mouthY - height*0.03, width*0.14, 0, Math.PI);
        ctx.fillStyle = '#C89070';
        ctx.fill();
        // Tongue hint
        ctx.beginPath();
        ctx.arc(headCx, mouthY + height*0.02, width*0.06, 0, Math.PI);
        ctx.fillStyle = '#FFB6C1';
        ctx.fill();
        break;
      case 'small_o':
        ctx.beginPath();
        ctx.arc(headCx, mouthY, width*0.04, 0, Math.PI*2);
        ctx.fill();
        break;
      default:
        ctx.beginPath();
        ctx.moveTo(headCx - width*0.06, mouthY);
        ctx.lineTo(headCx + width*0.06, mouthY);
        ctx.strokeStyle = '#C89070';
        ctx.lineWidth = 1;
        ctx.stroke();
    }
    
    // Blush
    if (expr.blush) {
      ctx.fillStyle = 'rgba(255,180,180,0.25)';
      ctx.beginPath();
      ctx.ellipse(headCx - width*0.35, mouthY - height*0.05, width*0.1, width*0.06, 0, 0, Math.PI*2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(headCx + width*0.35, mouthY - height*0.05, width*0.1, width*0.06, 0, 0, Math.PI*2);
      ctx.fill();
    }
    
    ctx.restore();
  }

  // ── Smooth Body Rendering ────────────────────────────────────
  function drawBody(ctx, x, y, width, height, shirtColor, pantsColor, hasApron, clothingStyle, breatheOffset) {
    ctx.save();
    const cx = x + width/2;
    
    // Torso with gradient
    const torsoH = height;
    const torsoY = y + breatheOffset;
    
    // Shirt base
    ctx.fillStyle = gradientFill(ctx, x, torsoY, width, torsoH, shadeColor(shirtColor, 20), shirtColor, false);
    roundRect(ctx, x + 0.5, torsoY, width - 1, torsoH, 2);
    ctx.fill();
    
    // Clothing style details
    if (clothingStyle === 'business') {
      // Suit jacket lapels
      ctx.fillStyle = colorWithAlpha(shadeColor(shirtColor, -30), 0.6);
      ctx.beginPath();
      ctx.moveTo(x + 1, torsoY);
      ctx.lineTo(cx - width*0.1, torsoY);
      ctx.lineTo(cx, torsoY + torsoH*0.3);
      ctx.lineTo(x + 1, torsoY + torsoH*0.4);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + width - 1, torsoY);
      ctx.lineTo(cx + width*0.1, torsoY);
      ctx.lineTo(cx, torsoY + torsoH*0.3);
      ctx.lineTo(x + width - 1, torsoY + torsoH*0.4);
      ctx.fill();
      // Buttons
      ctx.fillStyle = '#C0C0C0';
      for (let i=0; i<3; i++) {
        ctx.beginPath();
        ctx.arc(cx, torsoY + torsoH*0.35 + i*torsoH*0.15, 1, 0, Math.PI*2);
        ctx.fill();
      }
    } else if (clothingStyle === 'cozy') {
      // Sweater knit texture
      ctx.strokeStyle = colorWithAlpha(shadeColor(shirtColor, 15), 0.3);
      ctx.lineWidth = 0.5;
      for (let row=0; row<torsoH; row+=3) {
        ctx.beginPath();
        ctx.moveTo(x + 2, torsoY + row);
        for (let col=0; col<width-4; col+=2) {
          ctx.lineTo(x + 2 + col + (row%2?1:0), torsoY + row);
        }
        ctx.stroke();
      }
    } else if (clothingStyle === 'trendy') {
      // Graphic tee - abstract design
      ctx.fillStyle = colorWithAlpha(shadeColor(shirtColor, 40), 0.3);
      ctx.beginPath();
      ctx.ellipse(cx, torsoY + torsoH*0.4, width*0.25, torsoH*0.2, 0, 0, Math.PI*2);
      ctx.fill();
    }
    
    // Apron overlay
    if (hasApron) {
      const apronColor = '#F5F0E8';
      ctx.fillStyle = colorWithAlpha(apronColor, 0.9);
      roundRect(ctx, x + 1.5, torsoY + 2, width - 3, torsoH - 4, 1.5);
      ctx.fill();
      // Apron pocket
      ctx.fillStyle = colorWithAlpha(shadeColor(apronColor, -10), 0.5);
      roundRect(ctx, cx - width*0.15, torsoY + torsoH*0.5, width*0.3, torsoH*0.2, 1);
      ctx.fill();
      // Apron string
      ctx.strokeStyle = colorWithAlpha(shadeColor(apronColor, -20), 0.4);
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(x + 1, torsoY + torsoH*0.3);
      ctx.quadraticCurveTo(cx, torsoY + torsoH*0.25, x + width - 1, torsoY + torsoH*0.3);
      ctx.stroke();
    }
    
    // Pants (lower body)
    ctx.fillStyle = gradientFill(ctx, x, y + height, width, height*0.4, pantsColor, shadeColor(pantsColor, -15), false);
    roundRect(ctx, x + 0.5, y + height, width - 1, height*0.45, 1.5);
    ctx.fill();
    
    ctx.restore();
  }

  // ── Smooth Arms ──────────────────────────────────────────────
  function drawArms(ctx, x, y, width, skinColor, shirtColor, armSwing, animation) {
    ctx.save();
    const cx = x + width/2;
    const armLen = y + width*0.6;
    
    // Left arm
    ctx.fillStyle = shirtColor;
    ctx.beginPath();
    ctx.moveTo(x - 1, y + 1);
    ctx.quadraticCurveTo(x - 2.5, y + armLen*0.5 + armSwing*0.3, x - 1.5, y + armLen + armSwing);
    ctx.lineTo(x + 0.5, y + armLen + armSwing);
    ctx.quadraticCurveTo(x - 0.5, y + armLen*0.5 + armSwing*0.3, x + 1, y + 1);
    ctx.fill();
    
    // Left hand
    ctx.fillStyle = skinColor;
    ctx.beginPath();
    ctx.ellipse(x - 0.5, y + armLen + armSwing + 1, 1.5, 1.5, 0, 0, Math.PI*2);
    ctx.fill();
    
    // Right arm
    ctx.fillStyle = shirtColor;
    ctx.beginPath();
    ctx.moveTo(x + width + 1, y + 1);
    ctx.quadraticCurveTo(x + width + 2.5, y + armLen*0.5 - armSwing*0.3, x + width + 1.5, y + armLen - armSwing);
    ctx.lineTo(x + width - 0.5, y + armLen - armSwing);
    ctx.quadraticCurveTo(x + width + 0.5, y + armLen*0.5 - armSwing*0.3, x + width - 1, y + 1);
    ctx.fill();
    
    // Right hand
    ctx.fillStyle = skinColor;
    ctx.beginPath();
    ctx.ellipse(x + width + 0.5, y + armLen - armSwing + 1, 1.5, 1.5, 0, 0, Math.PI*2);
    ctx.fill();
    
    ctx.restore();
  }

  // ── Smooth Accessories ───────────────────────────────────────
  function drawAccessories(ctx, x, y, width, height, features, colors, phase) {
    ctx.save();
    
    // Glasses
    if (features.hasGlasses) {
      ctx.strokeStyle = '#333333';
      ctx.lineWidth = 1;
      const glassY = y + height*0.35;
      const glassR = width*0.12;
      // Left lens
      ctx.beginPath();
      ctx.ellipse(x + width*0.22, glassY, glassR, glassR*0.8, 0, 0, Math.PI*2);
      ctx.stroke();
      // Right lens
      ctx.beginPath();
      ctx.ellipse(x + width*0.78, glassY, glassR, glassR*0.8, 0, 0, Math.PI*2);
      ctx.stroke();
      // Bridge
      ctx.beginPath();
      ctx.moveTo(x + width*0.34, glassY);
      ctx.lineTo(x + width*0.66, glassY);
      ctx.stroke();
      // Lens tint
      ctx.fillStyle = 'rgba(135,206,235,0.15)';
      ctx.beginPath();
      ctx.ellipse(x + width*0.22, glassY, glassR-0.5, glassR*0.8-0.5, 0, 0, Math.PI*2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(x + width*0.78, glassY, glassR-0.5, glassR*0.8-0.5, 0, 0, Math.PI*2);
      ctx.fill();
    }
    
    // Beard
    if (features.hasBeard && colors.beard) {
      ctx.fillStyle = colorWithAlpha(colors.beard, 0.7);
      const beardY = y + height*0.55;
      ctx.beginPath();
      ctx.moveTo(x + width*0.15, beardY);
      ctx.quadraticCurveTo(x + width*0.5, beardY + height*0.3, x + width*0.85, beardY);
      ctx.quadraticCurveTo(x + width*0.7, beardY + height*0.15, x + width*0.5, beardY + height*0.2);
      ctx.quadraticCurveTo(x + width*0.3, beardY + height*0.15, x + width*0.15, beardY);
      ctx.fill();
    }
    
    // Tie (business)
    if (colors.tie) {
      ctx.fillStyle = colors.tie;
      const tieX = x + width/2;
      const tieY = y + height*0.6;
      ctx.beginPath();
      ctx.moveTo(tieX, tieY);
      ctx.lineTo(tieX - width*0.08, tieY + height*0.4);
      ctx.lineTo(tieX, tieY + height*0.5);
      ctx.lineTo(tieX + width*0.08, tieY + height*0.4);
      ctx.closePath();
      ctx.fill();
      // Tie knot
      ctx.beginPath();
      ctx.ellipse(tieX, tieY, width*0.06, width*0.04, 0, 0, Math.PI*2);
      ctx.fill();
    }
    
    // Scarf (cozy)
    if (features.clothingStyle === 'cozy') {
      ctx.fillStyle = colorWithAlpha(colors.accent || '#8B475D', 0.8);
      const scarfY = y + height*0.5;
      ctx.beginPath();
      ctx.moveTo(x - 1, scarfY);
      ctx.quadraticCurveTo(x + width/2, scarfY + height*0.15 + Math.sin(phase)*0.5, x + width + 1, scarfY);
      ctx.quadraticCurveTo(x + width/2, scarfY + height*0.08, x - 1, scarfY);
      ctx.fill();
      // Scarf end hanging
      ctx.beginPath();
      ctx.moveTo(x + width*0.7, scarfY + height*0.05);
      ctx.quadraticCurveTo(x + width*0.75, scarfY + height*0.3, x + width*0.65, scarfY + height*0.4);
      ctx.lineTo(x + width*0.6, scarfY + height*0.35);
      ctx.fill();
    }
    
    // Name tag (barista)
    if (features.hasNameTag) {
      ctx.fillStyle = '#FFF8E1';
      roundRect(ctx, x + width*0.3, y + height*0.7, width*0.4, height*0.12, 1);
      ctx.fill();
      ctx.strokeStyle = '#C0A060';
      ctx.lineWidth = 0.5;
      roundRect(ctx, x + width*0.3, y + height*0.7, width*0.4, height*0.12, 1);
      ctx.stroke();
    }
    
    // Backpack
    if (features.hasBackpack) {
      ctx.fillStyle = colorWithAlpha(colors.backpack || '#8B4513', 0.7);
      roundRect(ctx, x + width + 0.5, y + height*0.15, width*0.3, height*0.5, 2);
      ctx.fill();
    }
    
    ctx.restore();
  }

  // ── Character Definitions (smooth proportions) ────────────────
  const CHARACTER_TYPES = {
    barista: {
      width: 12, height: 24, headSize: 8, bodySize: 10,
      colors: { skin: '#FDDCB5', shirt: '#2C5F7C', pants: '#3B3B3F', hair: '#3B2F1B', apron: '#F5F0E8', accent: '#8B6F47' },
      animations: ['idle','work','walk','interact'],
      framesPerAnimation: { idle:4, work:6, walk:4, interact:3 },
      features: { hairStyle:'short', hasApron:true, hasNameTag:true, expression:'neutral', clothingStyle:'business' }
    },
    business_person: {
      width: 10, height: 22, headSize: 7, bodySize: 9,
      colors: { hair:'#2C2C2C', shirt:'#1a1a2e', skin:'#E8C8A0', pants:'#0f0f1e', accent:'#C0C0C0', tie:'#8B0000' },
      animations: ['idle','walk','sit','drink'],
      framesPerAnimation: { idle:4, walk:6, sit:2, drink:3 },
      features: { hairStyle:'slicked', hasGlasses:false, hasBriefcase:true, expression:'neutral', posture:'upright', clothingStyle:'business' }
    },
    student: {
      width: 10, height: 20, headSize: 7, bodySize: 8,
      colors: { hair:'#8B4513', shirt:'#4169E1', skin:'#FDDCB5', pants:'#2F4F4F', accent:'#FFD700', backpack:'#8B4513' },
      animations: ['idle','walk','sit','drink'],
      framesPerAnimation: { idle:4, walk:6, sit:2, drink:3 },
      features: { hairStyle:'messy', hasGlasses:false, hasBackpack:true, expression:'happy', posture:'relaxed', clothingStyle:'casual' }
    },
    elderly: {
      width: 10, height: 21, headSize: 7, bodySize: 8,
      colors: { hair:'#C0C0C0', shirt:'#8B7D7D', skin:'#FDDCB5', pants:'#6B5D5D', accent:'#D4C4A8', cane:'#8B4513' },
      animations: ['idle','walk','sit','drink'],
      framesPerAnimation: { idle:4, walk:6, sit:2, drink:4 },
      features: { hairStyle:'thin', hasGlasses:true, hasCane:true, expression:'happy', posture:'slightly_hunched', clothingStyle:'cozy' }
    },
    child: {
      width: 8, height: 16, headSize: 8, bodySize: 5,
      colors: { hair:'#FFD700', shirt:'#FF6347', skin:'#FDDCB5', pants:'#4169E1', accent:'#FF69B4' },
      animations: ['idle','walk','sit','drink'],
      framesPerAnimation: { idle:4, walk:4, sit:2, drink:3 },
      features: { hairStyle:'pigtails', hasGlasses:false, expression:'excited', posture:'bouncy', clothingStyle:'casual' }
    },
    hipster: {
      width: 10, height: 21, headSize: 7, bodySize: 8,
      colors: { hair:'#6F4E37', shirt:'#556B2F', skin:'#E8C8A0', pants:'#2F4F4F', accent:'#DAA520', beard:'#6F4E37' },
      animations: ['idle','walk','sit','drink'],
      framesPerAnimation: { idle:4, walk:6, sit:2, drink:3 },
      features: { hairStyle:'man_bun', hasGlasses:true, hasBeard:true, expression:'thoughtful', posture:'casual', clothingStyle:'trendy' }
    },
    tourist: {
      width: 10, height: 20, headSize: 7, bodySize: 8,
      colors: { hair:'#DAA520', shirt:'#FF6347', skin:'#FDDCB5', pants:'#F5F5DC', accent:'#00CED1', camera:'#2F4F4F' },
      animations: ['idle','walk','sit','drink'],
      framesPerAnimation: { idle:4, walk:6, sit:2, drink:3 },
      features: { hairStyle:'sun_hat', hasGlasses:false, hasCamera:true, expression:'curious', posture:'energetic', clothingStyle:'seasonal_summer' }
    },
    artist: {
      width: 10, height: 21, headSize: 7, bodySize: 8,
      colors: { hair:'#9370DB', shirt:'#FF1493', skin:'#C4A080', pants:'#4B0082', accent:'#00FF7F', paint_splotch:'#FF4500' },
      animations: ['idle','walk','sit','drink'],
      framesPerAnimation: { idle:4, walk:6, sit:2, drink:3 },
      features: { hairStyle:'dyed', hasGlasses:false, hasPaintSplotches:true, expression:'thoughtful', posture:'relaxed', clothingStyle:'trendy' }
    },
    customer1: {
      width: 10, height: 20, headSize: 7, bodySize: 8,
      colors: { hair:'#E8C87A', shirt:'#D32F2F', skin:'#FDDCB5', pants:'#5C6B7A', accent:'#8B475D' },
      animations: ['sit','idle','drink','walk'],
      framesPerAnimation: { sit:2, idle:4, drink:3, walk:6 },
      features: { hairStyle:'long', hasGlasses:false, expression:'happy', clothingStyle:'casual' }
    },
    customer2: {
      width: 10, height: 20, headSize: 7, bodySize: 8,
      colors: { hair:'#5C4033', shirt:'#1565C0', skin:'#E8C8A0', pants:'#333333', accent:'#6B8CA0' },
      animations: ['sit','idle','drink','walk'],
      framesPerAnimation: { sit:2, idle:4, drink:3, walk:6 },
      features: { hairStyle:'short', hasGlasses:true, expression:'neutral', clothingStyle:'business' }
    },
    customer3: {
      width: 10, height: 20, headSize: 7, bodySize: 8,
      colors: { hair:'#DAA520', shirt:'#2E7D32', skin:'#FDDCB5', pants:'#4A4A4A', accent:'#7A9B76' },
      animations: ['sit','idle','drink','walk'],
      framesPerAnimation: { sit:2, idle:4, drink:3, walk:6 },
      features: { hairStyle:'curly', hasGlasses:false, expression:'surprised', clothingStyle:'casual' }
    },
    customer4: {
      width: 10, height: 20, headSize: 7, bodySize: 8,
      colors: { hair:'#6F4E37', shirt:'#9C27B0', skin:'#C4A080', pants:'#2C2C2C', accent:'#A05A6B' },
      animations: ['sit','idle','drink','walk'],
      framesPerAnimation: { sit:2, idle:4, drink:3, walk:6 },
      features: { hairStyle:'bun', hasGlasses:false, expression:'happy', clothingStyle:'cozy' }
    },
    customer5: {
      width: 10, height: 20, headSize: 8, bodySize: 7,
      colors: { hair:'#FFB6C1', shirt:'#FFD700', skin:'#FDDCB5', pants:'#4169E1', accent:'#FFF8DC' },
      animations: ['sit','idle','drink','walk'],
      framesPerAnimation: { sit:2, idle:4, drink:3, walk:6 },
      features: { hairStyle:'pigtails', hasGlasses:false, expression:'happy', clothingStyle:'casual' }
    }
  };

  // ── Smooth Character Frame Generator ──────────────────────────
  function generateCharacterFrame(charType, frameIndex, animation, totalFrames) {
    const def = CHARACTER_TYPES[charType];
    if (!def) return null;
    
    const scale = 2; // Render at 2x for smooth curves
    const canvas = document.createElement('canvas');
    canvas.width = def.width * scale;
    canvas.height = def.height * scale;
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);
    
    // Enable anti-aliasing (smooth rendering)
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    
    const { width, height, headSize, bodySize, colors, features } = def;
    const clothingStyle = features.clothingStyle || 'casual';
    
    // Animation parameters
    let breatheOffset = 0, armSwing = 0, headBob = 0, bodySquash = 1, legSwing = 0;
    const phase = (frameIndex / totalFrames) * Math.PI * 2;
    
    if (animation === 'idle') {
      breatheOffset = Math.sin(phase) * 0.5;
      headBob = breatheOffset * 0.3;
      bodySquash = 1 + Math.sin(phase) * 0.02;
    } else if (animation === 'walk') {
      headBob = Math.sin(phase) * 1;
      armSwing = Math.sin(phase) * 2;
      bodySquash = 1 + Math.abs(Math.sin(phase)) * 0.03;
      legSwing = Math.sin(phase) * 1.5;
    } else if (animation === 'work') {
      armSwing = Math.sin(phase) * 3;
      breatheOffset = Math.sin(phase * 2) * 0.3;
    } else if (animation === 'sit') {
      breatheOffset = Math.sin(phase) * 0.3;
      headBob = breatheOffset * 0.2;
      bodySquash = 1.02;
    } else if (animation === 'drink') {
      headBob = Math.sin(phase) * 0.5;
      breatheOffset = Math.sin(phase * 0.5) * 0.2;
      armSwing = Math.sin(phase) * 1;
    } else if (animation === 'interact') {
      armSwing = Math.sin(phase) * 4;
      headBob = Math.sin(phase * 0.5) * 0.5;
      bodySquash = 1 + Math.sin(phase) * 0.04;
    }
    
    const baseY = Math.round(headBob);
    const headY = baseY;
    const bodyY = baseY + headSize;
    const legsY = bodyY + bodySize * bodySquash;
    
    // Draw soft shadow under character
    drawShadow(ctx, width/2, height - 1, width*0.4, 2, 0.15);
    
    // Draw hair (behind head)
    drawHair(ctx, 1, headY, width - 2, features.hairStyle, colors.hair, phase);
    
    // Draw face
    drawFace(ctx, 1, headY + 1, width - 2, headSize - 1, features.expression, colors.skin);
    
    // Draw accessories on head
    drawAccessories(ctx, 1, headY, width - 2, headSize, features, colors, phase);
    
    // Draw body/torso
    drawBody(ctx, 1, bodyY, width - 2, bodySize * bodySquash, colors.shirt, colors.pants, features.hasApron, clothingStyle, breatheOffset);
    
    // Draw arms
    drawArms(ctx, 1, bodyY + 1, width - 2, colors.skin, colors.shirt, armSwing, animation);
    
    // Draw legs
    ctx.fillStyle = colors.pants;
    if (animation === 'walk') {
      // Animated legs
      roundRect(ctx, 2, legsY + 1, width*0.3, bodySize*0.5 + legSwing, 1.5);
      ctx.fill();
      roundRect(ctx, width - 2 - width*0.3, legsY + 1 - legSwing, width*0.3, bodySize*0.5 - legSwing, 1.5);
      ctx.fill();
    } else {
      roundRect(ctx, 2, legsY + 1, width*0.3, bodySize*0.5, 1.5);
      ctx.fill();
      roundRect(ctx, width - 2 - width*0.3, legsY + 1, width*0.3, bodySize*0.5, 1.5);
      ctx.fill();
    }
    
    // Draw shoes
    ctx.fillStyle = '#2C2C2C';
    roundRect(ctx, 1, height - 3, width*0.35, 2.5, 1);
    ctx.fill();
    roundRect(ctx, width - 1 - width*0.35, height - 3, width*0.35, 2.5, 1);
    ctx.fill();
    
    return canvas;
  }

  // ── Sprite Sheet Generator ───────────────────────────────────
  function generateSpriteSheet(charType, animationName) {
    const def = CHARACTER_TYPES[charType];
    if (!def) return null;
    const frameCount = def.framesPerAnimation[animationName] || 4;
    const scale = 2;
    const frameWidth = def.width * scale;
    const frameHeight = def.height * scale;
    const canvas = document.createElement('canvas');
    canvas.width = frameWidth * frameCount;
    canvas.height = frameHeight;
    const ctx = canvas.getContext('2d');
    for (let i = 0; i < frameCount; i++) {
      const frame = generateCharacterFrame(charType, i, animationName, frameCount);
      if (frame) ctx.drawImage(frame, i * frameWidth, 0);
    }
    return canvas;
  }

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

  function createAnimatedSprite(charType, animationName) {
    if (typeof PIXI === 'undefined') return null;
    const frames = generateAnimationFrames(charType, animationName);
    if (!frames || frames.length === 0) return null;
    const s = new PIXI.AnimatedSprite(frames);
    s.animationSpeed = 0.15;
    s.loop = true;
    s.play();
    return s;
  }

  function drawCharacterToContext(ctx, charType, x, y, scale, animationName, frameIndex, totalFrames) {
    const def = CHARACTER_TYPES[charType];
    if (!def) return;
    const frame = generateCharacterFrame(charType, frameIndex, animationName, totalFrames);
    if (frame) ctx.drawImage(frame, x * scale, y * scale, def.width * scale * 2, def.height * scale * 2);
  }

  function getCharacterDef(charType) { return CHARACTER_TYPES[charType]; }
  function registerCharacter(charType, def) { CHARACTER_TYPES[charType] = def; }
  function getCharacterTypes() { return Object.keys(CHARACTER_TYPES); }
  function setCharacterExpression(charType, expression) {
    const def = CHARACTER_TYPES[charType];
    if (def && def.features) def.features.expression = expression;
  }
  function setCharacterClothingStyle(charType, styleName) {
    const def = CHARACTER_TYPES[charType];
    const style = CLOTHING_STYLES[styleName];
    if (def && style) {
      def.features.clothingStyle = styleName;
      if (style.tops?.length) def.colors.shirt = style.tops[Math.floor(Math.random()*style.tops.length)];
      if (style.bottoms?.length) def.colors.pants = style.bottoms[Math.floor(Math.random()*style.bottoms.length)];
    }
  }
  function getClothingStyle(styleName) { return CLOTHING_STYLES[styleName]; }
  function getAvailableClothingStyles() { return Object.keys(CLOTHING_STYLES); }
  function getExpression(name) { return EXPRESSIONS[name] || EXPRESSIONS.neutral; }
  function getAvailableExpressions() { return Object.keys(EXPRESSIONS); }
  function clearCache() {}

  // ── Public API ──────────────────────────────────────────────
  window.spriteSystem = {
    CHARACTER_TYPES, getCharacterDef, registerCharacter, getCharacterTypes,
    generateSpriteSheet, generateAnimationFrames, generateCharacterFrame,
    createAnimatedSprite, drawCharacterToContext,
    EXPRESSIONS, setCharacterExpression, getExpression, getAvailableExpressions,
    CLOTHING_STYLES, setCharacterClothingStyle, getClothingStyle, getAvailableClothingStyles,
    ANIMATION_STATES, clearCache, getSpriteDef: getCharacterDef,
  };

  console.log('🎨 Smooth sprite system loaded:', Object.keys(CHARACTER_TYPES).length, 'characters,',
    Object.keys(EXPRESSIONS).length, 'expressions,', Object.keys(CLOTHING_STYLES).length, 'clothing styles');
})();