# 🎮 GAMEPLAY UPGRADE RESEARCH — Trendy Cafe v11

**Owner:** Gameplay Designer  
**Date:** 2026-08-29  
**Status:** Ready for CTO implementation

---

## 1. Chẩn đoán gameplay hiện tại

### ✅ Điểm mạnh
- **Core loop rõ ràng:** Orders → Serve → Coins → Upgrade
- **Progression:** 50 levels, 4 venues (street → mall → garden → park)
- **Systems đa dạng:** Weather, suppliers, random events, difficulty scaling
- **Trends integrated:** v8 sports, seasonal, fan customers
- **Achievements:** 20+ achievements exist

### ⚠️ Điểm yếu (cần upgrade)
| Hạng mục | Vấn đề | Mức độ |
|----------|--------|--------|
| **Core loop juice** | Thiếu combo, tip, rush hour → ít "fun" | Cao |
| **Progression pacing** | Level 1-10 chậm, 11-50 nhanh → imbalance | Cao |
| **Meta-game** | Không có multi-cafe, không có league → thiếu long-term goal | Cao |
| **Retention** | No daily login, no streak → D1/D7 retention thấp | Cao |
| **Save/Load** | Không có → user mất progress → frustration | Rất cao |
| **Social/viral** | No share, no leaderboard → ít viral | Trung bình |
| **Difficulty curve** | 4 phases (EASY/NORMAL/HARD/EXTREME) → jump đột ngột | Trung bình |
| **Customer variety** | 7 types → cần thêm VIP, influencer, celebrity | Thấp |

---

## 2. Benchmark game quản lý cafe/restaurant tốt

### 2.1 **Coffee Talk** (2018, Toge Production)
- **Core loop:** Listen to customer → Make coffee → Earn money → Unlock new recipes
- **Retention:** 5-day story, daily login bonus (special recipe)
- **Lesson:** Story + daily bonus = retention

### 2.2 **Overcooked / Overcooked 2** (2016/2018, Ghost Town Games)
- **Core loop:** Order → Cook → Serve → Earn → Unlock new kitchen/character
- **Juice:** Combo system (3+ orders in 30s = bonus), rush hour (double orders)
- **Lesson:** Combo + rush hour = fun factor

### 2.3 **Stardew Valley** (2016, ConcernedApe)
- **Core loop:** Farm → Harvest → Sell → Upgrade → Expand
- **Progression:** 4 seasons, 14 days/season, festivals, gifts
- **Meta-game:** Multiplayer, community center, grandpa's eval
- **Lesson:** Seasons + festivals = long-term goal

### 2.4 **Two Point Hospital** (2018, Two Point Studios)
- **Core loop:** Build hospital → Treat patients → Earn → Expand
- **Meta-game:** 10 levels, each with unique diseases → replayability
- **Lesson:** Unique challenges per level = replayability

### 2.5 **Diner Dash** (2001-2010, Sprout Games)
- **Core loop:** Seat → Order → Serve → Earn → Unlock new diner
- **Juice:** Rush hour (timer), VIP customers (high tip), combo (fast serve)
- **Lesson:** Rush + VIP + combo = tension + fun

### 2.6 **Restaurant Empire** (2015, mobile)
- **Core loop:** Serve → Earn → Hire → Expand → Empire
- **Meta-game:** 10+ restaurants, each with unique theme
- **Retention:** Daily login, streak, limited-time events
- **Lesson:** Multi-venue + daily login = retention

### 2.7 **1000xRES (Cafe Game)** (2022, mobile)
- **Core loop:** Serve → Earn → Upgrade → Decorate
- **Juice:** Gacha (random decor), limited-time items, seasonal menu
- **Viral:** Share screenshot, leaderboards
- **Lesson:** Gacha + share = viral

### 2.8 **Tavern Keeper's Adventure** (2019, indie)
- **Core loop:** Build tavern → Serve → Earn → Expand
- **Meta-game:** 12 weeks, each with unique quest → replayability
- **Lesson:** Weekly quests = structure

---

## 3. Upgrade plan v11 — Gameplay (Prioritized)

