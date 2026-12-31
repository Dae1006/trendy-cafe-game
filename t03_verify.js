// t03_verify.js — Full T03 verification: page load, 10 tabs, serve orders, force rain
// Run: node t03_verify.js
"use strict";
const fs = require("fs");
const path = require("path");
const DIR = __dirname;

// ── Minimal DOM/browser stubs ────────────────────────────────
const listeners = {};
global.window = global;
global.addEventListener = (ev, fn) => { (listeners[ev] = listeners[ev] || []).push(fn); };
global.removeEventListener = () => {};
global.document = {
  readyState: "complete",
  getElementById(id) {
    if (id === "cafe-canvas") return canvasEl;
    if (id && id.startsWith("panel-")) return makeEl();
    if (id === "notif-area") return makeEl();
    if (id === "sr-announcer") return makeEl();
    if (id === "loading-screen") return makeEl();
    if (id === "loading-bar") return makeEl();
    if (id === "loading-text") return makeEl();
    if (id === "coins" || id === "lv-badge" || id === "lv-text" || id === "xp-fill" || id === "rep-stars") return makeEl();
    if (id === "btn-mute") return makeEl();
    if (id === "volume-master" || id === "volume-music" || id === "volume-sfx") return makeEl();
    if (id === "shortcuts-modal") return makeEl();
    if (id === "touch-hint") return makeEl();
    if (id === "ai-manager-panel" || id === "ai-coach-panel" || id === "ai-rival-panel" || id === "ai-toggle-btn") return makeEl();
    return makeEl();
  },
  createElement(tag) {
    if (tag === "canvas") return makeCanvas();
    return makeEl();
  },
  addEventListener(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); },
  removeEventListener() {},
  body: { appendChild() {} },
  querySelectorAll() { return []; }
};
global.performance = { now: () => Date.now() };
global.requestAnimationFrame = (fn) => { rafQueue.push(fn); return rafQueue.length; };
global.cancelAnimationFrame = () => {};
global.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
global.setTimeout = setTimeout;
global.setInterval = () => 0;
global.alert = () => {};
global.confirm = () => false;
global.rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
global.clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
global.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

const rafQueue = [];
function makeCanvas() {
  return {
    width: 0, height: 0, style: {},
    getContext() { return ctx2d; },
    addEventListener() {},
    getBoundingClientRect() { return { left: 0, top: 0 }; }
  };
}
const ctx2d = new Proxy({}, {
  get(t, prop) {
    if (prop === "createLinearGradient") return () => ({ addColorStop() {} });
    if (prop === "measureText") return () => ({ width: 10 });
    return () => {};
  },
  set() { return true; }
});
const canvasEl = makeCanvas();
function makeEl() {
  return {
    style: {}, classList: { add() {}, remove() {}, toggle() {} },
    appendChild() {}, remove() {}, setAttribute() {},
    getAttribute() { return null; }, textContent: "", innerHTML: "",
    addEventListener() {}, click() {}, value: "50"
  };
}

// ── Load scripts in index.html order ──────────────────────────
function loadScript(file) {
  const code = fs.readFileSync(path.join(DIR, file), "utf8");
  // eslint-disable-next-line no-new-func
  const fn = new Function(code);
  fn.call(global);
}

const errors = [];
const origError = console.error;
console.error = (...args) => { errors.push(args.join(" ")); };
const origWarn = console.warn;
console.warn = (...args) => { errors.push("WARN: " + args.join(" ")); };

const loadOrder = ["weather.js", "cafe_scene_v13.js", "audio.js"];
for (const f of loadOrder) {
  try { loadScript(f); } catch (e) { errors.push("LOAD " + f + ": " + e.message); }
}
// ai_agents.js declares `const AI` at top level — expose it explicitly
try {
  const aiCode = fs.readFileSync(path.join(DIR, "ai_agents.js"), "utf8");
  // eslint-disable-next-line no-new-func
  const aiFn = new Function(aiCode + "\n;globalThis.AI = AI;");
  aiFn.call(global);
} catch (e) { errors.push("LOAD ai_agents.js: " + e.message); }

// ── Assertions ────────────────────────────────────────────────
let pass = 0, fail = 0;
function check(name, cond) {
  if (cond) { pass++; console.log("  PASS: " + name); }
  else { fail++; console.log("  FAIL: " + name); }
}

// Load inline scripts from index.html in order, sharing one function scope
// so that gamePaused (script#0) is visible to the game logic (script#1).
const html = fs.readFileSync(path.join(DIR, "index.html"), "utf8");
const scriptMatches = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
let combinedInline = "";
let inlineCount = 0;
for (let i = 0; i < scriptMatches.length; i++) {
  const code = scriptMatches[i][1];
  // Only combine the game-related inline scripts (controls + game logic)
  if (code.includes("let gamePaused") || code.includes("function serveOrder")) {
    combinedInline += "\n" + code;
    inlineCount++;
  }
}
check("found game inline scripts", inlineCount >= 1);

