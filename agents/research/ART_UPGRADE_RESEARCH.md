# 🎨 ART UPGRADE RESEARCH — Trendy Cafe v11

**Owner:** Art Director  
**Date:** 2026-08-29  
**Status:** Ready for CTO implementation

---

## 1. Chẩn đoán hiện trạng

### ✅ Điểm mạnh
- **Pixel art 32x32** nhất quán (palette 80+ màu, spec rõ ràng)
- **Day/night cycle** + lighting cơ bản (v10)
- **Particle effects** (steam, sizzle)
- **Color palette** ấm, phù hợp cafe VN

### ⚠️ Điểm yếu (cần upgrade)
| Hạng mục | Vấn đề | Mức độ |
|----------|--------|--------|
| **Sprite scale** | 32x32 hơi nhỏ trên màn hình 1080p+ | Trung bình |
| **Animation** | Chỉ 4 frames/customer, thiếu variation | Cao |
| **UI/UX** | HUD phẳng, thiếu juice (screen shake, coin pop) | Cao |
| **Lighting** | Day/night cơ bản, thiếu bloom, neon glow | Cao |
| **Parallax** | Chỉ 1 layer, thiếu chiều sâu | Trung bình |
| **Transitions** | Nút bấm không có feedback visual | Thấp |
| **Sprite atlas** | Không optimize, nhiều draw call | Thấp |
| **Responsive** | Canvas cứng, thiếu mobile-first | Cao |

---

## 2. Benchmark các game cafe/restaurant pixel-art tốt

### 2.1 **Coffee Talk** (2018, Toge Production)
- **Visual:** 2D sprite 64x64+, lighting dynamic (lamp glow, window light)
- **Juice:** Steam particles, liquid pour animation, color grading warm
- **Lesson:** Lighting + particle = "cozy" feel

### 2.2 **Overcooked / Overcooked 2** (2016/2018, Ghost Town Games)
- **Visual:** Bright, saturated colors, thick outlines
- **Juice:** Screen shake on order completion, coin pop, combo text
- **Lesson:** Feedback visual = fun factor

### 2.3 **Stardew Valley** (2016, ConcernedApe)
- **Visual:** 16x16 sprites, parallax 3 layers (bg, mid, fg)
- **Lighting:** Day/night cycle with smooth transitions, rain/snow particles
- **Lesson:** Parallax + weather = immersion

### 2.4 **1000xRES (Cafe Game)** (2022, mobile)
- **Visual:** 48x48 sprites, neon signs, bloom effect
- **UI:** Glassmorphism panels, smooth transitions
- **Lesson:** Neon + bloom = "trendy" feel

### 2.5 **Restaurant Empire** (2015, mobile)
- **Visual:** 64x64 sprites, 3D-ish isometric view
- **Progression:** Venue expansion visible (street → mall → garden)
- **Lesson:** Visual progression = motivation

### 2.6 **Diner Dash** (2001-2010, Sprout Games)
- **Visual:** Chibi characters, big heads, expressive faces
- **Juice:** Combo text, timer pulse, rush hour effects
- **Lesson:** Character personality = engagement

### 2.7 **Tavern Keeper's Adventure** (2019, indie)
- **Visual:** 32x32 sprites, dynamic lighting (torch, fireplace)
- **Weather:** Rain, snow, fog with parallax
- **Lesson:** Lighting layers = depth

### 2.8 **Mocha & Muffin** (2021, indie)
- **Visual:** Pastel palette, soft shadows, rounded UI
- **UI:** Circular buttons, icon-only, no text
- **Lesson:** Clean UI = mobile-friendly

---

## 3. Upgrade plan v11 — Visual (Prioritized)

### 🔴 P0 — Must-have (2-3 weeks)

| Task | Description | Effort | Impact |
|------|-------------|--------|--------|
| **Sprite scale up** | 32x32 → 48x48 (customers, staff) | 8h | Cao |
| **Lighting upgrade** | Add bloom, warm glow, neon signs | 12h | Cao |
| **UI juice** | Screen shake, coin pop, button feedback | 10h | Cao |
| **Responsive canvas** | Mobile-first, touch-friendly | 8h | Cao |

### 🟡 P1 — Should-have (3-4 weeks)

| Task | Description | Effort | Impact |
|------|-------------|--------|--------|
| **Parallax layers** | 3 layers (bg, mid, fg) | 15h | Trung bình |
| **Weather system** | Rain, snow, fog with particles | 12h | Trung bình |
| **Animation upgrade** | 4 → 8 frames/customer, idle variation | 20h | Trung bình |
| **Sprite atlas** | Combine 80+ sprites into 1-2 atlases | 10h | Thấp |

### 🟢 P2 — Nice-to-have (4+ weeks)

| Task | Description | Effort | Impact |
|------|-------------|--------|--------|
| **Neon signs** | Animated neon (open, 24h, special) | 15h | Thấp |
| **Character expressions** | Happy, angry, sleepy, love | 12h | Thấp |
| **Seasonal themes** | Spring, summer, autumn, winter palette | 20h | Thấp |
| **Easter eggs** | Hidden items, secret rooms | 10h | Thấp |

---

## 4. Tooling & pipeline

### 4.1 **Sprite creation**
| Tool | Use | Cost |
|------|-----|------|
| **Aseprite** | Industry standard, animation, palette | $20 (one-time) |
| **Piskel** | Free, browser-based, simple | Free |
| **PixelForge** | Free, web-based, collaboration | Free |
| **LibreSprite** | Free, open-source, Aseprite-like | Free |

**Recommendation:** Aseprite (quality) + Piskel (quick edits)