### 🔴 P0 — Must-have (2-3 weeks)

| Task | Description | Effort | Impact |
|------|-------------|--------|--------|
| **Save/Load (localStorage)** | Auto-save every 30s, manual save/load | 8h | Rất cao |
| **Combo system** | 3+ orders in 30s = bonus coin | 6h | Cao |
| **Tip system** | Fast serve = high tip, slow = low tip | 6h | Cao |
| **Rush hour** | 2x orders, 1.5x coin (5 min/day) | 8h | Cao |
| **VIP customers** | 3 types (influencer, celebrity, critic) = 3x coin | 10h | Cao |
| **Difficulty re-balance** | Smooth curve (no jump), soft-lock prevention | 12h | Cao |

### 🟡 P1 — Should-have (3-4 weeks)

| Task | Description | Effort | Impact |
|------|-------------|--------|--------|
| **Daily login bonus** | 7-day streak = special reward | 8h | Trung bình |
| **Seasonal menu** | 4 seasons = unique items (spring tea, summer smoothie) | 15h | Trung bình |
| **Gacha/decoration** | Random decor items (R/R/SR/SSR) | 12h | Trung bình |
| **Multi-cafe empire** | Manage 2-3 cafes simultaneously | 20h | Trung bình |
| **Staff training tree** | Skill points → specialize (speed, quality, charm) | 15h | Trung bình |
| **Rival cafes** | Compete on reputation, weekly leaderboard | 12h | Trung bình |

### 🟢 P2 — Nice-to-have (4+ weeks)

| Task | Description | Effort | Impact |
|------|-------------|--------|--------|
| **League/season** | 4-week season, rank (Bronze → Diamond) | 20h | Thấp |
| **Co-op shift** | 2 players manage 1 cafe (online) | 30h | Thấp |
| **Share screenshot** | "Day 1 vs Day 100" → social media | 8h | Thấp |
| **Leaderboards** | Global + friends, weekly reset | 12h | Thấp |
| **Hidden quests** | 10 secret quests (e.g., "Serve 1000 lattes") | 15h | Thấp |
| **Easter eggs** | Secret items, hidden rooms | 10h | Thấp |

---

## 4. Kế hoạch thực hiện

| Task | Owner | Est. hours | Files touched | Acceptance criteria |
|------|-------|------------|---------------|---------------------|
| **Save/Load** | CTO | 8h | `game.js` | Auto-save 30s, manual save/load button, no data loss |
| **Combo system** | CTO | 6h | `game.js`, `index.html` | 3+ orders in 30s = +50% coin, combo text visible |
| **Tip system** | CTO | 6h | `game.js` | Fast serve (< 10s) = 2x tip, slow (> 30s) = 0.5x tip |
| **Rush hour** | CTO | 8h | `game.js`, `index.html` | 5 min/day, 2x orders, 1.5x coin, timer visible |
| **VIP customers** | CTO | 10h | `game.js`, `assets/*.png` | 3 VIP types, 3x coin, unique sprite |
| **Difficulty re-balance** | CTO | 12h | `game.js` | Smooth curve (no jump), soft-lock prevention |
| **Daily login bonus** | CTO | 8h | `game.js`, `index.html` | 7-day streak, unique reward per day |
| **Seasonal menu** | CTO | 15h | `game.js`, `assets/menu_*.png` | 4 seasons, 3 unique items/season |
| **Gacha/decoration** | CTO | 12h | `game.js`, `assets/decor_*.png` | R/R/SR/SSR, 20+ items |
| **Multi-cafe empire** | CTO | 20h | `game.js`, `index.html` | 2-3 cafes, switch view, shared coins |
| **Staff training tree** | CTO | 15h | `game.js`, `index.html` | 3 skills, 5 levels/skill, unique buff |
| **Rival cafes** | CTO | 12h | `game.js` | 3 rivals, weekly leaderboard |
| **League/season** | CTO | 20h | `game.js` | 4-week season, 5 ranks |
| **Co-op shift** | CTO | 30h | `game.js`, `index.html`, `netlify.toml` | 2 players, online, WebSocket |
| **Share screenshot** | CTO | 8h | `game.js`, `index.html` | "Day 1 vs Day 100" → PNG share |
| **Leaderboards** | CTO | 12h | `game.js`, `Firebase` | Global + friends, weekly reset |
| **Hidden quests** | CTO | 15h | `game.js` | 10 secret quests, unique reward |
| **Easter eggs** | CTO | 10h | `game.js`, `assets/*.png` | 3 secret items + hidden room |

