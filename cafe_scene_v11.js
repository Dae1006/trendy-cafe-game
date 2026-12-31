/**
 * cafe_scene_v11.js - PixiJS Enhanced Cafe Scene
 * 
 * Upgrades cafe scene rendering to use PixiJS for GPU acceleration
 * while maintaining Canvas 2D fallback for compatibility.
 */

(function() {
  "use strict";

  // ── Constants ──────────────────────────────────────────────
  const W = 320, H = 200;
  const P = 2;

  // ── Color Palette (Week 1: Warm Cozy Palette) ─────────────
  const C = {
    // Base browns from palette
    wallTop: window.palette?.PALETTE?.cream1 || "#F5E6D3",
    wallMid: window.palette?.PALETTE?.brown4 || "#D4C4A8",
    wallBot: window.palette?.PALETTE?.brown3 || "#C4A882",
    baseboard: window.palette?.PALETTE?.brown1 || "#5C4033",
    floorFront: window.palette?.PALETTE?.brown2 || "#A0826D",
    floorBack: window.palette?.PALETTE?.brown1 || "#8B7355",
    floorDark: window.palette?.EXTENDED?.[window.palette?.PALETTE?.brown1 + '_dark'] || "#7A6B4F",
    wood: window.palette?.PALETTE?.brown1 || "#9B6E4F",
    woodLight: window.palette?.PALETTE?.brown2 || "#B8956A",
    woodDark: window.palette?.EXTENDED?.[window.palette?.PALETTE?.brown1 + '_dark'] || "#654321",
    chair: window.palette?.PALETTE?.brown2 || "#8B5E3C",
    chairDark: window.palette?.EXTENDED?.[window.palette?.PALETTE?.brown2 + '_dark'] || "#7A4E2C",
    counterTop: window.palette?.EXTENDED?.[window.palette?.PALETTE?.brown1 + '_dark'] || "#5C3D2E",
    counter: window.palette?.PALETTE?.brown1 || "#654321",
    counterDark: window.palette?.EXTENDED?.[window.palette?.PALETTE?.brown1 + '_dark'] || "#4A3020",
    baristaSkin: window.palette?.SKIN_TONES?.light || "#FDDCB5",
    baristaShirt: "#2C5F7C",
    baristaPants: window.palette?.PALETTE?.gray1 || "#3B3B3F",
    baristaHair: window.palette?.PALETTE?.brown1 || "#3B2F1B",
    windowFrame: window.palette?.PALETTE?.gray1 || "#5A4A3A",
    doorFrame: window.palette?.EXTENDED?.[window.palette?.PALETTE?.brown1 + '_dark'] || "#4A3020",
    doorGlass: window.palette?.PALETTE?.blue2 || "#A8C8E0",
    skyDay: ["#87CEEB","#B0E0F0","#D6F0FF"],
    skySunset: ["#FF6B35","#FF9966","#FFD4A0"],
    skyNight: ["#0D1B2A","#1B2838","#2C3E50"],
    neonPink: "#FF6EC7",
    neonBlue: "#4FC3F7",
    neonWarm: "#FFD54F",
    neonGreen: "#4CAF50",
    lampGlow: "rgba(255,213,79,",
    cupWhite: window.palette?.PALETTE?.cream1 || "#FAFAF8",
    coffeeDark: window.palette?.EXTENDED?.[window.palette?.PALETTE?.brown1 + '_dark'] || "#3C2415",
    pastry: ["#E8C87A","#C49A6C","#A0724A","#D4A574"],
    plantGreen: window.palette?.PALETTE?.green1 || "#4CAF50",
    plantPot: window.palette?.PALETTE?.brown2 || "#C67B30",
    customer1: [window.palette?.PALETTE?.cream2 || "#E8C87A", "#FFD700", window.palette?.SKIN_TONES?.light || "#FDDCB5", window.palette?.PALETTE?.red1 || "#D32F2F"],
    customer2: [window.palette?.PALETTE?.brown1 || "#5C4033", window.palette?.PALETTE?.brown2 || "#8B6914", window.palette?.SKIN_TONES?.light || "#FDDCB5", window.palette?.PALETTE?.blue1 || "#1565C0"],
    customer3: [window.palette?.PALETTE?.brown3 || "#DAA520", window.palette?.PALETTE?.gray1 || "#333333", window.palette?.SKIN_TONES?.light || "#FDDCB5", window.palette?.PALETTE?.green1 || "#2E7D32"],
    customer4: [window.palette?.PALETTE?.brown2 || "#6F4E37", window.palette?.PALETTE?.red2 || "#A0522D", window.palette?.SKIN_TONES?.dark || "#FDDCB5", window.palette?.PALETTE?.red1 || "#9C27B0"],
    nightGlow: "rgba(255,220,100,"
  };

  // ── State ──────────────────────────────────────────────────
  let canvas, ctx;
  let usePixiJS = false;
  let animTime = 0;
  let lastTs = 0;
  let timeOfDay = 0.3;
  let timeSpeed = 0.004;
  let particles = [];
  const MAX_PARTICLES = 80;
  
  // Phase 2 integration
  let effectsInitialized = false;
  let particleSystemEnabled = true;
  
  // Phase 3: Weather system integration
  let weatherEnabled = true;
  
  // ── Parallax Layer System (Phase 1 Foundation) ───────────────
  const PARALLAX_LAYERS = {
    background: { scrollSpeed: 0.3, zIndex: 1, offsetX: 0 },  // Sky, distant buildings
    midground: { scrollSpeed: 0.7, zIndex: 2, offsetX: 0 },   // Walls, windows, shelves
    foreground: { scrollSpeed: 1.0, zIndex: 3, offsetX: 0 },  // Characters, furniture
  };
  
  let parallaxEnabled = true;
  let lastMouseX = 0;

  // ── Color Helpers ──────────────────────────────────────────
  function lerp(a, b, t) { return a + (b - a) * Math.max(0, Math.min(1, t)); }
  
  function lerpColor(c1, c2, t) {
    const r1=parseInt(c1.slice(1,3),16),g1=parseInt(c1.slice(3,5),16),b1=parseInt(c1.slice(5,7),16);
    const r2=parseInt(c2.slice(1,3),16),g2=parseInt(c2.slice(3,5),16),b2=parseInt(c2.slice(5,7),16);
    return "#"+[Math.round(lerp(r1,r2,t)),Math.round(lerp(g1,g2,t)),Math.round(lerp(b1,b2,t))].map(v=>v.toString(16).padStart(2,'0')).join('');
  }

  function shadeColor(hex, amt) {
    const r=parseInt(hex.slice(1,3),16),g=parseInt(hex.slice(3,5),16),b=parseInt(hex.slice(5,7),16);
    return "#"+[Math.max(0,Math.min(255,r+amt)),Math.max(0,Math.min(255,g+amt)),Math.max(0,Math.min(255,b+amt))].map(v=>v.toString(16).padStart(2,'0')).join('');
  }

  function rgbStr(r,g,b,a=1) { return `rgba(${r},${g},${b},${a})`; }

  // ── Parallax Update ─────────────────────────────────────────
  function updateParallax(mouseX) {
    if (!parallaxEnabled) return;
    
    // Calculate offset based on mouse position (subtle effect)
    const centerX = W / 2;
    const delta = (mouseX - centerX) / centerX;  // -1 to 1
    
    // Update each layer's offset with different speeds
    PARALLAX_LAYERS.background.offsetX = delta * 2;   // Slowest
    PARALLAX_LAYERS.midground.offsetX = delta * 5;    // Medium
    PARALLAX_LAYERS.foreground.offsetX = delta * 8;   // Fastest
  }

  // ── Smooth Drawing Helpers ─────────────────────────────────
  function fillRect(x,y,w,h,color) {
    ctx.fillStyle = color;
    ctx.fillRect(x*P, y*P, w*P, h*P);
  }

  function pxLine(x1,y1,x2,y2,color,width=1) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width * P;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1*P, y1*P);
    ctx.lineTo(x2*P, y2*P);
    ctx.stroke();
  }

  // Smooth rounded rectangle
  function smoothRoundRect(x,y,w,h,r,color) {
    r = Math.min(r, w/2, h/2);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo((x+r)*P, y*P);
    ctx.lineTo((x+w-r)*P, y*P);
    ctx.quadraticCurveTo((x+w)*P, y*P, (x+w)*P, (y+r)*P);
    ctx.lineTo((x+w)*P, (y+h-r)*P);
    ctx.quadraticCurveTo((x+w)*P, (y+h)*P, (x+w-r)*P, (y+h)*P);
    ctx.lineTo((x+r)*P, (y+h)*P);
    ctx.quadraticCurveTo(x*P, (y+h)*P, x*P, (y+h-r)*P);
    ctx.lineTo(x*P, (y+r)*P);
    ctx.quadraticCurveTo(x*P, y*P, (x+r)*P, y*P);
    ctx.closePath();
    ctx.fill();
  }

  // Smooth ellipse
  function smoothEllipse(cx,cy,rx,ry,color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(cx*P, cy*P, rx*P, ry*P, 0, 0, Math.PI*2);
    ctx.fill();
  }

  // Smooth circle
  function smoothCircle(cx,cy,r,color) {
    smoothEllipse(cx,cy,r,r,color);
  }

  // Gradient fill for smooth surfaces
  function smoothGradientRect(x,y,w,h,c1,c2,vertical) {
    const grad = vertical
      ? ctx.createLinearGradient(x*P, y*P, x*P, (y+h)*P)
      : ctx.createLinearGradient(x*P, y*P, (x+w)*P, y*P);
    grad.addColorStop(0, c1);
    grad.addColorStop(1, c2);
    ctx.fillStyle = grad;
    ctx.fillRect(x*P, y*P, w*P, h*P);
  }

  // Soft shadow
  function smoothShadow(cx,cy,w,h,alpha) {
    ctx.save();
    ctx.globalAlpha = alpha || 0.15;
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.ellipse(cx*P, cy*P, w*P, h*P, 0, 0, Math.PI*2);
    ctx.fill();
    ctx.restore();
  }

  // ── Particle System ─────────────────────────────────────────
  class Particle {
    constructor(type, x, y, vx, vy, life, color, size) {
      this.type = type;
      this.x = x; this.y = y;
      this.vx = vx || 0; this.vy = vy || -0.2;
      this.life = life || 1;
      this.maxLife = this.life;
      this.color = color;
      this.size = size || 1;
    }
    update(dt) {
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.life -= dt * 0.5;
      if (this.type === 'steam') {
        this.vx += Math.sin(performance.now() * 0.003 + this.x) * 0.01;
        this.size = Math.max(0.5, this.life / this.maxLife);
      } else if (this.type === 'sparkle') {
        this.life -= dt * 2;
      } else if (this.type === 'firefly') {
        this.vx += (Math.random() - 0.5) * 0.02;
        this.vy += (Math.random() - 0.5) * 0.02;
      }
    }
    draw(ctx, scale) {
      const alpha = Math.max(0, this.life / this.maxLife);
      if (this.type === 'steam') {
        ctx.fillStyle = `rgba(255,255,255,${alpha * 0.3})`;
        ctx.fillRect(this.x * scale, this.y * scale, this.size * scale * 2, this.size * scale * 2);
      } else if (this.type === 'sparkle') {
        const s = this.size * alpha;
        ctx.fillStyle = `rgba(255,255,200,${alpha})`;
        ctx.fillRect(this.x * scale + Math.sin(performance.now() * 0.01) * 2, this.y * scale, s * scale, s * scale);
      } else if (this.type === 'firefly') {
        const glow = 0.5 + 0.5 * Math.sin(performance.now() * 0.005 + this.x);
        ctx.fillStyle = `rgba(255,230,100,${alpha * glow})`;
        ctx.fillRect(this.x * scale - 1, this.y * scale - 1, 2 * scale, 2 * scale);
      } else if (this.type === 'dust') {
        ctx.fillStyle = `rgba(255,255,200,${alpha * 0.15})`;
        ctx.fillRect(this.x * scale, this.y * scale, this.size * scale, this.size * scale);
      }
    }
  }

  function spawnParticles(timeOfDay) {
    if (Math.random() < 0.3 && particles.filter(p=>p.type==='steam').length < 15) {
      particles.push(new Particle('steam', 218, 42, (Math.random()-0.5)*0.1, -0.3-Math.random()*0.2, 2+Math.random()));
    }
    if (Math.random() < 0.2 && particles.filter(p=>p.type==='steam').length < 10) {
      const cupPositions = [[90,88],[100,88],[47,76]];
      const cp = cupPositions[Math.floor(Math.random()*cupPositions.length)];
      particles.push(new Particle('steam', cp[0]+Math.random()*4, cp[1], (Math.random()-0.5)*0.05, -0.2-Math.random()*0.1, 1.5+Math.random()));
    }
    if (timeOfDay > 0.4 && Math.random() < 0.15 && particles.filter(p=>p.type==='sparkle').length < 10) {
      particles.push(new Particle('sparkle', 62+Math.random()*30, 48+Math.random()*8, (Math.random()-0.5)*0.3, (Math.random()-0.5)*0.3, 0.8+Math.random()*0.5, "#FFD700", 1+Math.random()));
    }
    if (timeOfDay > 0.6 && Math.random() < 0.08 && particles.filter(p=>p.type==='firefly').length < 20) {
      particles.push(new Particle('firefly', 30+Math.random()*250, 30+Math.random()*140, (Math.random()-0.5)*0.15, (Math.random()-0.5)*0.15, 3+Math.random()*4, "rgba(255,230,100,", 1));
    }
    if (Math.random() < 0.05 && particles.filter(p=>p.type==='dust').length < 15) {
      particles.push(new Particle('dust', 80+Math.random()*160, 20+Math.random()*40, (Math.random()-0.5)*0.03, 0.02+Math.random()*0.03, 4+Math.random()*4));
    }
    particles = particles.filter(p => p.life > 0);
    if (particles.length > MAX_PARTICLES) {
      particles = particles.slice(-MAX_PARTICLES);
    }
  }

  function drawParticles(ctx, scale) {
    for (const p of particles) {
      p.draw(ctx, scale);
    }
  }

  // ── Sky & Background ───────────────────────────────────────
  function drawSky() {
    const t = timeOfDay;
    let top,mid,bot;
    
    if (t < 0.4) {
      const u = t / 0.4;
      top=lerpColor(C.skyDay[0],C.skySunset[0],u);
      mid=lerpColor(C.skyDay[1],C.skySunset[1],u);
      bot=lerpColor(C.skyDay[2],C.skySunset[2],u);
    } else if (t < 0.7) {
      const u = (t-0.4)/0.3;
      top=lerpColor(C.skySunset[0],C.skyNight[0],u);
      mid=lerpColor(C.skySunset[1],C.skyNight[1],u);
      bot=lerpColor(C.skySunset[2],C.skyNight[2],u);
    } else {
      top=C.skyNight[0]; mid=C.skyNight[1]; bot=C.skyNight[2];
    }

    for (let row=0;row<30;row++) {
      const c = row<10 ? top : row<20 ? mid : bot;
      fillRect(30, 10+row, 90, 1, c);
    }

    if (t > 0.6) {
      const starAlpha = Math.min(1, (t-0.6)*5);
      const stars = [[35,12],[50,18],[65,14],[80,22],[95,16],[105,11],[72,25],[45,28],[88,13]];
      for (const [sx,sy] of stars) {
        const twinkle = 0.5+0.5*Math.sin(animTime*3+sx+sy);
        fillRect(sx, sy, 1, 1, rgbStr(255,255,255,starAlpha*twinkle));
      }
    }

    drawBuildings(t);
    drawStreetTraffic(t);
  }

  function drawBuildings(t) {
    const darkness = lerp(0.2, 0.85, t < 0.5 ? t*2 : Math.min(1,(t-0.3)*3));
    
    fillRect(32, 26, 14, 14, rgbStr(50,40,35,darkness));
    fillRect(34, 28, 10, 12, rgbStr(55,45,40,darkness*0.9));
    fillRect(50, 20, 10, 20, rgbStr(60,50,45,darkness));
    fillRect(52, 22, 6, 16, rgbStr(65,55,50,darkness*0.9));
    fillRect(64, 28, 18, 12, rgbStr(45,35,30,darkness));
    fillRect(86, 22, 12, 18, rgbStr(55,45,40,darkness));
    
    if (t > 0.3) {
      const winGlow = Math.min(1, (t-0.3)*2);
      const windowPositions = [
        [34,29],[38,29],[34,33],[38,33],
        [53,24],[57,24],[53,28],[57,28],
        [68,30],[73,30],[68,34],[73,34],
        [89,25],[91,25],[89,29],[91,29],
      ];
      for (const [wx,wy] of windowPositions) {
        if (Math.sin(wx*7.3+wy*11.1+animTime*0.1) > -0.5) {
          const flicker = 0.6+0.4*Math.sin(animTime*2+wx+wy);
          fillRect(wx, wy, 2, 2, rgbStr(255,220,100,winGlow*flicker*0.7));
        }
      }
    }
  }

  function drawStreetTraffic(t) {
    fillRect(28, 39, 94, 1, rgbStr(50,50,50,lerp(0.15,0.7,t)));
    
    const carX = 28 + ((animTime*20) % 96);
    if (carX < 122) {
      fillRect(carX, 37, 10, 4, rgbStr(40,40,50,lerp(0.6,0.9,t)));
      fillRect(carX+2, 36, 6, 3, rgbStr(45,45,55,lerp(0.5,0.8,t)));
      
      const lightOn = t > 0.3;
      if (lightOn) {
        const hlAlpha = Math.min(1,(t-0.3)*2);
        fillRect(carX+10, 38, 2, 1, rgbStr(255,255,200,hlAlpha*0.9));
        fillRect(carX-1, 38, 1, 1, rgbStr(255,60,40,hlAlpha*0.7));
        
        if (t > 0.5) {
          const beamGrad = ctx.createLinearGradient(carX*P+10*P, 38*P, carX*P+30*P, 42*P);
          beamGrad.addColorStop(0, rgbStr(255,255,200,(t-0.5)*0.3));
          beamGrad.addColorStop(1, rgbStr(255,255,200,0));
          ctx.fillStyle = beamGrad;
          ctx.fillRect(carX*P+10*P, 38*P, 20*P, 4*P);
        }
      }
    }
    
    const personX = 35 + ((animTime*10+60) % 90);
    if (personX > 28 && personX < 118) {
      const bobY = Math.sin(animTime*4)*1;
      fillRect(Math.round(personX), Math.round(37+bobY), 3, 5, rgbStr(60,50,45,lerp(0.7,0.9,t)));
      fillRect(Math.round(personX)+1, Math.round(35+bobY), 2, 2, rgbStr(80,70,60,lerp(0.6,0.9,t)));
    }

    if (t > 0.4) {
      const treeGlow = Math.min(1,(t-0.4)*2);
      fillRect(30, 34, 2, 6, rgbStr(30,50,20,treeGlow*0.5));
      fillRect(29, 32, 4, 3, rgbStr(40,80,30,treeGlow*0.4));
    }
  }

  // ── Room Structure ──────────────────────────────────────────
  function drawRoom() {
    for (let row=0;row<55;row++) {
      const t = row/55;
      const c = lerpColor(C.wallTop,C.wallMid,t);
      fillRect(0, row, 320, 1, c);
    }

    for (let i=0;i<40;i++) {
      pxLine(i*8, 0, i*8, 55, rgbStr(200,190,170,0.1));
    }

    fillRect(0, 55, 320, 4, C.wallBot);
    fillRect(0, 58, 320, 2, C.baseboard);

    for (let row=60;row<H;row++) {
      const shade = ((row-60)%12<6) ? C.floorFront : C.floorBack;
      fillRect(0, row, 320, 1, shade);
    }
    
    for (let i=0;i<8;i++) {
      const lx = 20+i*40;
      pxLine(lx, 60, lx-5, H, rgbStr(139,115,85,0.2));
      pxLine(lx+20, 60, lx+15, H, rgbStr(139,115,85,0.15));
    }

    fillRect(0, 59, 320, 2, rgbStr(0,0,0,0.15));
  }

  // ── Window & Door ──────────────────────────────────────────
  function drawWindow() {
    fillRect(26, 6, 98, 38, C.windowFrame);
    
    const skyT = timeOfDay;
    let glassC;
    if (skyT < 0.4) {
      glassC = lerpColor('#87CEEB','#FFB06A',skyT/0.4);
    } else if (skyT < 0.7) {
      glassC = lerpColor('#FFB06A','#1a1a3e',(skyT-0.4)/0.3);
    } else {
      glassC = '#1a1a3e';
    }
    fillRect(30, 10, 90, 30, glassC);

    drawSky();

    pxLine(75, 10, 75, 40, C.windowFrame, 2);
    pxLine(30, 25, 120, 25, C.windowFrame, 2);

    fillRect(32, 12, 6, 14, rgbStr(255,255,255,0.08));
    fillRect(90, 16, 4, 10, rgbStr(255,255,255,0.05));

    fillRect(24, 44, 102, 3, '#A08060');
    fillRect(24, 44, 102, 1, '#B89870');
    fillRect(24, 47, 102, 1, rgbStr(0,0,0,0.15));

    if (Math.sin(animTime*0.5)>-0.3) {
      fillRect(115, 40, 4, 4, C.plantPot);
      const sway = Math.sin(animTime*2)*0.5;
      fillRect(Math.round(116+sway), 38, 2, 3, C.plantGreen);
      fillRect(Math.round(117+sway), 36, 2, 3, '#66BB6A');
    }
  }

  function drawDoor() {
    const dx=140, dy=40;
    fillRect(dx-2, dy-2, 8, 44, C.doorFrame);
    fillRect(dx, dy+2, 4, 36, rgbStr(168,200,224,lerp(0.3,0.6,timeOfDay)));
    fillRect(dx+3, dy+28, 2, 3, '#C0A060');
    fillRect(dx-1, dy+38, 6, 2, rgbStr(0,0,0,0.2));
  }

  // ── Counter & Equipment ─────────────────────────────────────
  function drawCounter() {
    const cx=200;
    fillRect(cx, 50, 70, 108, C.counter);
    fillRect(cx+4, 50, 62, 104, C.counterTop);
    fillRect(cx, 50, 70, 3, '#8B6914');
    fillRect(cx, 50, 3, 108, '#8B6914');
    
    for (let i=0;i<4;i++) {
      const px2 = cx+8+i*17;
      fillRect(px2, 70, 13, 50, C.counterDark);
      fillRect(px2+1, 71, 11, 48, shadeColor(C.counterTop,-8));
    }

    drawCoffeeMachine(cx+6, 28);
    drawCupsOnCounter(cx+50, 30);
    drawPastryCase(cx+15, 40);
    drawCoffeeShelf();
  }

  function drawCoffeeMachine(x,y) {
    fillRect(x, y, 28, 24, '#C8C8C8');
    fillRect(x+1, y+1, 26, 22, '#E0E0E0');
    fillRect(x+3, y-7, 22, 9, '#A8A8A8');
    fillRect(x+5, y-6, 18, 7, '#C0C0C0');
    fillRect(x+10, y+19, 8, 4, '#909090');
    
    const pfAngle = Math.sin(animTime*2.5)*3;
    fillRect(x+16, y+22+pfAngle, 6, 2, '#5C4033');
    fillRect(x+22, y+21+pfAngle, 3, 4, '#7B5B3A');
    pxLine(x+4, y+13, x+8, y+24, '#E0E0E0', 1);
    fillRect(x+4, y+24, 20, 3, '#909090');
    
    const lightBlink = Math.sin(animTime*6) > -0.3;
    if (lightBlink) {
      fillRect(x+8, y+7, 3, 3, '#E74C3C');
      fillRect(x+14, y+7, 3, 3, '#27AE60');
      fillRect(x+20, y+7, 3, 3, '#F39C12');
    } else {
      fillRect(x+8, y+7, 3, 3, '#9B3B3B');
      fillRect(x+14, y+7, 3, 3, '#9B3B3B');
      fillRect(x+20, y+7, 3, 3, '#9B3B3B');
    }

    for (let i=0;i<2;i++) {
      const ex = x+8+i*9;
      fillRect(ex, y+26, 4, 4, C.cupWhite);
      fillRect(ex+1, y+27, 2, 1, C.coffeeDark);
    }

    for (let s=0;s<5;s++) {
      const sx = x+10+Math.sin(animTime*3+s*1.8)*4;
      const sy = y-8-s*5-Math.sin(animTime*2+s)*2;
      const alpha = Math.max(0, 0.4 - s*0.07);
      fillRect(Math.round(sx), Math.round(sy), 2, 2, rgbStr(255,255,255,alpha));
    }
  }

  function drawCupsOnCounter(x,y) {
    fillRect(x-1, y+8, 10, 2, '#E8E0D8');
    fillRect(x, y+4, 6, 5, C.cupWhite);
    fillRect(x+1, y+5, 4, 3, C.coffeeDark);
    pxLine(x+7, y+4, x+9, y+6, C.cupWhite, 2);
    fillRect(x+12, y+2, 4, 6, '#F0E8D8');
    fillRect(x+12, y+1, 4, 2, '#C0B090');
  }

  function drawPastryCase(x,y) {
    fillRect(x, y-2, 20, 14, '#808080');
    fillRect(x+1, y-1, 18, 12, rgbStr(200,220,240,0.3));
    fillRect(x+2, y+3, 16, 1, '#B0B0B0');
    fillRect(x+3, y-1, 5, 3, C.pastry[0]);
    fillRect(x+7, y+4, 4, 3, C.pastry[2]);
    fillRect(x+13, y-1, 3, 3, C.pastry[3]);
    fillRect(x+2, y, 3, 8, rgbStr(255,255,255,0.12));
  }

  function drawCoffeeShelf() {
    const sy=15;
    fillRect(205, sy, 60, 3, C.shelf || '#8B6914');
    
    for (let i=0;i<4;i++) {
      const bx=210+i*14;
      fillRect(bx, sy-8, 8, 8, `hsl(${25+i*5},${40+i*5}%,${35-i*3}%)`);
      fillRect(bx+2, sy-6, 4, 3, '#F5F0E8');
      pxLine(bx, sy-7, bx+8, sy-7, `hsl(${30+i*10},60%,55%)`, 1);
    }
    
    for (let i=0;i<3;i++) {
      const mx=220+i*15;
      fillRect(mx+2, sy+3, 2, 2, '#808080');
      fillRect(mx, sy+5, 6, 7, C.cupWhite);
      pxLine(mx-1, sy+6, mx-1, sy+11, C.cupWhite, 2);
      fillRect(mx+1, sy+7, 4, 3, C.coffeeDark);
    }
    
    fillRect(258, sy-9, 10, 9, '#6B3A2A');
    fillRect(260, sy-7, 6, 4, rgbStr(255,255,255,0.1));
    
    const plantSway = Math.sin(animTime*1.2)*1;
    fillRect(Math.round(260+plantSway), sy-14, 3, 4, C.plantGreen);
    fillRect(Math.round(261+plantSway), sy-17, 3, 4, '#66BB6A');
    fillRect(259, sy-10, 5, 5, C.plantPot);
  }

  // ── Tables & Chairs (Enhanced Phase 2) ─────────────────────
  function drawTable(x,y) {
    fillRect(x-2, y, 16, 8, C.wood);
    fillRect(x-1, y-1, 14, 3, C.woodLight);
    fillRect(x+5, y+8, 2, 10, C.wood);
    fillRect(x+9, y+8, 2, 10, C.wood);
    fillRect(x+1, y-1, 10, 1, rgbStr(255,255,255,0.05));
    
    // Shadow under table
    const shadowAlpha = timeOfDay < 0.5 ? 0.25 : 0.15;
    fillRect(x-1, y+16, 14, 2, rgbStr(0,0,0,shadowAlpha));
  }

  function drawChair(cx,cy) {
    // Seat - smooth rounded
    smoothRoundRect(cx, cy, 6, 3, 1.5, C.chair);
    // Back - smooth curved top
    ctx.fillStyle = C.chair;
    ctx.beginPath();
    ctx.moveTo((cx+1)*P, (cy-4)*P);
    ctx.quadraticCurveTo((cx+3)*P, (cy-5)*P, (cx+5)*P, (cy-4)*P);
    ctx.lineTo((cx+5)*P, cy*P);
    ctx.lineTo((cx+1)*P, cy*P);
    ctx.closePath();
    ctx.fill();
    // Back support
    pxLine(cx+1, cy-4, cx+1, cy, C.chair, 2);
    pxLine(cx+4, cy-4, cx+4, cy, C.chair, 2);
    pxLine(cx+0.5, cy-4, cx+5.5, cy-4, C.chair, 2);
    // Legs - smooth
    smoothRoundRect(cx+0.5, cy+3, 1.5, 6, 0.5, C.chairDark);
    smoothRoundRect(cx+4, cy+3, 1.5, 6, 0.5, C.chairDark);
    
    // Soft shadow
    const shadowAlpha = timeOfDay < 0.5 ? 0.18 : 0.1;
    smoothShadow(cx+3, cy+8, 3, 0.8, shadowAlpha);
  }

  // ── Foreground Elements (Phase 2: Depth & Composition) ────
  function drawForegroundElements() {
    // Hanging plants from ceiling
    drawHangingPlant(25, 0);
    drawHangingPlant(290, 0);
    
    // Foreground table edge (bottom depth cue)
    drawForegroundTableEdge(0, 175);
    
    // Window frame foreground shadow
    drawWindowFrameShadow(24, 58);
    
    // Environmental details on tables (books, cups)
    drawTableDetails(75, 70);
    drawTableDetails(85, 95);
    drawTableDetails(45, 80);
  }

  function drawHangingPlant(x, y) {
    // Hanging rope
    const sway = Math.sin(animTime * 1.2) * 1.5;
    fillRect(x + Math.round(sway), y, 2, 8, '#8B7355');
    
    // Pot
    fillRect(x - 2 + Math.round(sway), y + 6, 6, 4, C.plantPot);
    
    // Trailing leaves
    const leafSway = Math.sin(animTime * 1.5) * 2;
    fillRect(x - 3 + Math.round(leafSway), y + 10, 3, 5, C.plantGreen);
    fillRect(x + 2 + Math.round(leafSway), y + 10, 3, 5, '#66BB6A');
    fillRect(x - 1 + Math.round(leafSway), y + 12, 2, 4, '#558B2F');
  }

  function drawForegroundTableEdge(x, y) {
    // Foreground table edge (depth cue at bottom)
    fillRect(x, y, 320, 25, rgbStr(90, 60, 40, 0.3));
    fillRect(x, y, 320, 3, rgbStr(180, 140, 100, 0.4));
    
    // Wood grain pattern
    for (let i = 0; i < 20; i++) {
      const gx = i * 16;
      pxLine(gx, y + 5, gx, y + 25, rgbStr(120, 80, 50, 0.15));
    }
  }

  function drawWindowFrameShadow(x, y) {
    // Cast shadow from window frame
    const shadowIntensity = timeOfDay < 0.5 ? 0.15 : 0.08;
    fillRect(x, y, 102, 2, rgbStr(0, 0, 0, shadowIntensity));
    fillRect(x + 2, y + 2, 98, 1, rgbStr(0, 0, 0, shadowIntensity * 0.5));
  }

  function drawTableDetails(x, y) {
    // Books, cups, and small items on tables
    const detailSeed = (x * 7 + y * 13) % 3;
    
    if (detailSeed === 0) {
      // Book stack
      fillRect(x + 2, y - 2, 4, 2, '#8B475D');
      fillRect(x + 3, y - 3, 3, 1, '#6B8CA0');
    } else if (detailSeed === 1) {
      // Coffee cup
      fillRect(x + 10, y - 1, 3, 3, C.cupWhite);
      fillRect(x + 11, y, 1, 1, C.coffeeDark);
    } else {
      // Small plant
      fillRect(x + 6, y - 2, 2, 2, C.plantGreen);
      fillRect(x + 6, y - 1, 2, 1, C.plantPot);
    }
  }

  // ── Characters ──────────────────────────────────────────────
  function drawCustomer(x,y,colors,idx) {
    const bob = Math.sin(animTime*1.8+idx*2)*0.5;
    const headY = y-16+bob;
    const cx = x + 3; // center x
    
    // Soft shadow under character
    smoothShadow(cx, y+14, 5, 1.5, 0.12);
    
    // Body - smooth rounded torso with gradient
    smoothGradientRect(x-1, headY+6, 8, 10, shadeColor(colors[3],15), colors[3], false);
    smoothRoundRect(x, headY+7, 6, 8, 2, shadeColor(colors[3],-8));
    
    // Legs (for standing customers) - smooth rounded
    if (y > 70) {
      smoothRoundRect(x-1, y+8, 2, 5, 1, '#5C6B7A');
      smoothRoundRect(x+5, y+8, 2, 5, 1, '#5C6B7A');
      smoothRoundRect(Math.max(0,x-2), y+12, 3, 2, 0.5, '#2C2C2C');
      smoothRoundRect(Math.max(0,x+4), y+12, 3, 2, 0.5, '#2C2C2C');
    }
    
    // Head - smooth oval with gradient
    smoothEllipse(cx, headY+3, 3.5, 3.5, colors[2]);
    // Head highlight
    smoothEllipse(cx-1, headY+1.5, 1.5, 1, rgbStr(255,255,255,0.1));
    
    // Hair - smooth curve
    smoothEllipse(cx, headY-0.5, 4, 2, colors[0]);
    ctx.strokeStyle = colors[0];
    ctx.lineWidth = 2*P;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo((x-1)*P, (headY-1)*P);
    ctx.quadraticCurveTo(cx*P, (headY-2.5)*P, (x+5)*P, (headY-1)*P);
    ctx.stroke();
    
    // Facial features - smooth
    const blinkInterval = animTime*4+idx;
    if (Math.sin(blinkInterval) > -0.7) {
      // Eyes - smooth circles
      smoothCircle(x+0.5, headY+2, 0.7, '#2C2C2C');
      smoothCircle(x+4.5, headY+2, 0.7, '#2C2C2C');
      // Eye highlights
      smoothCircle(x+0.8, headY+1.7, 0.3, '#FFFFFF');
      smoothCircle(x+4.8, headY+1.7, 0.3, '#FFFFFF');
    } else {
      // Eyes closed (blink) - smooth lines
      ctx.strokeStyle = '#2C2C2C';
      ctx.lineWidth = 1*P;
      ctx.beginPath();
      ctx.moveTo(x*P, (headY+2)*P);
      ctx.lineTo((x+2)*P, (headY+2)*P);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo((x+4)*P, (headY+2)*P);
      ctx.lineTo((x+6)*P, (headY+2)*P);
      ctx.stroke();
    }
    
    // Mouth - smooth curve
    ctx.strokeStyle = shadeColor(colors[2],-20);
    ctx.lineWidth = 1*P;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (idx === 0) {
      // Happy smile - curved
      ctx.arc((x+3)*P, (headY+4.5)*P, 1.5*P, 0.2, Math.PI-0.2);
    } else if (idx === 1) {
      // Neutral line
      ctx.moveTo((x+2)*P, (headY+4)*P);
      ctx.lineTo((x+4)*P, (headY+4)*P);
    } else {
      // Subtle smile
      ctx.arc((x+3)*P, (headY+4.5)*P, 1*P, 0.3, Math.PI-0.3);
    }
    ctx.stroke();
    
    // Blush - smooth circles
    if (idx === 0 || idx === 2) {
      smoothCircle(x+0.5, headY+3, 0.6, rgbStr(255, 180, 180, 0.25));
      smoothCircle(x+5.5, headY+3, 0.6, rgbStr(255, 180, 180, 0.25));
    }
    
    // Arms with swing - smooth curves
    const armSwing = Math.sin(animTime*2.5+idx*3)*2;
    ctx.fillStyle = colors[2];
    ctx.beginPath();
    ctx.moveTo((x+6)*P, (headY+8)*P);
    ctx.quadraticCurveTo((x+8)*P, (headY+8+armSwing)*P, (x+10)*P, (headY+9+armSwing)*P);
    ctx.lineTo((x+10)*P, (headY+11+armSwing)*P);
    ctx.quadraticCurveTo((x+8)*P, (headY+10+armSwing)*P, (x+6)*P, (headY+10)*P);
    ctx.closePath();
    ctx.fill();

    // Coffee cup in hand - smooth
    const cupBob = Math.sin(animTime*1.5)*0.3;
    const cupX = x+7;
    smoothRoundRect(cupX, y+1+cupBob, 4, 4, 1, C.cupWhite);
    smoothEllipse(cupX+2, y+2.5+cupBob, 1, 0.8, C.coffeeDark);
    
    // Steam from cup - smooth circles with fade
    for (let s=0;s<4;s++) {
      const ssx = cupX+2+Math.sin(animTime*5+s*1.2)*2;
      const ssy = y-3-s*4-Math.sin(animTime*3+s)*2;
      smoothCircle(ssx, ssy, 1-Math.max(0,0.35-s*0.08), rgbStr(255,255,255,Math.max(0,0.3-s*0.07)));
    }
    
    // Special item for idx 1 (phone)
    if (idx===1 && Math.sin(animTime*0.8)>-0.5) {
      smoothRoundRect(x+7, headY+11, 3, 2, 0.5, '#4A4A4A');
      smoothCircle(x+8.5, headY+11.5, 0.5, '#87CEEB');
    }
  }

  function drawBarista() {
    const bx=215, by=52;
    const breathe = Math.sin(animTime*1.8)*0.3;
    const cx = bx + 4; // center x
    
    // Soft shadow
    smoothShadow(cx, by+70, 5, 1.5, 0.12);
    
    // Legs - smooth rounded
    smoothRoundRect(bx, by+54, 2, 14, 1, C.baristaPants);
    smoothRoundRect(bx+5, by+54, 2, 14, 1, C.baristaPants);
    smoothRoundRect(bx-1, by+68, 4, 2, 0.5, '#2C2C2C');
    smoothRoundRect(bx+4, by+68, 4, 2, 0.5, '#2C2C2C');
    
    // Body - smooth gradient torso
    smoothGradientRect(bx-1, by+24, 10, 30, shadeColor(C.baristaShirt,15), C.baristaShirt, false);
    smoothRoundRect(bx, by+26, 8, 26, 2, shadeColor(C.baristaShirt,-5));
    // Apron - smooth
    smoothRoundRect(bx+1, by+30, 7, 20, 1.5, '#F5F0E8');
    smoothRoundRect(bx+2, by+31, 6, 18, 1, rgbStr(255,255,255,0.25));
    // Name tag
    smoothRoundRect(bx+3, by+35, 3, 2, 0.5, '#FFF8E1');
    
    // Arms - smooth curves with swing
    const armSwing = Math.sin(animTime*3)*2;
    ctx.fillStyle = C.baristaSkin;
    // Left arm
    ctx.beginPath();
    ctx.moveTo((bx-3)*P, (by+28)*P);
    ctx.quadraticCurveTo((bx-5)*P, (by+26+armSwing)*P, (bx-4)*P, (by+35+armSwing)*P);
    ctx.lineTo((bx-1)*P, (by+35+armSwing)*P);
    ctx.quadraticCurveTo((bx-2)*P, (by+28+armSwing)*P, (bx-1)*P, (by+28)*P);
    ctx.closePath();
    ctx.fill();
    // Right arm
    const rArmY = by+28-armSwing;
    ctx.beginPath();
    ctx.moveTo((bx+8)*P, (rArmY)*P);
    ctx.quadraticCurveTo((bx+11)*P, (rArmY-2)*P, (bx+10)*P, (rArmY+7)*P);
    ctx.lineTo((bx+7)*P, (rArmY+7)*P);
    ctx.quadraticCurveTo((bx+8)*P, (rArmY+2)*P, (bx+7)*P, (rArmY)*P);
    ctx.closePath();
    ctx.fill();
    
    // Head - smooth oval
    const headBob = breathe;
    smoothEllipse(cx, by+15+headBob, 3.5, 3.5, C.baristaSkin);
    smoothEllipse(cx-1, by+13.5+headBob, 1.5, 1, rgbStr(255,255,255,0.1));
    
    // Hair - smooth curve
    smoothEllipse(cx, by+11.5+headBob, 4, 2, C.baristaHair);
    ctx.strokeStyle = shadeColor(C.baristaHair,-10);
    ctx.lineWidth = 2*P;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo((bx)*P, (by+10+headBob)*P);
    ctx.quadraticCurveTo(cx*P, (by+8.5+headBob)*P, (bx+6)*P, (by+10+headBob)*P);
    ctx.stroke();
    
    // Facial features - smooth
    const blink = Math.sin(animTime*4) > -0.9;
    if (blink) {
      smoothCircle(bx+1, by+14+headBob, 0.7, '#2C2C2C');
      smoothCircle(bx+4, by+14+headBob, 0.7, '#2C2C2C');
      smoothCircle(bx+1.3, by+13.7+headBob, 0.3, '#FFFFFF');
      smoothCircle(bx+4.3, by+13.7+headBob, 0.3, '#FFFFFF');
    } else {
      ctx.strokeStyle = '#2C2C2C';
      ctx.lineWidth = 1*P;
      ctx.beginPath();
      ctx.moveTo((bx+1)*P, (by+14+headBob)*P);
      ctx.lineTo((bx+3)*P, (by+14+headBob)*P);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo((bx+4)*P, (by+14+headBob)*P);
      ctx.lineTo((bx+6)*P, (by+14+headBob)*P);
      ctx.stroke();
    }
    
    // Mouth - smooth smile
    ctx.strokeStyle = '#C89070';
    ctx.lineWidth = 1*P;
    ctx.beginPath();
    ctx.arc((bx+3)*P, (by+16.5+headBob)*P, 1.5*P, 0.2, Math.PI-0.2);
    ctx.stroke();
    
    // Blush
    smoothCircle(bx+0.5, by+15+headBob, 0.6, rgbStr(255, 180, 180, 0.2));
    smoothCircle(bx+5.5, by+15+headBob, 0.6, rgbStr(255, 180, 180, 0.2));
    
    // Steam particles - smooth
    for (let s=0;s<4;s++) {
      const sx = bx+10+Math.sin(animTime*5+s*2)*2;
      const sy = by+18-s*4-Math.sin(animTime*3+s)*1.5;
      smoothCircle(sx, sy, 1, rgbStr(255,255,255,Math.max(0,0.25-s*0.06)));
    }
  }

  // ── Lighting & Effects ──────────────────────────────────────
  function drawLights() {
    const glowIntensity = timeOfDay < 0.5 ? lerp(0.3,1,timeOfDay*2) : lerp(1,0.4,(timeOfDay-0.5)*2);
    
    for (let i=0;i<3;i++) {
      const lx = [80,160,240][i];
      pxLine(lx, 0, lx, 18, '#4A4A4A', 1);
      fillRect(lx-3, 18, 6, 5, '#D4A574');
      fillRect(lx-2, 19, 4, 3, '#FFC107');
      fillRect(lx-1, 20, 2, 1, rgbStr(255,255,200,0.5));
      
      for (let row=22;row<40;row++) {
        const spread = (row-22)*0.3;
        const alpha = Math.max(0, glowIntensity*(0.15-spread*0.003));
        fillRect(lx-spread, row, spread*2+1, 1, rgbStr(255,213,79,alpha));
      }
      
      const flicker = Math.sin(animTime*8+i*2.5)*0.1;
      fillRect(lx-1, 22, 2, 2, rgbStr(255,255,200,Math.max(0.3,glowIntensity+flicker)));
    }

    drawNeonSign();
  }

  function drawNeonSign() {
    const flicker = Math.sin(animTime*6) > -0.1 ? 1 : 0.7;
    
    for (let g=0;g<4;g++) {
      const alpha = 0.15*(4-g)/4*flicker;
      fillRect(56-g*2, 44-g, 36+g*4, 13+g*2, rgbStr(255,110,199,alpha));
    }
    
    const letters = [
      [[0,0],[1,0],[2,0],[0,1],[0,2],[0,3],[1,3]],
      [[4,0],[5,0],[6,0],[7,0],[4,1],[7,1],[5,2],[6,2],[4,3],[5,3],[6,3],[7,3]],
      [[9,0],[10,0],[11,0],[9,1],[11,1],[9,2],[11,2],[9,3]],
      [[13,0],[14,0],[15,0],[16,0],[13,1],[15,1],[13,2],[13,3],[14,3],[15,3]]
    ];
    
    const offsets = [0, 5, 9, 14];
    
    for (let li=0;li<letters.length;li++) {
      const ox = offsets[li]+60;
      const oy = 48;
      for (const [dx,dy] of letters[li]) {
        fillRect(ox+dx, oy+dy, 1, 1, C.neonPink);
        if (flicker > 0.8) {
          fillRect(ox+dx-1, oy+dy, 1, 1, rgbStr(255,110,199,0.3));
          fillRect(ox+dx+1, oy+dy, 1, 1, rgbStr(255,110,199,0.3));
        }
      }
    }
    
    pxLine(60, 57, 92, 57, rgbStr(79,195,247,0.6*flicker), 1);
    fillRect(60, 57, 32, 1, rgbStr(79,195,247,0.4*flicker));
    fillRect(96, 54, 1, 3, rgbStr(76,175,80,0.5*flicker));
    fillRect(95, 52, 3, 2, rgbStr(102,187,106,0.4*flicker));
  }

  function drawMenuBoard(x,y) {
    fillRect(x, y, 16, 20, '#3E2723');
    fillRect(x+1, y+1, 14, 18, '#4E342E');
    
    for (let i=0;i<7;i++) {
      pxLine(x+3, y+4+i*2.3, x+13, y+3+i*2.3, rgbStr(255,255,255,0.6), 1);
    }
    fillRect(x+5, y+1, 7, 2, '#FFF8E1');
    fillRect(x+10, y+6, 2, 2, '#FFD54F');
    fillRect(x+10, y+10, 2, 2, '#FFD54F');
    fillRect(x+9, y+14, 3, 2, '#FFD54F');
  }

  function drawAmbientLighting() {
    const t = timeOfDay;
    let warmth, brightness;
    if (t < 0.5) {
      warmth = lerp(1,0.85,t*2);
      brightness = lerp(1,0.7,t*2);
    } else {
      warmth = lerp(0.85,0.6,(t-0.5)*2);
      brightness = lerp(0.7,0.4,(t-0.5)*2);
    }

    fillRect(0, 0, W, H, rgbStr(255,180,80,0.06*brightness));

    const poolPositions = [[80,85],[160,85],[240,75]];
    for (const [px2,py] of poolPositions) {
      fillRect(px2-12, py, 24, 24, rgbStr(255,213,79,0.03*brightness));
      fillRect(px2-6, py+4, 12, 12, rgbStr(255,213,79,0.05*brightness));
    }

    if (t > 0.5) {
      const nightAlpha = (t-0.5)*0.3;
      fillRect(0, 0, W, H, rgbStr(10,10,30,nightAlpha));
      
      for (let row=42;row<60;row++) {
        const spread = (row-42)*0.5;
        fillRect(30-spread/2, row, 90+spread, 1, rgbStr(255,200,100,(t-0.5)*0.08));
      }
    }

    fillRect(195, 158, 85, 42, rgbStr(30,20,10,0.15));
  }

  function drawVignette() {
    for (let i=0;i<10;i++) {
      const a = (i/10)*0.08;
      fillRect(0, 0, W, i, rgbStr(40,30,20,a));
      fillRect(0, H-i-1, W, i+1, rgbStr(40,30,20,a));
    }
    for (let i=0;i<8;i++) {
      const a = (i/8)*0.06;
      fillRect(0, 0, i+1, H, rgbStr(40,30,20,a));
      fillRect(W-i-1, 0, i+1, H, rgbStr(40,30,20,a));
    }
  }

  // ── Main Draw Function ──────────────────────────────────────
  function draw() {
    ctx.clearRect(0, 0, W*P, H*P);
    fillRect(0, 0, W, H, '#2A1F14');
    
    // Background layer (sky, distant buildings) - slowest parallax
    const bgOffset = parallaxEnabled ? PARALLAX_LAYERS.background.offsetX : 0;
    ctx.save();
    ctx.translate(bgOffset * P, 0);
    drawRoom();
    drawWindow();
    ctx.restore();
    
    // Midground layer (walls, counter, shelves) - medium parallax
    const mgOffset = parallaxEnabled ? PARALLAX_LAYERS.midground.offsetX : 0;
    ctx.save();
    ctx.translate(mgOffset * P, 0);
    drawDoor();
    drawCounter();
    ctx.restore();
    
    // Foreground layer (characters, furniture) - fastest parallax
    const fgOffset = parallaxEnabled ? PARALLAX_LAYERS.foreground.offsetX : 0;
    ctx.save();
    ctx.translate(fgOffset * P, 0);
    drawTable(75, 70);
    drawChair(71, 74); drawChair(87, 74); drawChair(82, 64);
    drawCustomer(76, 68, C.customer1, 0);
    drawTable(85, 95);
    drawChair(81, 99); drawChair(97, 99); drawChair(92, 89);
    drawCustomer(86, 93, C.customer2, 1);
    drawCustomer(98, 93, C.customer3, 2);
    const rTableX=45, rTableY=80;
    for (let i=0;i<8;i++) {
      const a=(i/8)*Math.PI*2;
      fillRect(Math.round(rTableX+Math.cos(a)*7-1), Math.round(rTableY+Math.sin(a)*3-1), 2, 2, C.woodLight);
    }
    fillRect(rTableX-6, rTableY-3, 14, 7, C.woodLight);
    fillRect(rTableX-5, rTableY-2, 12, 5, '#C4A070');
    fillRect(rTableX-1, rTableY+4, 3, 10, C.wood);
    drawChair(rTableX-8, rTableY+6); drawChair(rTableX+6, rTableY+6); drawChair(rTableX-1, rTableY-9);
    drawCustomer(44, 78, C.customer3, 2);
    drawCustomer(56, 78, C.customer4, 3);
    drawBarista();
    ctx.restore();
    
    // Effects layer (no parallax - stays fixed)
    drawLights();
    drawMenuBoard(5, 20);
    fillRect(38, 78, 40, 25, rgbStr(180,120,80,0.15));
    drawAmbientLighting();
    spawnParticles(timeOfDay);
    drawParticles(ctx, P);
    
    // Phase 2: Foreground elements for depth
    drawForegroundElements();
    
    drawVignette();
    
    // Phase 3: Weather system update and drawing
    if (weatherEnabled && window.weatherSystem) {
      window.weatherSystem.update(1/60);
      
      // Emit weather particles
      const weatherInfo = window.weatherSystem.getWeatherForScene();
      if (weatherInfo.particleType && weatherInfo.particleRate > 0) {
        window.weatherSystem.emitWeatherParticles(0, 0, W, H);
      }
      
      // Draw weather overlay on window area
      window.weatherSystem.drawWeatherOverlay(ctx, 30*P, 10*P, 90*P, 30*P, animTime);
    }
    
    // Phase 2: Update particle system if available
    if (window.particleSystem && particleSystemEnabled) {
      window.particleSystem.update(1/60);
      window.particleSystem.draw(ctx, P);
    }
  }

  // ── Loop ────────────────────────────────────────────────────
  function loop(ts) {
    const dt = Math.min((ts-lastTs)/1000, 0.1);
    lastTs = ts;
    animTime += dt;
    timeOfDay = (Math.sin(animTime*timeSpeed)*0.5+0.5);
    draw();
    requestAnimationFrame(loop);
  }

  // ── Bootstrap ───────────────────────────────────────────────
  function init() {
    if (canvas) return;
    
    let existingCanvas = document.getElementById('cafe-canvas');
    if (existingCanvas) {
      canvas = existingCanvas;
      canvas.width = W*P;
      canvas.height = H*P;
    } else {
      canvas = document.createElement('canvas');
      canvas.width = W*P;
      canvas.height = H*P;
      canvas.style.cssText = 'width:100%;height:auto;display:block;border-radius:8px;border:2px solid #FFD700;background:#0f3460;image-rendering:pixelated';
    }

    ctx = canvas.getContext('2d');
    animTime = 0;
    lastTs = performance.now();
    particles = [];
    
    // Mouse tracking for parallax effect
    canvas.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      lastMouseX = e.clientX - rect.left;
      updateParallax(lastMouseX);
    });
    
    canvas.addEventListener('mouseleave', () => {
      // Reset parallax when mouse leaves
      updateParallax(W / 2);
    });
    
    // Touch support for mobile
    canvas.addEventListener('touchmove', (e) => {
      if (e.touches.length > 0) {
        const rect = canvas.getBoundingClientRect();
        lastMouseX = e.touches[0].clientX - rect.left;
        updateParallax(lastMouseX);
      }
    });
    
    canvas.addEventListener('touchend', () => {
      updateParallax(W / 2);
    });
    
    // Initialize Phase 2 effects if available
    if (window.visualEffects && !effectsInitialized) {
      try {
        const stage = window.pixiRenderer?.getStage?.();
        const app = window.pixiRenderer?.getApp?.();
        if (stage && app) {
          window.visualEffects.init(stage, app);
          effectsInitialized = true;
          console.log('✅ Phase 2 effects initialized');
        }
      } catch (e) {
        console.warn('⚠️ Phase 2 effects initialization failed:', e);
      }
    }
    
    requestAnimationFrame(loop);
  }

  // ── Public API ──────────────────────────────────────────────
  function getCanvas() { return canvas; }
  function setTimeOfDay(t) { timeOfDay = Math.max(0,Math.min(1,t)); }
  function getTimeOfDay() { return timeOfDay; }
  function destroy() {
    if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas);
    canvas = null; ctx = null; particles = [];
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.cafeSceneV11 = { getCanvas, setTimeOfDay, getTimeOfDay, destroy };
})();