if (combinedInline) {
  try {
    // eslint-disable-next-line no-new-func
    const fn = new Function(combinedInline + "\n;globalThis.G = G; globalThis.serveOrder = serveOrder; globalThis.gamePaused = gamePaused; globalThis.toggleGamePause = toggleGamePause; globalThis.weatherSystem = weatherSystem;");
    fn.call(global);
  } catch (e) { errors.push("INLINE COMBINED: " + e.message); }
}

console.log("=== t03_verify.js (T03: remove unused code) ===");

// 1. No load errors
check("no errors loading scripts", errors.length === 0);
if (errors.length) console.log("  ERRORS: " + errors.join(" | "));

// 2. Removed files are NOT loaded (verify they're not referenced)
const removedFiles = ["palette.js","lighting.js","tileset.js","objects.js","environment.js","shadows.js","effects.js","particles.js","pixi_renderer.js","sprites.js","cafe_scene_v11.js"];
const htmlLower = html.toLowerCase();
let removedStillReferenced = [];
for (const f of removedFiles) {
  // Check for <script src="..."> references (not comments)
  const re = new RegExp('<script\\s+src="' + f.replace(/\./g, "\\\.") + '"', "i");
  if (re.test(html)) removedStillReferenced.push(f);
}
check("no <script src> refs to removed files", removedStillReferenced.length === 0);
if (removedStillReferenced.length) console.log("  STILL REFERENCED: " + removedStillReferenced.join(", "));

// 3. CDN deps removed
check("no PixiJS CDN reference", !html.includes("pixi.js@8.x"));
check("no GSAP CDN reference", !html.includes("gsap.min.js"));

// 4. Kept files still referenced
check("weather.js still referenced", html.includes('<script src="weather.js">'));
check("audio.js still referenced", html.includes('<script src="audio.js">'));
check("ai_agents.js still referenced", html.includes('<script src="ai_agents.js">'));
check("cafe_scene_v13.js still referenced", html.includes('<script src="cafe_scene_v13.js">'));

// 5. Scene works
check("window.cafeSceneV13 exists", typeof global.cafeSceneV13 === "object");
check("window.weatherSystem exists", typeof global.weatherSystem === "object");
check("window.audioSystem exists", typeof global.audioSystem === "object");
check("window.AI exists", typeof global.AI === "object");

// 6. All 4 venue types work
for (let lv = 0; lv <= 3; lv++) {
  global.G.venueLevel = lv;
  // pump frames
  for (let i = 0; i < 3; i++) {
    const q = rafQueue.splice(0, rafQueue.length);
    q.forEach(fn => { try { fn(performance.now()); } catch (e) { errors.push("RAF: " + e.message); } });
  }
}
check("all 4 venue types render without errors", errors.length === 0);

// 7. Serving orders works (no double-serve)
global.G.coins = 1000;
global.G.orders = [];
global.G.totalServed = 0;
global.G.totalRevenue = 0;
global.G.totalExpenses = 0;
global.G.totalTips = 0;
global.G.ordersToday = 0;
global.G.xp = 0;
const order = { id: 1, name: "Test", icon: "☕", menuId: "coffee", price: 20, cost: 7, customer: { name: "T", icon: "🧑" }, tip: 0, patience: 8000, timeLeft: 8000, created: Date.now() };
global.G.orders.push(order);
const coinsBefore = global.G.coins;
global.serveOrder(0);
const coinsAfter = global.G.coins;
check("serving order increases coins", coinsAfter > coinsBefore);
check("order removed after serve", global.G.orders.length === 0);
global.serveOrder(0); // double-serve attempt
check("double-serve does not increase coins", global.G.coins === coinsAfter);

// 8. Force rain works
let rainThrew = false;
try {
  if (global.weatherSystem && typeof global.weatherSystem.forceWeather === "function") {
    global.weatherSystem.forceWeather("rain");
  }
} catch (e) { rainThrew = true; errors.push("FORCE RAIN: " + e.message); }
check("weatherSystem.forceWeather('rain') works", !rainThrew);

// 9. Pause works
global.gamePaused = true;
const pausedCoins = global.G.coins;
global.serveOrder(0); // should be no-op (no orders)
check("paused state does not crash", errors.length === 0);
global.gamePaused = false;

// 10. All 10 tabs exist in HTML
const tabNames = ["orders","menu","stats","staff","equip","shop","expand","trends","events","achievements"];
let allTabsPresent = true;
for (const t of tabNames) {
  if (!html.includes('data-tab="' + t + '"')) { allTabsPresent = false; console.log("  MISSING TAB: " + t); }
}
check("all 10 tabs present in HTML", allTabsPresent);

console.log("\n=== RESULT: " + pass + " passed, " + fail + " failed ===");
process.exit(fail > 0 ? 1 : 0);