### 4.2 **Sprite sheet format**
- **Format:** PNG, 32-bit (alpha channel)
- **Grid:** 48x48 pixels per sprite (v11)
- **Spacing:** 2px padding between sprites
- **Naming:** `{category}_{name}_{frame}.png`  
  - Example: `customer_coffee_lover_00.png`, `staff_barista_idle_03.png`
- **Atlas:** Combine into `atlas_customers.png`, `atlas_staff.png`, `atlas_ui.png`

### 4.3 **Animation**
- **Frame count:** 4-8 frames per action (idle, walk, serve, angry)
- **Frame rate:** 8-12 FPS (pixel art standard)
- **Loop:** Idle (4 frames), Walk (4 frames), Serve (8 frames)

### 4.4 **Lighting & effects**
- **Bloom:** Canvas 2D `globalCompositeOperation = 'lighter'`
- **Glow:** Radial gradient overlay
- **Neon:** Animated stroke + shadow blur
- **Particles:** Steam (white, slow rise), Sizzle (yellow, fast burst)

### 4.5 **UI/UX**
- **Font:** Press Start 2P (pixel), Noto Sans (readable)
- **Buttons:** 64x64 px, rounded corners, hover/press states
- **Transitions:** 200ms ease-out (slide, fade, scale)
- **Haptics:** `navigator.vibrate(50)` on tap (mobile)

---

## 5. Kế hoạch thực hiện

| Task | Owner | Est. hours | Files touched | Acceptance criteria |
|------|-------|------------|---------------|---------------------|
| **Sprite scale up (48x48)** | CTO | 8h | `assets/*.png`, `cafe_scene_v10.js` | All customers/staff 48x48, no visual regression |
| **Lighting upgrade (bloom, glow)** | CTO | 12h | `cafe_scene_v10.js`, `index.html` | Warm glow on lamps, neon signs visible |
| **UI juice (shake, coin pop)** | CTO | 10h | `game.js`, `styles.css` | Screen shake on order, coin pop animation |
| **Responsive canvas** | CTO | 8h | `index.html`, `cafe_scene_v10.js` | Works on 320x568 to 1920x1080 |
| **Parallax layers (3)** | CTO | 15h | `cafe_scene_v10.js`, `assets/bg_*.png` | BG/mid/fg move at different speeds |
| **Weather system** | CTO | 12h | `cafe_scene_v10.js`, `game.js` | Rain/snow/fog visible + affects customer |
| **Animation upgrade (8 frames)** | CTO | 20h | `assets/*.png`, `cafe_scene_v10.js` | Smooth idle/walk/serve animations |
| **Sprite atlas** | CTO | 10h | `assets/atlas_*.png`, `cafe_scene_v10.js` | 3 atlases, < 50 draw calls |
| **Neon signs** | CTO | 15h | `cafe_scene_v10.js`, `assets/neon_*.png` | Animated neon (open, 24h, special) |
| **Character expressions** | CTO | 12h | `assets/*.png`, `cafe_scene_v10.js` | Happy/angry/sleepy/love faces |
| **Seasonal themes** | CTO | 20h | `assets/palette_*.json`, `cafe_scene_v10.js` | 4 seasonal palettes switchable |
| **Easter eggs** | CTO | 10h | `game.js`, `cafe_scene_v10.js` | 3 hidden items + secret room |

**Total:** ~152h (~2-3 weeks full-time)

---

## 6. Metrics — How to measure visual improvement

### 6.1 **Performance**
| Metric | Target | Tool |
|--------|--------|------|
| **FPS** | 60 FPS stable | Chrome DevTools, Lighthouse |
| **Draw calls** | < 50/frame | Canvas stats overlay |
| **First load** | < 3s (4G) | Lighthouse, WebPageTest |
| **Bundle size** | < 2MB total | Lighthouse, webpack-bundle-analyzer |

### 6.2 **Visual quality**
| Metric | Target | Tool |
|--------|--------|------|
| **Screenshot A/B** | 80% prefer v11 | User testing (10 people) |
| **Color consistency** | 100% palette compliance | Aseprite palette check |
| **Animation smoothness** | No stutter | Manual review |
| **Responsive** | 0 broken layouts | BrowserStack (5 devices) |

### 6.3 **User engagement**
| Metric | Target | Tool |
|--------|--------|------|
| **Session length** | +20% vs v10 | Google Analytics |
| **Bounce rate** | -10% vs v10 | Google Analytics |
| **Social shares** | +30% vs v10 | Custom tracking |

---

## 7. Risks & mitigations

| Risk | Probability | Impact | Mitigation |
|------|-------------|--------|------------|
| **Sprite scale up breaks layout** | Medium | High | Test on 5 devices, keep 32x32 fallback |
| **Bloom effect too heavy** | Low | Medium | Use CSS `filter: blur()` instead of canvas |
| **Parallax janky on mobile** | Medium | Medium | Use `requestAnimationFrame`, throttle to 30 FPS |
| **Neon animation stutters** | Low | Low | Pre-render neon frames |
| **Bundle size grows** | High | Medium | Sprite atlas + lazy load |

---

## 8. Next steps

1. **CTO:** Review this doc, estimate hours, schedule sprints
2. **CTO:** Create Aseprite project template (48x48 grid, palette)
3. **CTO:** Implement P0 tasks (2-3 weeks)
4. **CTO:** Test on 5 devices (iOS, Android, Desktop)
5. **CTO:** Deploy to GitHub Pages, collect feedback
6. **CTO:** Implement P1 tasks (3-4 weeks)

---

**End of document**