**Total:** ~250h (~3-4 weeks full-time)

---

## 5. Metrics — How to measure gameplay improvement

### 5.1 **Retention**
| Metric | Target | Tool |
|--------|--------|------|
| **D1 retention** | 40% (vs 25% baseline) | Google Analytics, Firebase |
| **D7 retention** | 15% (vs 8% baseline) | Google Analytics, Firebase |
| **D30 retention** | 5% (vs 2% baseline) | Google Analytics, Firebase |
| **Session length** | +30% vs v10 | Google Analytics |

### 5.2 **Engagement**
| Metric | Target | Tool |
|--------|--------|------|
| **Coins/day** | +50% vs v10 | In-game tracking |
| **Orders/session** | +20% vs v10 | In-game tracking |
| **Combo rate** | 30% of sessions | In-game tracking |
| **VIP encounter** | 10% of customers | In-game tracking |

### 5.3 **Monetization (if add ads/IAP)**
| Metric | Target | Tool |
|--------|--------|------|
| **ARPDAU** | $0.50 (if ads) | AdMob |
| **IAP conversion** | 2% (if IAP) | Firebase |
| **LTV proxy** | $2.00 (30-day) | Firebase |

### 5.4 **A/B test plan**
| Test | Variant A | Variant B | Duration | Metric |
|------|-----------|-----------|----------|--------|
| **Combo system** | No combo | Combo (3+ in 30s) | 2 weeks | Coins/session, D7 retention |
| **Rush hour** | No rush | Rush (5 min/day) | 2 weeks | Session length, D1 retention |
| **VIP customers** | No VIP | VIP (3 types) | 2 weeks | Coins/session, D7 retention |
| **Daily login** | No bonus | 7-day streak | 4 weeks | D7 retention, DAU |

---

## 6. Risks & mitigations

| Risk | Probability | Impact | Mitigation |
|------|-------------|--------|------------|
| **Save/Load breaks game state** | Medium | High | Unit test, backup save |
| **Combo system too easy** | Low | Medium | A/B test, adjust threshold |
| **Rush hour overwhelms player** | Medium | Medium | Timer, pause option |
| **VIP customers too rare** | Low | Low | A/B test, adjust spawn rate |
| **Multi-cafe complexity** | High | High | Phased rollout (2 cafes first) |
| **Co-op shift (WebSocket)** | High | High | Use Firebase Realtime DB (simpler) |
| **Leaderboard cheating** | Medium | Medium | Server-side validation (Firebase) |

---

## 7. Next steps

1. **CTO:** Review this doc, estimate hours, schedule sprints
2. **CTO:** Implement P0 tasks (2-3 weeks)
3. **CTO:** A/B test P0 features (2 weeks)
4. **CTO:** Implement P1 tasks (3-4 weeks)
5. **CTO:** Collect feedback, adjust
6. **CTO:** Implement P2 tasks (4+ weeks)

---

## 8. Appendix: Feature priorities (MoSCoW)

| Feature | Must | Should | Could | Won't |
|---------|------|--------|-------|-------|
| **Save/Load** | ✅ | | | |
| **Combo system** | ✅ | | | |
| **Tip system** | ✅ | | | |
| **Rush hour** | ✅ | | | |
| **VIP customers** | ✅ | | | |
| **Daily login bonus** | | ✅ | | |
| **Seasonal menu** | | ✅ | | |
| **Gacha/decoration** | | ✅ | | |
| **Multi-cafe empire** | | ✅ | | |
| **Staff training tree** | | ✅ | | |
| **League/season** | | | ✅ | |
| **Co-op shift** | | | ✅ | |
| **Leaderboards** | | | ✅ | |
| **Easter eggs** | | | ✅ | |

---

**End of document**
